const express = require('express');
const feedbackController = require('../controllers/feedback.controller');
const { authenticate, authorize, requireStaffMember, requirePermission } = require('../middlewares/auth.middleware');
const { ROLES } = require('../constants');

const router = express.Router();

router.get('/public', feedbackController.listPublicFeedback);

router.post('/', authenticate, authorize(ROLES.CUSTOMER), feedbackController.createFeedback);
router.get('/my', authenticate, authorize(ROLES.CUSTOMER), feedbackController.listMyFeedback);

router.get('/', authenticate, requireStaffMember, requirePermission('manageEnquiries'), feedbackController.listAllFeedback);
router.patch('/:id', authenticate, requireStaffMember, requirePermission('manageEnquiries'), feedbackController.moderateFeedback);
router.patch('/:id/moderation', authenticate, requireStaffMember, requirePermission('manageEnquiries'), feedbackController.moderateFeedback);
router.delete('/:id', authenticate, requireStaffMember, requirePermission('manageEnquiries'), feedbackController.deleteFeedback);

module.exports = router;
