import axiosClient from './axiosClient';

export const reportApi = {
  getOverview: () => axiosClient.get('/reports/overview'),
  getSummary: (params = {}) => axiosClient.get('/reports/summary', { params }),
};

export function extractApiError(error, fallback = 'Something went wrong. Please try again.') {
  return error?.response?.data?.message || error?.message || fallback;
}
