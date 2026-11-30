/* eslint-disable @typescript-eslint/no-var-requires */
// Boundary between strict suite code and the moved HRMS code.
// HRMS was written with "strict": false. Loading it with require() keeps the suite's strict type-check from
// following into it; the HRMS code is type-checked on its own by tsconfig.hrms.json (its original settings).
// Runtime and Vercel bundling are unaffected (static string requires are traced normally).
import type { RequestHandler, Router } from 'express';

// Each call passes require('<literal>') so Vercel's file tracer packages (and compiles) the route file.
const r = (mod: any): Router => {
  return (mod.default ?? mod) as Router;
};

export const routes = {
  adminAttendance: r(require('./legacy/routes/adminAttendanceRoutes')),
  appointmentLetter: r(require('./legacy/routes/appointmentLetterRoutes')),
  asset: r(require('./legacy/routes/assetRoutes')),
  attendance: r(require('./legacy/routes/attendanceRoutes')),
  auth: r(require('./legacy/routes/authRoutes')),
  award: r(require('./legacy/routes/awardRoutes')),
  benefits: r(require('./legacy/routes/benefitsRoutes')),
  card: r(require('./legacy/routes/cardRoutes')),
  communication: r(require('./legacy/routes/communicationRoutes')),
  compliance: r(require('./legacy/routes/complianceRoutes')),
  csvExport: r(require('./legacy/routes/csvExportRoutes')),
  dashboard: r(require('./legacy/routes/dashboardRoutes')),
  document: r(require('./legacy/routes/documentRoutes')),
  employee: r(require('./legacy/routes/employeeRoutes')),
  expense: r(require('./legacy/routes/expenseRoutes')),
  kra: r(require('./legacy/routes/kraRoutes')),
  leave: r(require('./legacy/routes/leaveRoutes')),
  masterData: r(require('./legacy/routes/masterData')),
  offerLetter: r(require('./legacy/routes/offerLetterRoutes')),
  payroll: r(require('./legacy/routes/payrollRoutes')),
  pdf: r(require('./legacy/routes/pdfRoutes')),
  performance: r(require('./legacy/routes/performanceRoutes')),
  policy: r(require('./legacy/routes/policyRoutes')),
  promotion: r(require('./legacy/routes/promotionRoutes')),
  recruitment: r(require('./legacy/routes/recruitmentRoutes')),
  task: r(require('./legacy/routes/taskRoutes')),
  training: r(require('./legacy/routes/trainingRoutes')),
};

const uploadConfig = require('./legacy/config/uploadConfig') as { UPLOAD_BASE_DIR: string; ASSETS_DIR: string };
export const UPLOAD_BASE_DIR = uploadConfig.UPLOAD_BASE_DIR;
export const ASSETS_DIR = uploadConfig.ASSETS_DIR;

export const getBlobBuffer = (require('./legacy/services/azureBlobService') as { getBlobBuffer: (name: string) => Promise<Buffer> })
  .getBlobBuffer;

export type { RequestHandler };
