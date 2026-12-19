import React from 'react';
import { Link, useLocation } from '@tms/router';
import authService from '../services/authService';
import { useAuth } from '@/features/auth';
import './Navbar.css';
import { LayoutDashboard, Users, FolderKanban, BadgeIndianRupee, Building2, FileSignature, IdCard, Truck, ClipboardPenLine, ChartColumn, LogOut, CircleUserRound } from 'lucide-react';

const Navbar = () => {
  const location = useLocation();
  const user = authService.getUser();
  const { can, me } = useAuth();
  // Show the real suite TMS role (e.g. Driver), not the legacy admin/vendor/customer fallback.
  const tmsRole = me?.superAdmin
    ? 'Super Admin'
    : (me?.roleCodes || []).filter((c) => c.startsWith('TMS_')).map((c) => c.slice(4).toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase())).join(', ');

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      authService.logout();
    }
  };

  const navItems = [
    { path: '/', label: 'Dashboard', group: 'Overview', icon: LayoutDashboard },
    { path: '/add-customer', perm: 'tms.customer.view', label: 'Add Customer', group: 'Customers', icon: Users },
    { path: '/add-project', perm: 'tms.project.view', label: 'Add Project', icon: FolderKanban },
    { path: '/add-commercial', perm: 'tms.customer.view', label: 'Customer Commercial', icon: BadgeIndianRupee },
    { path: '/add-vendor', perm: 'tms.vendor.view', label: 'Add Vendor', group: 'Vendors', icon: Building2 },
    { path: '/vendor-commercial', perm: 'tms.vendor.view', label: 'Vendor Commercial', icon: FileSignature },

    { path: '/add-driver', perm: 'tms.driver.view', label: 'Add Driver', group: 'Fleet', icon: IdCard },
    { path: '/add-vehicle', perm: 'tms.vehicle.view', label: 'Add Vehicle', icon: Truck },
    { path: '/daily-vehicle-transaction', label: 'Daily Vehicle Entry', group: 'Operations', icon: ClipboardPenLine },
    { path: '/reports', perm: 'tms.report.view', label: 'Reports & Analysis', icon: ChartColumn },
  ];
  // Every item inherits the group of the item above it, so headings survive permission filtering.
  let currentGroup = '';
  const visibleItems = navItems
    .map((item) => ({ ...item, group: (currentGroup = item.group || currentGroup) }))
    .filter((item) => !item.perm || can(item.perm));

  return (
    <nav className="navbar">
      <ul className="navbar-nav">
        {visibleItems.map((item, i, list) => (
          <React.Fragment key={item.path}>
          {(i === 0 || list[i - 1].group !== item.group) && (
            <li className="nav-group-label" aria-hidden="true">{item.group}</li>
          )}
          <li className="nav-item">
            <Link
              to={item.path}
              className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
            >
              <span className="nav-icon"><item.icon size={18} strokeWidth={1.75} aria-hidden="true" /></span>
              <span className="nav-text">{item.label}</span>
            </Link>
          </li>
          </React.Fragment>
        ))}
      </ul>
      
      <div className="navbar-user">
        <div className="user-info">
          <p className="user-name"><CircleUserRound size={16} strokeWidth={1.75} aria-hidden="true" /> {user?.username || 'User'}</p>
          <p className="user-role">{tmsRole || user?.role || 'Role'}</p>
        </div>
        <button onClick={handleLogout} className="logout-btn">
          <LogOut size={16} strokeWidth={1.75} aria-hidden="true" /> Logout
        </button>
      </div>

      <div className="navbar-footer">
        <p>Cogent TMS</p>
      </div>
    </nav>
  );
};

export default Navbar;
