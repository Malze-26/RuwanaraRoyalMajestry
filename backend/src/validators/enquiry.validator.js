const { AppError } = require('../utils/apiResponse');
const {
  parsePositiveInt,
  parseEmail,
  parseRequiredText,
  parseOptionalText,
} = require('./m2Common.validator');

const ENQUIRY_STATUSES = Object.freeze(['NEW', 'IN_PROGRESS', 'RESOLVED']);

function validateCreateEnquiry(body = {}, authenticatedUser = null) {
  const customer = authenticatedUser?.customer;
  const fallbackName = customer ? `${customer.firstName} ${customer.lastName}`.trim() : undefined;
  const fallbackEmail = authenticatedUser?.email;

  return {
    name: parseRequiredText(body.name ?? fallbackName, 'Name', { min: 2, max: 120 }),
    email: parseEmail(body.email ?? fallbackEmail),
    phone: parseOptionalText(body.phone, 'Phone number', { max: 30 }) ?? null,
    subject: parseRequiredText(body.subject, 'Subject', { min: 3, max: 180 }),
    message: parseRequiredText(body.message, 'Message', { min: 5, max: 3000 }),
  };
}

function validateEnquiryListQuery(query = {}) {
  const filters = {};
  if (query.status !== undefined && query.status !== '') {
    const status = String(query.status).trim().toUpperCase();
    if (!ENQUIRY_STATUSES.includes(status)) {
      throw new AppError(`status must be one of ${ENQUIRY_STATUSES.join(', ')}.`, 400);
    }
    filters.status = status;
  }
  if (typeof query.search === 'string' && query.search.trim()) {
    filters.search = query.search.trim();
  }
  return filters;
}

function validateRespondEnquiry(body = {}) {
  const payload = {};
  if (body.status !== undefined) {
    const status = String(body.status).trim().toUpperCase();
    if (!ENQUIRY_STATUSES.includes(status)) {
      throw new AppError(`status must be one of ${ENQUIRY_STATUSES.join(', ')}.`, 400);
    }
    payload.status = status;
  }
  if (body.replyMessage !== undefined) {
    payload.replyMessage = parseOptionalText(body.replyMessage, 'Reply message', { max: 3000 });
  }

  if (payload.status === 'RESOLVED' && body.replyMessage !== undefined && !payload.replyMessage) {
    throw new AppError('Please provide a reply message when resolving an enquiry.', 400);
  }
  if (Object.keys(payload).length === 0) {
    throw new AppError('Provide status or replyMessage to update this enquiry.', 400);
  }
  return payload;
}

module.exports = {
  ENQUIRY_STATUSES,
  parsePositiveInt,
  validateCreateEnquiry,
  validateEnquiryListQuery,
  validateRespondEnquiry,
};
