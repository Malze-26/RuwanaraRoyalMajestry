const express = require('express');
const { authenticate, authorize, requirePermission } = require('../middlewares/auth.middleware');
const { ROLES } = require('../constants');
const controller = require('../controllers/roomAssignment.controller');

const router = express.Router();
router.use(authenticate, authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageBookings'));
router.post('/', controller.create);
router.patch('/:id/check-in', controller.checkIn);
router.patch('/:id/check-out', controller.checkOut);

module.exports = router;
