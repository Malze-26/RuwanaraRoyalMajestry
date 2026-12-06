import axiosClient from './axiosClient';

// Every public endpoint returns { success, message, data }. Return only data.
const unwrap = (request) => request.then((response) => response.data.data);

export const getHome = () => unwrap(axiosClient.get('/public/home'));
export const getHotelInfo = () => unwrap(axiosClient.get('/public/hotel-info'));
export const getAbout = () => unwrap(axiosClient.get('/public/about'));
export const getSocialLinks = () => unwrap(axiosClient.get('/public/social-links'));
export const getFaqs = () => unwrap(axiosClient.get('/public/faqs'));
export const getFacilities = () => unwrap(axiosClient.get('/public/facilities'));
export const getFacilityById = (id) => unwrap(axiosClient.get(`/public/facilities/${id}`));

export const getGallery = (category) =>
    unwrap(axiosClient.get('/public/gallery', { params: category ? { category } : {} }));

export const createEnquiry = (payload) => unwrap(axiosClient.post('/public/enquiries', payload));