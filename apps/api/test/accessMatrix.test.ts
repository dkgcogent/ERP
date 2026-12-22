import { describe, expect, it } from 'vitest';
import { expectedRolePermissions } from '../src/shared';

// Spot checks against the "Cogent - ERP Access Matrix" sheet.
const has = (role: string, code: string) => expectedRolePermissions().some((r) => r.role === role && r.code === code);

describe('role grants follow the ERP access matrix', () => {
  it('CEO has everything, including Level 2 approval', () => {
    for (const c of ['tms.customer.create', 'hrms.payroll.run', 'finance.invoice.create', 'finance.imprest.approve_final']) expect(has('CEO', c), c).toBe(true);
  });
  it('only Admin and CEO approve at Level 2; GM Ops approves Level 1', () => {
    expect(has('GM Ops', 'finance.imprest.approve')).toBe(true);
    for (const r of ['GM Ops', 'Accounts', 'Supervisor', 'Employee', 'Billing']) expect(has(r, 'finance.imprest.approve_final'), r).toBe(false);
    expect(has('Admin', 'finance.imprest.approve_final')).toBe(true);
  });
  it('master creation is Admin / CEO (plus Accounts for customer & project)', () => {
    for (const r of ['Supervisor', 'GM Ops', 'Driver']) for (const c of ['tms.customer.create', 'tms.vehicle.create', 'tms.vendor.create']) expect(has(r, c), `${r} ${c}`).toBe(false);
    expect(has('Accounts', 'tms.customer.create')).toBe(true);
    expect(has('Accounts', 'tms.project.create')).toBe(true);
    expect(has('Accounts', 'tms.vehicle.create')).toBe(false);
  });
  it('Driver: MIS only, no daily entry', () => {
    expect(has('Driver', 'tms.report.view')).toBe(true);
    expect(has('Driver', 'tms.trip.create')).toBe(false);
  });
  it('Supervisor / GM Ops do daily entry; only GM Ops imports', () => {
    expect(has('Supervisor', 'tms.trip.create')).toBe(true);
    expect(has('GM Ops', 'tms.data.import')).toBe(true);
    expect(has('Supervisor', 'tms.data.import')).toBe(false);
  });
  it('Accounts: no invoice generation, no imprest request', () => {
    expect(has('Accounts', 'finance.invoice.create')).toBe(false);
    expect(has('Accounts', 'finance.imprest.create')).toBe(false);
    expect(has('Accounts', 'finance.vendor_invoice.create')).toBe(true);
  });
  it('HR has no task upload/update; Employee cannot upload tasks; Ops Head approves requests only', () => {
    expect(has('HR', 'hrms.task.create')).toBe(false);
    expect(has('HR', 'hrms.payroll.run')).toBe(true);
    expect(has('Employee', 'hrms.task.create')).toBe(false);
    expect(has('Employee', 'finance.imprest.create')).toBe(true);
    expect(has('Ops Head', 'hrms.leave.approve')).toBe(true);
    expect(has('Ops Head', 'tms.trip.view')).toBe(false);
  });
});
