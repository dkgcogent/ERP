-- V20261222_010: role permissions per the "Cogent - ERP Access Matrix" sheet.
-- Mirrors ROLE_GRANTS in packages/shared/src/permissions.ts. Admin is not touched.
-- Run the whole file (Workbench lightning button). Then restart the API; users log out and back in.
SET SQL_SAFE_UPDATES = 0;
START TRANSACTION;

-- New permission: Level 2 (final) imprest / payment sheet approval.
INSERT IGNORE INTO permissions (code, module_code, description)
VALUES ('finance.imprest.approve_final', 'finance', 'Imprest / payment sheet approval - Level 2 (final)');

DROP TEMPORARY TABLE IF EXISTS want;
CREATE TEMPORARY TABLE want (role_name VARCHAR(50), code VARCHAR(100));

-- CEO: everything in TMS, HRMS, Finance
INSERT INTO want SELECT 'CEO', code FROM permissions WHERE module_code IN ('tms','hrms','finance');
-- Admin also gets the new Level 2 permission
INSERT INTO want VALUES ('Admin','finance.imprest.approve_final');

-- Driver: TMS MIS only
INSERT INTO want VALUES ('Driver','tms.report.view');

-- Supervisor: TMS ops (no master creation) + Finance imprest
INSERT INTO want VALUES
 ('Supervisor','tms.trip.view'),('Supervisor','tms.vehicle.view'),('Supervisor','tms.driver.view'),('Supervisor','tms.customer.view'),
 ('Supervisor','tms.project.view'),('Supervisor','tms.location.view'),('Supervisor','tms.vendor.view'),('Supervisor','tms.rate.view'),
 ('Supervisor','tms.employee.view'),('Supervisor','tms.notification.view'),('Supervisor','tms.report.view'),
 ('Supervisor','tms.trip.create'),('Supervisor','tms.trip.edit'),('Supervisor','tms.file.upload'),
 ('Supervisor','tms.payment.view'),('Supervisor','tms.payment.create'),
 ('Supervisor','finance.imprest.view'),('Supervisor','finance.imprest.create');

-- GM Ops: Supervisor TMS + payment approval, billing view, import/export; Finance budget, P&L, imprest, Level 1, invoice master
INSERT INTO want VALUES
 ('GM Ops','tms.trip.view'),('GM Ops','tms.vehicle.view'),('GM Ops','tms.driver.view'),('GM Ops','tms.customer.view'),
 ('GM Ops','tms.project.view'),('GM Ops','tms.location.view'),('GM Ops','tms.vendor.view'),('GM Ops','tms.rate.view'),
 ('GM Ops','tms.employee.view'),('GM Ops','tms.notification.view'),('GM Ops','tms.report.view'),
 ('GM Ops','tms.trip.create'),('GM Ops','tms.trip.edit'),('GM Ops','tms.file.upload'),
 ('GM Ops','tms.payment.view'),('GM Ops','tms.payment.create');
INSERT INTO want VALUES
 ('GM Ops','tms.payment.edit'),('GM Ops','tms.billing.view'),('GM Ops','tms.data.export'),('GM Ops','tms.data.import'),
 ('GM Ops','finance.budget.view'),('GM Ops','finance.budget.edit'),('GM Ops','finance.actual.view'),
 ('GM Ops','finance.imprest.view'),('GM Ops','finance.imprest.create'),('GM Ops','finance.imprest.approve'),('GM Ops','finance.invoice.view');

-- Accounts: CRM customer/project, TMS payment sheets, Finance (no invoice generation, no imprest request)
INSERT INTO want VALUES
 ('Accounts','tms.customer.view'),('Accounts','tms.customer.create'),('Accounts','tms.customer.edit'),
 ('Accounts','tms.project.view'),('Accounts','tms.project.create'),('Accounts','tms.project.edit'),('Accounts','tms.location.view'),
 ('Accounts','tms.payment.view'),('Accounts','tms.payment.create'),('Accounts','tms.payment.edit'),('Accounts','tms.billing.view'),
 ('Accounts','finance.budget.view'),('Accounts','finance.budget.edit'),('Accounts','finance.actual.view'),('Accounts','finance.actual.edit'),
 ('Accounts','finance.report.run'),('Accounts','finance.imprest.view'),('Accounts','finance.salary.view'),
 ('Accounts','finance.bank_sheet.view'),('Accounts','finance.bank_sheet.create'),
 ('Accounts','finance.vendor_invoice.view'),('Accounts','finance.vendor_invoice.create'),('Accounts','finance.invoice.view');

-- Billing: invoice generation + invoice master
INSERT INTO want VALUES ('Billing','finance.invoice.view'),('Billing','finance.invoice.create'),('Billing','finance.invoice.edit'),('Billing','finance.report.run');

-- HR: all HRMS except task upload/update and master edit
INSERT INTO want SELECT 'HR', code FROM permissions WHERE module_code = 'hrms'
  AND code NOT IN ('hrms.masterdata.edit','hrms.task.create','hrms.task.edit');

-- Employee: HRMS self-service + Finance imprest
INSERT INTO want VALUES
 ('Employee','hrms.dashboard.view'),('Employee','hrms.attendance.view'),('Employee','hrms.leave.view'),('Employee','hrms.leave.create'),
 ('Employee','hrms.expense.view'),('Employee','hrms.expense.create'),('Employee','hrms.task.view'),('Employee','hrms.document.view'),
 ('Employee','hrms.self.view'),('Employee','hrms.self.edit'),
 ('Employee','finance.imprest.view'),('Employee','finance.imprest.create');

-- Ops Head: HRMS approvals + increment/promotion, no TMS
INSERT INTO want VALUES
 ('Ops Head','hrms.dashboard.view'),('Ops Head','hrms.employee.view'),('Ops Head','hrms.self.view'),('Ops Head','hrms.self.edit'),
 ('Ops Head','hrms.attendance.view'),('Ops Head','hrms.attendance.approve'),('Ops Head','hrms.leave.view'),('Ops Head','hrms.leave.approve'),
 ('Ops Head','hrms.expense.view'),('Ops Head','hrms.expense.approve'),('Ops Head','hrms.promotion.view'),('Ops Head','hrms.promotion.edit');

-- Apply: replace the grants of the roles above (Admin only gains the new permission).
DELETE rp FROM role_permissions rp JOIN roles r ON r.id = rp.role_id
 WHERE r.name IN ('CEO','Driver','Supervisor','GM Ops','Accounts','Billing','HR','Employee','Ops Head');
INSERT IGNORE INTO role_permissions (role_id, module, permission_id)
SELECT DISTINCT r.id, p.module_code, p.id FROM want w JOIN roles r ON r.name = w.role_name JOIN permissions p ON p.code = w.code;

COMMIT;
SET SQL_SAFE_UPDATES = 1;

SELECT r.name, COUNT(*) AS permissions FROM role_permissions rp JOIN roles r ON r.id = rp.role_id GROUP BY r.name ORDER BY r.name;
