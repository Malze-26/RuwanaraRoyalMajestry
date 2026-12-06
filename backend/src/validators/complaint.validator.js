const { AppError } = require('../utils/apiResponse');
const {
  parsePositiveInt,
  parseRequiredText,
  parseOptionalText,
  parseOptionalPositiveInt,
} = require('./m2Common.validator');

const COMPLAINT_STATUSES = Object.freeze(['OPEN', 'IN_REVIEW', 'RESOLVED', 'CLOSED']);

function validateCreateComplaint(body = {}) {
  const roomBookingId = parseOptionalPositiveInt(body.roomBookingId, 'roomBookingId') ?? null;
  const hallReservationId = parseOptionalPositiveInt(body.hallReservationId, 'hallReservationId') ?? null;
  if (roomBookingId && hallReservationId) {
    throw new AppError('Complaint can be linked to either a room booking or a hall reservation, not both.', 400);
  }

  return {
    subject: parseRequiredText(body.subject, 'Subject', { min: 3, max: 180 }),
    description: parseRequiredText(body.description, 'Description', { min: 10, max: 3000 }),
    roomBookingId,
    hallReservationId,
  };
}

function validateComplaintListQuery(query = {}) {
  const filters = {};
  if (query.status !== undefined && query.status !== '') {
    const status = String(query.status).trim().toUpperCase();
    if (!COMPLAINT_STATUSES.includes(status)) {
      throw new AppError(`status must be one of ${COMPLAINT_STATUSES.join(', ')}.`, 400);
    }
    filters.status = status;
  }
  if (typeof query.search === 'string' && query.search.trim()) {
    filters.search = query.search.trim();
  }
  return filters;
}

function validateUpdateComplaint(body = {}) {
  const payload = {};
  if (body.status !== undefined) {
    const status = String(body.status).trim().toUpperCase();
    if (!COMPLAINT_STATUSES.includes(status)) {
      throw new AppError(`status must be one of ${COMPLAINT_STATUSES.join(', ')}.`, 400);
    }
    payload.status = status;
  }
  if (body.resolutionNotes !== undefined) {
    payload.resolutionNotes = parseOptionalText(body.resolutionNotes, 'Resolution notes', { max: 3000 });
  }

  if (Object.keys(payload).length === 0) {
    throw new AppError('Provide status or resolutionNotes to update this complaint.', 400);
  }

  return payload;
}

module.exports = {
  COMPLAINT_STATUSES,
  parsePositiveInt,
  validateCreateComplaint,
  validateComplaintListQuery,
  validateUpdateComplaint,
};
