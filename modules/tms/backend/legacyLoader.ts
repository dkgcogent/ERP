/* eslint-disable @typescript-eslint/no-var-requires */
// Boundary between strict suite code and the moved TMS code (plain JavaScript, unchanged).
// Each TMS route file exports a factory `(pool) => router` (notifications: `(pool, notificationService)`,
// sasUpload: `()`), exactly as server.js used them.
import type { Router } from 'express';
import type { Pool } from 'mysql2/promise';

type Factory = (...args: unknown[]) => Router;
// Each call passes require('<literal>') so Vercel's file tracer packages the route file (a require(variable) is invisible to it).
const f = (mod: unknown): Factory => mod as Factory;

export const factories = {
  customers: f(require('./legacy/routes/customer')),
  vendors: f(require('./legacy/routes/vendor')),
  vehicles: f(require('./legacy/routes/vehicle')),
  drivers: f(require('./legacy/routes/driver')),
  projects: f(require('./legacy/routes/project')),
  dashboard: f(require('./legacy/routes/dashboard')),
  transactions: f(require('./legacy/routes/transaction')),
  fixedTransactions: f(require('./legacy/routes/fixedTransactions')),
  adhocTransactions: f(require('./legacy/routes/adhocTransactions')),
  dailyVehicleTransactions: f(require('./legacy/routes/dailyVehicleTransactions')),
  billing: f(require('./legacy/routes/billing')),
  reports: f(require('./legacy/routes/reports')),
  locations: f(require('./legacy/routes/location')),
  pincode: f(require('./legacy/routes/pincode')),
  ifsc: f(require('./legacy/routes/ifsc')),
  payments: f(require('./legacy/routes/payment')),
  notifications: f(require('./legacy/routes/notifications')),
  export: f(require('./legacy/routes/export')),
  import: f(require('./legacy/routes/import')),
  rates: f(require('./legacy/routes/rates')),
  vehicleProjectLinking: f(require('./legacy/routes/vehicleProjectLinking')),
  vehicleRelationships: f(require('./legacy/routes/vehicleRelationships')),
  sasUpload: f(require('./legacy/routes/sasUpload')),
  customerCommercials: f(require('./legacy/routes/customerCommercials')),
  vendorCommercials: f(require('./legacy/routes/vendorCommercials')),
  employees: f(require('./legacy/routes/employee')),
};

export interface NotificationServiceLike {
  checkExpiries(): Promise<unknown[]>;
}
export const NotificationService = require('./legacy/services/notificationService') as new (pool: Pool) => NotificationServiceLike;

export const uploadsManager = require('./legacy/utils/uploadsManager') as { getBaseUploadPath(): string };
