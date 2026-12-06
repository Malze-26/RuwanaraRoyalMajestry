import axiosClient from './axiosClient';

export const PAYMENT_TYPE_LABELS = {
  DEPOSIT: 'Deposit',
  PARTIAL: 'Partial',
  FULL: 'Full Settlement',
  REFUND: 'Refund',
};

export const PAYMENT_METHOD_LABELS = {
  CASH: 'Cash',
  CARD: 'Card',
  BANK_TRANSFER: 'Bank Transfer',
  ONLINE: 'Online',
};

export const PAYMENT_STATUS_BADGES = {
  COMPLETED: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  PENDING: 'border-amber-200 bg-amber-50 text-amber-800',
  FAILED: 'border-rose-200 bg-rose-50 text-rose-700',
  REFUNDED: 'border-purple-200 bg-purple-50 text-purple-800',
};

export const PAYMENT_TYPE_BADGES = {
  DEPOSIT: 'border-sky-200 bg-sky-50 text-sky-800',
  PARTIAL: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  FULL: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  REFUND: 'border-rose-200 bg-rose-50 text-rose-700',
};

export const paymentApi = {
  getGatewayConfig: async () => {
    const res = await axiosClient.get('/payments/gateway-config');
    return res.data?.data;
  },
  initiateOnlinePayment: async (payload) => {
    const res = await axiosClient.post('/payments/online/initiate', payload);
    return res.data?.data;
  },
  completeSandboxPayment: async (paymentId, payload) => {
    const res = await axiosClient.post(`/payments/online/${paymentId}/complete`, payload);
    return res.data?.data;
  },
  getMyPayments: async () => {
    const res = await axiosClient.get('/payments/my');
    return res.data?.data || { payments: [], balances: [] };
  },
  getPayableReservations: async () => {
    const res = await axiosClient.get('/payments/payable-reservations');
    return res.data?.data || { roomBookings: [], hallReservations: [] };
  },
  getAllPayments: async (params = {}) => {
    const res = await axiosClient.get('/payments', { params });
    return res.data?.data || [];
  },
  recordPayment: async (payload) => {
    const res = await axiosClient.post('/payments', payload);
    return res.data?.data;
  },
};

export default paymentApi;
