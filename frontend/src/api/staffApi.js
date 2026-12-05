import axiosClient from './axiosClient';

export const staffApi = {
  getAll: (params = {}) => axiosClient.get('/staff', { params }),
  getById: (id) => axiosClient.get(`/staff/${id}`),
  create: (payload) => axiosClient.post('/staff', payload),
  update: (id, payload) => axiosClient.patch(`/staff/${id}`, payload),
  resetPassword: (id, password) => axiosClient.patch(`/staff/${id}/password`, { password }),
};
