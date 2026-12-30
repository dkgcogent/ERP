import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { z } from 'zod';
import { pool, type Conn } from '../../config/db';
import { badRequest, conflict } from '../errors';

/**
 * Creates the hrms_employees record together with the suite login (owner request 2026-12-30), so a person added in
 * Users & access also shows in HRMS > Employees. Required fields, formats and the employee code follow HRMS's own
 * employee form and createEmployee. This is the only suite code that writes to hrms_employees.
 */

const id = z.coerce.number().int().positive();
const text = (max: number) => z.string().trim().min(1).max(max);

export const newEmployeeSchema = z
  .object({
    gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
    dateOfBirth: z.string().date(),
    joiningDate: z.string().date(),
    address: text(500),
    city: text(100),
    state: text(100),
    pincode: z.string().trim().regex(/^[0-9]{6}$/, 'Enter a 6-digit pincode'),
    manpowerTypeId: id,
    departmentId: id,
    designationId: id,
    workLocationId: id,
    shiftId: id,
  })
  .refine((e) => e.dateOfBirth < e.joiningDate, { path: ['joiningDate'], message: 'Joining date must be after the date of birth' });

export type NewEmployeeInput = z.infer<typeof newEmployeeSchema>;

/** "Asha Rani Verma" -> Asha / Rani / Verma. Returns null when there is no last name (HRMS requires one). */
export function splitFullName(fullName: string): { first: string; middle: string | null; last: string } | null {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length < 2) return null;
  return { first: parts[0], middle: parts.slice(1, -1).join(' ') || null, last: parts[parts.length - 1] };
}

/** Next CLPL/<year>/<nnn>, same rule as HRMS generateEmployeeId. */
export function nextEmployeeCode(year: number, lastCode: string | null | undefined): string {
  const prefix = `CLPL/${year}/`;
  const last = lastCode ? parseInt(lastCode.slice(prefix.length), 10) : 0;
  return `${prefix}${String((Number.isNaN(last) ? 0 : last) + 1).padStart(3, '0')}`;
}

const MASTERS = [
  ['manpowerTypeId', 'hrms_manpower_types', 'Manpower type'],
  ['departmentId', 'hrms_departments', 'Department'],
  ['designationId', 'hrms_designations', 'Designation'],
  ['workLocationId', 'hrms_work_locations', 'Work location'],
  ['shiftId', 'hrms_shifts', 'Shift'],
] as const;

export async function createHrmsEmployee(
  conn: Pick<Conn, 'query'>,
  person: { email: string; fullName: string; mobile: string | null },
  e: NewEmployeeInput,
): Promise<{ id: number; code: string }> {
  const name = splitFullName(person.fullName);
  if (!name) throw badRequest('Enter the first and last name to create an HRMS employee');
  if (!person.mobile || !/^[0-9]{10}$/.test(person.mobile)) throw badRequest('Enter a 10-digit mobile number to create an HRMS employee');

  for (const [key, table, label] of MASTERS) {
    const [rows] = await conn.query<RowDataPacket[]>(`SELECT id FROM ${table} WHERE id = ?`, [e[key]]);
    if (!rows[0]) throw badRequest(`${label} not found. Reload the page and choose it again.`);
  }

  const [same] = await conn.query<RowDataPacket[]>(
    'SELECT employee_id FROM hrms_employees WHERE email = ? OR work_email = ? LIMIT 1',
    [person.email, person.email],
  );
  if (same[0]) throw conflict(`HRMS employee ${same[0].employee_id} already uses this email. Choose "Existing employee" and link it instead.`);

  const year = new Date().getFullYear();
  const prefix = `CLPL/${year}/`;
  // FOR UPDATE: two admins saving at once must not read the same last code.
  const [last] = await conn.query<RowDataPacket[]>(
    `SELECT employee_id FROM hrms_employees WHERE employee_id LIKE ?
      ORDER BY CAST(SUBSTRING(employee_id, 11) AS UNSIGNED) DESC LIMIT 1 FOR UPDATE`,
    [`${prefix}%`],
  );
  const code = nextEmployeeCode(year, last[0]?.employee_id);

  try {
    const [ins] = await conn.query<ResultSetHeader>(
      `INSERT INTO hrms_employees
         (employee_id, first_name, middle_name, last_name, gender, date_of_birth, mobile, email, address, city, state, pincode,
          manpower_type_id, department_id, designation_id, work_location_id, shift_id, joining_date, status, marital_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', 'SINGLE')`,
      [
        code, name.first, name.middle, name.last, e.gender, e.dateOfBirth, person.mobile, person.email, e.address, e.city, e.state, e.pincode,
        e.manpowerTypeId, e.departmentId, e.designationId, e.workLocationId, e.shiftId, e.joiningDate,
      ],
    );
    return { id: ins.insertId, code };
  } catch (err) {
    if ((err as { code?: string }).code === 'ER_DUP_ENTRY') throw conflict('An HRMS employee with these details already exists');
    throw err;
  }
}

/** The employee linked to a suite user's HRMS login, or null (then the person is missing from HRMS > Employees). */
export async function linkedEmployee(userId: number, db: Pick<Conn, 'query'> = pool): Promise<{ id: number; code: string } | null> {
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT e.id, e.employee_id AS code
       FROM user_id_map m JOIN hrms_users h ON h.id = m.old_user_id JOIN hrms_employees e ON e.id = h.employee_id
      WHERE m.central_user_id = ? AND m.source_table = 'hrms_users' ORDER BY m.old_user_id DESC LIMIT 1`,
    [userId],
  );
  return rows[0] ? { id: Number(rows[0].id), code: rows[0].code } : null;
}

/** Active master data for the employee fields of the New user form. */
export async function employeeFormOptions() {
  const list = async (table: string, extra = '') => {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT id, name${extra} FROM ${table} WHERE COALESCE(is_active, 1) = 1 ORDER BY name`,
    );
    return rows;
  };
  const [manpowerTypes, departments, designations, workLocations, shifts] = await Promise.all([
    list('hrms_manpower_types'),
    list('hrms_departments'),
    list('hrms_designations', ', department_id AS departmentId'),
    list('hrms_work_locations'),
    list('hrms_shifts'),
  ]);
  return { manpowerTypes, departments, designations, workLocations, shifts };
}
