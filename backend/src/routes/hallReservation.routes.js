const express = require('express');
const hallReservationController = require('../controllers/hallReservation.controller');
const { authenticate, authorize, requirePermission } = require('../middlewares/auth.middleware');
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
  authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageReservations'),
  hallReservationController.getAllReservations
);
router.post(
  '/from-visit/:visitId',
  authenticate,
  authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageReservations'),
  hallReservationController.createReservationFromVisit
);
router.patch(
  '/:id/quotation',
  authenticate,
  authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageReservations'),
  hallReservationController.updateQuotation
);
router.patch(
  '/:id/confirm',
  authenticate,
  authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageReservations'),
  hallReservationController.confirmReservation
);
router.patch(
  '/:id/reject',
  authenticate,
  authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageReservations'),
  hallReservationController.rejectReservation
);
router.patch(
  '/:id/complete',
  authenticate,
  authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageReservations'),
  hallReservationController.completeReservation
);
router.post(
  '/:id/deposits',
  authenticate,
  authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageReservations'),
  hallReservationController.addDeposit
);

module.exports = router;
