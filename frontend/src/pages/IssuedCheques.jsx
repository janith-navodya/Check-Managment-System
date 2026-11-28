import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Search, 
  Plus, 
  CreditCard, 
  Edit2, 
  Trash2, 
  Printer, 
  Building2, 
  Check 
} from 'lucide-react';

const IssuedCheques = () => {
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [banks, setBanks] = useState([]);
  const [loading, setLoading] = useState(true);

  // Search query
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAddBankModal, setShowAddBankModal] = useState(false);
  const [newBankName, setNewBankName] = useState('');
  const [newBranchName, setNewBranchName] = useState('');
  const [editingCheque, setEditingCheque] = useState(null);

  // Form State
  const initialForm = {
    cheque_number: '',
    bank_id: '',
    payee_name: '',
    supplier_id: '',
    amount: '',
    issue_date: '',
    due_date: '',
    status: 'Issued',
    account_number: '',
    category: 'Supplier Payment',
    description: '',
    cleared_date: ''
  };
  const [formData, setFormData] = useState(initialForm);

  // Pagination & Sorting
  const [sortKey, setSortKey] = useState('due_date');
  const [sortOrder, setSortOrder] = useState('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Local today string YYYY-MM-DD
  const todayStr = useMemo(() => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }, []);

  const fetchIssuedCheques = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/issued-cheques', {
        headers: { 'Authorization': `Bearer ${sessionStorage.getItem('token')}` }
      });
      const result = await response.json();
      setData(Array.isArray(result) ? result : []);
    } catch (error) {
      console.error('Error fetching issued cheques:', error);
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
    fetchIssuedCheques();
    fetchSuppliers();
    fetchBanks();
  }, []);

  // Form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (name === 'bank_id' && value === 'add_new') {
      setShowAddBankModal(true);
      return;
    }

    if (name === 'supplier_id') {
      const s = suppliers.find(sup => String(sup.id) === String(value));
      setFormData(prev => ({
        ...prev,
        supplier_id: value,
        payee_name: s ? s.supplier_name : prev.payee_name
      }));
      return;
    }

    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Save new issued cheque
  const handleAddCheque = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('http://localhost:5000/api/issued-cheques', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionStorage.getItem('token')}`
        },
        body: JSON.stringify(formData)
      });
      if (response.ok) {
        setShowAddModal(false);
        setFormData(initialForm);
        fetchIssuedCheques();
      } else {
        const errorData = await response.json();
        alert(errorData.message || 'Failed to add issued cheque');
      }
    } catch (error) {
      console.error('Error adding issued cheque:', error);
      alert('Error adding issued cheque');
    }
  };

  // Update issued cheque
  const handleUpdateCheque = async (e) => {
    e.preventDefault();
    if (!editingCheque) return;
    try {
      const response = await fetch(`http://localhost:5000/api/issued-cheques/${editingCheque.id}`, {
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
        fetchIssuedCheques();
      } else {
        const errorData = await response.json();
        alert(errorData.message || 'Failed to update issued cheque');
      }
    } catch (error) {
      console.error('Error updating issued cheque:', error);
      alert('Error updating issued cheque');
    }
  };

  // 1-Click Mark as Cleared
  const handleMarkAsCleared = async (cheque) => {
    const defaultDate = todayStr;
    const confirmDate = window.prompt(`Mark Cheque #${cheque.cheque_number} as CLEARED.\nEnter clearance date (YYYY-MM-DD):`, defaultDate);
    if (confirmDate === null) return;

    try {
      const response = await fetch(`http://localhost:5000/api/issued-cheques/${cheque.id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionStorage.getItem('token')}`
        },
        body: JSON.stringify({
          ...cheque,
          status: 'Cleared',
          cleared_date: confirmDate || defaultDate
        })
      });
      if (response.ok) {
        fetchIssuedCheques();
      } else {
        const err = await response.json();
        alert(err.message || 'Failed to update cheque status');
      }
    } catch (error) {
      console.error('Error marking cheque cleared:', error);
    }
  };

  // Delete issued cheque
  const handleDeleteCheque = async (id) => {
    if (!window.confirm('Are you sure you want to delete this issued cheque record?')) return;
    try {
      const response = await fetch(`http://localhost:5000/api/issued-cheques/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${sessionStorage.getItem('token')}` }
      });
      if (response.ok) {
        fetchIssuedCheques();
      } else {
        const err = await response.json();
        alert(err.message || 'Failed to delete issued cheque');
      }
    } catch (error) {
      console.error('Error deleting issued cheque:', error);
    }
  };

  // Add Bank Modal Submit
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
    }
  };

  // Open edit modal
  const openEditModal = (cheque) => {
    setEditingCheque(cheque);
    setFormData({
      cheque_number: cheque.cheque_number || '',
      bank_id: cheque.bank_id || '',
      payee_name: cheque.payee_name || '',
      supplier_id: cheque.supplier_id || '',
      amount: cheque.amount || '',
      issue_date: cheque.issue_date ? cheque.issue_date.split('T')[0] : '',
      due_date: cheque.due_date ? cheque.due_date.split('T')[0] : '',
      status: cheque.status || 'Issued',
      account_number: cheque.account_number || '',
      category: cheque.category || 'General',
      description: cheque.description || '',
      cleared_date: cheque.cleared_date ? cheque.cleared_date.split('T')[0] : ''
    });
    setShowEditModal(true);
  };

  // Filtered Issued Cheques (Clean Search)
  const filteredCheques = useMemo(() => {
    if (!searchQuery.trim()) return data;
    const q = searchQuery.toLowerCase().trim();
    return data.filter(c => {
      const numMatch = (c.cheque_number || '').toLowerCase().includes(q);
      const payeeMatch = (c.payee_name || '').toLowerCase().includes(q);
      const suppMatch = (c.supplier_name || '').toLowerCase().includes(q);
      const bankMatch = (c.bank_name || '').toLowerCase().includes(q);
      const catMatch = (c.category || '').toLowerCase().includes(q);
      const statusMatch = (c.status || '').toLowerCase().includes(q);
      const descMatch = (c.description || '').toLowerCase().includes(q);
      const dateMatch = (c.due_date || '').includes(q) || (c.issue_date || '').includes(q);
      const amtMatch = String(c.amount || '').includes(q);
      return numMatch || payeeMatch || suppMatch || bankMatch || catMatch || statusMatch || descMatch || dateMatch || amtMatch;
    });
  }, [data, searchQuery]);

  // Sorting
  const handleSort = (key) => {
    if (sortKey === key) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortOrder('asc');
    }
    setCurrentPage(1);
  };

  const sortedCheques = useMemo(() => {
    return [...filteredCheques].sort((a, b) => {
      let valA = a[sortKey];
      let valB = b[sortKey];

      if (sortKey === 'amount') {
        valA = Number(valA || 0);
        valB = Number(valB || 0);
      } else if (sortKey === 'due_date' || sortKey === 'issue_date') {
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
  }, [filteredCheques, sortKey, sortOrder]);

  const totalPages = Math.ceil(sortedCheques.length / itemsPerPage);
  const currentCheques = sortedCheques.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const formatLKR = (val) => {
    return Number(val || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  return (
    <div className="dashboard-container">
      {/* ── Page Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: 0, fontSize: '1.85rem' }}>
            <Building2 size={30} color="var(--accent-primary)" />
            Issued Cheques (Served by Us)
          </h1>
          <p className="subtitle" style={{ margin: '4px 0 0', fontSize: '0.92rem' }}>
            Maintain and track all cheques issued by our company to suppliers and payees.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button 
            className="glass-panel" 
            style={{ 
              padding: '9px 18px', 
              color: '#fff', 
              display: 'flex', 
              gap: '8px', 
              alignItems: 'center', 
              background: 'rgba(255, 255, 255, 0.08)', 
              border: '1px solid var(--border-color)', 
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: '600',
              fontSize: '0.9rem'
            }}
            onClick={() => navigate('/print-reports?type=issued')}
          >
            <Printer size={18} />
            Print Issued Report
          </button>
          <button 
            className="glass-panel" 
            style={{ 
              padding: '9px 20px', 
              color: '#fff', 
              display: 'flex', 
              gap: '8px', 
              alignItems: 'center', 
              background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)', 
              border: 'none', 
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: '700',
              fontSize: '0.9rem',
              boxShadow: '0 4px 12px rgba(37, 99, 235, 0.35)'
            }}
            onClick={() => {
              setFormData(initialForm);
              setShowAddModal(true);
            }}
          >
            <Plus size={18} />
            Add Issued Cheque
          </button>
        </div>
      </div>

      {/* ── Search Bar Section ── */}
      <div className="glass-panel" style={{ padding: '16px 20px', marginBottom: '24px' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          background: 'rgba(255, 255, 255, 0.05)',
          padding: '12px 16px',
          borderRadius: '8px',
          border: '1px solid var(--border-color)'
        }}>
          <Search size={20} color="var(--text-secondary)" />
          <input
            type="text"
            placeholder="Search issued cheques by cheque number, payee, supplier, bank, status, category, or description..."
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#fff',
              width: '100%',
              outline: 'none',
              fontSize: '1rem'
            }}
          />
          {searchQuery && (
            <button
              onClick={() => { setSearchQuery(''); setCurrentPage(1); }}
              style={{
                background: 'rgba(255, 255, 255, 0.1)',
                border: 'none',
                color: '#fff',
                padding: '4px 10px',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '0.8rem'
              }}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* ── Table Section ── */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                <th onClick={() => handleSort('cheque_number')} style={{ padding: '12px 8px', cursor: 'pointer', userSelect: 'none' }}>
                  Cheque No. {sortKey === 'cheque_number' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
                </th>
                <th onClick={() => handleSort('payee_name')} style={{ padding: '12px 8px', cursor: 'pointer', userSelect: 'none' }}>
                  Payee / Recipient {sortKey === 'payee_name' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
                </th>
                <th onClick={() => handleSort('bank_name')} style={{ padding: '12px 8px', cursor: 'pointer', userSelect: 'none' }}>
                  Drawn Bank {sortKey === 'bank_name' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
                </th>
                <th onClick={() => handleSort('category')} style={{ padding: '12px 8px', cursor: 'pointer', userSelect: 'none' }}>
                  Category {sortKey === 'category' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
                </th>
                <th onClick={() => handleSort('due_date')} style={{ padding: '12px 8px', cursor: 'pointer', userSelect: 'none' }}>
                  Due Date (Maturity) {sortKey === 'due_date' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
                </th>
                <th onClick={() => handleSort('status')} style={{ padding: '12px 8px', textAlign: 'center', cursor: 'pointer', userSelect: 'none' }}>
                  Status {sortKey === 'status' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
                </th>
                <th onClick={() => handleSort('amount')} style={{ padding: '12px 8px', textAlign: 'right', cursor: 'pointer', userSelect: 'none' }}>
                  Amount (LKR) {sortKey === 'amount' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
                </th>
                <th style={{ padding: '12px 8px', textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="8" style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading issued cheques...</td></tr>
              ) : currentCheques.length === 0 ? (
                <tr><td colSpan="8" style={{ padding: '32px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                  {searchQuery ? 'No issued cheques match your search.' : 'No issued cheques recorded yet. Click "Add Issued Cheque" to create one.'}
                </td></tr>
              ) : (
                currentCheques.map(c => {
                  const isCleared = c.status === 'Cleared';
                  const isOverdue = !isCleared && c.due_date && c.due_date < todayStr;
                  const isDueSoon = !isCleared && c.due_date && c.due_date >= todayStr && (new Date(c.due_date) - new Date(todayStr)) <= (7 * 86400000);

                  return (
                    <tr key={c.id} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)', fontSize: '0.92rem' }}>
                      <td style={{ padding: '14px 8px', fontWeight: '700', color: '#fff' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <CreditCard size={15} color="var(--accent-primary)" />
                          {c.cheque_number}
                        </div>
                      </td>
                      <td style={{ padding: '14px 8px', fontWeight: '600' }}>
                        {c.payee_name}
                        {c.supplier_name && (
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                            Supplier: {c.supplier_name}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '14px 8px', color: 'var(--text-secondary)' }}>
                        {c.bank_name || 'N/A'}
                        {c.account_number && <span style={{ fontSize: '0.75rem', display: 'block' }}>A/C: {c.account_number}</span>}
                      </td>
                      <td style={{ padding: '14px 8px' }}>
                        <span style={{ padding: '2px 8px', borderRadius: '4px', fontSize: '0.78rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)' }}>
                          {c.category || 'General'}
                        </span>
                      </td>
                      <td style={{ padding: '14px 8px', fontWeight: '600', color: isOverdue ? 'var(--accent-danger)' : isDueSoon ? 'var(--accent-warning)' : '#fff' }}>
                        {c.due_date ? c.due_date : 'N/A'}
                        {isOverdue && <span style={{ fontSize: '0.72rem', display: 'block', color: 'var(--accent-danger)' }}>Past Due</span>}
                        {isDueSoon && <span style={{ fontSize: '0.72rem', display: 'block', color: 'var(--accent-warning)' }}>Due Soon</span>}
                      </td>
                      <td style={{ padding: '14px 8px', textAlign: 'center' }}>
                        <span style={{
                          padding: '4px 10px',
                          borderRadius: '6px',
                          fontSize: '0.8rem',
                          fontWeight: '700',
                          background: isCleared ? 'rgba(16, 185, 129, 0.15)' : isOverdue ? 'rgba(239, 68, 68, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                          color: isCleared ? 'var(--accent-success)' : isOverdue ? 'var(--accent-danger)' : 'var(--accent-warning)',
                          border: `1px solid ${isCleared ? 'rgba(16, 185, 129, 0.3)' : isOverdue ? 'rgba(239, 68, 68, 0.3)' : 'rgba(245, 158, 11, 0.3)'}`
                        }}>
                          {c.status}
                        </span>
                      </td>
                      <td style={{ padding: '14px 8px', textAlign: 'right', fontWeight: '800', color: '#fff' }}>
                        LKR {formatLKR(c.amount)}
                      </td>
                      <td style={{ padding: '14px 8px', textAlign: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                          {!isCleared && (
                            <button
                              onClick={() => handleMarkAsCleared(c)}
                              title="Mark as Cleared / Debited"
                              style={{
                                padding: '4px 8px',
                                background: 'rgba(16, 185, 129, 0.15)',
                                border: '1px solid var(--accent-success)',
                                color: 'var(--accent-success)',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                            >
                              <Check size={13} />
                              Clear
                            </button>
                          )}
                          <button
                            onClick={() => openEditModal(c)}
                            title="Edit Details"
                            style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteCheque(c.id)}
                            title="Delete Record"
                            style={{ background: 'none', border: 'none', color: 'var(--accent-danger)', cursor: 'pointer' }}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Page {currentPage} of {totalPages} ({sortedCheques.length} total)
            </span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => p - 1)}
                style={{ padding: '6px 14px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', color: '#fff', borderRadius: '4px', opacity: currentPage === 1 ? 0.5 : 1, cursor: currentPage === 1 ? 'default' : 'pointer' }}
              >
                Previous
              </button>
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(p => p + 1)}
                style={{ padding: '6px 14px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', color: '#fff', borderRadius: '4px', opacity: currentPage === totalPages ? 0.5 : 1, cursor: currentPage === totalPages ? 'default' : 'pointer' }}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Add Issued Cheque Modal ── */}
      {showAddModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="glass-panel" style={{ padding: '32px', width: '100%', maxWidth: '640px', background: 'var(--bg-card)', maxHeight: '90vh', overflowY: 'auto' }}>
            <h2 style={{ marginTop: 0, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Building2 size={24} color="var(--accent-primary)" />
              Add Issued Cheque (Served by Us)
            </h2>
            <form onSubmit={handleAddCheque} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Cheque Number *</label>
                  <input required type="text" name="cheque_number" placeholder="e.g. CHK-9901" value={formData.cheque_number} onChange={handleInputChange} style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }} />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Amount (LKR) *</label>
                  <input required type="number" step="0.01" name="amount" placeholder="0.00" value={formData.amount} onChange={handleInputChange} style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Link Registered Supplier (Optional)</label>
                  <select name="supplier_id" value={formData.supplier_id} onChange={handleInputChange} style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }}>
                    <option value="" style={{ color: '#000' }}>Select Supplier or Type Below</option>
                    {suppliers.map(s => (
                      <option key={s.id} value={s.id} style={{ color: '#000' }}>{s.supplier_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Payee / Recipient Name *</label>
                  <input required type="text" name="payee_name" placeholder="Name of person or company" value={formData.payee_name} onChange={handleInputChange} style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Drawn Bank Account</label>
                  <select name="bank_id" value={formData.bank_id} onChange={handleInputChange} style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }}>
                    <option value="" style={{ color: '#000' }}>Select Company Bank</option>
                    {banks.map(b => (
                      <option key={b.id} value={b.id} style={{ color: '#000' }}>{b.bank_name}</option>
                    ))}
                    <option value="add_new" style={{ color: 'var(--accent-primary)', fontWeight: 'bold' }}>+ Add New Bank</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Category / Purpose</label>
                  <select name="category" value={formData.category} onChange={handleInputChange} style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }}>
                    <option value="Supplier Payment" style={{ color: '#000' }}>Supplier Payment</option>
                    <option value="Rent" style={{ color: '#000' }}>Rent</option>
                    <option value="Utilities" style={{ color: '#000' }}>Utilities (Electricity/Water/Net)</option>
                    <option value="Salaries" style={{ color: '#000' }}>Salaries / Advances</option>
                    <option value="Maintenance" style={{ color: '#000' }}>Maintenance & Parts</option>
                    <option value="General" style={{ color: '#000' }}>General Expense</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Issue Date</label>
                  <input type="date" name="issue_date" value={formData.issue_date} onChange={handleInputChange} style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }} />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Due Date (Maturity) *</label>
                  <input required type="date" name="due_date" value={formData.due_date} onChange={handleInputChange} style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Status</label>
                  <select name="status" value={formData.status} onChange={handleInputChange} style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }}>
                    <option value="Issued" style={{ color: '#000' }}>Issued (Awaiting Clearance)</option>
                    <option value="Cleared" style={{ color: '#000' }}>Cleared (Debited)</option>
                    <option value="Pending" style={{ color: '#000' }}>Pending</option>
                    <option value="Cancelled" style={{ color: '#000' }}>Cancelled</option>
                    <option value="Bounced" style={{ color: '#000' }}>Bounced</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Company A/C Number (Optional)</label>
                  <input type="text" name="account_number" placeholder="e.g. 1002938472" value={formData.account_number} onChange={handleInputChange} style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Description / Memo / Invoice Ref</label>
                <input type="text" name="description" placeholder="e.g. Invoice #9923 for cement bags" value={formData.description} onChange={handleInputChange} style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px' }}>
                <button type="button" onClick={() => setShowAddModal(false)} style={{ padding: '8px 18px', background: 'transparent', border: '1px solid var(--border-color)', color: '#fff', borderRadius: '6px', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" style={{ padding: '8px 20px', background: 'var(--accent-primary)', border: 'none', color: '#fff', borderRadius: '6px', cursor: 'pointer', fontWeight: '700' }}>Save Issued Cheque</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Edit Issued Cheque Modal ── */}
      {showEditModal && editingCheque && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="glass-panel" style={{ padding: '32px', width: '100%', maxWidth: '640px', background: 'var(--bg-card)', maxHeight: '90vh', overflowY: 'auto' }}>
            <h2 style={{ marginTop: 0, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Edit2 size={24} color="var(--accent-primary)" />
              Edit Issued Cheque #{editingCheque.cheque_number}
            </h2>
            <form onSubmit={handleUpdateCheque} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Cheque Number *</label>
                  <input required type="text" name="cheque_number" value={formData.cheque_number} onChange={handleInputChange} style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }} />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Amount (LKR) *</label>
                  <input required type="number" step="0.01" name="amount" value={formData.amount} onChange={handleInputChange} style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Link Registered Supplier</label>
                  <select name="supplier_id" value={formData.supplier_id} onChange={handleInputChange} style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }}>
                    <option value="" style={{ color: '#000' }}>None (Direct Payee)</option>
                    {suppliers.map(s => (
                      <option key={s.id} value={s.id} style={{ color: '#000' }}>{s.supplier_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Payee / Recipient Name *</label>
                  <input required type="text" name="payee_name" value={formData.payee_name} onChange={handleInputChange} style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Drawn Bank Account</label>
                  <select name="bank_id" value={formData.bank_id} onChange={handleInputChange} style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }}>
                    <option value="" style={{ color: '#000' }}>Select Bank</option>
                    {banks.map(b => (
                      <option key={b.id} value={b.id} style={{ color: '#000' }}>{b.bank_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Category</label>
                  <select name="category" value={formData.category} onChange={handleInputChange} style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }}>
                    <option value="Supplier Payment" style={{ color: '#000' }}>Supplier Payment</option>
                    <option value="Rent" style={{ color: '#000' }}>Rent</option>
                    <option value="Utilities" style={{ color: '#000' }}>Utilities</option>
                    <option value="Salaries" style={{ color: '#000' }}>Salaries</option>
                    <option value="Maintenance" style={{ color: '#000' }}>Maintenance</option>
                    <option value="General" style={{ color: '#000' }}>General</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Issue Date</label>
                  <input type="date" name="issue_date" value={formData.issue_date} onChange={handleInputChange} style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }} />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Due Date *</label>
                  <input required type="date" name="due_date" value={formData.due_date} onChange={handleInputChange} style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Status</label>
                  <select name="status" value={formData.status} onChange={handleInputChange} style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }}>
                    <option value="Issued" style={{ color: '#000' }}>Issued (Awaiting Clearance)</option>
                    <option value="Cleared" style={{ color: '#000' }}>Cleared (Debited)</option>
                    <option value="Pending" style={{ color: '#000' }}>Pending</option>
                    <option value="Cancelled" style={{ color: '#000' }}>Cancelled</option>
                    <option value="Bounced" style={{ color: '#000' }}>Bounced</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Cleared Date (If Cleared)</label>
                  <input type="date" name="cleared_date" value={formData.cleared_date} onChange={handleInputChange} style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Description / Memo</label>
                <input type="text" name="description" value={formData.description} onChange={handleInputChange} style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px' }}>
                <button type="button" onClick={() => setShowEditModal(false)} style={{ padding: '8px 18px', background: 'transparent', border: '1px solid var(--border-color)', color: '#fff', borderRadius: '6px', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" style={{ padding: '8px 20px', background: 'var(--accent-primary)', border: 'none', color: '#fff', borderRadius: '6px', cursor: 'pointer', fontWeight: '700' }}>Update Cheque</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Add Bank Modal ── */}
      {showAddBankModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100 }}>
          <div className="glass-panel" style={{ padding: '32px', width: '100%', maxWidth: '400px', background: 'var(--bg-card)', boxShadow: 'var(--shadow-glass)' }}>
            <h2 style={{ marginTop: 0, marginBottom: '24px' }}>Add Company Bank</h2>
            <form onSubmit={handleAddBank} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Bank Name *</label>
                <input required type="text" placeholder="e.g. Commercial Bank" value={newBankName} onChange={(e) => setNewBankName(e.target.value)} style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Branch Name (Optional)</label>
                <input type="text" placeholder="e.g. City Branch" value={newBranchName} onChange={(e) => setNewBranchName(e.target.value)} style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }} />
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

export default IssuedCheques;
