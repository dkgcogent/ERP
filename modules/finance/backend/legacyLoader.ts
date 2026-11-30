/* eslint-disable @typescript-eslint/no-var-requires */
// Boundary between strict suite code and the moved Finance code (same idea as modules/hrms/legacyLoader.ts).
// Finance is type-checked on its own by tsconfig.finance.json (its original compiler settings).
import type { Router } from 'express';

// Each call passes require('<literal>') so Vercel's file tracer packages (and compiles) the route file.
const r = (mod: any, name = 'default'): Router => {
  return (mod[name] ?? mod.default ?? mod) as Router;
};

export const routes = {
  budget: r(require('./legacy/features/budgeting/routes/budgetRoutes')),
  actuals: r(require('./legacy/features/actuals/routes/actualRoutes')),
  invoicing: r(require('./legacy/features/invoicing/routes/invoiceRoutes'), 'invoiceRoutes'),
  vendors: r(require('./legacy/features/vendor-invoicing/routes/vendorRoutes')),
  imprests: r(require('./legacy/features/payables/routes/imprestRoutes')),
  salaries: r(require('./legacy/features/payables/routes/salaryRoutes')),
};
