import axiosClient from './axiosClient';

const ROOMS_BASE = '/rooms';

export const roomApi = {
  // Public: Get filtered/searched active rooms
  getRooms: async (params = {}) => {
    const response = await axiosClient.get(ROOMS_BASE, { params });
    return response.data;
  },

  // Public: Get single room details (images, recent status audits)
  getRoomById: async (id) => {
    const response = await axiosClient.get(`${ROOMS_BASE}/${id}`);
    return response.data;
  },

  // Admin / Staff: Create new room
  createRoom: async (payload) => {
    const response = await axiosClient.post(ROOMS_BASE, payload);
    return response.data;
  },

  // Admin / Staff: Update room details
  updateRoom: async (id, payload) => {
    const response = await axiosClient.patch(`${ROOMS_BASE}/${id}`, payload);
    return response.data;
  },

  // Admin / Staff: Update room status (creates RoomStatusAuditLog entry)
  updateRoomStatus: async (id, payload) => {
    const response = await axiosClient.patch(`${ROOMS_BASE}/${id}/status`, payload);
    return response.data;
  },

  // Admin / Staff: Get status audit history for a room
  getRoomStatusHistory: async (id) => {
    const response = await axiosClient.get(`${ROOMS_BASE}/${id}/status-history`);
    return response.data;
  },

  // Admin / Staff: Add image to room
  addRoomImage: async (id, payload) => {
    const response = await axiosClient.post(`${ROOMS_BASE}/${id}/images`, payload);
    return response.data;
  },

  // Admin / Staff: Delete room image
  deleteRoomImage: async (roomId, imageId) => {
    const response = await axiosClient.delete(`${ROOMS_BASE}/${roomId}/images/${imageId}`);
    return response.data;
  },

  // Admin / Staff: Soft delete room (sets isActive: false, status: INACTIVE)
  deleteRoom: async (id) => {
    const response = await axiosClient.delete(`${ROOMS_BASE}/${id}`);
    return response.data;
  },
};

export default roomApi;