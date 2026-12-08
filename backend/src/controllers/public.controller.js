const publicService = require('../services/public.service');
const { AppError, sendSuccess } = require('../utils/apiResponse');

const handle = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const getHome = handle(async (req, res) => {
    const data = await publicService.getHomeData();
    return sendSuccess(res, { message: 'Home page data retrieved successfully.', data });
});

const getHotelInfo = handle(async (req, res) => {
    const data = await publicService.getHotelInfo();
    return sendSuccess(res, { message: 'Hotel information retrieved successfully.', data });
});

const getAbout = handle(async (req, res) => {
    const data = await publicService.getAbout();
    return sendSuccess(res, { message: 'About content retrieved successfully.', data });
});

const getHeroSlides = handle(async (req, res) => {
    const data = await publicService.getHeroSlides();
    return sendSuccess(res, { message: 'Hero slides retrieved successfully.', data });
});

const getHighlights = handle(async (req, res) => {
    const data = await publicService.getHighlights();
    return sendSuccess(res, { message: 'Highlights retrieved successfully.', data });
});

const getTestimonials = handle(async (req, res) => {
    const data = await publicService.getFeaturedTestimonials();
    return sendSuccess(res, { message: 'Testimonials retrieved successfully.', data });
});

const getGallery = handle(async (req, res) => {
    const data = await publicService.getGallery(req.query.category);
    return sendSuccess(res, { message: 'Gallery images retrieved successfully.', data });
});

const getFacilities = handle(async (req, res) => {
    const data = await publicService.getFacilities();
    return sendSuccess(res, { message: 'Facilities retrieved successfully.', data });
});

const getFacilityById = handle(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        throw new AppError('Facility id must be a positive integer.', 400);
    }
    const data = await publicService.getFacilityById(id);
    return sendSuccess(res, { message: 'Facility retrieved successfully.', data });
});

const getFaqs = handle(async (req, res) => {
    const data = await publicService.getFaqs();
    return sendSuccess(res, { message: 'FAQs retrieved successfully.', data });
});

const getSocialLinks = handle(async (req, res) => {
    const data = await publicService.getSocialLinks();
    return sendSuccess(res, { message: 'Social links retrieved successfully.', data });
});

const createEnquiry = handle(async (req, res) => {
    const data = await publicService.createEnquiry(req.body);
    return sendSuccess(res, {
        statusCode: 201,
        message: 'Your enquiry has been received. We will get back to you soon.',
        data,
    });
});

module.exports = {
    getHome,
    getHotelInfo,
    getAbout,
    getHeroSlides,
    getHighlights,
    getTestimonials,
    getGallery,
    getFacilities,
    getFacilityById,
    getFaqs,
    getSocialLinks,
    createEnquiry,
};
