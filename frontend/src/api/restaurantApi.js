import axiosClient from './axiosClient';

export const getRestaurants = (params) =>
  axiosClient.get('/restaurants', { params }).then((res) => res.data.data);

export const getMenuByRestaurant = (restaurantId) =>
  axiosClient.get(`/menus/restaurant/${restaurantId}`).then((res) => res.data.data);
