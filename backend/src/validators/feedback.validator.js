const { AppError } = require('../utils/apiResponse');
const {
  parsePositiveInt,
  parseRequiredText,
  parseOptionalPositiveInt,
  parseQueryBoolean,
} = require('./m2Common.validator');

function validateCreateFeedback(body = {}) {
  const rating = Number(body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new AppError('Rating must be an integer between 1 and 5.', 400);
  }

  const roomBookingId = parseOptionalPositiveInt(body.roomBookingId, 'roomBookingId') ?? null;
  const hallReservationId = parseOptionalPositiveInt(body.hallReservationId, 'hallReservationId') ?? null;
  if (roomBookingId && hallReservationId) {
    throw new AppError('Feedback can be linked to either a room booking or a hall reservation, not both.', 400);
  }

  return {
    rating,
    comment: parseRequiredText(body.comment, 'Comment', { min: 5, max: 2000 }),
    roomBookingId,
    hallReservationId,
  };
}

function validatePublicFeedbackQuery(query = {}) {
  const filters = {};
  const roomId = parseOptionalPositiveInt(query.roomId, 'roomId');
  if (roomId !== undefined) filters.roomId = roomId;

  const hallId = parseOptionalPositiveInt(query.hallId, 'hallId');
  if (hallId !== undefined) filters.hallId = hallId;

  return filters;
}

function validateFeedbackListQuery(query = {}) {
  const filters = {};
  const isPublished = parseQueryBoolean(query.isPublished, 'isPublished');
  if (isPublished !== undefined) filters.isPublished = isPublished;

  const isFeatured = parseQueryBoolean(query.isFeatured, 'isFeatured');
  if (isFeatured !== undefined) filters.isFeatured = isFeatured;

  if (query.rating !== undefined && query.rating !== '') {
    const rating = Number(query.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new AppError('rating must be between 1 and 5.', 400);
    }
    filters.rating = rating;
  }
  return filters;
}

function validateModerateFeedback(body = {}) {
  const payload = {};
  if (body.isPublished !== undefined) {
    if (typeof body.isPublished !== 'boolean') {
      throw new AppError('isPublished must be true or false.', 400);
    }
    payload.isPublished = body.isPublished;
  }
  if (body.isFeatured !== undefined) {
    if (typeof body.isFeatured !== 'boolean') {
      throw new AppError('isFeatured must be true or false.', 400);
    }
    payload.isFeatured = body.isFeatured;
  }

  if (Object.keys(payload).length === 0) {
    throw new AppError('Provide isPublished or isFeatured to update feedback visibility.', 400);
  }

  if (payload.isPublished === false) {
    payload.isFeatured = false;
  } else if (payload.isFeatured === true && payload.isPublished === undefined) {
    payload.isPublished = true;
  }

  return payload;
}

module.exports = {
  parsePositiveInt,
  validateCreateFeedback,
  validatePublicFeedbackQuery,
  validateFeedbackListQuery,
  validateModerateFeedback,
};
