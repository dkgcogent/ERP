import { describe, expect, it } from 'vitest';
import type { ModuleRole } from '../src/shared';
import type { SuiteAccess } from '../src/suite/types';
import { createHrmsEmployee, newEmployeeSchema, nextEmployeeCode, splitFullName } from '../src/suite/users/employeeProvisioning';
import { assertEmployeeChoice } from '../src/suite/users/userService';

const employee = {
  gender: 'MALE' as const, dateOfBirth: '1995-05-20', joiningDate: '2026-12-01', address: 'Street 1', city: 'Delhi', state: 'Delhi',
  pincode: '110001', manpowerTypeId: 1, departmentId: 2, designationId: 3, workLocationId: 4, shiftId: 5,
};
const person = { email: 'new@x.com', fullName: 'Asha Rani Verma', mobile: '9876543210' };
const actor = (permissions: string[], superAdmin = false) => ({ superAdmin, permissions: new Set(permissions) }) as unknown as SuiteAccess;
const hrms: ModuleRole[] = [{ module: 'hrms', role: 'Employee' }];

/** Fake connection: answers by SQL text and records the INSERT. */
function fakeConn(o: { sameEmail?: string; lastCode?: string; missingTable?: string } = {}) {
  const inserts: Array<{ sql: string; params: unknown[] }> = [];
  const query = async (sql: string, params: unknown[]) => {
    if (sql.includes('INSERT INTO hrms_employees')) {
      inserts.push({ sql, params });
      return [{ insertId: 77 }];
    }
    if (sql.includes('work_email = ?')) return [o.sameEmail ? [{ employee_id: o.sameEmail }] : []];
    if (sql.includes('LIKE ?')) return [o.lastCode ? [{ employee_id: o.lastCode }] : []];
    return [o.missingTable && sql.includes(o.missingTable) ? [] : [{ id: 1 }]];
  };
  return { inserts, conn: { query } as unknown as Parameters<typeof createHrmsEmployee>[0] };
}

describe('employee code and name', () => {
  it('continues the HRMS numbering', () => {
    expect(nextEmployeeCode(2026, 'CLPL/2026/007')).toBe('CLPL/2026/008');
    expect(nextEmployeeCode(2026, 'CLPL/2026/999')).toBe('CLPL/2026/1000');
    expect(nextEmployeeCode(2027, undefined)).toBe('CLPL/2027/001');
  });
  it('splits the full name; a single name has an empty last name', () => {
    expect(splitFullName(' Asha  Rani Verma ')).toEqual({ first: 'Asha', middle: 'Rani', last: 'Verma' });
    expect(splitFullName('Asha Verma')).toEqual({ first: 'Asha', middle: null, last: 'Verma' });
    expect(splitFullName('suraj')).toEqual({ first: 'suraj', middle: null, last: '' });
  });
});

describe('newEmployeeSchema', () => {
  it('accepts the string ids the form sends and rejects bad values', () => {
    expect(newEmployeeSchema.parse({ ...employee, shiftId: '5' }).shiftId).toBe(5);
    expect(newEmployeeSchema.safeParse({ ...employee, shiftId: '' }).success).toBe(false);
    expect(newEmployeeSchema.safeParse({ ...employee, pincode: '12' }).success).toBe(false);
    expect(newEmployeeSchema.safeParse({ ...employee, joiningDate: '1990-01-01' }).success).toBe(false);
  });
});

describe('assertEmployeeChoice', () => {
  it('refuses an HRMS login without an employee, and accepts either choice', () => {
    expect(() => assertEmployeeChoice({ roles: hrms }, actor([], true))).toThrow(/needs an employee record/);
    expect(() => assertEmployeeChoice({ roles: hrms, hrmsEmployeeId: 1 }, actor([]))).not.toThrow();
    expect(() => assertEmployeeChoice({ roles: hrms, newEmployee: employee }, actor(['hrms.employee.create']))).not.toThrow();
    expect(() => assertEmployeeChoice({ roles: [{ module: 'tms', role: 'Driver' }] }, actor([]))).not.toThrow();
  });
  it('refuses both choices, no HRMS role, or a missing permission', () => {
    expect(() => assertEmployeeChoice({ roles: hrms, hrmsEmployeeId: 1, newEmployee: employee }, actor([], true))).toThrow(/not both/);
    expect(() => assertEmployeeChoice({ roles: [], newEmployee: employee }, actor([], true))).toThrow(/HRMS role/);
    expect(() => assertEmployeeChoice({ roles: hrms, newEmployee: employee }, actor(['suite.user.create']))).toThrow(/permission/);
  });
});

describe('createHrmsEmployee', () => {
  it('inserts one active employee, with a value for every placeholder', async () => {
    const { conn, inserts } = fakeConn({ lastCode: `CLPL/${new Date().getFullYear()}/007` });
    const r = await createHrmsEmployee(conn, person, employee);
    expect(r).toEqual({ id: 77, code: `CLPL/${new Date().getFullYear()}/008` });
    expect(inserts).toHaveLength(1);
    expect(inserts[0].params).toHaveLength(inserts[0].sql.split('?').length - 1);
    expect(inserts[0].params.slice(0, 4)).toEqual([r.code, 'Asha', 'Rani', 'Verma']);
  });
  it('accepts a single name', async () => {
    const { conn, inserts } = fakeConn();
    await createHrmsEmployee(conn, { ...person, fullName: 'suraj' }, employee);
    expect(inserts[0].params.slice(1, 4)).toEqual(['suraj', null, '']);
  });
  it('writes nothing when the email is used, master data is missing, or the mobile is missing', async () => {
    const used = fakeConn({ sameEmail: 'CLPL/2026/002' });
    await expect(createHrmsEmployee(used.conn, person, employee)).rejects.toThrow(/CLPL\/2026\/002 already uses this email/);
    const gone = fakeConn({ missingTable: 'hrms_shifts' });
    await expect(createHrmsEmployee(gone.conn, person, employee)).rejects.toThrow(/Shift not found/);
    const ok = fakeConn();
    await expect(createHrmsEmployee(ok.conn, { ...person, mobile: null }, employee)).rejects.toThrow(/mobile/);
    expect([...used.inserts, ...gone.inserts, ...ok.inserts]).toEqual([]);
  });
});
