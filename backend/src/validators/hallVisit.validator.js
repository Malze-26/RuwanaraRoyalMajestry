const { AppError } = require('../utils/apiResponse');
const { parsePositiveInt, parseUtcDateOnly } = require('./hall.validator');

// Viewing slots during office hours (Sri Lanka time). One-hour slots, 09:00 to 17:00.
const VISIT_SLOT_STARTS = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'];
const VISIT_SLOT_MINUTES = 60;
const MAX_DAYS_AHEAD = 90;
const VISIT_STATUSES = ['REQUESTED', 'CONFIRMED', 'VISITED', 'CANCELLED', 'NO_SHOW'];

function slotEnd(start) {
  const [h, m] = start.split(':').map(Number);
  const total = h * 60 + m + VISIT_SLOT_MINUTES;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function toTimeDate(hhmm) {
  return new Date(`1970-01-01T${hhmm}:00.000Z`);
}

/** Today's date in Sri Lanka (UTC+05:30) as a UTC-midnight Date, matching how @db.Date values are stored. */
function todayInColombo() {
  const now = new Date(Date.now() + 330 * 60 * 1000);
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function parseSlotStart(raw) {
  const clean = typeof raw === 'string' ? raw.trim().slice(0, 5) : '';
  if (!VISIT_SLOT_STARTS.includes(clean)) {
    throw new AppError(`startTime must be one of the visit slots: ${VISIT_SLOT_STARTS.join(', ')}.`, 400);
  }
  return clean;
}

function parseVisitDate(raw) {
  const date = parseUtcDateOnly(raw, 'visitDate');
  const today = todayInColombo();
  const dayMs = 24 * 60 * 60 * 1000;
  if (date.getTime() <= today.getTime()) {
    throw new AppError('Please choose a visit date from tomorrow onwards.', 400);
  }
  if (date.getTime() > today.getTime() + MAX_DAYS_AHEAD * dayMs) {
    throw new AppError(`Visits can be booked up to ${MAX_DAYS_AHEAD} days ahead.`, 400);
  }
  return date;
}

function optionalText(raw, label, max) {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== 'string') throw new AppError(`${label} must be text.`, 400);
  const clean = raw.trim();
  if (clean.length > max) throw new AppError(`${label} must be ${max} characters or fewer.`, 400);
  return clean || null;
}

// Sri Lankan phone number, 07X XXX XXXX (spaces or dashes allowed), or +94 7X XXX XXXX.
function requiredPhone(raw) {
  const clean = typeof raw === 'string' ? raw.trim() : '';
  if (!clean) throw new AppError('Please enter a contact phone number so our team can call you.', 400);
  const digits = clean.replace(/[\s-]/g, '');
  if (!/^(?:0|\+94)\d{9}$/.test(digits)) {
    throw new AppError('Please enter a valid phone number, for example 077 123 4567.', 400);
  }
  return clean;
}

function validateSlotsQuery(query) {
  return {
    hallId: parsePositiveInt(query.hallId, 'hallId'),
    visitDate: parseUtcDateOnly(query.date, 'date'),
  };
}

function validateCreateVisit(body) {
  const start = parseSlotStart(body.startTime);
  return {
    hallId: parsePositiveInt(body.hallId, 'hallId'),
    visitDate: parseVisitDate(body.visitDate),
    startTime: toTimeDate(start),
    endTime: toTimeDate(slotEnd(start)),
    contactPhone: requiredPhone(body.contactPhone),
    customerNote: optionalText(body.customerNote, 'customerNote', 1000),
  };
}

function validateReschedule(body) {
  const start = parseSlotStart(body.startTime);
  return {
    visitDate: parseVisitDate(body.visitDate),
    startTime: toTimeDate(start),
    endTime: toTimeDate(slotEnd(start)),
    staffNote: optionalText(body.staffNote, 'staffNote', 1000),
  };
}

function validateStaffNote(body, { required = false } = {}) {
  const staffNote = optionalText(body?.staffNote, 'staffNote', 1000);
  if (required && !staffNote) throw new AppError('Please give a reason for the customer.', 400);
  return { staffNote };
}

function validateOutcome(body) {
  const outcome = typeof body?.outcome === 'string' ? body.outcome.trim().toUpperCase() : '';
  if (!['VISITED', 'NO_SHOW'].includes(outcome)) {
    throw new AppError('outcome must be VISITED or NO_SHOW.', 400);
  }
  return { outcome, staffNote: optionalText(body.staffNote, 'staffNote', 1000) };
}

function validateStaffVisitQuery(query) {
  const result = {};
  if (query.status) {
    const status = String(query.status).toUpperCase();
    if (!VISIT_STATUSES.includes(status)) throw new AppError('Invalid visit status filter.', 400);
    result.status = status;
  }
  if (query.hallId) result.hallId = parsePositiveInt(query.hallId, 'hallId');
  if (query.upcoming === 'true') result.upcoming = true;
  return result;
}

module.exports = {
  VISIT_SLOT_STARTS,
  slotEnd,
  toTimeDate,
  todayInColombo,
  validateSlotsQuery,
  validateCreateVisit,
  validateReschedule,
  validateStaffNote,
  validateOutcome,
  validateStaffVisitQuery,
};
