import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SuiteAccess } from '../src/suite/types';

/** Fake DB: answers by SQL text, records every write. */
const db = vi.hoisted(() => ({ linked: false, writes: [] as Array<{ sql: string; params: unknown[] }> }));
vi.mock('../src/config/db', () => {
  const user = { id: 77, email: 'suraj1@x.com', username: null, full_name: 'Suraj Verma', mobile: '9876543210', password_hash: 'h', is_active: 1 };
  const query = async (sql: string, params: unknown[] = []) => {
    if (/^\s*(INSERT|UPDATE|DELETE)/.test(sql)) {
      db.writes.push({ sql, params });
      return [{ insertId: 90 }];
    }
    if (sql.includes('JOIN hrms_users h')) return [db.linked ? [{ id: 5, code: 'CLPL/2026/005' }] : []];
    if (sql.includes('SELECT module_code')) return [[{ module_code: 'hrms', source_table: 'hrms_users', old_user_id: 28 }]];
    if (sql.includes('FROM roles WHERE')) return [[{ id: 3, name: 'Employee' }]];
    if (sql.includes('SUM(ur.user_id')) return [[{ mine: 0, total: 2 }]];
    if (sql.includes('FROM user_roles')) return [[]];
    if (sql.includes('WHERE username = ?') || sql.includes('work_email = ?') || sql.includes('LIKE ?') || sql.includes('id <> ?')) return [[]];
    if (sql.includes('FROM central_users')) return [[user]];
    return [[{ id: 1 }]];
  };
  return { pool: { query }, withTransaction: (fn: (c: unknown) => unknown) => fn({ query }) };
});
import { setUserRoles } from '../src/suite/users/userService';

const actor = { id: 1, superAdmin: true, permissions: new Set() } as unknown as SuiteAccess;
const ctx = {} as Parameters<typeof setUserRoles>[3];
const roles = [{ module: 'hrms' as const, role: 'Employee' }];
const newEmployee = {
  gender: 'MALE' as const, dateOfBirth: '1995-05-20', joiningDate: '2026-12-01', address: 'A', city: 'C', state: 'S', pincode: '110001',
  manpowerTypeId: 1, departmentId: 2, designationId: 3, workLocationId: 4, shiftId: 5,
};
const write = (text: string) => db.writes.find((w) => w.sql.includes(text));

describe('setUserRoles and the HRMS employee record', () => {
  beforeEach(() => { db.linked = false; db.writes.length = 0; });

  it('creates the employee for an existing user and links it to the login they already have', async () => {
    await setUserRoles(77, { roles, newEmployee }, actor, ctx);
    expect(write('INSERT INTO hrms_employees')).toBeTruthy();
    expect(write('INSERT INTO hrms_users')).toBeUndefined();
    expect(write('employee_id = COALESCE')?.params).toEqual(['employee', 90, 28]);
    expect(write('UPDATE central_users SET username')?.params[1]).toBe(77);
  });
  it('refuses HRMS roles while there is no employee record, before writing anything', async () => {
    await expect(setUserRoles(77, { roles }, actor, ctx)).rejects.toThrow(/needs an employee record/);
    expect(db.writes).toEqual([]);
  });
  it('still allows role changes for linked users, but not a second employee', async () => {
    db.linked = true;
    await setUserRoles(77, { roles }, actor, ctx);
    expect(write('INSERT INTO hrms_employees')).toBeUndefined();
    await expect(setUserRoles(77, { roles, newEmployee }, actor, ctx)).rejects.toThrow(/already linked/);
  });
});
