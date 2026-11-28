const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const apiUrl = (endpoint) => `${API_BASE_URL}${endpoint}`;

export const getAuthHeaders = () => ({
  Authorization: `Bearer ${sessionStorage.getItem('token')}`,
  'Content-Type': 'application/json'
});