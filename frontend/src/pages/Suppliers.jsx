import React, { useState, useEffect } from 'react';
import { Search, Plus, Users, Edit2, Trash2 } from 'lucide-react';

const Suppliers = () => {
  // Initialize states
  const [data, setData] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [sortKey, setSortKey] = useState('supplier_name');
  const [sortOrder, setSortOrder] = useState('asc');
  const [showAddModal, setShowAddModal] = useState(false);
  // Must match backend payload: supplier_name, contact_number, address
  const [formData, setFormData] = useState({ supplier_name: '', contact_number: '', address: '' });


  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const fetchSuppliers = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/suppliers', {
        headers: { 'Authorization': `Bearer ${sessionStorage.getItem('token')}` }
      });
      const result = await response.json();
        setData(result);
    } catch (error) {
        console.error('Error fetching suppliers:', error);
        alert(error?.message || 'Error fetching suppliers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleAddSupplier = async (e) => {
    e.preventDefault();
    try {
      const url = isEditing ? `http://localhost:5000/api/suppliers/${editingId}` : 'http://localhost:5000/api/suppliers';
      const method = isEditing ? 'PUT' : 'POST';
      
      const payload = {
        supplier_name: formData.supplier_name,
        contact_number: formData.contact_number || null,
        address: formData.address || null
      };
      const token = sessionStorage.getItem('token');
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify(payload)
      });


      const result = await response.json().catch(() => null);

      if (!response.ok) {
        console.error('Save supplier failed:', result);
        alert(result?.message || `Save failed with status ${response.status}`);
        return;
      }

      alert('Supplier saved successfully');
      setShowAddModal(false);
      setFormData({ supplier_name: '', contact_number: '', address: '' });
      setIsEditing(false);
      setEditingId(null);
      fetchSuppliers();
    } catch (error) {
      console.error('Error saving supplier:', error);
    }
  };

  const startEdit = (supplier) => {
    setFormData({
      supplier_name: supplier.supplier_name,
      contact_number: supplier.contact_number || '',
      address: supplier.address || ''
    });
    setEditingId(supplier.id);
    setIsEditing(true);
    setShowAddModal(true);

  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this supplier?')) return;
    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/suppliers/${id}`, {
        method: 'DELETE',
        headers: { ...(token ? { 'Authorization': `Bearer ${token}` } : {}) }
      });

      if (response.ok) {
        fetchSuppliers();
      } else {
        const errorData = await response.json();
        alert(errorData.message || 'Failed to delete supplier');
      }
    } catch (error) {
      console.error('Error deleting supplier:', error);
    }
  };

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

  const filteredSuppliers = Array.isArray(data) ? data.filter(supplier => 
    supplier.supplier_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (supplier.contact_number && supplier.contact_number.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (supplier.address && supplier.address.toLowerCase().includes(searchQuery.toLowerCase()))
  ) : [];

  const sortedSuppliers = [...filteredSuppliers].sort((a, b) => {
    let valA = a[sortKey];
    let valB = b[sortKey];

    if (sortKey === 'total_cheques' || sortKey === 'total_cheque_amount') {
      valA = Number(valA || 0);
      valB = Number(valB || 0);
    } else {
      valA = String(valA || '').toLowerCase();
      valB = String(valB || '').toLowerCase();
    }

    if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
    if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  const totalPages = Math.ceil(sortedSuppliers.length / itemsPerPage);
  const currentSuppliers = sortedSuppliers.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="dashboard-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '32px' }}>
        <div>
          <h1>Supplier Management</h1>
          <p className="subtitle">Manage your suppliers and view their total cheque amounts.</p>
        </div>
        <div style={{ display: 'flex', gap: '16px' }}>
          <button 
            className="glass-panel" 
            style={{ padding: '8px 16px', color: '#fff', display: 'flex', gap: '8px', alignItems: 'center', background: 'var(--accent-primary)', border: 'none', cursor: 'pointer' }}
            onClick={() => {
              setIsEditing(false);
setFormData({ supplier_name: '', contact_number: '', address: '' });
              setShowAddModal(true);
            }}
          >
            <Plus size={18} />
            Add Supplier
          </button>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '24px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center', background: 'rgba(255,255,255,0.05)', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
          <Search size={20} color="var(--text-secondary)" />
          <input 
            type="text" 
            placeholder="Search supplier wise..." 
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
            style={{ background: 'transparent', border: 'none', color: '#fff', width: '100%', outline: 'none', fontSize: '1rem' }}
          />
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '24px' }}>
        <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
              <th onClick={() => handleSort('supplier_name')} style={{ padding: '12px 0', fontWeight: '500', cursor: 'pointer', userSelect: 'none' }}>
                Supplier Name {renderSortIndicator('supplier_name')}
              </th>
              <th style={{ padding: '12px 0', fontWeight: '500' }}>Contact Number</th>
              <th style={{ padding: '12px 0', fontWeight: '500' }}>Address</th>
              <th onClick={() => handleSort('total_cheques')} style={{ padding: '12px 0', fontWeight: '500', cursor: 'pointer', userSelect: 'none' }}>
                Total Cheques {renderSortIndicator('total_cheques')}
              </th>
              <th onClick={() => handleSort('total_cheque_amount')} style={{ padding: '12px 0', fontWeight: '500', textAlign: 'right', cursor: 'pointer', userSelect: 'none' }}>
                Total Amount (LKR) {renderSortIndicator('total_cheque_amount')}
              </th>
              <th style={{ padding: '12px 0', fontWeight: '500', textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="6" style={{ padding: '16px 0', textAlign: 'center' }}>Loading...</td></tr>
            ) : currentSuppliers.length === 0 ? (
              <tr><td colSpan="6" style={{ padding: '16px 0', textAlign: 'center' }}>No suppliers found.</td></tr>
            ) : (
              currentSuppliers.map((supplier) => (
                <tr key={supplier.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '16px 0', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(59, 130, 246, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-primary)' }}>
                      <Users size={16} />
                    </div>
                    {supplier.supplier_name}
                  </td>
                  <td style={{ padding: '16px 0', color: 'var(--text-secondary)' }}>{supplier.contact_number || '-'}</td>
                  <td style={{ padding: '16px 0', color: 'var(--text-secondary)' }}>{supplier.address || '-'}</td>
                  <td style={{ padding: '16px 0' }}>{supplier.total_cheques || 0}</td>
                  <td style={{ padding: '16px 0', textAlign: 'right', fontWeight: '600', color: 'var(--accent-success)' }}>
                    {Number(supplier.total_cheque_amount || 0).toLocaleString()}
                  </td>
                  <td style={{ padding: '16px 0', textAlign: 'center' }}>
                    <button onClick={() => startEdit(supplier)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', marginRight: '8px' }}><Edit2 size={18} /></button>
                    <button onClick={() => handleDelete(supplier.id)} style={{ background: 'none', border: 'none', color: 'var(--accent-danger)', cursor: 'pointer' }}><Trash2 size={18} /></button>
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
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="glass-panel" style={{ padding: '32px', width: '100%', maxWidth: '500px', background: 'var(--bg-card)' }}>
            <h2 style={{ marginTop: 0, marginBottom: '24px' }}>{isEditing ? 'Edit Supplier' : 'Add New Supplier'}</h2>
            <form onSubmit={handleAddSupplier} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Supplier Name *</label>
                <input required type="text" name="supplier_name" value={formData.supplier_name} onChange={handleInputChange} style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Contact Number</label>
                <input type="text" name="contact_number" value={formData.contact_number} onChange={handleInputChange} style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }} />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Address</label>
                <input type="text" name="address" value={formData.address} onChange={handleInputChange} style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', boxSizing: 'border-box' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px' }}>
                <button type="button" onClick={() => setShowAddModal(false)} style={{ padding: '8px 16px', background: 'transparent', border: '1px solid var(--border-color)', color: '#fff', borderRadius: '6px', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" style={{ padding: '8px 16px', background: 'var(--accent-primary)', border: 'none', color: '#fff', borderRadius: '6px', cursor: 'pointer' }}>{isEditing ? 'Update Supplier' : 'Save Supplier'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Suppliers;
