// SUITE CHANGE (phase 4): generated from the old TMS App.jsx. Same Navbar, same pages, same ProtectedRoute,
// same NotificationManager, same order. No BrowserRouter (the suite owns it); paths are relative to /tms.
import React from 'react';
import { Routes, Route } from '@tms/router';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import { NotificationManager } from './components/Notification';
import Dashboard from './routes/Dashboard';
import CustomerForm from './routes/CustomerForm';
import VendorForm from './routes/VendorForm';
import VehicleForm from './routes/VehicleForm';
import DriverForm from './routes/DriverForm';
import DailyVehicleTransactionForm from './routes/DailyVehicleTransactionForm';
import FixedTransactionForm from './routes/FixedTransactionForm';
import AdhocTransactionForm from './routes/AdhocTransactionForm';
import ProjectFormRefactored from './routes/ProjectFormRefactored';
import BillingForm from './routes/BillingForm';
import ReportsForm from './routes/ReportsForm';
import NotificationSettings from './components/NotificationSettings';
import CommercialForm from './routes/CommercialForm';
// import VehicleProjectLinking from './components/VehicleProjectLinking';
import VendorCommercialForm from './routes/VendorCommercialForm';

import authService from './services/authService';
import './App.css';






/** Routes relative to /tms (generated from Tms-azure/src/App.jsx; login + register routes removed). */
function App() {
  const isAuthenticated = authService.isAuthenticated();

  return (
      <div className="app">
        {/* Show Navbar only for authenticated users */}
        {isAuthenticated && <Navbar />}

        <main className={isAuthenticated ? "main-content" : "auth-content"}>
          <Routes>

            {/* Protected Routes */}
            <Route index element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />
            <Route path="dashboard" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />
            <Route path="add-customer" element={
              <ProtectedRoute permission="tms.customer.view">
                <CustomerForm />
              </ProtectedRoute>
            } />
            <Route path="add-vendor" element={
              <ProtectedRoute permission="tms.vendor.view">
                <VendorForm />
              </ProtectedRoute>
            } />
            <Route path="add-vehicle" element={
              <ProtectedRoute permission="tms.vehicle.view">
                <VehicleForm />
              </ProtectedRoute>
            } />
            <Route path="add-driver" element={
              <ProtectedRoute permission="tms.driver.view">
                <DriverForm />
              </ProtectedRoute>
            } />
            <Route path="daily-vehicle-transaction" element={
              <ProtectedRoute permission="tms.trip.view">
                <DailyVehicleTransactionForm />
              </ProtectedRoute>
            } />
            <Route path="fixed-transactions" element={
              <ProtectedRoute permission="tms.trip.view">
                <FixedTransactionForm />
              </ProtectedRoute>
            } />
            <Route path="adhoc-transactions" element={
              <ProtectedRoute permission="tms.trip.view">
                <AdhocTransactionForm />
              </ProtectedRoute>
            } />
            <Route path="add-project" element={
              <ProtectedRoute permission="tms.project.view">
                <ProjectFormRefactored />
              </ProtectedRoute>
            } />
            <Route path="billing" element={
              <ProtectedRoute permission="tms.billing.view">
                <BillingForm />
              </ProtectedRoute>
            } />
            <Route path="reports" element={
              <ProtectedRoute requiredRole="admin">
                <ReportsForm />
              </ProtectedRoute>
            } />
            <Route path="add-commercial" element={
              <ProtectedRoute permission="tms.customer.view">
                <CommercialForm />
              </ProtectedRoute>
            } />
            <Route path="vendor-commercial" element={
              <ProtectedRoute permission="tms.vendor.view">
                <VendorCommercialForm />
              </ProtectedRoute>
            } />

            <Route path="notification-settings" element={
              <ProtectedRoute permission="tms.notification.view">
                <NotificationSettings />
              </ProtectedRoute>
            } />
            {/* Vehicle-Project Linking removed - no longer used */}
          </Routes>
        </main>

        {/* Global Notification Manager */}
        <NotificationManager />
      </div>
  );
}

export default App;

// SUITE CHANGE (phase 4): lets the module entry hand the suite session to authService.
export { setSession } from './services/authService';
