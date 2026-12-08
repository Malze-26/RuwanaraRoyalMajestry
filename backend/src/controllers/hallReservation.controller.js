const { sendSuccess } = require('../utils/apiResponse');
const hallReservationService = require('../services/hallReservation.service');
const { parsePositiveInt } = require('../validators/hall.validator');
const {
  validateCreateHallReservation,
  validateChangeRequest,
  validateStaffListQuery,
  validateStaffQuotation,
  validateRejectBody,
  validateRecordDeposit,
} = require('../validators/hallReservation.validator');

async function createReservationFromVisit(req, res, next) {
  try {
    const visitId = parsePositiveInt(req.params.visitId, 'visitId');
    // The hall comes from the visit, so the shared validator gets a placeholder hallId.
    const payload = validateCreateHallReservation({ ...req.body, hallId: 1 });
    const reservation = await hallReservationService.createReservationFromVisit(req.user, visitId, payload);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Hall reservation created from visit.',
      data: { reservation },
    });
  } catch (error) {
    return next(error);
  }
}

async function createReservation(req, res, next) {
  try {
    const payload = validateCreateHallReservation(req.body);
    const reservation = await hallReservationService.createHallReservation(req.user, payload);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Hall reservation request submitted successfully.',
      data: { reservation },
    });
  } catch (error) {
    return next(error);
  }
}

async function getMyReservations(req, res, next) {
  try {
    const reservations = await hallReservationService.listMyHallReservations(req.user);
    return sendSuccess(res, {
      message: 'Customer hall reservations retrieved.',
      data: { reservations },
    });
  } catch (error) {
    return next(error);
  }
}

async function requestReservationChange(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'reservationId');
    const updates = validateChangeRequest(req.body);
    const reservation = await hallReservationService.submitCustomerChangeRequest(req.user, id, updates);
    return sendSuccess(res, {
      message: 'Hall reservation updated successfully.',
      data: { reservation },
    });
  } catch (error) {
    return next(error);
  }
}

async function cancelMyReservation(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'reservationId');
    const reservation = await hallReservationService.cancelCustomerHallReservation(req.user, id);
    return sendSuccess(res, {
      message: 'Hall reservation cancelled.',
      data: { reservation },
    });
  } catch (error) {
    return next(error);
  }
}

async function getAllReservations(req, res, next) {
  try {
    const filters = validateStaffListQuery(req.query);
    const reservations = await hallReservationService.listAllHallReservations(filters);
    return sendSuccess(res, {
      message: 'All hall reservations retrieved.',
      data: { reservations },
    });
  } catch (error) {
    return next(error);
  }
}

async function updateQuotation(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'reservationId');
    const payload = validateStaffQuotation(req.body);
    const reservation = await hallReservationService.updateStaffQuotation(req.user, id, payload);
    return sendSuccess(res, {
      message: 'Hall reservation quotation updated.',
      data: { reservation },
    });
  } catch (error) {
    return next(error);
  }
}

async function confirmReservation(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'reservationId');
    const reservation = await hallReservationService.confirmHallReservation(req.user, id);
    return sendSuccess(res, {
      message: 'Hall reservation confirmed.',
      data: { reservation },
    });
  } catch (error) {
    return next(error);
  }
}

async function rejectReservation(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'reservationId');
    const { rejectionReason } = validateRejectBody(req.body);
    const reservation = await hallReservationService.rejectHallReservation(
      req.user,
      id,
      rejectionReason
    );
    return sendSuccess(res, {
      message: 'Hall reservation rejected.',
      data: { reservation },
    });
  } catch (error) {
    return next(error);
  }
}

async function completeReservation(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'reservationId');
    const reservation = await hallReservationService.completeHallReservation(req.user, id);
    return sendSuccess(res, {
      message: 'Hall reservation marked as completed.',
      data: { reservation },
    });
  } catch (error) {
    return next(error);
  }
}

async function addDeposit(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'reservationId');
    const payload = validateRecordDeposit(req.body);
    const data = await hallReservationService.recordHallDeposit(req.user, id, payload);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Deposit payment recorded for hall reservation.',
      data,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createReservation,
  createReservationFromVisit,
  getMyReservations,
  requestReservationChange,
  cancelMyReservation,
  getAllReservations,
  updateQuotation,
  confirmReservation,
  rejectReservation,
  completeReservation,
  addDeposit,
};
