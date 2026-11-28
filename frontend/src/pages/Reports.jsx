import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3, TrendingUp, Calendar as CalendarIcon, AlertCircle, Users, Search, RefreshCw, Printer } from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement
} from 'chart.js';
import { Bar, Pie, Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement
);


const Reports = () => {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' or 'supplier'

  // Supplier-specific analysis state
  const [suppliers, setSuppliers] = useState([]);
  const [selectedSupplierId, setSelectedSupplierId] = useState('all');
  const [supplierData, setSupplierData] = useState(null);
  const [supplierLoading, setSupplierLoading] = useState(false);
  const [supplierSearchQuery, setSupplierSearchQuery] = useState('');

  const fetchDashboardData = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/reports/dashboard', {
        headers: { 'Authorization': `Bearer ${sessionStorage.getItem('token')}` }
      });
      const result = await response.json();
      setData(result);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSuppliers = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/suppliers', {
        headers: { 'Authorization': `Bearer ${sessionStorage.getItem('token')}` }
      });
      if (response.ok) {
        const result = await response.json();
        setSuppliers(result);
      }
    } catch (error) {
      console.error('Error fetching suppliers list:', error);
    }
  };

  const fetchSupplierAnalysis = async (supplierId) => {
    setSupplierLoading(true);
    try {
      const response = await fetch(`http://localhost:5000/api/reports/supplier-analysis?supplier_id=${supplierId}`, {
        headers: { 'Authorization': `Bearer ${sessionStorage.getItem('token')}` }
      });
      if (response.ok) {
        const result = await response.json();
        setSupplierData(result);
      }
    } catch (error) {
      console.error('Error fetching supplier analysis:', error);
    } finally {
      setSupplierLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    fetchSuppliers();
    fetchSupplierAnalysis('all');
  }, []);

  // Fetch analysis data whenever selectedSupplierId changes
  useEffect(() => {
    fetchSupplierAnalysis(selectedSupplierId);
  }, [selectedSupplierId]);

  if (loading) {
    return <div className="dashboard-container" style={{ textAlign: 'center', paddingTop: '50px' }}>Loading reports...</div>;
  }

  if (!data || !data.byStatus) {
    return <div className="dashboard-container">Error loading reports. Please check your connection or login again.</div>;
  }

  // Chart options
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top', labels: { color: '#fff' } },
      title: { display: false }
    },
    scales: {
      y: { ticks: { color: '#aaa' }, grid: { color: 'rgba(255,255,255,0.1)' } },
      x: { ticks: { color: '#aaa' }, grid: { color: 'rgba(255,255,255,0.1)' } }
    }
  };

  const pieOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'right', labels: { color: '#fff' } }
    }
  };

  // Status Chart Data (System Overview)
  const statusData = {
    labels: data.byStatus.map(item => item.status),
    datasets: [
      {
        label: 'Total Amount (LKR)',
        data: data.byStatus.map(item => item.total_amount),
        backgroundColor: 'rgba(59, 130, 246, 0.6)',
        borderColor: 'rgba(59, 130, 246, 1)',
        borderWidth: 1,
      }
    ],
  };

  // Top Suppliers Pie Data (System Overview)
  const topSuppliersData = {
    labels: data.topSuppliers.map(item => item.supplier_name),
    datasets: [
      {
        label: 'Amount (LKR)',
        data: data.topSuppliers.map(item => item.total_amount),
        backgroundColor: [
          'rgba(59, 130, 246, 0.6)',
          'rgba(16, 185, 129, 0.6)',
          'rgba(245, 158, 11, 0.6)',
          'rgba(239, 68, 68, 0.6)',
          'rgba(139, 92, 246, 0.6)'
        ],
        borderColor: 'rgba(0,0,0,0.2)',
        borderWidth: 1,
      }
    ],
  };

  // Monthly Line Data (System Overview)
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthlyData = {
    labels: data.monthly.map(item => monthNames[item.month - 1] || item.month),
    datasets: [
      {
        label: 'Received Amount (LKR)',
        data: data.monthly.map(item => item.total_amount),
        borderColor: 'rgba(16, 185, 129, 1)',
        backgroundColor: 'rgba(16, 185, 129, 0.2)',
        fill: true,
        tension: 0.4
      }
    ],
  };

  // Status mappings and colors for Supplier view
  const statusesList = ['Pending', 'Received', 'Deposited', 'Transferred', 'Returned'];
  const statusColors = {
    Pending: { border: 'rgba(245, 158, 11, 1)', bg: 'rgba(245, 158, 11, 0.1)', text: 'var(--accent-warning)', borderRaw: 'rgba(245,158,11,0.25)' },
    Received: { border: 'rgba(59, 130, 246, 1)', bg: 'rgba(59, 130, 246, 0.1)', text: 'var(--accent-primary)', borderRaw: 'rgba(59,130,246,0.25)' },
    Deposited: { border: 'rgba(16, 185, 129, 1)', bg: 'rgba(16, 185, 129, 0.1)', text: 'var(--accent-success)', borderRaw: 'rgba(16,185,129,0.25)' },
    Transferred: { border: 'rgba(139, 92, 246, 1)', bg: 'rgba(139, 92, 246, 0.1)', text: '#8b5cf6', borderRaw: 'rgba(139,92,246,0.25)' },
    Returned: { border: 'rgba(239, 68, 68, 1)', bg: 'rgba(239, 68, 68, 0.1)', text: 'var(--accent-danger)', borderRaw: 'rgba(239,68,68,0.25)' }
  };

  // Helper function to extract stats for a supplier status
  const getSupplierStatusStats = (statusName) => {
    if (!supplierData || !supplierData.byStatus) return { count: 0, amount: 0 };
    const match = supplierData.byStatus.find(s => s.status.toLowerCase() === statusName.toLowerCase());
    return {
      count: match ? match.count : 0,
      amount: match ? match.total_amount : 0
    };
  };

  // Single Supplier - status distributions chart
  let supplierStatusChartData = null;
  if (supplierData && supplierData.mode === 'single') {
    supplierStatusChartData = {
      labels: statusesList,
      datasets: [
        {
          label: 'Amount (LKR)',
          data: statusesList.map(st => getSupplierStatusStats(st).amount),
          backgroundColor: [
            'rgba(245, 158, 11, 0.6)',
            'rgba(59, 130, 246, 0.6)',
            'rgba(16, 185, 129, 0.6)',
            'rgba(139, 92, 246, 0.6)',
            'rgba(239, 68, 68, 0.6)'
          ],
          borderColor: 'rgba(0,0,0,0.2)',
          borderWidth: 1
        }
      ]
    };
  }

  // Single Supplier - monthly flow chart
  let supplierMonthlyFlowData = null;
  if (supplierData && supplierData.mode === 'single') {
    supplierMonthlyFlowData = {
      labels: supplierData.monthly.map(item => monthNames[item.month - 1] || item.month),
      datasets: [
        {
          label: 'Cheque Amount (LKR)',
          data: supplierData.monthly.map(item => item.total_amount),
          borderColor: 'rgba(59, 130, 246, 1)',
          backgroundColor: 'rgba(59, 130, 246, 0.12)',
          fill: true,
          tension: 0.4
        }
      ]
    };
  }

  // All Suppliers - overall comparison chart
  let allSuppliersChartData = null;
  if (supplierData && supplierData.mode === 'all') {
    allSuppliersChartData = {
      labels: supplierData.suppliersOverview.slice(0, 10).map(s => s.supplier_name),
      datasets: [
        {
          label: 'Total Cheque Amount (LKR)',
          data: supplierData.suppliersOverview.slice(0, 10).map(s => s.total_amount),
          backgroundColor: 'rgba(59, 130, 246, 0.6)',
          borderColor: 'rgba(59, 130, 246, 1)',
          borderWidth: 1
        }
      ]
    };
  }

  // Filter single supplier's recent cheques
  const filteredRecentCheques = supplierData && supplierData.mode === 'single'
    ? supplierData.recentCheques.filter(c => 
        c.cheque_number.toLowerCase().includes(supplierSearchQuery.toLowerCase()) ||
        (c.bank_name && c.bank_name.toLowerCase().includes(supplierSearchQuery.toLowerCase()))
      )
    : [];

  return (
    <div className="dashboard-container">
      {/* ── Page Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '24px' }}>
        <div>
          <h1>Financial Reports & Analysis</h1>
          <p className="subtitle">Comprehensive overview of cheque flows, supplier metrics, and monthly analytics.</p>
        </div>
        <div style={{ display: 'flex', gap: '16px' }}>
          <button
            onClick={() => navigate('/print-reports')}
            className="glass-panel"
            style={{ 
              padding: '9px 18px', 
              color: '#fff', 
              display: 'flex', 
              gap: '8px', 
              alignItems: 'center', 
              background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)', 
              border: 'none', 
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: '600'
            }}
          >
            <Printer size={18} />
            Print Cheques Report
          </button>
        </div>
      </div>

      {/* ── Glass Pill Navigation Tabs ── */}
      <div style={{ 
        display: 'inline-flex', 
        padding: '4px', 
        background: 'rgba(255, 255, 255, 0.05)', 
        borderRadius: '10px', 
        marginBottom: '28px', 
        border: '1px solid var(--border-color)',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '4px'
      }}>
        <button 
          onClick={() => setActiveTab('overview')} 
          style={{
            padding: '8px 20px',
            borderRadius: '8px',
            background: activeTab === 'overview' ? 'var(--accent-primary)' : 'transparent',
            color: '#fff',
            fontWeight: '600',
            transition: 'all 0.2s',
            fontSize: '0.9rem'
          }}
        >
          System Overview
        </button>
        <button 
          onClick={() => setActiveTab('supplier')} 
          style={{
            padding: '8px 20px',
            borderRadius: '8px',
            background: activeTab === 'supplier' ? 'var(--accent-primary)' : 'transparent',
            color: '#fff',
            fontWeight: '600',
            transition: 'all 0.2s',
            fontSize: '0.9rem'
          }}
        >
          Supplier Analysis
        </button>
        <button 
          onClick={() => navigate('/print-reports')} 
          style={{
            padding: '8px 20px',
            borderRadius: '8px',
            background: 'transparent',
            color: '#60a5fa',
            fontWeight: '600',
            transition: 'all 0.2s',
            fontSize: '0.9rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <Printer size={16} />
          Print Future & Deposited Cheques &rarr;
        </button>
      </div>

      {/* ────────────────────────────────────────────────────────
          TAB 1: SYSTEM OVERVIEW (ORIGINAL REPORTS)
          ──────────────────────────────────────────────────────── */}
      {activeTab === 'overview' && (
        <>
          {/* ── Summary Cards ── */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '20px',
            marginBottom: '32px'
          }}>
            {/* Card 1 – Total Volume */}
            <div className="glass-card" style={{ background: 'linear-gradient(135deg, rgba(59,130,246,0.12) 0%, rgba(59,130,246,0.05) 100%)', border: '1px solid rgba(59,130,246,0.25)' }}>
              <div className="stat-header">
                <div className="stat-icon" style={{ color: '#3b82f6', background: 'rgba(59,130,246,0.12)' }}>
                  <BarChart3 size={22} />
                </div>
                <div className="stat-label">TOTAL VOLUME</div>
              </div>
              <div className="stat-value">LKR {Number(data.summary.total_amount).toLocaleString()}</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', marginTop: '6px' }}>
                {data.summary.total_cheques} Total Cheques Processed
              </div>
            </div>

            {/* Card 2 – Upcoming */}
            <div className="glass-card">
              <div className="stat-header">
                <div className="stat-icon icon-yellow">
                  <CalendarIcon size={22} />
                </div>
                <div className="stat-label">UPCOMING (7 DAYS)</div>
              </div>
              <div className="stat-value">LKR {Number(data.upcoming.upcoming_amount || 0).toLocaleString()}</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', marginTop: '12px' }}>
                {data.upcoming.upcoming_count} cheques pending
              </div>
            </div>

            {/* Card 3 – Overdue */}
            <div className="glass-card">
              <div className="stat-header">
                <div className="stat-icon" style={{ background: 'rgba(239,68,68,0.12)', color: 'var(--accent-danger)' }}>
                  <AlertCircle size={22} />
                </div>
                <div className="stat-label">OVERDUE</div>
              </div>
              <div className="stat-value">LKR {Number(data.overdue.overdue_amount || 0).toLocaleString()}</div>
              <div style={{ color: 'var(--accent-danger)', fontSize: '0.82rem', marginTop: '12px' }}>
                {data.overdue.overdue_count} cheques overdue
              </div>
            </div>

            {/* Card 4 – Deposited Value */}
            <div className="glass-card">
              <div className="stat-header">
                <div className="stat-icon icon-green">
                  <TrendingUp size={22} />
                </div>
                <div className="stat-label">DEPOSITED VALUE</div>
              </div>
              <div className="stat-value">
                LKR {Number((data.byStatus.find(s => s.status === 'Deposited')?.total_amount) || 0).toLocaleString()}
              </div>
              <div style={{ color: 'var(--accent-success)', fontSize: '0.82rem', marginTop: '12px' }}>
                {data.byStatus.find(s => s.status === 'Deposited')?.count || 0} cheques cleared
              </div>
            </div>

            {/* Card 5 – Pending Checks Value */}
            <div className="glass-card" style={{ background: 'linear-gradient(135deg, rgba(245,158,11,0.10) 0%, rgba(245,158,11,0.04) 100%)', border: '1px solid rgba(245,158,11,0.22)' }}>
              <div className="stat-header">
                <div className="stat-icon icon-yellow">
                  <AlertCircle size={22} />
                </div>
                <div className="stat-label">PENDING VALUE</div>
              </div>
              <div className="stat-value">
                LKR {Number((data.byStatus.find(s => s.status === 'Pending')?.total_amount) || 0).toLocaleString()}
              </div>
              <div style={{ color: 'var(--accent-warning)', fontSize: '0.82rem', marginTop: '12px' }}>
                {data.byStatus.find(s => s.status === 'Pending')?.count || 0} checks pending
              </div>
            </div>
          </div>

          {/* ── System Insights ── */}
          <div className="glass-panel" style={{ padding: '24px', marginBottom: '24px' }}>
            <h3 style={{ marginTop: 0, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <TrendingUp size={20} color="var(--accent-primary)" />
              System Insights & Analysis
            </h3>
            <div style={{ color: 'var(--text-secondary)', lineHeight: '1.6', fontSize: '0.95rem' }}>
              <ul style={{ paddingLeft: '20px', margin: 0 }}>
                <li style={{ marginBottom: '8px' }}><strong>Liquidity Risk:</strong> You have <strong>LKR {Number(data.overdue.overdue_amount).toLocaleString()}</strong> tied up in overdue cheques. Follow up with suppliers immediately.</li>
                <li style={{ marginBottom: '8px' }}><strong>Upcoming Cashflow:</strong> Expecting <strong>LKR {Number(data.upcoming.upcoming_amount).toLocaleString()}</strong> in the next 7 days, allowing for better budget allocation.</li>
                <li><strong>Supplier Concentration:</strong> Your top supplier accounts for a significant portion of your total processed volume. Monitor this dependency.</li>
              </ul>
            </div>
          </div>

          {/* ── Charts Grid ── */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
            <div className="glass-panel" style={{ padding: '24px' }}>
              <h3 style={{ marginTop: 0, marginBottom: '24px' }}>Monthly Received Amounts (This Year)</h3>
              <div style={{ height: '300px' }}>
                <Line data={monthlyData} options={chartOptions} />
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '24px' }}>
              <h3 style={{ marginTop: 0, marginBottom: '24px' }}>Top 5 Suppliers by Amount</h3>
              <div style={{ height: '300px', display: 'flex', justifyContent: 'center' }}>
                {data.topSuppliers.length > 0 ? (
                  <Pie data={topSuppliersData} options={pieOptions} />
                ) : (
                  <p style={{ color: 'var(--text-secondary)' }}>No supplier data available.</p>
                )}
              </div>
            </div>
          </div>

          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ marginTop: 0, marginBottom: '24px' }}>Cheque Values by Status</h3>
            <div style={{ height: '300px' }}>
              <Bar data={statusData} options={chartOptions} />
            </div>
          </div>
        </>
      )}

      {/* ────────────────────────────────────────────────────────
          TAB 2: SUPPLIER WISE ANALYSIS
          ──────────────────────────────────────────────────────── */}
      {activeTab === 'supplier' && (
        <div>
          {/* ── Filtering and Selector ── */}
          <div className="glass-panel" style={{ padding: '20px', marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Users size={22} color="var(--accent-primary)" />
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Supplier Analytics & Breakdown</h3>
                <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.8rem' }}>Check amounts and statuses per supplier.</p>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <label style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: '500' }}>Select Supplier:</label>
              <select
                value={selectedSupplierId}
                onChange={(e) => setSelectedSupplierId(e.target.value)}
                style={{
                  padding: '8px 16px',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '8px',
                  color: '#fff',
                  outline: 'none',
                  minWidth: '220px',
                  cursor: 'pointer'
                }}
              >
                <option value="all" style={{ color: '#000' }}>All Suppliers (Overview)</option>
                {suppliers.map(s => (
                  <option key={s.id} value={s.id} style={{ color: '#000' }}>{s.supplier_name}</option>
                ))}
              </select>
            </div>
          </div>

          {supplierLoading ? (
            <div style={{ textAlign: 'center', padding: '50px 0', color: 'var(--text-secondary)' }}>
              <RefreshCw className="animate-spin" size={24} style={{ display: 'inline-block', marginRight: '8px' }} />
              Loading supplier analysis data...
            </div>
          ) : supplierData ? (
            <>
              {/* ────────────────────────────────────────────────────────
                  MODE A: SINGLE SUPPLIER ANALYSIS
                  ──────────────────────────────────────────────────────── */}
              {supplierData.mode === 'single' && (
                <>
                  {/* Supplier Info Profile */}
                  {supplierData.supplier && (
                    <div className="glass-panel" style={{ padding: '20px', marginBottom: '24px', background: 'rgba(59,130,246,0.06)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--accent-primary)', fontWeight: '600', letterSpacing: '0.05em' }}>Supplier Profile</span>
                          <h2 style={{ margin: '4px 0', fontSize: '1.5rem', fontWeight: '700' }}>{supplierData.supplier.supplier_name}</h2>
                          <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.9rem' }}>
                            <strong>Phone:</strong> {supplierData.supplier.contact_number || 'N/A'} &nbsp;|&nbsp; <strong>Address:</strong> {supplierData.supplier.address || 'N/A'}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Summary Cards Row */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: '20px',
                    marginBottom: '24px'
                  }}>
                    {/* Total Active Card */}
                    <div className="glass-card" style={{ display: 'block', minHeight: 'auto', padding: '20px', border: '1px solid rgba(255,255,255,0.1)' }}>
                      <div className="stat-label">TOTAL VOLUME</div>
                      <div className="stat-value" style={{ fontSize: '1.6rem' }}>LKR {Number(supplierData.summary.total_amount).toLocaleString()}</div>
                      <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: '6px' }}>
                        {supplierData.summary.total_cheques} cheques total
                      </div>
                    </div>

                    {/* Loop status stats */}
                    {statusesList.map(st => {
                      const stats = getSupplierStatusStats(st);
                      const conf = statusColors[st] || { border: 'rgba(255,255,255,0.2)', bg: 'rgba(255,255,255,0.05)', text: '#fff', borderRaw: 'rgba(255,255,255,0.05)' };
                      return (
                        <div key={st} className="glass-card" style={{ display: 'block', minHeight: 'auto', padding: '20px', background: conf.bg, border: `1px solid ${conf.borderRaw}` }}>
                          <div className="stat-label" style={{ color: conf.text }}>{st}</div>
                          <div className="stat-value" style={{ fontSize: '1.6rem', background: 'none', WebkitTextFillColor: 'initial', color: '#fff' }}>LKR {Number(stats.amount).toLocaleString()}</div>
                          <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: '6px' }}>
                            {stats.count} cheques
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Graphs Panel */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
                    <div className="glass-panel" style={{ padding: '24px' }}>
                      <h3 style={{ marginTop: 0, marginBottom: '24px' }}>Status Distribution</h3>
                      <div style={{ height: '280px', display: 'flex', justifyContent: 'center' }}>
                        <Pie data={supplierStatusChartData} options={pieOptions} />
                      </div>
                    </div>
                    <div className="glass-panel" style={{ padding: '24px' }}>
                      <h3 style={{ marginTop: 0, marginBottom: '24px' }}>Monthly Received Volume</h3>
                      <div style={{ height: '280px' }}>
                        <Line data={supplierMonthlyFlowData} options={chartOptions} />
                      </div>
                    </div>
                  </div>

                  {/* Table of Cheques */}
                  <div className="glass-panel" style={{ padding: '24px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                      <h3 style={{ margin: 0 }}>Cheques Ledger</h3>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', background: 'rgba(255,255,255,0.05)', padding: '6px 12px', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                        <Search size={16} color="var(--text-secondary)" />
                        <input 
                          type="text" 
                          placeholder="Search number or bank..." 
                          value={supplierSearchQuery}
                          onChange={(e) => setSupplierSearchQuery(e.target.value)}
                          style={{ background: 'transparent', border: 'none', color: '#fff', outline: 'none', fontSize: '0.85rem', width: '160px' }}
                        />
                      </div>
                    </div>

                    <div style={{ overflowX: 'auto' }}>
                      {filteredRecentCheques.length > 0 ? (
                        <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
                          <thead>
                            <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                              <th style={{ padding: '12px 6px' }}>Cheque Number</th>
                              <th style={{ padding: '12px 6px' }}>Bank Name</th>
                              <th style={{ padding: '12px 6px' }}>Received Date</th>
                              <th style={{ padding: '12px 6px' }}>Deposit Date</th>
                              <th style={{ padding: '12px 6px' }}>Status</th>
                              <th style={{ padding: '12px 6px' }}>Location</th>
                              <th style={{ padding: '12px 6px', textAlign: 'right' }}>Amount (LKR)</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredRecentCheques.map(c => {
                              const conf = statusColors[c.status] || { text: '#fff', bg: 'transparent' };
                              return (
                                <tr key={c.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.95rem' }}>
                                  <td style={{ padding: '12px 6px', fontWeight: '600' }}>{c.cheque_number}</td>
                                  <td style={{ padding: '12px 6px' }}>{c.bank_name || 'N/A'}</td>
                                  <td style={{ padding: '12px 6px' }}>{c.received_date || 'N/A'}</td>
                                  <td style={{ padding: '12px 6px' }}>{c.deposit_date || 'N/A'}</td>
                                  <td style={{ padding: '12px 6px' }}>
                                    <span style={{ 
                                      padding: '2px 8px', 
                                      borderRadius: '4px', 
                                      fontSize: '0.75rem', 
                                      fontWeight: '600', 
                                      background: conf.bg, 
                                      color: conf.text 
                                    }}>
                                      {c.status}
                                    </span>
                                  </td>
                                  <td style={{ padding: '12px 6px' }}>{c.location || 'N/A'}</td>
                                  <td style={{ padding: '12px 6px', textAlign: 'right', fontWeight: '700' }}>LKR {c.amount.toLocaleString()}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      ) : (
                        <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)' }}>
                          No cheques found matching the search criteria.
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* ────────────────────────────────────────────────────────
                  MODE B: ALL SUPPLIERS MATRIX OVERVIEW
                  ──────────────────────────────────────────────────────── */}
              {supplierData.mode === 'all' && (
                <>
                  {/* Summary Cards */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: '20px',
                    marginBottom: '24px'
                  }}>
                    <div className="glass-card" style={{ display: 'block', minHeight: 'auto', padding: '20px' }}>
                      <div className="stat-label">TOTAL ACTIVE SUPPLIERS</div>
                      <div className="stat-value">{supplierData.suppliersOverview.length}</div>
                      <div style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', marginTop: '6px' }}>
                        Registered in system
                      </div>
                    </div>

                    <div className="glass-card" style={{ display: 'block', minHeight: 'auto', padding: '20px' }}>
                      <div className="stat-label">TOTAL CHEQUE COUNT</div>
                      <div className="stat-value">
                        {supplierData.suppliersOverview.reduce((sum, s) => sum + s.total_cheques, 0)}
                      </div>
                      <div style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', marginTop: '6px' }}>
                        Across all suppliers
                      </div>
                    </div>

                    <div className="glass-card" style={{ display: 'block', minHeight: 'auto', padding: '20px', background: 'linear-gradient(135deg, rgba(59,130,246,0.1) 0%, transparent 100%)' }}>
                      <div className="stat-label">AGGREGATE VOLUME</div>
                      <div className="stat-value">
                        LKR {Number(supplierData.suppliersOverview.reduce((sum, s) => sum + s.total_amount, 0)).toLocaleString()}
                      </div>
                      <div style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', marginTop: '6px' }}>
                        Total financial value
                      </div>
                    </div>
                  </div>

                  {/* Comparative Volume Bar Chart */}
                  <div className="glass-panel" style={{ padding: '24px', marginBottom: '24px' }}>
                    <h3 style={{ marginTop: 0, marginBottom: '24px' }}>Top Suppliers by Cheque Volume</h3>
                    <div style={{ height: '300px' }}>
                      <Bar data={allSuppliersChartData} options={chartOptions} />
                    </div>
                  </div>

                  {/* Detailed Matrix Table */}
                  <div className="glass-panel" style={{ padding: '24px' }}>
                    <h3 style={{ marginTop: 0, marginBottom: '20px' }}>Supplier Cheque Status Matrix</h3>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
                        <thead>
                          <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                            <th style={{ padding: '12px 6px' }}>Supplier Name</th>
                            <th style={{ padding: '12px 6px', textAlign: 'center' }}>Total Count</th>
                            <th style={{ padding: '12px 6px', textAlign: 'right' }}>Pending Value</th>
                            <th style={{ padding: '12px 6px', textAlign: 'right' }}>Deposited Value</th>
                            <th style={{ padding: '12px 6px', textAlign: 'right' }}>Transferred Value</th>
                            <th style={{ padding: '12px 6px', textAlign: 'right' }}>Returned Value</th>
                            <th style={{ padding: '12px 6px', textAlign: 'right', fontWeight: 'bold' }}>Total Value (LKR)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {supplierData.suppliersOverview.map(s => {
                            // Helper to sum amount for supplier and status
                            const getAmtForStatus = (statusName) => {
                              const match = supplierData.bySupplierStatus.find(
                                bs => bs.supplier_id === s.id && bs.status.toLowerCase() === statusName.toLowerCase()
                              );
                              return match ? match.total_amount : 0;
                            };

                            return (
                              <tr key={s.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.9rem' }}>
                                <td style={{ padding: '12px 6px', fontWeight: '600' }}>
                                  <button 
                                    onClick={() => setSelectedSupplierId(s.id)}
                                    style={{ color: 'var(--accent-primary)', textDecoration: 'underline', border: 'none', background: 'none', padding: 0, cursor: 'pointer', textAlign: 'left', fontWeight: 'inherit' }}
                                  >
                                    {s.supplier_name}
                                  </button>
                                </td>
                                <td style={{ padding: '12px 6px', textAlign: 'center' }}>{s.total_cheques}</td>
                                <td style={{ padding: '12px 6px', textAlign: 'right', color: 'var(--accent-warning)' }}>
                                  {getAmtForStatus('Pending') > 0 ? getAmtForStatus('Pending').toLocaleString() : '-'}
                                </td>
                                <td style={{ padding: '12px 6px', textAlign: 'right', color: 'var(--accent-success)' }}>
                                  {getAmtForStatus('Deposited') > 0 ? getAmtForStatus('Deposited').toLocaleString() : '-'}
                                </td>
                                <td style={{ padding: '12px 6px', textAlign: 'right', color: '#a78bfa' }}>
                                  {getAmtForStatus('Transferred') > 0 ? getAmtForStatus('Transferred').toLocaleString() : '-'}
                                </td>
                                <td style={{ padding: '12px 6px', textAlign: 'right', color: 'var(--accent-danger)' }}>
                                  {getAmtForStatus('Returned') > 0 ? getAmtForStatus('Returned').toLocaleString() : '-'}
                                </td>
                                <td style={{ padding: '12px 6px', textAlign: 'right', fontWeight: 'bold' }}>
                                  LKR {s.total_amount.toLocaleString()}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </>
          ) : (
            <div style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '30px' }}>No supplier data found.</div>
          )}
        </div>
      )}
    </div>
  );
};

export default Reports;

