const roomBookingService = require('../services/roomBooking.service');
const {
  validateAvailabilitySearch,
  validateCalendarRange,
  validateDecision,
  validateId,
  validateRoomBooking,
} = require('../validators/roomBooking.validator');
const { AppError, sendSuccess } = require('../utils/apiResponse');

function customerId(req) {
  if (!req.user.customer) {
    throw new AppError('A customer profile is required to use room booking.', 403);
  }
  return req.user.customer.id;
}

async function listAvailableRooms(req, res, next) {
  try {
    const query = validateAvailabilitySearch(req.query);
    const result = await roomBookingService.findAvailableRooms(query);
    return sendSuccess(res, { message: 'Available rooms retrieved.', data: result });
  } catch (error) {
    return next(error);
  }
}

async function checkAvailability(req, res, next) {
  try {
    const roomId = validateId(req.query.roomId, 'roomId');
    const query = validateAvailabilitySearch(req.query);
    const result = await roomBookingService.checkRoomAvailability({
      roomId,
      checkInDate: query.checkInDate,
      checkOutDate: query.checkOutDate,
    });
    return sendSuccess(res, { message: 'Room availability checked.', data: result });
  } catch (error) {
    return next(error);
  }
}

async function bookedDates(req, res, next) {
  try {
    const result = await roomBookingService.getRoomBookedDates(validateCalendarRange(req.query));
    return sendSuccess(res, { message: 'Room calendar retrieved.', data: result });
  } catch (error) {
    return next(error);
  }
}

async function create(req, res, next) {
  try {
    const booking = await roomBookingService.createRoomBooking(
      customerId(req),
      validateRoomBooking(req.body)
    );
    return sendSuccess(res, { statusCode: 201, message: 'Room held. Complete the payment to confirm it.', data: booking });
  } catch (error) {
    return next(error);
  }
}

async function listMine(req, res, next) {
  try {
    const bookings = await roomBookingService.listCustomerBookings(customerId(req));
    return sendSuccess(res, { data: bookings });
  } catch (error) {
    return next(error);
  }
}

async function listAll(req, res, next) {
  try {
    const status = req.query.status;
    if (status && !['PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'CHECKED_IN', 'CHECKED_OUT'].includes(status)) {
      throw new AppError('status is invalid.', 400);
    }
    const parseFilterDate = (value, field) => {
      if (!value) return undefined;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        throw new AppError(`${field} must use YYYY-MM-DD format.`, 400);
      }
      const date = new Date(`${value}T00:00:00.000Z`);
      if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
        throw new AppError(`${field} must be a valid calendar date.`, 400);
      }
      return date;
    };
    const from = parseFilterDate(req.query.from, 'from');
    const to = parseFilterDate(req.query.to, 'to');
    if (from && to && from > to) {
      throw new AppError('from must be on or before to.', 400);
    }
    const search = typeof req.query.search === 'string' ? req.query.search : '';
    const bookings = await roomBookingService.listStaffBookings({ status, from, to, search });
    return sendSuccess(res, { data: bookings });
  } catch (error) {
    return next(error);
  }
}

async function confirm(req, res, next) {
  try {
    const booking = await roomBookingService.confirmRoomBooking(
      validateId(req.params.id),
      req.user.id
    );
    return sendSuccess(res, { message: 'Room booking confirmed.', data: booking });
  } catch (error) {
    return next(error);
  }
}

async function changeRequest(req, res, next) {
  try {
    const booking = await roomBookingService.updatePendingRoomBooking(
      validateId(req.params.id),
      customerId(req),
      req.user.id,
      validateRoomBooking(req.body)
    );
    return sendSuccess(res, { message: 'Pending room booking updated.', data: booking });
  } catch (error) {
    return next(error);
  }
}

async function reject(req, res, next) {
  try {
    const booking = await roomBookingService.rejectRoomBooking(
      validateId(req.params.id),
      req.user.id,
      validateDecision(req.body)
    );
    return sendSuccess(res, { message: 'Room booking rejected.', data: booking });
  } catch (error) {
    return next(error);
  }
}

async function cancel(req, res, next) {
  try {
    const booking = await roomBookingService.cancelRoomBooking(
      validateId(req.params.id),
      customerId(req),
      req.user.id
    );
    return sendSuccess(res, { message: 'Room booking cancelled.', data: booking });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listAvailableRooms,
  checkAvailability,
  bookedDates,
  create,
  listMine,
  listAll,
  changeRequest,
  confirm,
  reject,
  cancel,
};
