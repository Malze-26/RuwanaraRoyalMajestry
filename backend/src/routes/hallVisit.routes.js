const express = require('express');
const hallVisitController = require('../controllers/hallVisit.controller');
const { authenticate, authorize, requireStaffMember, requirePermission } = require('../middlewares/auth.middleware');
const { ROLES } = require('../constants');

const router = express.Router();
const customer = [authenticate, authorize(ROLES.CUSTOMER)];
const staff = [authenticate, requireStaffMember, requirePermission('manageReservations')];

// Public: which viewing slots are free for a hall on a date
router.get('/slots', hallVisitController.getSlots);

// Customer endpoints
router.post('/', ...customer, hallVisitController.createVisit);
router.get('/my', ...customer, hallVisitController.getMyVisits);
router.patch('/:id/cancel', ...customer, hallVisitController.cancelMyVisit);

// Staff & Admin endpoints
router.get('/', ...staff, hallVisitController.getAllVisits);
router.patch('/:id/confirm', ...staff, hallVisitController.confirmVisit);
router.patch('/:id/reschedule', ...staff, hallVisitController.rescheduleVisit);
router.patch('/:id/staff-cancel', ...staff, hallVisitController.cancelVisitByStaff);
router.patch('/:id/outcome', ...staff, hallVisitController.recordOutcome);

module.exports = router;
