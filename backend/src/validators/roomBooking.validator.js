const { AppError } = require('../utils/apiResponse');

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const PAYMENT_METHODS = ['CASH', 'CARD', 'BANK_TRANSFER', 'ONLINE'];
const PAYMENT_TYPES = ['DEPOSIT', 'PARTIAL', 'FULL', 'REFUND'];

function positiveInteger(value, field) {
  if (typeof value === 'string' && !/^\d+$/.test(value)) {
    throw new AppError(`${field} must be a positive integer.`, 400);
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw new AppError(`${field} must be a positive integer.`, 400);
  }
  return parsed;
}

function validDate(value, field) {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) {
    throw new AppError(`${field} must be a date in YYYY-MM-DD format.`, 400);
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new AppError(`${field} must be a valid calendar date.`, 400);
  }
  return date;
}

function validateRoomBooking(payload = {}) {
  const checkInDate = validDate(payload.checkInDate, 'checkInDate');
  const checkOutDate = validDate(payload.checkOutDate, 'checkOutDate');
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  if (checkInDate < today) {
    throw new AppError('checkInDate cannot be in the past.', 400);
  }
  if (checkOutDate <= checkInDate) {
    throw new AppError('checkOutDate must be after checkInDate.', 400);
  }

  if (
    payload.specialRequests !== undefined &&
    payload.specialRequests !== null &&
    (typeof payload.specialRequests !== 'string' || payload.specialRequests.length > 2000)
  ) {
    throw new AppError('specialRequests must be a string of at most 2000 characters.', 400);
  }

  if (
    payload.promoCode !== undefined &&
    payload.promoCode !== null &&
    (typeof payload.promoCode !== 'string' || payload.promoCode.trim().length > 40)
  ) {
    throw new AppError('promoCode must be a string of at most 40 characters.', 400);
  }

  const promoCode = payload.promoCode?.trim() ? payload.promoCode.trim().toUpperCase() : null;

  return {
    roomId: positiveInteger(payload.roomId, 'roomId'),
    checkInDate,
    checkOutDate,
    guestCount: positiveInteger(payload.guestCount, 'guestCount'),
    specialRequests: payload.specialRequests?.trim() || null,
    promoCode,
  };
}

function validateAvailabilitySearch(query = {}) {
  const checkInDate = validDate(query.checkInDate, 'checkInDate');
  const checkOutDate = validDate(query.checkOutDate, 'checkOutDate');
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  if (checkInDate < today) {
    throw new AppError('checkInDate cannot be in the past.', 400);
  }
  if (checkOutDate <= checkInDate) {
    throw new AppError('checkOutDate must be after checkInDate.', 400);
  }

  const guestCount =
    query.guestCount !== undefined && query.guestCount !== ''
      ? positiveInteger(query.guestCount, 'guestCount')
      : undefined;
  const category =
    typeof query.category === 'string' && query.category.trim() && query.category.trim() !== 'ALL'
      ? query.category.trim()
      : undefined;

  return { checkInDate, checkOutDate, guestCount, category };
}

/** from/to for the room calendar (to is exclusive). */
function validateCalendarRange(query = {}) {
  const roomId = positiveInteger(query.roomId, 'roomId');
  const from = validDate(query.from, 'from');
  const to = validDate(query.to, 'to');
  return { roomId, from, to };
}

function validateDecision(payload) {
  if (payload.reason !== undefined && typeof payload.reason !== 'string') {
    throw new AppError('reason must be a string.', 400);
  }
  const reason = payload.reason?.trim();
  if (!reason) {
    throw new AppError('A reason is required.', 400);
  }
  if (reason.length > 2000) {
    throw new AppError('reason must be at most 2000 characters.', 400);
  }
  return reason;
}

function validatePayment(payload) {
  const hasRoomBooking = payload.roomBookingId !== undefined && payload.roomBookingId !== null;
  const hasHallReservation = payload.hallReservationId !== undefined && payload.hallReservationId !== null;
  if (hasRoomBooking === hasHallReservation) {
    throw new AppError('Provide exactly one roomBookingId or hallReservationId.', 400);
  }

  const amountString = String(payload.amount ?? '');
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(amountString) || Number(amountString) <= 0) {
    throw new AppError('amount must be a positive value with at most two decimal places.', 400);
  }
  if (!PAYMENT_METHODS.includes(payload.paymentMethod)) {
    throw new AppError('paymentMethod is invalid.', 400);
  }
  if (!PAYMENT_TYPES.includes(payload.paymentType)) {
    throw new AppError('paymentType is invalid.', 400);
  }
  if (payload.referenceNo !== undefined && payload.referenceNo !== null &&
      (typeof payload.referenceNo !== 'string' || payload.referenceNo.length > 80)) {
    throw new AppError('referenceNo must be at most 80 characters.', 400);
  }
  if (payload.notes !== undefined && payload.notes !== null &&
      (typeof payload.notes !== 'string' || payload.notes.length > 2000)) {
    throw new AppError('notes must be at most 2000 characters.', 400);
  }

  return {
    roomBookingId: hasRoomBooking ? positiveInteger(payload.roomBookingId, 'roomBookingId') : null,
    hallReservationId: hasHallReservation ? positiveInteger(payload.hallReservationId, 'hallReservationId') : null,
    amount: amountString,
    paymentType: payload.paymentType,
    paymentMethod: payload.paymentMethod,
    referenceNo: payload.referenceNo?.trim() || null,
    notes: payload.notes?.trim() || null,
  };
}

function validateAssignment(payload) {
  const notes = payload.notes ?? null;
  if (notes !== null && (typeof notes !== 'string' || notes.length > 2000)) {
    throw new AppError('notes must be at most 2000 characters.', 400);
  }
  return {
    roomBookingId: positiveInteger(payload.roomBookingId, 'roomBookingId'),
    roomId: payload.roomId === undefined ? undefined : positiveInteger(payload.roomId, 'roomId'),
    notes: notes?.trim() || null,
  };
}

function validateInitiateOnlinePayment(payload = {}) {
  const hasRoomBooking = payload.roomBookingId !== undefined && payload.roomBookingId !== null;
  const hasHallReservation = payload.hallReservationId !== undefined && payload.hallReservationId !== null;
  if (hasRoomBooking === hasHallReservation) {
    throw new AppError('Provide exactly one roomBookingId or hallReservationId.', 400);
  }

  const amountString = String(payload.amount ?? '');
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(amountString) || Number(amountString) <= 0) {
    throw new AppError('amount must be a positive value with at most two decimal places.', 400);
  }

  const allowedOnlineTypes = ['DEPOSIT', 'PARTIAL', 'FULL'];
  const paymentType = payload.paymentType || 'DEPOSIT';
  if (!allowedOnlineTypes.includes(paymentType)) {
    throw new AppError('paymentType must be DEPOSIT, PARTIAL, or FULL.', 400);
  }

  const allowedMethods = ['ONLINE', 'CARD'];
  const paymentMethod = payload.paymentMethod || 'ONLINE';
  if (!allowedMethods.includes(paymentMethod)) {
    throw new AppError('paymentMethod for online checkout must be ONLINE or CARD.', 400);
  }

  return {
    roomBookingId: hasRoomBooking ? positiveInteger(payload.roomBookingId, 'roomBookingId') : null,
    hallReservationId: hasHallReservation ? positiveInteger(payload.hallReservationId, 'hallReservationId') : null,
    amount: amountString,
    paymentType,
    paymentMethod,
  };
}

function validateCompleteSandboxPayment(payload = {}) {
  const outcome = String(payload.outcome || 'SUCCESS').toUpperCase();
  if (!['SUCCESS', 'FAILED'].includes(outcome)) {
    throw new AppError('outcome must be SUCCESS or FAILED.', 400);
  }

  const cardLast4 = payload.cardLast4 ? String(payload.cardLast4).replace(/\D/g, '').slice(-4) : null;
  if (cardLast4 && cardLast4.length !== 4) {
    throw new AppError('cardLast4 must contain 4 digits.', 400);
  }

  const cardBrand =
    typeof payload.cardBrand === 'string' && payload.cardBrand.trim()
      ? payload.cardBrand.trim().slice(0, 30)
      : null;

  return { outcome, cardLast4, cardBrand };
}

function validateId(value, field = 'id') {
  return positiveInteger(value, field);
}

module.exports = {
  validateRoomBooking,
  validateAvailabilitySearch,
  validateCalendarRange,
  validateDecision,
  validatePayment,
  validateInitiateOnlinePayment,
  validateCompleteSandboxPayment,
  validateAssignment,
  validateId,
};
