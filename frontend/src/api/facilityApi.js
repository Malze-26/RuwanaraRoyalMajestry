import axiosClient from './axiosClient';

export const getFacilities = (params) =>
  axiosClient.get('/facilities', { params }).then((res) => res.data.data);
