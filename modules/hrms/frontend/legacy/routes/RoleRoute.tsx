// @ts-nocheck
import React from 'react';
import { Navigate } from '@hrms/router';
import { useAuth } from '../contexts/AuthContext';

const RoleRoute: React.FC<{ roles: string[]; children: React.ReactNode }> = ({ roles, children }) => {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (!user || !roles.includes(user.role)) {
    // Employees have no access to the HR dashboard; send them to their own home page.
    return <Navigate to={user?.role === "employee" ? "/tasks/my" : "/dashboard"} replace />;
  }
  return <>{children}</>;
};

export default RoleRoute;


