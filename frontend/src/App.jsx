import React from 'react';
import { HashRouter, Routes, Route, Navigate, NavLink } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Cheques from './pages/Cheques';
import IssuedCheques from './pages/IssuedCheques';
import Suppliers from './pages/Suppliers';
import Calendar from './pages/Calendar';
import Reports from './pages/Reports';
import PrintReports from './pages/PrintReports';
import Notifications from './pages/Notifications';
import Settings from './pages/Settings';
import AdminDashboard from './pages/AdminDashboard';
import { LayoutDashboard, CheckCircle, Users, CalendarDays, BarChart3, Bell, Settings2, Shield, Wallet, LogOut, Printer, Building2 } from 'lucide-react';

const Layout = () => {
  const { user, logout } = useAuth();

  const navItems = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard', end: true },
    { to: '/cheques', icon: CheckCircle, label: 'Cheques' },
    { to: '/issued-cheques', icon: Building2, label: 'Issued Cheques' },
    { to: '/suppliers', icon: Users, label: 'Suppliers' },
    { to: '/calendar', icon: CalendarDays, label: 'Calendar' },
    { to: '/reports', icon: BarChart3, label: 'Reports' },
    { to: '/notifications', icon: Bell, label: 'Notifications' },
    { to: '/print-reports', icon: Printer, label: 'Print Reports' },
    { to: '/settings', icon: Settings2, label: 'Settings' },
  ];

  if (user?.role === 'admin') {
    navItems.push({ to: '/admin', icon: Shield, label: 'Admin' });
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <aside style={{
        width: '260px',
        background: 'var(--bg-secondary)',
        borderRight: '1px solid var(--border-color)',
        padding: '24px 16px',
        display: 'flex',
        flexDirection: 'column'
      }}>
        <div style={{ padding: '0 8px 24px', borderBottom: '1px solid var(--border-color)', marginBottom: '16px' }}>
          <h1 style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--text-primary)' }}>Check Maintain</h1>
        </div>

        <nav className='nav-menu'>
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 16px',
                borderRadius: '8px',
                color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                background: isActive ? 'rgba(59, 130, 246, 0.1)' : 'transparent',
                textDecoration: 'none',
                transition: 'all 0.2s',
                marginBottom: '4px'
              })}
            >
              <item.icon size={20} />
              <span style={{ fontSize: '0.95rem' }}>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div style={{ marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
          <button
            onClick={logout}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 16px',
              borderRadius: '8px',
              background: 'transparent',
              border: 'none',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              width: '100%',
              textAlign: 'left'
            }}
          >
            <LogOut size={20} />
            <span style={{ fontSize: '0.95rem' }}>Logout</span>
          </button>
        </div>
      </aside>

      <main style={{ flex: 1, padding: '24px', overflow: 'auto' }}>
        <Routes>
          <Route path='/' element={<Dashboard />} />
          <Route path='/cheques' element={<Cheques />} />
          <Route path='/issued-cheques' element={<IssuedCheques />} />
          <Route path='/print-reports' element={<PrintReports />} />
          <Route path='/suppliers' element={<Suppliers />} />
          <Route path='/calendar' element={<Calendar />} />
          <Route path='/reports' element={<Reports />} />
          <Route path='/notifications' element={<Notifications />} />
          <Route path='/settings' element={<Settings />} />
          <Route path='/admin' element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          } />
        </Routes>
      </main>
    </div>
  );
};

const AppRoutes = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <Routes>
      <Route path='/login' element={user ? <Navigate to='/' replace /> : <Login />} />
      <Route path='/*' element={
        <ProtectedRoute>
          <Layout />
        </ProtectedRoute>
      } />
    </Routes>
  );
};

const App = () => {
  React.useEffect(() => {
    // Generate a unique client session ID for this tab
    const clientId = Math.random().toString(36).substring(2, 15);

    // Send heartbeat to backend every 3 seconds to keep it alive
    const sendHeartbeat = () => {
      fetch(`http://localhost:5000/api/heartbeat?clientId=${clientId}`).catch(() => {});
    };
    sendHeartbeat();
    const interval = setInterval(sendHeartbeat, 3000);

    const handleUnload = () => {
      // Send a shutdown ping with keepalive so it completes during unload
      fetch('http://localhost:5000/api/shutdown-ping', { 
        method: 'POST', 
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ clientId }),
        keepalive: true 
      }).catch(() => {});
    };
    window.addEventListener('beforeunload', handleUnload);

    return () => {
      clearInterval(interval);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, []);

  return (
    <AuthProvider>
      <HashRouter>
        <AppRoutes />
      </HashRouter>
    </AuthProvider>
  );
};

export default App;
