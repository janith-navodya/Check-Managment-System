import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, CreditCard, Edit2, Trash2, Printer } from 'lucide-react';

const Cheques = () => {
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAddBankModal, setShowAddBankModal] = useState(false);
  const [newBankName, setNewBankName] = useState('');
  const [newBranchName, setNewBranchName] = useState('');
  
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCheque, setEditingCheque] = useState(null);
  
  const [formData, setFormData] = useState({ 
    cheque_number: '', supplier_id: '', bank_id: '', amount: '', 
    received_date: '', deposit_date: '', status: 'Pending', 
    location: 'Office Safe', description: '', reason: ''
  });
  const [banks, setBanks] = useState([]);

  // Sorting and Filtering state
  const [sortKey, setSortKey] = useState('deposit_date');
  const [sortOrder, setSortOrder] = useState('asc');
  const [filterSupplier, setFilterSupplier] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterLocation, setFilterLocation] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');

  const fetchCheques = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/cheques', {
        headers: { 'Authorization': `Bearer ${sessionStorage.getItem('token')}` }
      });
      const result = await response.json();
      setData(result);
    } catch (error) {
      console.error('Error fetching cheques:', error);
    } finally {
      setLoading(false);
    }
  };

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

  useEffect(() => {
    fetchCheques();
    fetchSuppliers();
    fetchBanks();
  }, []);

  const handleInputChange = (e) => {
    if (e.target.name === 'bank_id' && e.target.value === 'add_new') {
      setShowAddBankModal(true);
      return;
    }
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleAddCheque = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('http://localhost:5000/api/cheques', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionStorage.getItem('token')}`
        },
        body: JSON.stringify(formData)
      });
      if (response.ok) {
        setShowAddModal(false);
        setFormData({ 
          cheque_number: '', supplier_id: '', bank_id: '', amount: '', 
          received_date: '', deposit_date: '', status: 'Pending', 
          location: 'Office Safe', description: '', reason: ''
        });
        fetchCheques();
      } else {
        const errorData = await response.json();
        alert(errorData.message || 'Failed to add cheque');
      }
    } catch (error) {
      console.error('Error adding cheque:', error);
      alert('Error adding cheque');
    }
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
        fetchCheques();
      } else {
        const errorData = await response.json();
        alert(errorData.message || 'Failed to update cheque');
      }
    } catch (error) {
      console.error('Error updating cheque:', error);
      alert('Error updating cheque');
    }
  };

  const handleAddBank = async (e) => {
    e.preventDefault();
    if (!newBankName.trim()) return;
    try {
      const response = await fetch('http://localhost:5000/api/banks', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionStorage.getItem('token')}`
        },
        body: JSON.stringify({ bank_name: newBankName, branch_name: newBranchName })
      });
      if (response.ok) {
        const newBank = await response.json();
        await fetchBanks();
        setFormData(prev => ({ ...prev, bank_id: newBank.id }));
        setShowAddBankModal(false);
        setNewBankName('');
        setNewBranchName('');
      } else {
        const err = await response.json();
        alert(err.message || 'Failed to add bank');
      }
    } catch (error) {
      console.error('Error adding bank:', error);
      alert('Error adding bank');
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

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortOrder('asc');
    }
    setCurrentPage(1);
  };

  const renderSortIndicator = (key) => {
    if (sortKey !== key) return <span style={{ opacity: 0.3, marginLeft: '4px', fontSize: '0.75rem' }}>↕</span>;
    return <span style={{ color: 'var(--accent-primary)', marginLeft: '4px', fontSize: '0.75rem' }}>{sortOrder === 'asc' ? '▲' : '▼'}</span>;
  };

  const filteredCheques = Array.isArray(data) ? data.filter(cheque => {
    const matchesSearch = cheque.cheque_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (cheque.supplier_name && cheque.supplier_name.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesSupplier = filterSupplier ? String(cheque.supplier_id) === String(filterSupplier) : true;
    const matchesStatus = filterStatus ? cheque.status === filterStatus : true;
    const matchesLocation = filterLocation ? cheque.location === filterLocation : true;
    const matchesMinAmount = minAmount ? Number(cheque.amount) >= Number(minAmount) : true;
    const matchesMaxAmount = maxAmount ? Number(cheque.amount) <= Number(maxAmount) : true;

    return matchesSearch && matchesSupplier && matchesStatus && matchesLocation && matchesMinAmount && matchesMaxAmount;
  }) : [];

  const sortedCheques = [...filteredCheques].sort((a, b) => {
    let valA = a[sortKey];
    let valB = b[sortKey];

    if (sortKey === 'amount') {
      valA = Number(valA || 0);
      valB = Number(valB || 0);
    } else if (sortKey === 'deposit_date' || sortKey === 'received_date') {
      valA = valA ? new Date(valA).getTime() : 0;
      valB = valB ? new Date(valB).getTime() : 0;
    } else {
      valA = String(valA || '').toLowerCase();
      valB = String(valB || '').toLowerCase();
    }

    if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
    if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  const totalPages = Math.ceil(sortedCheques.length / itemsPerPage);
  const currentCheques = sortedCheques.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleDeleteCheque = async (id) => {
    if (!window.confirm('Are you sure you want to delete this cheque?')) return;
    try {
      const response = await fetch(`http://localhost:5000/api/cheques/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${sessionStorage.getItem('token')}` }
      });
      if (response.ok) {
        fetchCheques();
      } else {
        const errorData = await response.json();
        alert(errorData.message || 'Failed to delete cheque');
      }
    } catch (error) {
      console.error('Error deleting cheque:', error);
    }
  };

  return (
    <div className="dashboard-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '32px' }}>
        <div>
          <h1>Cheque Management</h1>
          <p className="subtitle">Track and manage all incoming cheques.</p>
        </div>
        <div style={{ display: 'flex', gap: '16px' }}>
          <button 
            className="glass-panel" 
            style={{ 
              padding: '8px 16px', 
              color: '#fff', 
              display: 'flex', 
              gap: '8px', 
              alignItems: 'center', 
              background: 'rgba(255, 255, 255, 0.08)', 
              border: '1px solid var(--border-color)', 
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: '600'
            }}
            onClick={() => navigate('/print-reports')}
          >
            <Printer size={18} />
            Print Reports
          </button>
          <button 
            className="glass-panel" 
            style={{ padding: '8px 16px', color: '#fff', display: 'flex', gap: '8px', alignItems: 'center', background: 'var(--accent-primary)', border: 'none', cursor: 'pointer' }}
            onClick={() => {
              setFormData({ 
                cheque_number: '', supplier_id: '', bank_id: '', amount: '', 
                received_date: '', deposit_date: '', status: 'Pending', 
                location: 'Office Safe', description: '', reason: ''
              });
              setShowAddModal(true);
            }}
          >
            <Plus size={18} />
            Add Cheque
          </button>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '24px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center', background: 'rgba(255,255,255,0.05)', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border-color)', marginBottom: '16px' }}>
          <Search size={20} color="var(--text-secondary)" />
          <input 
            type="text" 
            placeholder="Search by cheque number or supplier..." 
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
            style={{ background: 'transparent', border: 'none', color: '#fff', width: '100%', outline: 'none', fontSize: '1rem' }}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '16px', alignItems: 'end' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Supplier</label>
            <select 
              value={filterSupplier} 
              onChange={(e) => { setFilterSupplier(e.target.value); setCurrentPage(1); }}
              style={{ width: '100%', padding: '8px 10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', outline: 'none' }}
            >
              <option value="" style={{ color: '#000' }}>All Suppliers</option>
              {suppliers.map(s => (
                <option key={s.id} value={s.id} style={{ color: '#000' }}>{s.supplier_name}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Status</label>
            <select 
              value={filterStatus} 
              onChange={(e) => { setFilterStatus(e.target.value); setCurrentPage(1); }}
              style={{ width: '100%', padding: '8px 10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', outline: 'none' }}
            >
              <option value="" style={{ color: '#000' }}>All Statuses</option>
              <option value="Received" style={{ color: '#000' }}>Received</option>
              <option value="Pending" style={{ color: '#000' }}>Pending</option>
              <option value="Deposited" style={{ color: '#000' }}>Deposited</option>
              <option value="Transferred" style={{ color: '#000' }}>Transferred</option>
              <option value="Returned" style={{ color: '#000' }}>Returned</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Location</label>
            <select 
              value={filterLocation} 
              onChange={(e) => { setFilterLocation(e.target.value); setCurrentPage(1); }}
              style={{ width: '100%', padding: '8px 10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', outline: 'none' }}
            >
              <option value="" style={{ color: '#000' }}>All Locations</option>
              <option value="Office Safe" style={{ color: '#000' }}>Office Safe</option>
              <option value="Cash Counter" style={{ color: '#000' }}>Cash Counter</option>
              <option value="Director Room" style={{ color: '#000' }}>Director Room</option>
              <option value="Vehicle" style={{ color: '#000' }}>Vehicle</option>
              <option value="Home" style={{ color: '#000' }}>Home</option>
              <option value="Bank" style={{ color: '#000' }}>Bank</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Min Amount (LKR)</label>
            <input 
              type="number" 
              placeholder="Min" 
              value={minAmount} 
              onChange={(e) => { setMinAmount(e.target.value); setCurrentPage(1); }}
              style={{ width: '100%', padding: '8px 10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', outline: 'none', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Max Amount (LKR)</label>
            <input 
              type="number" 
              placeholder="Max" 
              value={maxAmount} 
              onChange={(e) => { setMaxAmount(e.target.value); setCurrentPage(1); }}
              style={{ width: '100%', padding: '8px 10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', outline: 'none', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <button 
              onClick={() => {
                setFilterSupplier('');
                setFilterStatus('');
                setFilterLocation('');
                setMinAmount('');
                setMaxAmount('');
                setSearchQuery('');
                setSortKey('deposit_date');
                setSortOrder('asc');
                setCurrentPage(1);
              }}
              style={{ width: '100%', padding: '8px 12px', background: 'rgba(255,255,255,0.1)', border: '1px solid var(--border-color)', color: '#fff', borderRadius: '6px', cursor: 'pointer', transition: 'background 0.2s' }}
            >
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '24px' }}>
        <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
              <th onClick={() => handleSort('cheque_number')} style={{ padding: '12px 0', fontWeight: '500', cursor: 'pointer', userSelect: 'none' }}>
                Cheque Number {renderSortIndicator('cheque_number')}
              </th>
              <th onClick={() => handleSort('bank_name')} style={{ padding: '12px 0', fontWeight: '500', cursor: 'pointer', userSelect: 'none' }}>
                Bank Name {renderSortIndicator('bank_name')}
              </th>
              <th onClick={() => handleSort('supplier_name')} style={{ padding: '12px 0', fontWeight: '500', cursor: 'pointer', userSelect: 'none' }}>
                Supplier {renderSortIndicator('supplier_name')}
              </th>
              <th onClick={() => handleSort('amount')} style={{ padding: '12px 0', fontWeight: '500', cursor: 'pointer', userSelect: 'none' }}>
                Amount (LKR) {renderSortIndicator('amount')}
              </th>
              <th onClick={() => handleSort('received_date')} style={{ padding: '12px 0', fontWeight: '500', cursor: 'pointer', userSelect: 'none' }}>
                Received Date {renderSortIndicator('received_date')}
              </th>
              <th onClick={() => handleSort('deposit_date')} style={{ padding: '12px 0', fontWeight: '500', cursor: 'pointer', userSelect: 'none' }}>
                Deposit Date {renderSortIndicator('deposit_date')}
              </th>
              <th onClick={() => handleSort('status')} style={{ padding: '12px 0', fontWeight: '500', cursor: 'pointer', userSelect: 'none' }}>
                Status {renderSortIndicator('status')}
              </th>
              <th style={{ padding: '12px 0', fontWeight: '500', textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="8" style={{ padding: '16px 0', textAlign: 'center' }}>Loading...</td></tr>
            ) : currentCheques.length === 0 ? (
              <tr><td colSpan="8" style={{ padding: '16px 0', textAlign: 'center' }}>No cheques found.</td></tr>
            ) : (
              currentCheques.map((cheque) => (
                <tr key={cheque.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '16px 0', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(59, 130, 246, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-primary)' }}>
                      <CreditCard size={16} />
                    </div>
                    {cheque.cheque_number}
                  </td>
                  <td style={{ padding: '16px 0', color: 'var(--text-secondary)' }}>{cheque.bank_name || '-'}</td>
                  <td style={{ padding: '16px 0', color: 'var(--text-secondary)' }}>{cheque.supplier_name || '-'}</td>
                  <td style={{ padding: '16px 0', fontWeight: '600' }}>
                    {Number(cheque.amount || 0).toLocaleString()}
                  </td>
                  <td style={{ padding: '16px 0', color: 'var(--text-secondary)' }}>
                    {cheque.received_date ? new Date(cheque.received_date).toLocaleDateString() : '-'}
                  </td>
                  <td style={{ padding: '16px 0', color: 'var(--text-secondary)' }}>
                    {cheque.deposit_date ? new Date(cheque.deposit_date).toLocaleDateString() : '-'}
                  </td>
                  <td style={{ padding: '16px 0' }}>
                    <span style={{ 
                      padding: '4px 8px', borderRadius: '4px', fontSize: '0.875rem',
                      background: cheque.status === 'Deposited' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                      color: cheque.status === 'Deposited' ? 'var(--accent-success)' : 'var(--accent-warning)'
                    }}>
                      {cheque.status}
                    </span>
                  </td>
                  <td style={{ padding: '16px 0', textAlign: 'center' }}>
                    <button onClick={() => openEditModal(cheque)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', marginRight: '8px' }}><Edit2 size={18} /></button>
                    <button onClick={() => handleDeleteCheque(cheque.id)} style={{ background: 'none', border: 'none', color: 'var(--accent-danger)', cursor: 'pointer' }}><Trash2 size={18} /></button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px', gap: '8px' }}>
            <button 
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(p => p - 1)}
              style={{ padding: '8px 16px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', color: 'white', borderRadius: '4px', opacity: currentPage === 1 ? 0.5 : 1 }}
            >
              Previous
            </button>
            <button 
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(p => p + 1)}
              style={{ padding: '8px 16px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', color: 'white', borderRadius: '4px', opacity: currentPage === totalPages ? 0.5 : 1 }}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {showAddModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="glass-panel" style={{ padding: '32px', width: '100%', maxWidth: '600px', background: 'var(--bg-card)', maxHeight: '90vh', overflowY: 'auto' }}>
            <h2 style={{ marginTop: 0, marginBottom: '24px' }}>Add New Cheque</h2>
            <form onSubmit={handleAddCheque} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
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
                    <option value="add_new" style={{ color: 'var(--accent-primary)', fontWeight: 'bold' }}>+ Add a Bank</option>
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
                <button type="button" onClick={() => setShowAddModal(false)} style={{ padding: '8px 16px', background: 'transparent', border: '1px solid var(--border-color)', color: '#fff', borderRadius: '6px', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" style={{ padding: '8px 16px', background: 'var(--accent-primary)', border: 'none', color: '#fff', borderRadius: '6px', cursor: 'pointer' }}>Save Cheque</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="glass-panel" style={{ padding: '32px', width: '100%', maxWidth: '600px', background: 'var(--bg-card)', maxHeight: '90vh', overflowY: 'auto' }}>
            <h2 style={{ marginTop: 0, marginBottom: '24px' }}>Edit Cheque</h2>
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
                    <option value="add_new" style={{ color: 'var(--accent-primary)', fontWeight: 'bold' }}>+ Add a Bank</option>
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
                <button type="button" onClick={() => setShowEditModal(false)} style={{ padding: '8px 16px', background: 'transparent', border: '1px solid var(--border-color)', color: '#fff', borderRadius: '6px', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" style={{ padding: '8px 16px', background: 'var(--accent-primary)', border: 'none', color: '#fff', borderRadius: '6px', cursor: 'pointer' }}>Update Cheque</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAddBankModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100 }}>
          <div className="glass-panel" style={{ padding: '32px', width: '100%', maxWidth: '400px', background: 'var(--bg-card)', boxShadow: 'var(--shadow-glass)' }}>
            <h2 style={{ marginTop: 0, marginBottom: '24px' }}>Add New Bank</h2>
            <form onSubmit={handleAddBank} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Bank Name *</label>
                <input required type="text" value={newBankName} onChange={(e) => setNewBankName(e.target.value)} style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Branch Name (Optional)</label>
                <input type="text" value={newBranchName} onChange={(e) => setNewBranchName(e.target.value)} style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px' }}>
                <button type="button" onClick={() => { setShowAddBankModal(false); setNewBankName(''); setNewBranchName(''); }} style={{ padding: '8px 16px', background: 'transparent', border: '1px solid var(--border-color)', color: '#fff', borderRadius: '6px', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" style={{ padding: '8px 16px', background: 'var(--accent-primary)', border: 'none', color: '#fff', borderRadius: '6px', cursor: 'pointer' }}>Save Bank</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Cheques;
