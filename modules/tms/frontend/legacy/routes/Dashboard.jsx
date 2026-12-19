import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from '@tms/router';
import { motion, animate, useReducedMotion } from 'framer-motion';
import {
  LayoutDashboard, RefreshCw, Users, Building2, Truck, UserRound, ClipboardList,
  FileClock, Wallet, ArrowUpRight, Clock3, Route, Banknote, Inbox, ReceiptText, CheckCircle2,
} from 'lucide-react';
import { dashboardAPI } from '../services/api';
import './Dashboard.css';

/* ---------- presentation helpers (no data logic) ---------- */

/** Counts up to `value`; renders the final value immediately for reduced-motion users. */
const CountUp = ({ value, prefix = '', reduce }) => {
  const ref = useRef(null);
  const prev = useRef(0);
  const target = Number(value) || 0;

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    if (reduce) {
      node.textContent = prefix + target.toLocaleString();
      prev.current = target;
      return undefined;
    }
    const controls = animate(prev.current, target, {
      duration: 0.9,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => { node.textContent = prefix + Math.round(v).toLocaleString(); },
      onComplete: () => { prev.current = target; },
    });
    return () => controls.stop();
  }, [target, prefix, reduce]);

  return <span ref={ref}>{prefix}{target.toLocaleString()}</span>;
};

const Skeleton = () => (
  <div className="dbx-skel-wrap" aria-busy="true" aria-label="Loading dashboard">
    <div className="dbx-grid dbx-grid--kpi">
      {[0, 1, 2, 3].map((i) => <div key={i} className="dbx-skel dbx-skel--kpi" />)}
    </div>
    <div className="dbx-grid dbx-grid--three">
      {[0, 1, 2].map((i) => <div key={i} className="dbx-skel dbx-skel--card" />)}
    </div>
    <div className="dbx-skel dbx-skel--bar" />
    <div className="dbx-grid dbx-grid--two">
      {[0, 1].map((i) => <div key={i} className="dbx-skel dbx-skel--feed" />)}
    </div>
  </div>
);

const EmptyState = ({ icon: Icon, title, hint }) => (
  <div className="dbx-empty">
    <span className="dbx-empty-icon"><Icon size={22} strokeWidth={1.75} /></span>
    <strong>{title}</strong>
    <span>{hint}</span>
  </div>
);

const Dashboard = () => {
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const [dashboardData, setDashboardData] = useState({
    totalCustomers: 0,
    totalVendors: 0,
    totalVehicles: 0,
    totalDrivers: 0,
    todayTrips: { fixed: 0, adhoc: 0 },
    pendingInvoices: 0,
    totalPayments: 0,
    recentTransactions: [],
    recentPayments: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [todaySummary, setTodaySummary] = useState({ fixed: 0, adhoc: 0, replacement: 0 });
  const [loadingSummary, setLoadingSummary] = useState(true);

  // Navigation handlers for dashboard cards
  const handleCardClick = (cardType) => {
    switch (cardType) {
      case 'customers':
        navigate('/add-customer');
        break;
      case 'vendors':
        navigate('/add-vendor');
        break;
      case 'vehicles':
        navigate('/add-vehicle');
        break;
      case 'drivers':
        navigate('/add-driver');
        break;
      case 'transactions':
        navigate('/daily-vehicle-transaction');
        break;
      case 'billing':
        navigate('/billing');
        break;
      default:
    }
  };

  useEffect(() => {
    fetchDashboardData();

    // Set up auto-refresh every 30 seconds
    const interval = setInterval(() => {
      fetchDashboardData();
    }, 30000);

    // Cleanup interval on component unmount
    return () => clearInterval(interval);
  }, []);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    try {
      // Use the dedicated dashboard API for optimized data fetching
      const response = await dashboardAPI.getSummary();
      const data = response.data;

      setDashboardData({
        totalCustomers: data.totalCustomers || 0,
        totalVendors: data.totalVendors || 0,
        totalVehicles: data.totalVehicles || 0,
        totalDrivers: data.totalDrivers || 0,
        todayTrips: data.todayTrips || { fixed: 0, adhoc: 0, replacement: 0 },
        pendingInvoices: data.pendingInvoices || 0,
        totalPayments: data.totalPayments || 0,
        recentTransactions: data.recentTransactions || [],
        recentPayments: data.recentPayments || [],
      });

      // Also update the today summary from the same response
      setTodaySummary({
        fixed: data.todayTrips?.fixed || 0,
        adhoc: data.todayTrips?.adhoc || 0,
        replacement: data.todayTrips?.replacement || 0,
      });

    } catch (error) {
      // Set default values on error
      setDashboardData({
        totalCustomers: 0,
        totalVendors: 0,
        totalVehicles: 0,
        totalDrivers: 0,
        todayTrips: { fixed: 0, adhoc: 0, replacement: 0 },
        pendingInvoices: 0,
        totalPayments: 0,
        recentTransactions: [],
        recentPayments: [],
      });
      setTodaySummary({ fixed: 0, adhoc: 0, replacement: 0 });
    } finally {
      setIsLoading(false);
      setLoadingSummary(false); // Also set this to false
      setLastUpdated(new Date());
    }
  };

  /* ---------- presentation-only derived values ---------- */
  const initialLoad = isLoading && !lastUpdated;
  const tripTotal = todaySummary.fixed + todaySummary.adhoc + todaySummary.replacement;
  const pct = (n) => (tripTotal > 0 ? Math.round((n / tripTotal) * 100) : 0);

  const kpis = [
    { key: 'customers', label: 'Total customers', value: dashboardData.totalCustomers, icon: Users, tone: 'teal' },
    { key: 'vendors', label: 'Total vendors', value: dashboardData.totalVendors, icon: Building2, tone: 'indigo' },
    { key: 'vehicles', label: 'Total vehicles', value: dashboardData.totalVehicles, icon: Truck, tone: 'navy' },
    { key: 'drivers', label: 'Total drivers', value: dashboardData.totalDrivers, icon: UserRound, tone: 'amber' },
  ];

  const container = {
    hidden: {},
    show: { transition: { staggerChildren: reduce ? 0 : 0.07, delayChildren: reduce ? 0 : 0.05 } },
  };
  const item = {
    hidden: reduce ? { opacity: 1 } : { opacity: 0, y: 16 },
    show: { opacity: 1, y: 0, transition: { duration: reduce ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] } },
  };
  const spring = { type: 'spring', stiffness: 380, damping: 26, mass: 0.7 };
  const hover = reduce ? {} : { y: -4, transition: spring };
  const press = reduce ? {} : { scale: 0.985, transition: spring };

  return (
    <div className="dbx">
      <header className="dbx-header">
        <div className="dbx-title">
          <span className="dbx-title-icon"><LayoutDashboard size={22} strokeWidth={1.9} /></span>
          <div>
            <h1>Dashboard</h1>
            <p>Transportation Management System Overview</p>
          </div>
        </div>
        <div className="dbx-controls">
          {lastUpdated && (
            <span className="dbx-updated">
              <span className="dbx-live-dot" aria-hidden="true" />
              <Clock3 size={14} strokeWidth={2} />
              Updated {lastUpdated.toLocaleTimeString()}
            </span>
          )}
          <motion.button
            type="button"
            onClick={fetchDashboardData}
            className="dbx-refresh"
            disabled={isLoading}
            whileHover={reduce ? undefined : { y: -1 }}
            whileTap={reduce ? undefined : { scale: 0.97 }}
          >
            <RefreshCw size={15} strokeWidth={2.2} className={isLoading ? 'dbx-spin' : ''} />
            {isLoading ? 'Refreshing…' : 'Refresh Data'}
          </motion.button>
        </div>
      </header>

      {initialLoad ? (
        <Skeleton />
      ) : (
        <motion.div className="dbx-body" variants={container} initial="hidden" animate="show">
          {/* KPI cards */}
          <div className="dbx-grid dbx-grid--kpi">
            {kpis.map(({ key, label, value, icon: Icon, tone }) => (
              <motion.button
                type="button"
                key={key}
                variants={item}
                whileHover={hover}
                whileTap={press}
                className={`dbx-kpi dbx-tone--${tone}`}
                onClick={() => handleCardClick(key)}
              >
                <span className="dbx-kpi-icon"><Icon size={22} strokeWidth={1.8} /></span>
                <span className="dbx-kpi-text">
                  <span className="dbx-kpi-label">{label}</span>
                  <span className="dbx-kpi-value"><CountUp value={value} reduce={reduce} /></span>
                </span>
                <ArrowUpRight className="dbx-kpi-go" size={18} strokeWidth={2} />
              </motion.button>
            ))}
          </div>

          {/* Operations cards */}
          <div className="dbx-grid dbx-grid--three">
            <motion.section
              variants={item} whileHover={hover} whileTap={press}
              className="dbx-card dbx-card--trips" onClick={() => handleCardClick('transactions')}
            >
              <div className="dbx-card-head">
                <span className="dbx-chip dbx-chip--teal"><ClipboardList size={18} strokeWidth={1.9} /></span>
                <h3>Today's Trips</h3>
                <ArrowUpRight className="dbx-card-go" size={16} />
              </div>
              <div className="dbx-split">
                <div className="dbx-split-item dbx-split-item--fixed">
                  <strong><CountUp value={todaySummary.fixed} reduce={reduce} /></strong>
                  <span>Fixed trips</span>
                </div>
                <div className="dbx-split-item dbx-split-item--adhoc">
                  <strong><CountUp value={todaySummary.adhoc} reduce={reduce} /></strong>
                  <span>Adhoc trips</span>
                </div>
              </div>
            </motion.section>

            <motion.section
              variants={item} whileHover={hover} whileTap={press}
              className="dbx-card dbx-card--invoices" onClick={() => handleCardClick('billing')}
            >
              <div className="dbx-card-head">
                <span className="dbx-chip dbx-chip--amber"><FileClock size={18} strokeWidth={1.9} /></span>
                <h3>Pending Invoices</h3>
                <ArrowUpRight className="dbx-card-go" size={16} />
              </div>
              <div className="dbx-metric">
                <strong className="dbx-metric-val dbx-metric-val--amber"><CountUp value={dashboardData.pendingInvoices} reduce={reduce} /></strong>
                <span className="dbx-metric-sub">
                  {dashboardData.pendingInvoices === 0 ? 'All invoices settled' : 'Invoices awaiting settlement'}
                </span>
              </div>
            </motion.section>

            <motion.section
              variants={item} whileHover={hover} whileTap={press}
              className="dbx-card dbx-card--payments" onClick={() => handleCardClick('billing')}
            >
              <div className="dbx-card-head">
                <span className="dbx-chip dbx-chip--emerald"><Wallet size={18} strokeWidth={1.9} /></span>
                <h3>Total Payments</h3>
                <ArrowUpRight className="dbx-card-go" size={16} />
              </div>
              <div className="dbx-metric">
                <strong className="dbx-metric-val dbx-metric-val--emerald"><CountUp value={dashboardData.totalPayments} prefix="₹" reduce={reduce} /></strong>
                <span className="dbx-metric-sub">Total received</span>
              </div>
            </motion.section>
          </div>

          {/* Trip summary */}
          <motion.section variants={item} className="dbx-summary">
            <div className="dbx-summary-head">
              <h3>
                <Route size={18} strokeWidth={1.9} />
                Today's Trip Summary
                <span className="dbx-summary-total">{tripTotal} total</span>
              </h3>
              {loadingSummary ? (
                <span className="dbx-muted">Loading...</span>
              ) : (
                <div className="dbx-pills">
                  <span className="dbx-pill dbx-pill--fixed"><i />Fixed: {todaySummary.fixed}</span>
                  <span className="dbx-pill dbx-pill--adhoc"><i />Adhoc: {todaySummary.adhoc}</span>
                  <span className="dbx-pill dbx-pill--replacement"><i />Replacement: {todaySummary.replacement}</span>
                </div>
              )}
            </div>
            {tripTotal === 0 ? (
              <div className="dbx-meter-empty-bar">
                <div className="dbx-meter" aria-hidden="true" />
                <span>No trips recorded yet today</span>
              </div>
            ) : (
              <div className="dbx-meter" role="img" aria-label={`Fixed ${pct(todaySummary.fixed)}%, Adhoc ${pct(todaySummary.adhoc)}%, Replacement ${pct(todaySummary.replacement)}%`}>
                <motion.span className="dbx-meter-seg dbx-meter-seg--fixed" initial={{ width: 0 }} animate={{ width: `${pct(todaySummary.fixed)}%` }} transition={{ duration: reduce ? 0 : 0.8, ease: [0.22, 1, 0.36, 1] }} />
                <motion.span className="dbx-meter-seg dbx-meter-seg--adhoc" initial={{ width: 0 }} animate={{ width: `${pct(todaySummary.adhoc)}%` }} transition={{ duration: reduce ? 0 : 0.8, delay: reduce ? 0 : 0.1, ease: [0.22, 1, 0.36, 1] }} />
                <motion.span className="dbx-meter-seg dbx-meter-seg--replacement" initial={{ width: 0 }} animate={{ width: `${pct(todaySummary.replacement)}%` }} transition={{ duration: reduce ? 0 : 0.8, delay: reduce ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }} />
              </div>
            )}
          </motion.section>

          {/* Activity feeds */}
          <div className="dbx-grid dbx-grid--two">
            <motion.section variants={item} className="dbx-feed" onClick={() => handleCardClick('transactions')}>
              <div className="dbx-feed-head">
                <span className="dbx-chip dbx-chip--teal"><Truck size={18} strokeWidth={1.9} /></span>
                <h3>Recent Transactions</h3>
                <span className="dbx-feed-link">View all <ArrowUpRight size={14} /></span>
              </div>
              <div className="dbx-feed-list">
                {dashboardData.recentTransactions.length === 0 ? (
                  <EmptyState icon={Inbox} title="No recent transactions" hint="Trips you record will show up here." />
                ) : (
                  dashboardData.recentTransactions.map((transaction, index) => (
                    <motion.div
                      key={transaction.TransactionID || index}
                      className="dbx-feed-item"
                      initial={reduce ? false : { opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.35, delay: reduce ? 0 : 0.3 + index * 0.05 }}
                    >
                      <span className={`dbx-dot dbx-dot--${String(transaction.TripType || '').toLowerCase()}`}><Truck size={15} strokeWidth={2} /></span>
                      <div className="dbx-feed-info">
                        <span className="dbx-feed-title">
                          {transaction.TripType} Trip - {transaction.VehicleRegistrationNo}
                        </span>
                        <span className="dbx-feed-date">
                          {new Date(transaction.TransactionDate).toLocaleDateString()}
                        </span>
                      </div>
                      <span className="dbx-feed-amount">
                        ₹{parseFloat(transaction.FreightFix || 0).toLocaleString()}
                      </span>
                    </motion.div>
                  ))
                )}
              </div>
            </motion.section>

            <motion.section variants={item} className="dbx-feed" onClick={() => handleCardClick('billing')}>
              <div className="dbx-feed-head">
                <span className="dbx-chip dbx-chip--emerald"><Banknote size={18} strokeWidth={1.9} /></span>
                <h3>Recent Payments</h3>
                <span className="dbx-feed-link">View all <ArrowUpRight size={14} /></span>
              </div>
              <div className="dbx-feed-list">
                {dashboardData.recentPayments.length === 0 ? (
                  <EmptyState icon={ReceiptText} title="No recent payments" hint="Payments you collect will show up here." />
                ) : (
                  dashboardData.recentPayments.map((payment, index) => (
                    <motion.div
                      key={payment.PaymentID || index}
                      className="dbx-feed-item"
                      initial={reduce ? false : { opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.35, delay: reduce ? 0 : 0.3 + index * 0.05 }}
                    >
                      <span className="dbx-dot dbx-dot--paid"><CheckCircle2 size={15} strokeWidth={2} /></span>
                      <div className="dbx-feed-info">
                        <span className="dbx-feed-title">
                          {payment.PaymentMode} - {payment.InvoiceNo}
                        </span>
                        <span className="dbx-feed-date">
                          {new Date(payment.PaymentDate).toLocaleDateString()}
                        </span>
                      </div>
                      <span className="dbx-feed-amount dbx-feed-amount--in">
                        ₹{parseFloat(payment.PaymentAmount || 0).toLocaleString()}
                      </span>
                    </motion.div>
                  ))
                )}
              </div>
            </motion.section>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default Dashboard;
