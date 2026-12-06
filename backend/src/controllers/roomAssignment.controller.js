const roomBookingService = require('../services/roomBooking.service');
const { validateAssignment, validateId } = require('../validators/roomBooking.validator');
const { sendSuccess } = require('../utils/apiResponse');

async function listAvailableForBooking(req, res, next) {
  try {
    const rooms = await roomBookingService.listAssignableRoomsForBooking(
      validateId(req.params.bookingId, 'bookingId')
    );
    return sendSuccess(res, { data: rooms });
  } catch (error) {
    return next(error);
  }
}

async function create(req, res, next) {
  try {
    const assignment = await roomBookingService.createRoomAssignment(
      req.user.id,
      validateAssignment(req.body)
    );
    return sendSuccess(res, { statusCode: 201, message: 'Room assigned to booking.', data: assignment });
  } catch (error) {
    return next(error);
  }
}

async function checkIn(req, res, next) {
  try {
    const assignment = await roomBookingService.updateRoomAssignment(
      validateId(req.params.id),
      'check-in',
      req.user.id
    );
    return sendSuccess(res, { message: 'Guest checked in.', data: assignment });
  } catch (error) {
    return next(error);
  }
}

async function checkOut(req, res, next) {
  try {
    const assignment = await roomBookingService.updateRoomAssignment(
      validateId(req.params.id),
      'check-out',
      req.user.id
    );
    return sendSuccess(res, { message: 'Guest checked out.', data: assignment });
  } catch (error) {
    return next(error);
  }
}

module.exports = { listAvailableForBooking, create, checkIn, checkOut };
