const { AppError } = require('../utils/apiResponse');
const { parsePositiveInt } = require('./role.validator');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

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

function parsePassword(raw) {
  if (typeof raw !== 'string' || raw.length < 8 || raw.length > 128) {
    throw new AppError('Password must be between 8 and 128 characters.', 400);
  }
  if (!/[A-Za-z]/.test(raw) || !/\d/.test(raw)) {
    throw new AppError('Password must include at least one letter and one number.', 400);
  }
  return raw;
}

function parseRequiredString(raw, label, maxLength = 80, minLength = 1) {
  if (typeof raw !== 'string' || !raw.trim()) {
    throw new AppError(`${label} is required.`, 400);
  }
  const value = raw.trim();
  if (value.length < minLength || value.length > maxLength) {
    throw new AppError(`${label} must be between ${minLength} and ${maxLength} characters.`, 400);
  }
  return value;
}

function parseOptionalDateOnly(raw, label = 'joinedAt') {
  if (raw === undefined) return undefined;
  if (raw === null || raw === '') return null;
  if (typeof raw !== 'string' || !ISO_DATE_RE.test(raw.trim())) {
    throw new AppError(`${label} must be in YYYY-MM-DD format.`, 400);
  }
  const clean = raw.trim();
  const parsed = new Date(`${clean}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== clean) {
    throw new AppError(`${label} is not a valid calendar date.`, 400);
  }
  return parsed;
}

function validateStaffListQuery(query = {}) {
  const filters = {};

  if (query.search && String(query.search).trim()) {
    filters.search = String(query.search).trim();
  }
  if (query.department && String(query.department).trim()) {
    filters.department = String(query.department).trim();
  }
  if (query.roleId !== undefined && query.roleId !== '') {
    filters.roleId = parsePositiveInt(query.roleId, 'roleId');
  }
  if (query.isActive !== undefined && query.isActive !== '') {
    if (query.isActive === 'true') filters.isActive = true;
    else if (query.isActive === 'false') filters.isActive = false;
    else throw new AppError('isActive query parameter must be true or false.', 400);
  }

  return filters;
}

function validateCreateStaff(body = {}) {
  const isActive = body.isActive === undefined ? true : body.isActive;
  if (typeof isActive !== 'boolean') {
    throw new AppError('isActive must be a boolean.', 400);
  }

  return {
    email: parseEmail(body.email),
    password: parsePassword(body.password),
    roleId: parsePositiveInt(body.roleId, 'roleId'),
    employeeCode: parseRequiredString(body.employeeCode, 'employeeCode', 30, 2).toUpperCase(),
    firstName: parseRequiredString(body.firstName, 'firstName', 80),
    lastName: parseRequiredString(body.lastName, 'lastName', 80),
    phone: parseRequiredString(body.phone, 'phone', 30, 5),
    department: parseRequiredString(body.department, 'department', 80, 2),
    position: parseRequiredString(body.position, 'position', 80, 2),
    joinedAt: parseOptionalDateOnly(body.joinedAt, 'joinedAt') ?? null,
    isActive,
  };
}

function validateUpdateStaff(body = {}) {
  const payload = {};

  if (body.email !== undefined) payload.email = parseEmail(body.email);
  if (body.roleId !== undefined) payload.roleId = parsePositiveInt(body.roleId, 'roleId');
  if (body.employeeCode !== undefined) {
    payload.employeeCode = parseRequiredString(body.employeeCode, 'employeeCode', 30, 2).toUpperCase();
  }
  if (body.firstName !== undefined) payload.firstName = parseRequiredString(body.firstName, 'firstName', 80);
  if (body.lastName !== undefined) payload.lastName = parseRequiredString(body.lastName, 'lastName', 80);
  if (body.phone !== undefined) payload.phone = parseRequiredString(body.phone, 'phone', 30, 5);
  if (body.department !== undefined) payload.department = parseRequiredString(body.department, 'department', 80, 2);
  if (body.position !== undefined) payload.position = parseRequiredString(body.position, 'position', 80, 2);
  if (body.joinedAt !== undefined) payload.joinedAt = parseOptionalDateOnly(body.joinedAt, 'joinedAt');
  if (body.isActive !== undefined) {
    if (typeof body.isActive !== 'boolean') {
      throw new AppError('isActive must be a boolean.', 400);
    }
    payload.isActive = body.isActive;
  }

  if (Object.keys(payload).length === 0) {
    throw new AppError('At least one updatable field must be provided.', 400);
  }

  return payload;
}

function validateResetPassword(body = {}) {
  return {
    password: parsePassword(body.password),
  };
}

module.exports = {
  parsePositiveInt,
  validateStaffListQuery,
  validateCreateStaff,
  validateUpdateStaff,
  validateResetPassword,
};
