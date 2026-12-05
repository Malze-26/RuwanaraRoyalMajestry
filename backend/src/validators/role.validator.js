const { AppError } = require('../utils/apiResponse');

const ROLE_NAME_RE = /^[A-Z][A-Z0-9_]{1,49}$/;

const STANDARD_PERMISSION_KEYS = Object.freeze([
  'all',
  'manageRooms',
  'manageBookings',
  'manageHalls',
  'manageReservations',
  'manageMenus',
  'manageFacilities',
  'manageOffers',
  'manageEnquiries',
  'recordPayments',
  'viewReports',
  'manageStaff',
]);

function parsePositiveInt(raw, label = 'id') {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) {
    throw new AppError(`${label} must be a positive integer.`, 400);
  }
  return num;
}

function parseRoleName(raw) {
  if (typeof raw !== 'string' || !raw.trim()) {
    throw new AppError('Role name is required.', 400);
  }
  const normalized = raw.trim().toUpperCase().replace(/\s+/g, '_');
  if (!ROLE_NAME_RE.test(normalized)) {
    throw new AppError(
      'Role name must be 2–50 characters, start with a letter, and contain only letters, numbers, or underscores.',
      400
    );
  }
  return normalized;
}

function parsePermissions(raw) {
  if (raw === undefined) return undefined;
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new AppError('permissions must be a JSON object of boolean flags.', 400);
  }

  const normalized = {};
  for (const [key, value] of Object.entries(raw)) {
    const cleanKey = String(key).trim();
    if (!cleanKey || cleanKey.length > 60) {
      throw new AppError('Permission keys must be non-empty strings up to 60 characters.', 400);
    }
    if (typeof value !== 'boolean') {
      throw new AppError(`Permission "${cleanKey}" must have a boolean value.`, 400);
    }
    normalized[cleanKey] = value;
  }
  return normalized;
}

function parseDescription(raw) {
  if (raw === undefined) return undefined;
  if (raw === null) return null;
  const trimmed = String(raw).trim();
  if (trimmed.length > 255) {
    throw new AppError('Role description cannot exceed 255 characters.', 400);
  }
  return trimmed || null;
}

function validateCreateRole(body = {}) {
  return {
    name: parseRoleName(body.name),
    description: parseDescription(body.description) ?? null,
    permissions: parsePermissions(body.permissions) ?? {},
  };
}

function validateUpdateRole(body = {}) {
  const payload = {};

  if (body.name !== undefined) {
    payload.name = parseRoleName(body.name);
  }
  if (body.description !== undefined) {
    payload.description = parseDescription(body.description);
  }
  if (body.permissions !== undefined) {
    payload.permissions = parsePermissions(body.permissions);
  }

  if (Object.keys(payload).length === 0) {
    throw new AppError('At least one field (name, description, or permissions) must be provided.', 400);
  }

  return payload;
}

module.exports = {
  STANDARD_PERMISSION_KEYS,
  parsePositiveInt,
  validateCreateRole,
  validateUpdateRole,
};
