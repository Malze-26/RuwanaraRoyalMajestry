const express = require('express');
const hallReservationController = require('../controllers/hallReservation.controller');
const { authenticate, authorize, requireStaffMember, requirePermission } = require('../middlewares/auth.middleware');
const { ROLES } = require('../constants');

const router = express.Router();
const staffAccess = [authenticate, requireStaffMember, requirePermission('manageReservations')];

// Customer endpoints
router.post(
  '/',
  authenticate,
  authorize(ROLES.CUSTOMER),
  hallReservationController.createReservation
);
router.get(
  '/my',
  authenticate,
  authorize(ROLES.CUSTOMER),
  hallReservationController.getMyReservations
);
router.patch(
  '/:id/change-request',
  authenticate,
  authorize(ROLES.CUSTOMER),
  hallReservationController.requestReservationChange
);
router.patch(
  '/:id/cancel',
  authenticate,
  authorize(ROLES.CUSTOMER),
  hallReservationController.cancelMyReservation
);

// Staff & Admin endpoints
router.get('/', ...staffAccess, hallReservationController.getAllReservations);
router.post('/from-visit/:visitId', ...staffAccess, hallReservationController.createReservationFromVisit);
router.patch('/:id/quotation', ...staffAccess, hallReservationController.updateQuotation);
router.patch('/:id/confirm', ...staffAccess, hallReservationController.confirmReservation);
router.patch('/:id/reject', ...staffAccess, hallReservationController.rejectReservation);
router.patch('/:id/complete', ...staffAccess, hallReservationController.completeReservation);
router.post('/:id/deposits', ...staffAccess, hallReservationController.addDeposit);

module.exports = router;
