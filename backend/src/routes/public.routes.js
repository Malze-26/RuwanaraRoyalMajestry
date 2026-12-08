const express = require('express');
const publicController = require('../controllers/public.controller');

const router = express.Router();

// Public Website & Hotel Information. No authentication required.
router.get('/home', publicController.getHome);
router.get('/hotel-info', publicController.getHotelInfo);
router.get('/about', publicController.getAbout);
router.get('/hero-slides', publicController.getHeroSlides);
router.get('/highlights', publicController.getHighlights);
router.get('/testimonials', publicController.getTestimonials);
router.get('/gallery', publicController.getGallery);
router.get('/facilities', publicController.getFacilities);
router.get('/facilities/:id', publicController.getFacilityById);
router.get('/faqs', publicController.getFaqs);
router.get('/social-links', publicController.getSocialLinks);
router.post('/enquiries', publicController.createEnquiry);

module.exports = router;