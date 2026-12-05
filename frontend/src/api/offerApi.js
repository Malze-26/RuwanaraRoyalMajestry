import axiosClient from './axiosClient';

export const offerApi = {
  // public
  listLive: (params = {}) => axiosClient.get('/offers', { params }).then((r) => r.data.data),
  // logged-in customer: price a promo code
  validateCode: (code, service, amount) => axiosClient.get('/offers/validate-code', { params: { code, service, amount } }).then((r) => r.data.data),
  // staff / admin
  listManage: () => axiosClient.get('/offers/manage').then((r) => r.data.data),
  create: (payload) => axiosClient.post('/offers', payload).then((r) => r.data.data),
  update: (id, payload) => axiosClient.patch(`/offers/${id}`, payload).then((r) => r.data.data),
  setActive: (id, isActive) => axiosClient.patch(`/offers/${id}/status`, { isActive }).then((r) => r.data.data),
  remove: (id) => axiosClient.delete(`/offers/${id}`),
  // marketing
  audience: () => axiosClient.get('/marketing/audience').then((r) => r.data.data),
  sendCampaign: (id) => axiosClient.post(`/marketing/offers/${id}/send-email`).then((r) => r.data.data),
};

export const apiErrorMessage = (err) => {
  const d = err.response?.data;
  return d?.errors?.length ? d.errors.join(' · ') : d?.message || err.message || 'Something went wrong';
};
