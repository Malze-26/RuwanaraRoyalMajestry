import axiosClient from './axiosClient';

const API_ORIGIN = (
  import.meta.env.VITE_API_BASE_URL || (import.meta.env.PROD ? '/api/v1' : 'http://localhost:5000/api/v1')
).replace(/\/api\/v1\/?$/, '');

export function resolveRoomImageUrl(url) {
  if (!url) return '/images/hotel/guest-room.jpg';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('/images/') || url.startsWith('/assets/')) return url;
  return `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
}

export function formatLkr(value) {
  return `LKR ${Number(value || 0).toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatUtcDate(dateValue) {
  if (!dateValue) return '—';
  const iso = typeof dateValue === 'string' ? dateValue : new Date(dateValue).toISOString();
  const datePart = iso.slice(0, 10);
  const parsed = new Date(`${datePart}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return datePart;
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function toIsoDateOnly(dateValue) {
  if (!dateValue) return '';
  if (typeof dateValue === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateValue)) {
    return dateValue.slice(0, 10);
  }
  const d = new Date(dateValue);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
}

export function todayIsoUtc() {
  return new Date().toISOString().slice(0, 10);
}

export function calculateNights(checkInDate, checkOutDate) {
  if (!checkInDate || !checkOutDate) return 0;
  const start = new Date(`${toIsoDateOnly(checkInDate)}T00:00:00.000Z`);
  const end = new Date(`${toIsoDateOnly(checkOutDate)}T00:00:00.000Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  const diff = Math.round((end.getTime() - start.getTime()) / 86400000);
  return diff > 0 ? diff : 0;
}

// Instant booking rules (same numbers as the server).
export const PAYMENT_HOLD_MINUTES = 15;
export const MIN_DEPOSIT_PERCENT = 30;

/** Smallest first payment that confirms a booking, rounded up to the cent (whole-cent maths). */
export function minimumDeposit(total) {
  const cents = Math.round(Number(total || 0) * 100);
  return Math.ceil((cents * MIN_DEPOSIT_PERCENT) / 100) / 100;
}

export function addDaysIso(isoDate, days) {
  const d = new Date(`${isoDate}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) return '';
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export const BOOKING_STATUS_BADGES = {
  PENDING: 'border-amber-200 bg-amber-50 text-amber-800',
  CONFIRMED: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  CHECKED_IN: 'border-sky-200 bg-sky-50 text-sky-800',
  CHECKED_OUT: 'border-stone-200 bg-stone-100 text-stone-700',
  REJECTED: 'border-rose-200 bg-rose-50 text-rose-700',
  CANCELLED: 'border-stone-200 bg-stone-100 text-stone-500',
};

export const PAYMENT_SUMMARY_BADGES = {
  UNPAID: 'border-amber-200 bg-amber-50 text-amber-800',
  DEPOSIT_PAID: 'border-sky-200 bg-sky-50 text-sky-800',
  PARTIALLY_PAID: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  PAID: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  REFUND_REVIEW: 'border-purple-200 bg-purple-50 text-purple-800',
  CANCELLED: 'border-stone-200 bg-stone-100 text-stone-500',
};

export const bookingApi = {
  searchAvailableRooms: async (params) => {
    const res = await axiosClient.get('/room-bookings/available-rooms', { params });
    return res.data?.data;
  },
  checkAvailability: async (params) => {
    const res = await axiosClient.get('/room-bookings/availability', { params });
    return res.data?.data;
  },
  getBookedDates: async ({ roomId, from, to }) => {
    const res = await axiosClient.get('/room-bookings/booked-dates', { params: { roomId, from, to } });
    return res.data?.data;
  },
  createBooking: async (payload) => {
    const res = await axiosClient.post('/room-bookings', payload);
    return res.data?.data;
  },
  getMyBookings: async () => {
    const res = await axiosClient.get('/room-bookings/my');
    return res.data?.data || [];
  },
  updatePendingBooking: async (id, payload) => {
    const res = await axiosClient.patch(`/room-bookings/${id}/change-request`, payload);
    return res.data?.data;
  },
  cancelBooking: async (id) => {
    const res = await axiosClient.patch(`/room-bookings/${id}/cancel`);
    return res.data?.data;
  },
  getAllBookings: async (params = {}) => {
    const res = await axiosClient.get('/room-bookings', { params });
    return res.data?.data || [];
  },
  confirmBooking: async (id) => {
    const res = await axiosClient.patch(`/room-bookings/${id}/confirm`);
    return res.data?.data;
  },
  rejectBooking: async (id, reason) => {
    const res = await axiosClient.patch(`/room-bookings/${id}/reject`, { reason });
    return res.data?.data;
  },
  getAssignableRooms: async (bookingId) => {
    const res = await axiosClient.get(`/room-assignments/available-rooms/${bookingId}`);
    return res.data?.data || [];
  },
  assignRoom: async (payload) => {
    const res = await axiosClient.post('/room-assignments', payload);
    return res.data?.data;
  },
  checkIn: async (assignmentId) => {
    const res = await axiosClient.patch(`/room-assignments/${assignmentId}/check-in`);
    return res.data?.data;
  },
  checkOut: async (assignmentId) => {
    const res = await axiosClient.patch(`/room-assignments/${assignmentId}/check-out`);
    return res.data?.data;
  },
};

export default bookingApi;
