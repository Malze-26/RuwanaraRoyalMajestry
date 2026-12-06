const express = require('express');
const hallReservationController = require('../controllers/hallReservation.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { ROLES } = require('../constants');

const router = express.Router();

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
router.get(
  '/',
  authenticate,
  authorize(ROLES.STAFF, ROLES.ADMIN),
  hallReservationController.getAllReservations
);
router.patch(
  '/:id/quotation',
  authenticate,
  authorize(ROLES.STAFF, ROLES.ADMIN),
  hallReservationController.updateQuotation
);
router.patch(
  '/:id/confirm',
  authenticate,
  authorize(ROLES.STAFF, ROLES.ADMIN),
  hallReservationController.confirmReservation
);
router.patch(
  '/:id/reject',
  authenticate,
  authorize(ROLES.STAFF, ROLES.ADMIN),
  hallReservationController.rejectReservation
);
router.patch(
  '/:id/complete',
  authenticate,
  authorize(ROLES.STAFF, ROLES.ADMIN),
  hallReservationController.completeReservation
);
router.post(
  '/:id/deposits',
  authenticate,
  authorize(ROLES.STAFF, ROLES.ADMIN),
  hallReservationController.addDeposit
);

module.exports = router;
