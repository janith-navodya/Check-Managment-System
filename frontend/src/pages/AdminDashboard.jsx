import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Shield, UserPlus, Edit2, Trash2 } from 'lucide-react';

const AdminDashboard = () => {
  const { token, user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Form state for creating a new user
  const [newUser, setNewUser] = useState({ username: '', password: '', role: 'user' });
  const [isCreating, setIsCreating] = useState(false);

  // Form state for editing a user
  const [editingUserId, setEditingUserId] = useState(null);
  const [editFormData, setEditFormData] = useState({ role: '', password: '' });


  const fetchUsers = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/admin/users', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) throw new Error('Failed to fetch users');
      const data = await response.json();
      setUsers(data);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('http://localhost:5000/api/admin/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newUser)
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create user');
      }
      setNewUser({ username: '', password: '', role: 'user' });
      setIsCreating(false);
      fetchUsers();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteUser = async (id) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      const response = await fetch(`http://localhost:5000/api/admin/users/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) throw new Error('Failed to delete user');
      fetchUsers();
    } catch (err) {
      alert(err.message);
    }
  };

  const startEditing = (user) => {
    setEditingUserId(user.id);
    setEditFormData({ role: user.role, password: '' }); // Don't pre-fill password, only if changing
  };

  const handleUpdateUser = async (id, e) => {
    e.preventDefault();
    try {
      // Build body with only updated fields
      const body = { role: editFormData.role };
      if (editFormData.password.trim() !== '') {
        body.password = editFormData.password;
      }

      const response = await fetch(`http://localhost:5000/api/admin/users/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });
      if (!response.ok) throw new Error('Failed to update user');
      setEditingUserId(null);
      fetchUsers();
    } catch (err) {
      alert(err.message);
    }
  };

  if (loading) return <div className="p-8">Loading users...</div>;
  if (error) return <div className="p-8 text-red-500">Error: {error}</div>;

  return (
    <div className="admin-dashboard fade-in">
      <div className="header" style={{ marginBottom: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1><Shield className="inline-block mr-2" size={32} /> Admin Dashboard</h1>
          <p className="subtitle">Manage system users and roles</p>
        </div>
        {!isCreating && (
          <button 
            className="btn-primary" 
            style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 24px', background: 'var(--accent-primary)', color: 'white', borderRadius: '8px' }}
            onClick={() => setIsCreating(true)}
          >
            <UserPlus size={20} /> Add User
          </button>
        )}
      </div>

      {isCreating && (
        <div className="glass-card" style={{ marginBottom: '32px' }}>
          <h2>Create New User</h2>
          <form onSubmit={handleCreateUser} style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div style={{ flex: 1, minWidth: '200px' }}>
              <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)' }}>Username</label>
              <input 
                type="text" 
                required
                value={newUser.username}
                onChange={e => setNewUser({...newUser, username: e.target.value})}
                style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'rgba(255,255,255,0.05)', color: 'white' }}
              />
            </div>
            <div style={{ flex: 1, minWidth: '200px' }}>
              <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)' }}>Password</label>
              <input 
                type="password" 
                required
                value={newUser.password}
                onChange={e => setNewUser({...newUser, password: e.target.value})}
                style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'rgba(255,255,255,0.05)', color: 'white' }}
              />
            </div>
            <div style={{ flex: 1, minWidth: '150px' }}>
              <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)' }}>Role</label>
              <select 
                value={newUser.role}
                onChange={e => setNewUser({...newUser, role: e.target.value})}
                style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)', background: '#1e293b', color: 'white' }}
              >
                <option value="user">User</option>
                <option value="admin">Admin</option>
                <option value="superadmin">Super Admin</option>
              </select>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" onClick={() => setIsCreating(false)} style={{ padding: '12px 24px', borderRadius: '8px', border: '1px solid var(--border-color)', color: 'white' }}>Cancel</button>
              <button type="submit" style={{ padding: '12px 24px', borderRadius: '8px', background: 'var(--accent-success)', color: 'white' }}>Create</button>
            </div>
          </form>
        </div>
      )}

      <div className="glass-panel" style={{ overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', background: 'rgba(255,255,255,0.02)' }}>
              <th style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontWeight: 500 }}>ID</th>
              <th style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontWeight: 500 }}>Username</th>
              <th style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontWeight: 500 }}>Role</th>
              <th style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontWeight: 500, textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '16px 24px' }}>{u.id}</td>
                <td style={{ padding: '16px 24px' }}>{u.username}</td>
                <td style={{ padding: '16px 24px' }}>
                  {editingUserId === u.id ? (
                    <select 
                      value={editFormData.role}
                      onChange={e => setEditFormData({...editFormData, role: e.target.value})}
                      style={{ padding: '8px', borderRadius: '4px', background: '#1e293b', color: 'white', border: '1px solid var(--border-color)' }}
                    >
                      <option value="user">User</option>
                      <option value="admin">Admin</option>
                      <option value="superadmin">Super Admin</option>
                    </select>
                  ) : (
                    <span style={{ 
                      padding: '4px 12px', 
                      borderRadius: '16px', 
                      fontSize: '0.875rem',
                      background: u.role === 'superadmin' ? 'rgba(239, 68, 68, 0.2)' : u.role === 'admin' ? 'rgba(59, 130, 246, 0.2)' : 'rgba(255,255,255,0.1)',
                      color: u.role === 'superadmin' ? '#fca5a5' : u.role === 'admin' ? '#93c5fd' : '#e2e8f0'
                    }}>
                      {u.role}
                    </span>
                  )}
                </td>
                <td style={{ padding: '16px 24px', textAlign: 'right' }}>
                  {editingUserId === u.id ? (
                    <form onSubmit={(e) => handleUpdateUser(u.id, e)} style={{ display: 'inline-flex', gap: '8px', alignItems: 'center' }}>
                      <input 
                        type="password" 
                        placeholder="New Password (optional)"
                        value={editFormData.password}
                        onChange={e => setEditFormData({...editFormData, password: e.target.value})}
                        style={{ padding: '8px', borderRadius: '4px', background: 'rgba(255,255,255,0.05)', color: 'white', border: '1px solid var(--border-color)', width: '200px' }}
                      />
                      <button type="submit" style={{ padding: '8px 16px', background: 'var(--accent-success)', color: 'white', borderRadius: '4px' }}>Save</button>
                      <button type="button" onClick={() => setEditingUserId(null)} style={{ padding: '8px 16px', background: 'rgba(255,255,255,0.1)', color: 'white', borderRadius: '4px' }}>Cancel</button>
                    </form>
                  ) : (
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                      <button 
                        onClick={() => startEditing(u)}
                        style={{ padding: '8px', color: 'var(--accent-primary)', borderRadius: '4px', background: 'rgba(59, 130, 246, 0.1)' }}
                        title="Edit User"
                      >
                        <Edit2 size={16} />
                      </button>
                      {currentUser.id !== u.id && ( // Prevent self-deletion
                        <button 
                          onClick={() => handleDeleteUser(u.id)}
                          style={{ padding: '8px', color: 'var(--accent-danger)', borderRadius: '4px', background: 'rgba(239, 68, 68, 0.1)' }}
                          title="Delete User"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminDashboard;
