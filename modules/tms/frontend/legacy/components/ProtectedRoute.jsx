import React from 'react';
import { Navigate } from '@tms/router';
import authService from '../services/authService';
import { useAuth } from '@/features/auth';

const ProtectedRoute = ({ children, requiredRole = null, permission = null }) => {
  const { me, can } = useAuth();
  const isAuthenticated = authService.isAuthenticated();
  const userRole = authService.getUserRole();

  // If not authenticated, redirect to login
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // If specific role is required, check permissions
  if (requiredRole && !authService.hasPermission(requiredRole)) {
    return (
      <div className="access-denied">
        <div className="access-denied-content">
          <h2>🚫 Access Denied</h2>
          <p>You don't have permission to access this page.</p>
          <p>Required role: <strong>{requiredRole}</strong></p>
          <p>Your role: <strong>{userRole}</strong></p>
          <button 
            onClick={() => window.history.back()}
            className="back-btn"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  // Suite permission check: pages the user cannot read show a notice instead of
  // loading data the server will refuse (which used to crash the page).
  if (permission && me && !can(permission)) {
    return (
      <div style={{ maxWidth: 560, margin: '48px auto', padding: 32, textAlign: 'center', border: '1px solid #e5e7eb', borderRadius: 12, background: '#fff' }}>
        <h2 style={{ margin: '0 0 8px', fontSize: 22 }}>No access</h2>
        <p style={{ margin: '0 0 20px', color: '#4b5563' }}>You don't have permission to open this page. Ask your administrator if you need it.</p>
        <button onClick={() => window.history.back()} style={{ padding: '8px 20px', borderRadius: 8, border: 0, background: '#1d4ed8', color: '#fff', cursor: 'pointer' }}>Go back</button>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
