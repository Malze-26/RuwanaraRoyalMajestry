import axiosClient from './axiosClient';

export const notificationApi = {
  list: (params = {}) => axiosClient.get('/notifications', { params }).then((r) => r.data.data),
  unreadCount: () => axiosClient.get('/notifications/unread-count').then((r) => r.data.data.count),
  markRead: (id) => axiosClient.patch(`/notifications/${id}/read`),
  markAllRead: () => axiosClient.patch('/notifications/read-all'),
  remove: (id) => axiosClient.delete(`/notifications/${id}`),
};
