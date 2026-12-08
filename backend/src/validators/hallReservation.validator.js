const { AppError } = require('../utils/apiResponse');
const { HALL_RESERVATION_STATUS } = require('../constants');
const {
  parsePositiveInt,
  parseNonNegativeMoney,
  parseUtcDateOnly,
  parseUtcTimeOnly,
} = require('./hall.validator');

const ALLOWED_EVENT_TYPES = [
  'Wedding',
  'Homecoming',
  'Corporate Conference',
  'Private Event',
  'Banquet',
];

const ALLOWED_PAYMENT_TYPES = ['DEPOSIT', 'PARTIAL', 'FULL'];
const ALLOWED_PAYMENT_METHODS = ['CASH', 'CARD', 'BANK_TRANSFER', 'ONLINE'];

function parseServiceIdList(raw) {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) {
    throw new AppError('serviceIds must be an array of positive integers.', 400);
  }
  const unique = new Set();
  for (const item of raw) {
    unique.add(parsePositiveInt(item, 'serviceId'));
  }
  return [...unique];
}

// Packages have no category column, so the group comes from the package name.
function packageGroup(name) {
  if (/wedding|homecoming|poruwa/i.test(name || '')) return 'WEDDING';
  if (/corporate|conference|business|meeting|seminar/i.test(name || '')) return 'CORPORATE';
  return 'ANY';
}

function eventGroup(eventType) {
  if (/wedding|homecoming/i.test(eventType || '')) return 'WEDDING';
  if (/corporate|conference/i.test(eventType || '')) return 'CORPORATE';
  return 'ANY';
}

/** Wedding events get wedding packages, conferences get corporate ones; other events can use any. */
function packageFitsEventType(packageName, eventType) {
  const pkg = packageGroup(packageName);
  const event = eventGroup(eventType);
  return pkg === 'ANY' || event === 'ANY' || pkg === event;
}

function validateEventType(raw) {
  const clean = typeof raw === 'string' ? raw.trim() : '';
  if (!clean || clean.length > 100) {
    throw new AppError('eventType is required and must be 100 characters or fewer.', 400);
  }
  return clean;
}

function ensureFutureOrTodayUtcDate(utcDate) {
  const now = new Date();
  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  if (utcDate.getTime() < todayUtc.getTime()) {
    throw new AppError('eventDate cannot be in the past.', 400);
  }
}

function validateCreateHallReservation(body) {
  const hallId = parsePositiveInt(body.hallId, 'hallId');
  const eventType = validateEventType(body.eventType);
  const eventDate = parseUtcDateOnly(body.eventDate, 'eventDate');
  ensureFutureOrTodayUtcDate(eventDate);

  const startTime = parseUtcTimeOnly(body.startTime, 'startTime');
  const endTime = parseUtcTimeOnly(body.endTime, 'endTime');
  if (startTime.getTime() >= endTime.getTime()) {
    throw new AppError('endTime must be later than startTime.', 400);
  }

  const guestCount = parsePositiveInt(body.guestCount, 'guestCount');
  const packageId =
    body.packageId !== undefined && body.packageId !== null && body.packageId !== ''
      ? parsePositiveInt(body.packageId, 'packageId')
      : null;

  const serviceIds = parseServiceIdList(body.serviceIds);
  const specialRequests =
    body.specialRequests !== undefined && body.specialRequests !== null
      ? String(body.specialRequests).trim() || null
      : null;
  const promoCode =
    body.promoCode !== undefined && body.promoCode !== null
      ? String(body.promoCode).trim().toUpperCase() || null
      : null;
  if (promoCode && promoCode.length > 40) {
    throw new AppError('promoCode must be 40 characters or fewer.', 400);
  }

  return {
    hallId,
    packageId,
    serviceIds,
    eventType,
    eventDate,
    startTime,
    endTime,
    guestCount,
    specialRequests,
    promoCode,
  };
}

function validateChangeRequest(body) {
  const data = {};

  if (body.eventType !== undefined) {
    data.eventType = validateEventType(body.eventType);
  }

  if (body.eventDate !== undefined) {
    const eventDate = parseUtcDateOnly(body.eventDate, 'eventDate');
    ensureFutureOrTodayUtcDate(eventDate);
    data.eventDate = eventDate;
  }

  if (body.startTime !== undefined) {
    data.startTime = parseUtcTimeOnly(body.startTime, 'startTime');
  }

  if (body.endTime !== undefined) {
    data.endTime = parseUtcTimeOnly(body.endTime, 'endTime');
  }

  if (data.startTime && data.endTime && data.startTime.getTime() >= data.endTime.getTime()) {
    throw new AppError('endTime must be later than startTime.', 400);
  }

  if (body.guestCount !== undefined) {
    data.guestCount = parsePositiveInt(body.guestCount, 'guestCount');
  }

  if (body.packageId !== undefined) {
    data.packageId =
      body.packageId === null || body.packageId === ''
        ? null
        : parsePositiveInt(body.packageId, 'packageId');
  }

  if (body.serviceIds !== undefined) {
    data.serviceIds = parseServiceIdList(body.serviceIds);
  }

  if (body.specialRequests !== undefined) {
    data.specialRequests = body.specialRequests ? String(body.specialRequests).trim() : null;
  }

  if (body.promoCode !== undefined) {
    const code = body.promoCode ? String(body.promoCode).trim().toUpperCase() : null;
    if (code && code.length > 40) {
      throw new AppError('promoCode must be 40 characters or fewer.', 400);
    }
    data.promoCode = code;
  }

  if (Object.keys(data).length === 0) {
    throw new AppError('Provide at least one field to update.', 400);
  }

  return data;
}

function validateStaffListQuery(query) {
  const filters = {};

  if (query.status && String(query.status).toUpperCase() !== 'ALL') {
    const status = String(query.status).toUpperCase();
    if (!Object.values(HALL_RESERVATION_STATUS).includes(status)) {
      throw new AppError('Invalid hall reservation status filter.', 400);
    }
    filters.status = status;
  }

  if (query.hallId !== undefined && query.hallId !== '') {
    filters.hallId = parsePositiveInt(query.hallId, 'hallId');
  }

  if (query.eventDate !== undefined && query.eventDate !== '') {
    filters.eventDate = parseUtcDateOnly(query.eventDate, 'eventDate');
  }

  if (query.search && String(query.search).trim()) {
    filters.search = String(query.search).trim();
  }

  return filters;
}

function validateStaffQuotation(body) {
  const data = {};

  if (body.packageId !== undefined) {
    data.packageId =
      body.packageId === null || body.packageId === ''
        ? null
        : parsePositiveInt(body.packageId, 'packageId');
  }

  if (body.serviceIds !== undefined) {
    data.serviceIds = parseServiceIdList(body.serviceIds);
  }

  if (body.guestCount !== undefined) {
    data.guestCount = parsePositiveInt(body.guestCount, 'guestCount');
  }

  if (body.discountAmount !== undefined) {
    data.discountAmount = parseNonNegativeMoney(body.discountAmount, 'discountAmount');
  }

  if (body.totalPrice !== undefined && body.totalPrice !== '' && body.totalPrice !== null) {
    data.totalPrice = parseNonNegativeMoney(body.totalPrice, 'totalPrice');
  }

  if (body.specialRequests !== undefined) {
    data.specialRequests = body.specialRequests ? String(body.specialRequests).trim() : null;
  }

  if (body.promoCode !== undefined) {
    const code = body.promoCode ? String(body.promoCode).trim().toUpperCase() : null;
    if (code && code.length > 40) {
      throw new AppError('promoCode must be 40 characters or fewer.', 400);
    }
    data.promoCode = code;
  }

  if (Object.keys(data).length === 0) {
    throw new AppError('No quotation fields provided to update.', 400);
  }

  return data;
}

function validateRejectBody(body) {
  const reason = typeof body.rejectionReason === 'string' ? body.rejectionReason.trim() : '';
  if (!reason || reason.length < 3) {
    throw new AppError('rejectionReason is required (at least 3 characters).', 400);
  }
  return { rejectionReason: reason };
}

function validateRecordDeposit(body) {
  const amount = parseNonNegativeMoney(body.amount, 'amount');
  if (Number(amount) <= 0) {
    throw new AppError('Deposit amount must be greater than zero.', 400);
  }

  const paymentType = body.paymentType
    ? String(body.paymentType).toUpperCase()
    : 'DEPOSIT';
  if (!ALLOWED_PAYMENT_TYPES.includes(paymentType)) {
    throw new AppError(`paymentType must be one of: ${ALLOWED_PAYMENT_TYPES.join(', ')}.`, 400);
  }

  const paymentMethod = body.paymentMethod
    ? String(body.paymentMethod).toUpperCase()
    : 'BANK_TRANSFER';
  if (!ALLOWED_PAYMENT_METHODS.includes(paymentMethod)) {
    throw new AppError(
      `paymentMethod must be one of: ${ALLOWED_PAYMENT_METHODS.join(', ')}.`,
      400
    );
  }

  const referenceNo = body.referenceNo ? String(body.referenceNo).trim() : null;
  const notes = body.notes ? String(body.notes).trim() : null;

  return { amount, paymentType, paymentMethod, referenceNo, notes };
}

module.exports = {
  ALLOWED_EVENT_TYPES,
  packageFitsEventType,
  validateCreateHallReservation,
  validateChangeRequest,
  validateStaffListQuery,
  validateStaffQuotation,
  validateRejectBody,
  validateRecordDeposit,
};
