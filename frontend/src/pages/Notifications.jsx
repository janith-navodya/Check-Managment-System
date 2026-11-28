import React, { useState, useEffect } from 'react';
import { Bell, AlertTriangle, Info, CalendarClock, Check, Edit2 } from 'lucide-react';

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [suppliers, setSuppliers] = useState([]);
  const [banks, setBanks] = useState([]);

  // Interactive UI states
  const [selectedIds, setSelectedIds] = useState([]);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCheque, setEditingCheque] = useState(null);
  const [formData, setFormData] = useState({ 
    cheque_number: '', supplier_id: '', bank_id: '', amount: '', 
    received_date: '', deposit_date: '', status: 'Pending', 
    location: 'Office Safe', description: '', reason: ''
  });

  const fetchSuppliers = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/suppliers', {
        headers: { 'Authorization': `Bearer ${sessionStorage.getItem('token')}` }
      });
      const result = await response.json();
      setSuppliers(Array.isArray(result) ? result : []);
    } catch (error) {
      console.error('Error fetching suppliers:', error);
    }
  };

  const fetchBanks = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/banks', {
        headers: { 'Authorization': `Bearer ${sessionStorage.getItem('token')}` }
      });
      const result = await response.json();
      setBanks(Array.isArray(result) ? result : []);
    } catch (error) {
      console.error('Error fetching banks:', error);
    }
  };

  const fetchNotifications = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/notifications', {
        headers: { 'Authorization': `Bearer ${sessionStorage.getItem('token')}` }
      });
      const data = await response.json();
      
      const alerts = [];
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      data.overdue.forEach(cheque => {
        const depositDate = new Date(cheque.deposit_date);
        alerts.push({
          id: `o-${cheque.id}`,
          chequeId: cheque.id,
          cheque: cheque,
          type: 'danger',
          title: 'Overdue Cheque',
          message: `Cheque #${cheque.cheque_number} from ${cheque.supplier_name || 'Unknown Supplier'} for LKR ${Number(cheque.amount).toLocaleString()} was due on ${depositDate.toLocaleDateString()}.`,
          date: depositDate
        });
      });

      data.upcoming.forEach(cheque => {
        const depositDate = new Date(cheque.deposit_date);
        depositDate.setHours(0, 0, 0, 0);
        const diffTime = depositDate - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        alerts.push({
          id: `u-${cheque.id}`,
          chequeId: cheque.id,
          cheque: cheque,
          type: 'warning',
          title: 'Upcoming Deposit',
          message: `Cheque #${cheque.cheque_number} from ${cheque.supplier_name || 'Unknown Supplier'} for LKR ${Number(cheque.amount).toLocaleString()} is due in ${diffDays === 0 ? 'today' : diffDays + ' days'}.`,
          date: depositDate
        });
      });

      alerts.sort((a, b) => a.date - b.date);
      setNotifications(alerts);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    fetchSuppliers();
    fetchBanks();
    const interval = setInterval(() => {
      fetchNotifications();
    }, 30000); // 30 seconds
    return () => clearInterval(interval);
  }, []);

  const handleToggleSelect = (e, chequeId) => {
    e.stopPropagation();
    setSelectedIds(prev => 
      prev.includes(chequeId) 
        ? prev.filter(id => id !== chequeId) 
        : [...prev, chequeId]
    );
  };

  const handleSelectAll = (isChecked) => {
    if (isChecked) {
      const allIds = notifications.map(n => n.chequeId);
      setSelectedIds(allIds);
    } else {
      setSelectedIds([]);
    }
  };

  const handleMarkAsDeposited = async (e, cheque) => {
    if (e) e.stopPropagation();
    try {
      const payload = {
        cheque_number: cheque.cheque_number,
        supplier_id: cheque.supplier_id || null,
        bank_id: cheque.bank_id || null,
        amount: cheque.amount,
        received_date: cheque.received_date ? cheque.received_date.split('T')[0] : '',
        deposit_date: cheque.deposit_date ? cheque.deposit_date.split('T')[0] : '',
        status: 'Deposited',
        location: cheque.location,
        description: cheque.description || '',
        reason: cheque.reason || ''
      };
      const response = await fetch(`http://localhost:5000/api/cheques/${cheque.id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionStorage.getItem('token')}`
        },
        body: JSON.stringify(payload)
      });
      if (response.ok) {
        setSelectedIds(prev => prev.filter(id => id !== cheque.id));
        fetchNotifications();
      } else {
        alert('Failed to update status to Deposited');
      }
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Error updating status');
    }
  };

  const handleBulkMarkAsDeposited = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Are you sure you want to mark ${selectedIds.length} cheques as Deposited?`)) return;

    try {
      const response = await fetch('http://localhost:5000/api/cheques/bulk-status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionStorage.getItem('token')}`
        },
        body: JSON.stringify({ ids: selectedIds, status: 'Deposited' })
      });
      if (response.ok) {
        setSelectedIds([]);
        fetchNotifications();
      } else {
        const err = await response.json();
        alert(err.message || 'Failed to bulk update status');
      }
    } catch (error) {
      console.error('Error bulk updating status:', error);
      alert('Error bulk updating status');
    }
  };

  const openEditModal = (cheque) => {
    setEditingCheque(cheque);
    setFormData({
      cheque_number: cheque.cheque_number,
      supplier_id: cheque.supplier_id || '',
      bank_id: cheque.bank_id || '',
      amount: cheque.amount || '',
      received_date: cheque.received_date ? cheque.received_date.split('T')[0] : '',
      status: cheque.status,
      location: cheque.location,
      deposit_date: cheque.deposit_date ? cheque.deposit_date.split('T')[0] : '',
      description: cheque.description || '',
      reason: cheque.reason || ''
    });
    setShowEditModal(true);
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleUpdateCheque = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`http://localhost:5000/api/cheques/${editingCheque.id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionStorage.getItem('token')}`
        },
        body: JSON.stringify(formData)
      });
      if (response.ok) {
        setShowEditModal(false);
        setEditingCheque(null);
        fetchNotifications();
      } else {
        const errorData = await response.json();
        alert(errorData.message || 'Failed to update cheque');
      }
    } catch (error) {
      console.error('Error updating cheque:', error);
      alert('Error updating cheque');
    }
  };

  const getIcon = (type) => {
    if (type === 'danger') return <AlertTriangle size={24} />;
    if (type === 'warning') return <CalendarClock size={24} />;
    return <Info size={24} />;
  };

  const getColorClass = (type) => {
    if (type === 'danger') return { bg: 'rgba(239, 68, 68, 0.1)', color: 'var(--accent-danger)', border: 'rgba(239, 68, 68, 0.2)' };
    if (type === 'warning') return { bg: 'rgba(245, 158, 11, 0.1)', color: 'var(--accent-warning)', border: 'rgba(245, 158, 11, 0.2)' };
    return { bg: 'rgba(59, 130, 246, 0.1)', color: 'var(--accent-primary)', border: 'rgba(59, 130, 246, 0.2)' };
  };

  return (
    <div className="dashboard-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '32px' }}>
        <div>
          <h1>Notifications</h1>
          <p className="subtitle">Alerts for upcoming and overdue cheque deposits.</p>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '24px' }}>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: 0, marginBottom: '24px' }}>
          <Bell size={24} color="var(--accent-primary)" />
          System Alerts
        </h2>

        {notifications.length > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.03)', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border-color)', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input 
                type="checkbox" 
                checked={selectedIds.length === notifications.length && notifications.length > 0}
                onChange={(e) => handleSelectAll(e.target.checked)}
                style={{ cursor: 'pointer', width: '18px', height: '18px' }}
              />
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                Select All ({selectedIds.length} of {notifications.length} selected)
              </span>
            </div>
            {selectedIds.length > 0 && (
              <button 
                onClick={handleBulkMarkAsDeposited}
                style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', background: 'var(--accent-success)', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: '500' }}
              >
                <Check size={16} />
                Mark Selected as Deposited
              </button>
            )}
          </div>
        )}

        {loading ? (
          <div style={{ padding: '20px', textAlign: 'center' }}>Loading notifications...</div>
        ) : notifications.length === 0 ? (
          <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            <Bell size={48} style={{ opacity: 0.2, marginBottom: '16px' }} />
            <div>You're all caught up! No upcoming or overdue cheques.</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {notifications.map((notif, index) => {
              const styles = getColorClass(notif.type);
              const isChecked = selectedIds.includes(notif.chequeId);
              return (
                <div 
                  key={`${notif.id}-${index}`} 
                  onClick={() => openEditModal(notif.cheque)}
                  style={{ 
                    display: 'flex', 
                    gap: '16px', 
                    background: 'rgba(255,255,255,0.03)',
                    padding: '16px', 
                    borderRadius: '8px', 
                    border: `1px solid ${styles.border}`,
                    cursor: 'pointer',
                    transition: 'background-color 0.2s',
                    alignItems: 'center'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.06)'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.03)'}
                >
                  <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
                    <input 
                      type="checkbox" 
                      checked={isChecked}
                      onChange={(e) => handleToggleSelect(e, notif.chequeId)}
                      style={{ cursor: 'pointer', width: '18px', height: '18px' }}
                    />
                  </div>
                  <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: styles.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: styles.color, flexShrink: 0 }}>
                    {getIcon(notif.type)}
                  </div>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                    <div style={{ fontWeight: '600', color: '#fff', marginBottom: '4px' }}>{notif.title}</div>
                    <div style={{ color: 'var(--text-secondary)', lineHeight: '1.5' }}>{notif.message}</div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginLeft: '12px' }} onClick={(e) => e.stopPropagation()}>
                    <button 
                      onClick={(e) => handleMarkAsDeposited(e, notif.cheque)}
                      title="Mark as Deposited"
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center',
                        width: '36px', 
                        height: '36px', 
                        borderRadius: '6px', 
                        background: 'rgba(16, 185, 129, 0.1)', 
                        border: '1px solid rgba(16, 185, 129, 0.2)', 
                        color: 'var(--accent-success)', 
                        cursor: 'pointer',
                        transition: 'background 0.2s'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(16, 185, 129, 0.2)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(16, 185, 129, 0.1)'}
                    >
                      <Check size={18} />
                    </button>
                    <button 
                      onClick={() => openEditModal(notif.cheque)}
                      title="Edit Cheque Details"
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center',
                        width: '36px', 
                        height: '36px', 
                        borderRadius: '6px', 
                        background: 'rgba(59, 130, 246, 0.1)', 
                        border: '1px solid rgba(59, 130, 246, 0.2)', 
                        color: 'var(--accent-primary)', 
                        cursor: 'pointer',
                        transition: 'background 0.2s'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(59, 130, 246, 0.2)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(59, 130, 246, 0.1)'}
                    >
                      <Edit2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showEditModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="glass-panel" style={{ padding: '32px', width: '100%', maxWidth: '600px', background: 'var(--bg-card)', maxHeight: '90vh', overflowY: 'auto' }}>
            <h2 style={{ marginTop: 0, marginBottom: '24px' }}>Edit Cheque (from Alert)</h2>
            <form onSubmit={handleUpdateCheque} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Cheque Number *</label>
                  <input required type="text" name="cheque_number" value={formData.cheque_number} onChange={handleInputChange} style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }} />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Amount (LKR) *</label>
                  <input required type="number" name="amount" value={formData.amount} onChange={handleInputChange} style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }} />
                </div>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Supplier</label>
                  <select name="supplier_id" value={formData.supplier_id} onChange={handleInputChange} style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }}>
                    <option value="" style={{ color: '#000' }}>Select a Supplier</option>
                    {suppliers.map(s => (
                      <option key={s.id} value={s.id} style={{ color: '#000' }}>{s.supplier_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Bank Name</label>
                  <select name="bank_id" value={formData.bank_id} onChange={handleInputChange} style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }}>
                    <option value="" style={{ color: '#000' }}>Select a Bank</option>
                    {banks.map(b => (
                      <option key={b.id} value={b.id} style={{ color: '#000' }}>{b.bank_name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Received Date</label>
                  <input type="date" name="received_date" value={formData.received_date} onChange={handleInputChange} style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }} />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Deposit Date</label>
                  <input type="date" name="deposit_date" value={formData.deposit_date} onChange={handleInputChange} style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Status</label>
                  <select name="status" value={formData.status} onChange={handleInputChange} style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }}>
                    <option value="Received" style={{ color: '#000' }}>Received</option>
                    <option value="Pending" style={{ color: '#000' }}>Pending</option>
                    <option value="Deposited" style={{ color: '#000' }}>Deposited</option>
                    <option value="Transferred" style={{ color: '#000' }}>Transferred</option>
                    <option value="Returned" style={{ color: '#000' }}>Returned</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Location</label>
                  <select name="location" value={formData.location} onChange={handleInputChange} style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }}>
                    <option value="Office Safe" style={{ color: '#000' }}>Office Safe</option>
                    <option value="Cash Counter" style={{ color: '#000' }}>Cash Counter</option>
                    <option value="Director Room" style={{ color: '#000' }}>Director Room</option>
                    <option value="Vehicle" style={{ color: '#000' }}>Vehicle</option>
                    <option value="Home" style={{ color: '#000' }}>Home</option>
                    <option value="Bank" style={{ color: '#000' }}>Bank</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Description</label>
                  <input type="text" name="description" value={formData.description} onChange={handleInputChange} style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }} />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Reason</label>
                  <input type="text" name="reason" value={formData.reason} onChange={handleInputChange} style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }} />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px' }}>
                <button 
                  type="button" 
                  onClick={async () => {
                    await handleMarkAsDeposited(null, editingCheque);
                    setShowEditModal(false);
                  }} 
                  style={{ padding: '8px 16px', background: 'var(--accent-success)', border: 'none', color: '#fff', borderRadius: '6px', cursor: 'pointer', marginRight: 'auto', fontWeight: '500' }}
                >
                  Mark as Deposited
                </button>
                <button type="button" onClick={() => { setShowEditModal(false); setEditingCheque(null); }} style={{ padding: '8px 16px', background: 'transparent', border: '1px solid var(--border-color)', color: '#fff', borderRadius: '6px', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" style={{ padding: '8px 16px', background: 'var(--accent-primary)', border: 'none', color: '#fff', borderRadius: '6px', cursor: 'pointer', fontWeight: '500' }}>Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Notifications;
