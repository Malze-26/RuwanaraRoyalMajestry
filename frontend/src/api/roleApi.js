import axiosClient from './axiosClient';

export const roleApi = {
  getAll: () => axiosClient.get('/roles'),
  getById: (id) => axiosClient.get(`/roles/${id}`),
  create: (payload) => axiosClient.post('/roles', payload),
  update: (id, payload) => axiosClient.patch(`/roles/${id}`, payload),
  remove: (id) => axiosClient.delete(`/roles/${id}`),
};
