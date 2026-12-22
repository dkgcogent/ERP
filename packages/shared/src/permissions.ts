import type { ModuleCode, RoleName } from './modules';

/**
 * Permission catalogue: <module>.<resource>.<action>.
 * Source of truth for apps/api, apps/web and db/migrations/V20261201_005__seed_rbac.sql.
 * A unit test (apps/api/test/seedConsistency.test.ts) checks that the seed SQL contains exactly these codes.
 */
const P = {
  suite: {
    user: ['view', 'create', 'edit', 'delete'],
    role: ['view', 'edit'],
    audit: ['view'],
  },
  tms: {
    customer: ['view', 'create', 'edit', 'delete'],
    vendor: ['view', 'create', 'edit', 'delete'],
    vehicle: ['view', 'create', 'edit', 'delete'],
    driver: ['view', 'create', 'edit', 'delete'],
    project: ['view', 'create', 'edit', 'delete'],
    location: ['view', 'edit'],
    trip: ['view', 'create', 'edit', 'delete'],
    rate: ['view', 'edit'],
    billing: ['view', 'create', 'edit'],
    payment: ['view', 'create', 'edit'],
    report: ['view'],
    data: ['export', 'import'],
    notification: ['view'],
    file: ['upload'],
    employee: ['view'],
  },
  hrms: {
    dashboard: ['view'],
    masterdata: ['view', 'edit'],
    employee: ['view', 'create', 'edit', 'delete'],
    asset: ['view', 'create', 'edit', 'delete'],
    attendance: ['view', 'edit', 'approve'],
    leave: ['view', 'create', 'approve'],
    payroll: ['view', 'run', 'approve', 'export'],
    benefit: ['view', 'edit'],
    expense: ['view', 'create', 'approve'],
    recruitment: ['view', 'create', 'edit'],
    performance: ['view', 'edit', 'approve'],
    training: ['view', 'edit'],
    promotion: ['view', 'edit'],
    document: ['view', 'create'],
    communication: ['view', 'edit'],
    compliance: ['view', 'edit'],
    task: ['view', 'create', 'edit'],
    data: ['export'],
    // Self-service endpoints (my attendance, my KRA, my payslips, my profile, bell notifications).
    self: ['view', 'edit'],
  },
  finance: {
    budget: ['view', 'edit'],
    actual: ['view', 'edit'],
    invoice: ['view', 'create', 'edit'],
    report: ['run'],
    vendor_invoice: ['view', 'create'],
    // approve = Level 1 (Approved/Rejected); approve_final = Level 2 (Final Approved), Admin + CEO only.
    imprest: ['view', 'create', 'approve', 'approve_final'],
    salary: ['view', 'approve'],
    bank_sheet: ['view', 'create'],
  },
} as const satisfies Record<ModuleCode, Record<string, readonly string[]>>;

export interface PermissionDef {
  code: string;
  module: ModuleCode;
  resource: string;
  action: string;
}

export const PERMISSIONS: PermissionDef[] = Object.entries(P).flatMap(([module, resources]) =>
  Object.entries(resources).flatMap(([resource, actions]) =>
    (actions as readonly string[]).map((action) => ({
      code: `${module}.${resource}.${action}`,
      module: module as ModuleCode,
      resource,
      action,
    })),
  ),
);

export const PERMISSION_CODES = new Set(PERMISSIONS.map((p) => p.code));

/** Compile-time-ish helper: returns the code and throws in dev if it is not in the catalogue. */
export function perm(code: string): string {
  if (!PERMISSION_CODES.has(code)) throw new Error(`Unknown permission code: ${code}`);
  return code;
}

/**
 * Role grants per (role, module). Expressed as predicates so the seed SQL can mirror them with LIKE filters.
 * Super Admin is not listed: it bypasses every check in requirePermission.
 */
type Grant = (p: PermissionDef) => boolean;
const all: Grant = () => true;
const view: Grant = (p) => p.action === 'view';
const codes = (...c: string[]): Grant => (p) => c.includes(p.code);
const or = (...g: Grant[]): Grant => (p) => g.some((x) => x(p));

// Role grants follow the "Cogent - ERP Access Matrix" sheet (CRM, TMS, Accounts & Finance, HRMS).
// Supervisor / GM Ops keep VIEW on customers, vendors, projects, rates etc. because the Daily Entry dropdowns read them.
const TMS_OPS_VIEW = [
  'tms.trip.view', 'tms.vehicle.view', 'tms.driver.view', 'tms.customer.view', 'tms.project.view', 'tms.location.view',
  'tms.vendor.view', 'tms.rate.view', 'tms.employee.view', 'tms.notification.view', 'tms.report.view',
];
// Track & trace, daily entry, payment request, MIS, performance.
const TMS_SUPERVISOR = [...TMS_OPS_VIEW, 'tms.trip.create', 'tms.trip.edit', 'tms.file.upload', 'tms.payment.view', 'tms.payment.create'];

export const ROLE_GRANTS: Partial<Record<RoleName, Partial<Record<ModuleCode, Grant>>>> = {
  Admin: { suite: all, tms: all, hrms: all, finance: all },
  // CEO: every row of the sheet is Yes. User management stays with Admin.
  CEO: { tms: all, hrms: all, finance: all },
  // TMS: MIS only (no daily entry).
  Driver: { tms: codes('tms.report.view') },
  // TMS operations without master creation; Finance: raise imprest.
  Supervisor: {
    tms: codes(...TMS_SUPERVISOR),
    finance: codes('finance.imprest.view', 'finance.imprest.create'),
  },
  // TMS: Supervisor + import/export + payment sheet approval. Finance: budget, P&L, imprest, Level-1 approval, invoice master.
  'GM Ops': {
    tms: codes(...TMS_SUPERVISOR, 'tms.payment.edit', 'tms.billing.view', 'tms.data.export', 'tms.data.import'),
    finance: codes(
      'finance.budget.view', 'finance.budget.edit', 'finance.actual.view',
      'finance.imprest.view', 'finance.imprest.create', 'finance.imprest.approve', 'finance.invoice.view',
    ),
  },
  // CRM: customer + project. TMS: payment sheets. Finance: budget, P&L, payment sheets, vendor bills, invoice master, others.
  // No invoice generation, no imprest request.
  Accounts: {
    tms: codes(
      'tms.customer.view', 'tms.customer.create', 'tms.customer.edit',
      'tms.project.view', 'tms.project.create', 'tms.project.edit', 'tms.location.view',
      'tms.payment.view', 'tms.payment.create', 'tms.payment.edit', 'tms.billing.view',
    ),
    finance: codes(
      'finance.budget.view', 'finance.budget.edit', 'finance.actual.view', 'finance.actual.edit', 'finance.report.run',
      'finance.imprest.view', 'finance.salary.view', 'finance.bank_sheet.view', 'finance.bank_sheet.create',
      'finance.vendor_invoice.view', 'finance.vendor_invoice.create', 'finance.invoice.view',
    ),
  },
  // Finance: invoice generation + invoice master only.
  Billing: { finance: codes('finance.invoice.view', 'finance.invoice.create', 'finance.invoice.edit', 'finance.report.run') },
  // HRMS: everything except task upload / task update (masters stay Admin).
  HR: { hrms: (p) => !['hrms.masterdata.edit', 'hrms.task.create', 'hrms.task.edit'].includes(p.code) },
  // HRMS self-service. Own assets, policies, payslips, task status and KRA go through hrms.self.*.
  Employee: {
    hrms: codes(
      'hrms.dashboard.view', 'hrms.attendance.view', 'hrms.leave.view', 'hrms.leave.create',
      'hrms.expense.view', 'hrms.expense.create', 'hrms.task.view', 'hrms.document.view',
      'hrms.self.view', 'hrms.self.edit',
    ),
    finance: codes('finance.imprest.view', 'finance.imprest.create'),
  },
  // HRMS: approve employee requests, increment / promotion. No TMS.
  'Ops Head': {
    hrms: codes(
      'hrms.dashboard.view', 'hrms.employee.view', 'hrms.self.view', 'hrms.self.edit',
      'hrms.attendance.view', 'hrms.attendance.approve', 'hrms.leave.view', 'hrms.leave.approve',
      'hrms.expense.view', 'hrms.expense.approve', 'hrms.promotion.view', 'hrms.promotion.edit',
    ),
  },
  // Roles not in the sheet: unchanged.
  Viewer: { tms: or(view, codes('tms.data.export')), hrms: view, finance: view },
  Approver: { finance: or(view, codes('finance.imprest.approve', 'finance.salary.approve')) },
  Manager: {
    hrms: codes(
      'hrms.dashboard.view', 'hrms.attendance.view', 'hrms.leave.view', 'hrms.leave.create',
      'hrms.expense.view', 'hrms.expense.create', 'hrms.task.view', 'hrms.task.create', 'hrms.document.view',
      'hrms.leave.approve', 'hrms.attendance.approve', 'hrms.expense.approve', 'hrms.employee.view',
      'hrms.self.view', 'hrms.self.edit',
    ),
  },
  Vendor: { tms: codes('tms.trip.view', 'tms.billing.view') },
  Customer: { tms: codes('tms.trip.view', 'tms.billing.view') },
};

/** Expected (role, module, code) rows in role_permissions. Used by the seed consistency test. */
export function expectedRolePermissions(): Array<{ role: RoleName; module: ModuleCode; code: string }> {
  const out: Array<{ role: RoleName; module: ModuleCode; code: string }> = [];
  for (const [role, byModule] of Object.entries(ROLE_GRANTS) as Array<[RoleName, Partial<Record<ModuleCode, Grant>>]>) {
    for (const [module, grant] of Object.entries(byModule) as Array<[ModuleCode, Grant]>) {
      for (const p of PERMISSIONS) if (p.module === module && grant(p)) out.push({ role, module, code: p.code });
    }
  }
  return out;
}
