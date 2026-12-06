const { AppError } = require('../utils/apiResponse');
const { parsePositiveInt } = require('./role.validator');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parseEmail(raw) {
  if (typeof raw !== 'string' || !raw.trim()) {
    throw new AppError('Email is required.', 400);
  }
  const email = raw.trim().toLowerCase();
  if (email.length > 150 || !EMAIL_RE.test(email)) {
    throw new AppError('Please provide a valid email address.', 400);
  }
  return email;
}

function parsePassword(raw, label = 'Password') {
  if (typeof raw !== 'string' || raw.length < 8 || raw.length > 128) {
    throw new AppError(`${label} must be between 8 and 128 characters.`, 400);
  }
  if (!/[A-Za-z]/.test(raw) || !/\d/.test(raw)) {
    throw new AppError(`${label} must include at least one letter and one number.`, 400);
  }
  return raw;
}

function parseRequiredText(raw, label, { min = 1, max = 255 } = {}) {
  if (typeof raw !== 'string' || !raw.trim()) {
    throw new AppError(`${label} is required.`, 400);
  }
  const value = raw.trim();
  if (value.length < min || value.length > max) {
    throw new AppError(`${label} must be between ${min} and ${max} characters.`, 400);
  }
  return value;
}

function parseOptionalText(raw, label, { max = 255 } = {}) {
  if (raw === undefined) return undefined;
  if (raw === null) return null;
  if (typeof raw !== 'string') {
    throw new AppError(`${label} must be text.`, 400);
  }
  const value = raw.trim();
  if (!value) return null;
  if (value.length > max) {
    throw new AppError(`${label} cannot exceed ${max} characters.`, 400);
  }
  return value;
}

function parseOptionalBoolean(raw, label) {
  if (raw === undefined) return undefined;
  if (typeof raw !== 'boolean') {
    throw new AppError(`${label} must be true or false.`, 400);
  }
  return raw;
}

function parseOptionalPositiveInt(raw, label) {
  if (raw === undefined) return undefined;
  if (raw === null || raw === '') return null;
  return parsePositiveInt(raw, label);
}

function parseQueryBoolean(raw, label) {
  if (raw === undefined || raw === '') return undefined;
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  throw new AppError(`${label} must be true or false.`, 400);
}

module.exports = {
  parsePositiveInt,
  parseEmail,
  parsePassword,
  parseRequiredText,
  parseOptionalText,
  parseOptionalBoolean,
  parseOptionalPositiveInt,
  parseQueryBoolean,
};
