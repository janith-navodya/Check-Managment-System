import React, { useState, useEffect } from 'react';
import { Clock, CheckCircle2, AlertTriangle, CalendarDays, ArrowUpRight, ArrowDownRight } from 'lucide-react';

const Dashboard = () => {
  const [cheques, setCheques] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);


  const fetchDashboardData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${sessionStorage.getItem('token')}` };
      
      const [chequesRes, auditRes] = await Promise.all([
        fetch('http://localhost:5000/api/cheques', { headers }),
        fetch('http://localhost:5000/api/audit', { headers })
      ]);
      
      const chequesData = await chequesRes.json();
      const auditData = await auditRes.json();
      
      setCheques(Array.isArray(chequesData) ? chequesData : []);
      setActivities(Array.isArray(auditData) ? auditData : []);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const currentMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  // Statistics Calculation
  const pendingCheques = cheques.filter(c => c.status === 'Pending' || c.status === 'Received');
  const pendingCount = pendingCheques.length;
  const pendingAmount = pendingCheques.reduce((sum, c) => sum + Number(c.amount), 0);

  const depositedThisMonth = cheques.filter(c => {
    if (c.status !== 'Deposited' || !c.deposit_date) return false;
    const depDate = new Date(c.deposit_date);
    return depDate >= currentMonthStart;
  });
  const depositedCount = depositedThisMonth.length;
  const depositedAmount = depositedThisMonth.reduce((sum, c) => sum + Number(c.amount), 0);

  const overdueCheques = pendingCheques.filter(c => {
    if (!c.deposit_date) return false;
    const depDate = new Date(c.deposit_date);
    return depDate < today;
  });
  const overdueCount = overdueCheques.length;
  const overdueAmount = overdueCheques.reduce((sum, c) => sum + Number(c.amount), 0);

  const dueTodayCheques = pendingCheques.filter(c => {
    if (!c.deposit_date) return false;
    const depDate = new Date(c.deposit_date);
    return depDate.getTime() === today.getTime();
  });
  const dueTodayCount = dueTodayCheques.length;
  const dueTodayAmount = dueTodayCheques.reduce((sum, c) => sum + Number(c.amount), 0);

  // Upcoming Deposits table
  const upcomingDeposits = pendingCheques.filter(c => {
    if (!c.deposit_date) return false;
    const depDate = new Date(c.deposit_date);
    return depDate >= today;
  }).sort((a, b) => new Date(a.deposit_date) - new Date(b.deposit_date)).slice(0, 5);

  const formatRelativeDate = (dateString) => {
    const d = new Date(dateString);
    d.setHours(0,0,0,0);
    const diffTime = d - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    return `In ${diffDays} Days`;
  };

  return (
    <div className="dashboard-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '32px' }}>
        <div>
          <h1>Dashboard Overview</h1>
          <p className="subtitle">Welcome back! Here's what's happening with your cheques today.</p>
        </div>
        <div style={{ display: 'flex', gap: '16px' }}>
          <button className="glass-panel" style={{ padding: '8px 16px', color: '#fff', display: 'flex', gap: '8px', alignItems: 'center', border: 'none' }}>
            <CalendarDays size={18} />
            Today: {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px' }}>Loading live data...</div>
      ) : (
        <>
          <div className="dashboard-grid">
            <div className="glass-card">
              <div className="stat-header">
                <div className="stat-icon icon-blue">
                  <Clock size={24} />
                </div>
                <div className="stat-label">Total Pending Cheques</div>
              </div>
              <div className="stat-value">{pendingCount}</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', display: 'flex', gap: '4px', alignItems: 'center' }}>
                <ArrowUpRight size={16} color="var(--accent-warning)" /> 
                <span>LKR {pendingAmount.toLocaleString()}</span>
              </div>
            </div>

            <div className="glass-card">
              <div className="stat-header">
                <div className="stat-icon icon-green">
                  <CheckCircle2 size={24} />
                </div>
                <div className="stat-label">Deposited This Month</div>
              </div>
              <div className="stat-value">{depositedCount}</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', display: 'flex', gap: '4px', alignItems: 'center' }}>
                <ArrowUpRight size={16} color="var(--accent-success)" /> 
                <span>LKR {depositedAmount.toLocaleString()}</span>
              </div>
            </div>

            <div className="glass-card">
              <div className="stat-header">
                <div className="stat-icon icon-red">
                  <AlertTriangle size={24} />
                </div>
                <div className="stat-label">Overdue Cheques</div>
              </div>
              <div className="stat-value">{overdueCount}</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', display: 'flex', gap: '4px', alignItems: 'center' }}>
                <ArrowDownRight size={16} color="var(--accent-danger)" /> 
                <span>LKR {overdueAmount.toLocaleString()}</span>
              </div>
            </div>

            <div className="glass-card">
              <div className="stat-header">
                <div className="stat-icon icon-yellow">
                  <CalendarDays size={24} />
                </div>
                <div className="stat-label">Due Today</div>
              </div>
              <div className="stat-value">{dueTodayCount}</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', display: 'flex', gap: '4px', alignItems: 'center' }}>
                <span>LKR {dueTodayAmount.toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
            <div className="glass-panel" style={{ padding: '24px' }}>
              <h2>Upcoming Deposits</h2>
              <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                    <th style={{ padding: '12px 0', fontWeight: '500' }}>Supplier Name</th>
                    <th style={{ padding: '12px 0', fontWeight: '500' }}>Cheque Number</th>
                    <th style={{ padding: '12px 0', fontWeight: '500' }}>Deposit Date</th>
                    <th style={{ padding: '12px 0', fontWeight: '500', textAlign: 'right' }}>Amount (LKR)</th>
                  </tr>
                </thead>
                <tbody>
                  {upcomingDeposits.length === 0 ? (
                    <tr><td colSpan="4" style={{ padding: '16px 0', textAlign: 'center', color: 'var(--text-secondary)' }}>No upcoming deposits scheduled.</td></tr>
                  ) : (
                    upcomingDeposits.map((cheque) => (
                      <tr key={cheque.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                        <td style={{ padding: '16px 0' }}>{cheque.supplier_name || 'Unknown'}</td>
                        <td style={{ padding: '16px 0', color: 'var(--text-secondary)' }}>#{cheque.cheque_number}</td>
                        <td style={{ padding: '16px 0' }}>
                          <span style={{ padding: '4px 8px', borderRadius: '4px', background: 'rgba(59, 130, 246, 0.1)', color: 'var(--accent-primary)', fontSize: '0.875rem' }}>
                            {formatRelativeDate(cheque.deposit_date)}
                          </span>
                        </td>
                        <td style={{ padding: '16px 0', textAlign: 'right', fontWeight: '600' }}>{Number(cheque.amount).toLocaleString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="glass-panel" style={{ padding: '24px' }}>
              <h2>Recent Activities</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '16px' }}>
                {activities.length === 0 ? (
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>No recent activity.</div>
                ) : (
                  activities.slice(0, 5).map((activity) => (
                    <div key={activity.id} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                      <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent-primary)', marginTop: '6px' }}></div>
                      <div>
                        <div style={{ color: '#fff', fontSize: '0.9rem' }}>{activity.action}</div>
                        <div style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', marginTop: '4px' }}>
                          by {activity.username} • {new Date(activity.timestamp).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;
