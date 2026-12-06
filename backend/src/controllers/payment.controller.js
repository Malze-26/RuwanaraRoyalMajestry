const paymentService = require('../services/payment.service');
const { AppError, sendSuccess } = require('../utils/apiResponse');
const {
  validateId,
  validatePayment,
} = require('../validators/roomBooking.validator');

function customerId(req) {
  if (!req.user.customer) {
    throw new AppError('A customer profile is required to view payment history.', 403);
  }
  return req.user.customer.id;
}

async function create(req, res, next) {
  try {
    const payment = await paymentService.recordPayment(req.user.id, validatePayment(req.body));
    return sendSuccess(res, { statusCode: 201, message: 'Payment recorded.', data: payment });
  } catch (error) {
    return next(error);
  }
}

async function listMine(req, res, next) {
  try {
    const result = await paymentService.listCustomerPayments(customerId(req));
    return sendSuccess(res, { data: result });
  } catch (error) {
    return next(error);
  }
}

async function listPayable(req, res, next) {
  try {
    const data = await paymentService.listPayableReservations();
    return sendSuccess(res, { data });
  } catch (error) {
    return next(error);
  }
}

async function listAll(req, res, next) {
  try {
    const roomBookingId = req.query.roomBookingId
      ? validateId(req.query.roomBookingId, 'roomBookingId')
      : undefined;
    const hallReservationId = req.query.hallReservationId
      ? validateId(req.query.hallReservationId, 'hallReservationId')
      : undefined;
    if (roomBookingId && hallReservationId) {
      throw new AppError('Filter by either roomBookingId or hallReservationId, not both.', 400);
    }
    const paymentType = req.query.paymentType || undefined;
    if (paymentType && !['DEPOSIT', 'PARTIAL', 'FULL', 'REFUND'].includes(paymentType)) {
      throw new AppError('paymentType is invalid.', 400);
    }
    const paymentMethod = req.query.paymentMethod || undefined;
    if (paymentMethod && !['CASH', 'CARD', 'BANK_TRANSFER', 'ONLINE'].includes(paymentMethod)) {
      throw new AppError('paymentMethod is invalid.', 400);
    }
    const search = typeof req.query.search === 'string' ? req.query.search : '';
    const payments = await paymentService.listStaffPayments({
      roomBookingId,
      hallReservationId,
      paymentType,
      paymentMethod,
      search,
    });
    return sendSuccess(res, { data: payments });
  } catch (error) {
    return next(error);
  }
}

module.exports = { create, listMine, listPayable, listAll };
