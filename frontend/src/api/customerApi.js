import axiosClient from './axiosClient';

export const customerApi = {
  // Customer profile & unified dashboard
  getProfile: () => axiosClient.get('/customers/profile'),
  updateProfile: (payload) => axiosClient.patch('/customers/profile', payload),
  getDashboard: () => axiosClient.get('/customers/dashboard'),

  // Booking change / cancel actions from customer portal
  requestRoomBookingChange: (id, payload) => axiosClient.patch(`/room-bookings/${id}/change-request`, payload),
  cancelRoomBooking: (id) => axiosClient.patch(`/room-bookings/${id}/cancel`),
  requestHallReservationChange: (id, payload) => axiosClient.patch(`/hall-reservations/${id}/change-request`, payload),
  cancelHallReservation: (id) => axiosClient.patch(`/hall-reservations/${id}/cancel`),

  // Enquiries
  createEnquiry: (payload) => axiosClient.post('/enquiries', payload),
  getMyEnquiries: () => axiosClient.get('/enquiries/my'),
  getAllEnquiries: (params = {}) => axiosClient.get('/enquiries', { params }),
  respondEnquiry: (id, payload) => axiosClient.patch(`/enquiries/${id}/respond`, payload),

  // Feedback
  getPublicFeedback: (params = {}) => axiosClient.get('/feedback/public', { params }),
  createFeedback: (payload) => axiosClient.post('/feedback', payload),
  getMyFeedback: () => axiosClient.get('/feedback/my'),
  getAllFeedback: (params = {}) => axiosClient.get('/feedback', { params }),
  moderateFeedback: (id, payload) => axiosClient.patch(`/feedback/${id}/moderation`, payload),
  deleteFeedback: (id) => axiosClient.delete(`/feedback/${id}`),

  // Complaints
  createComplaint: (payload) => axiosClient.post('/complaints', payload),
  getMyComplaints: () => axiosClient.get('/complaints/my'),
  getAllComplaints: (params = {}) => axiosClient.get('/complaints', { params }),
  updateComplaint: (id, payload) => axiosClient.patch(`/complaints/${id}`, payload),

  // Staff CRM customer directory
  listCustomers: (params = {}) => axiosClient.get('/customers', { params }),
  getCustomerById: (id) => axiosClient.get(`/customers/${id}`),
};
