const express = require('express');
const feedbackController = require('../controllers/feedback.controller');
const { authenticate, authorize, requirePermission } = require('../middlewares/auth.middleware');
const { ROLES } = require('../constants');

const router = express.Router();

router.get('/public', feedbackController.listPublicFeedback);

router.post('/', authenticate, authorize(ROLES.CUSTOMER), feedbackController.createFeedback);
router.get('/my', authenticate, authorize(ROLES.CUSTOMER), feedbackController.listMyFeedback);

router.get('/', authenticate, authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageEnquiries'), feedbackController.listAllFeedback);
router.patch('/:id', authenticate, authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageEnquiries'), feedbackController.moderateFeedback);
router.patch('/:id/moderation', authenticate, authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageEnquiries'), feedbackController.moderateFeedback);

module.exports = router;
