const express = require('express');
const { authenticate, authorize, requirePermission } = require('../middlewares/auth.middleware');
const { ROLES } = require('../constants');
const { AppError } = require('../utils/apiResponse');
const controller = require('../controllers/roomBooking.controller');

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

// Public availability search & room check
router.get('/available-rooms', controller.listAvailableRooms);
router.get('/availability', controller.checkAvailability);
router.get('/booked-dates', controller.bookedDates);

// Protected routes
router.use(authenticate);

router.post('/', authorize(ROLES.CUSTOMER), controller.create);
router.get('/my', authorize(ROLES.CUSTOMER), controller.listMine);
router.patch('/:id/change-request', authorize(ROLES.CUSTOMER), controller.changeRequest);
router.patch('/:id/cancel', authorize(ROLES.CUSTOMER), controller.cancel);

router.get('/', requireStaffMember, requirePermission('manageBookings'), controller.listAll);
router.patch('/:id/confirm', requireStaffMember, requirePermission('manageBookings'), controller.confirm);
router.patch('/:id/reject', requireStaffMember, requirePermission('manageBookings'), controller.reject);

module.exports = router;
