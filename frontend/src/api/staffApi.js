import axiosClient from './axiosClient';

const DEFAULT_API_BASE = import.meta.env.PROD ? '/api/v1' : 'http://localhost:5000/api/v1';
const BASE = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || DEFAULT_API_BASE;

async function request(path, method = 'GET', body) {
  const token = localStorage.getItem('staff_token') || localStorage.getItem('token');
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = Array.isArray(json.errors)
      ? ': ' + json.errors.map((e) => e.message || e).join(', ')
      : '';
    throw new Error((json.message || `Request failed (${res.status})`) + detail);
  }
  return json.data;
}

const crud = (resource) => ({
  list: () => request(`/${resource}/admin/all`),
  create: (data) => request(`/${resource}`, 'POST', data),
  update: (id, data) => request(`/${resource}/${id}`, 'PUT', data),
  remove: (id) => request(`/${resource}/${id}`, 'DELETE'),
});

// Member 6 — Restaurant, Menu & Facility staff management APIs
export const restaurantsApi = crud('restaurants');
export const facilitiesApi = crud('facilities');

export const menuApi = {
  getByRestaurant: (restaurantId) => request(`/menus/restaurant/${restaurantId}/admin`),
  createCategory: (data) => request('/menus/categories', 'POST', data),
  updateCategory: (id, data) => request(`/menus/categories/${id}`, 'PUT', data),
  deleteCategory: (id) => request(`/menus/categories/${id}`, 'DELETE'),
  createItem: (data) => request('/menus/items', 'POST', data),
  updateItem: (id, data) => request(`/menus/items/${id}`, 'PUT', data),
  deleteItem: (id) => request(`/menus/items/${id}`, 'DELETE'),
};

// Member 7 — Staff user management APIs
export const staffApi = {
  getAll: (params = {}) => axiosClient.get('/staff', { params }),
  getById: (id) => axiosClient.get(`/staff/${id}`),
  create: (payload) => axiosClient.post('/staff', payload),
  update: (id, payload) => axiosClient.patch(`/staff/${id}`, payload),
  resetPassword: (id, password) => axiosClient.patch(`/staff/${id}/password`, { password }),
};
