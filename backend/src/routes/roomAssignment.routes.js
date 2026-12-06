const express = require('express');
const { authenticate, requirePermission } = require('../middlewares/auth.middleware');
const { ROLES } = require('../constants');
const { AppError } = require('../utils/apiResponse');
const controller = require('../controllers/roomAssignment.controller');

const router = express.Router();

function requireStaffMember(req, res, next) {
  if (!req.user || !req.user.role) {
    return next(new AppError('Authentication required.', 401));
  }
  if (req.user.role.name === ROLES.CUSTOMER) {
    return next(new AppError('You do not have permission to perform this action.', 403));
  }
  return next();
}

router.use(authenticate, requireStaffMember, requirePermission('manageBookings'));
router.get('/available-rooms/:bookingId', controller.listAvailableForBooking);
router.post('/', controller.create);
router.patch('/:id/check-in', controller.checkIn);
router.patch('/:id/check-out', controller.checkOut);

module.exports = router;
