const { AppError } = require('../utils/apiResponse');

const VALID_HALL_TYPES = ['WEDDING', 'CONFERENCE', 'BANQUET', 'MULTI_PURPOSE'];
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_24H_RE = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/;

function parsePositiveInt(raw, label) {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) {
    throw new AppError(`${label} must be a positive integer.`, 400);
  }
  return num;
}

function parseNonNegativeMoney(raw, label) {
  if (raw === undefined || raw === null || raw === '') {
    throw new AppError(`${label} is required.`, 400);
  }
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) {
    throw new AppError(`${label} must be a non-negative number.`, 400);
  }
  return num.toFixed(2);
}

function parseStringArray(raw, label) {
  if (raw === undefined) return undefined;
  if (!Array.isArray(raw)) {
    throw new AppError(`${label} must be an array of strings.`, 400);
  }
  return raw
    .map((item) => String(item).trim())
    .filter((item) => item.length > 0);
}

const MAX_IMAGES = 12;

// Photo URLs uploaded by admins (Cloudinary https URLs or bundled /images/... paths).
function parseImageList(raw, label = 'images') {
  if (raw === undefined) return undefined;
  if (!Array.isArray(raw)) {
    throw new AppError(`${label} must be an array of image URLs.`, 400);
  }
  const list = raw.map((item) => String(item).trim()).filter(Boolean);
  if (list.length > MAX_IMAGES) {
    throw new AppError(`You can add up to ${MAX_IMAGES} photos.`, 400);
  }
  list.forEach((url) => {
    if (url.length > 500 || !(/^https?:\/\//i.test(url) || url.startsWith('/'))) {
      throw new AppError(`Each entry in ${label} must be a valid image URL (max 500 characters).`, 400);
    }
  });
  return [...new Set(list)];
}

function parseUtcDateOnly(dateStr, label = 'eventDate') {
  if (typeof dateStr !== 'string' || !ISO_DATE_RE.test(dateStr.trim())) {
    throw new AppError(`${label} must be in YYYY-MM-DD format.`, 400);
  }
  const clean = dateStr.trim();
  const parsed = new Date(`${clean}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== clean) {
    throw new AppError(`${label} is not a valid calendar date.`, 400);
  }
  return parsed;
}

function parseUtcTimeOnly(timeStr, label = 'time') {
  if (typeof timeStr !== 'string' || !TIME_24H_RE.test(timeStr.trim())) {
    throw new AppError(`${label} must be in HH:mm or HH:mm:ss format.`, 400);
  }
  const match = timeStr.trim().match(TIME_24H_RE);
  const hh = match[1];
  const mm = match[2];
  const ss = match[3] || '00';
  return new Date(`1970-01-01T${hh}:${mm}:${ss}.000Z`);
}

function validateHallListQuery(query) {
  const result = {
    includeInactive: query.includeInactive === 'true',
  };

  if (query.type && String(query.type).toUpperCase() !== 'ALL') {
    const type = String(query.type).toUpperCase();
    if (!VALID_HALL_TYPES.includes(type)) {
      throw new AppError(`Invalid hall type. Allowed: ${VALID_HALL_TYPES.join(', ')}.`, 400);
    }
    result.type = type;
  }

  if (query.minCapacity !== undefined && query.minCapacity !== '') {
    result.minCapacity = parsePositiveInt(query.minCapacity, 'minCapacity');
  }

  if (query.search && String(query.search).trim()) {
    result.search = String(query.search).trim();
  }

  return result;
}

function validateAvailabilityQuery(query) {
  const eventDate = parseUtcDateOnly(query.eventDate, 'eventDate');
  const startTime = parseUtcTimeOnly(query.startTime, 'startTime');
  const endTime = parseUtcTimeOnly(query.endTime, 'endTime');

  if (startTime.getTime() >= endTime.getTime()) {
    throw new AppError('endTime must be later than startTime.', 400);
  }

  const parsed = { eventDate, startTime, endTime };

  if (query.packageId !== undefined && query.packageId !== '') {
    parsed.packageId = parsePositiveInt(query.packageId, 'packageId');
  }

  if (query.serviceIds !== undefined && query.serviceIds !== '') {
    const rawList = Array.isArray(query.serviceIds)
      ? query.serviceIds
      : String(query.serviceIds).split(',');
    parsed.serviceIds = rawList
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => parsePositiveInt(item, 'serviceId'));
  } else {
    parsed.serviceIds = [];
  }

  return parsed;
}

function validateCreateHall(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name || name.length > 120) {
    throw new AppError('Hall name is required and must be 120 characters or fewer.', 400);
  }

  const type = typeof body.type === 'string' ? body.type.toUpperCase() : '';
  if (!VALID_HALL_TYPES.includes(type)) {
    throw new AppError(`Hall type must be one of: ${VALID_HALL_TYPES.join(', ')}.`, 400);
  }

  const capacity = parsePositiveInt(body.capacity, 'capacity');
  const basePrice = parseNonNegativeMoney(body.basePrice, 'basePrice');
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  if (!description) {
    throw new AppError('Hall description is required.', 400);
  }

  const amenities = parseStringArray(body.amenities, 'amenities') || [];
  const images = parseImageList(body.images) || [];
  // The cover photo defaults to the first uploaded photo
  const imageUrl = body.imageUrl ? String(body.imageUrl).trim() : images[0] || null;
  const isActive = body.isActive === undefined ? true : Boolean(body.isActive);

  return { name, type, capacity, basePrice, description, amenities, imageUrl, images, isActive };
}

function validateUpdateHall(body) {
  const updates = {};

  if (body.name !== undefined) {
    const name = String(body.name).trim();
    if (!name || name.length > 120) {
      throw new AppError('Hall name must be between 1 and 120 characters.', 400);
    }
    updates.name = name;
  }

  if (body.type !== undefined) {
    const type = String(body.type).toUpperCase();
    if (!VALID_HALL_TYPES.includes(type)) {
      throw new AppError(`Hall type must be one of: ${VALID_HALL_TYPES.join(', ')}.`, 400);
    }
    updates.type = type;
  }

  if (body.capacity !== undefined) {
    updates.capacity = parsePositiveInt(body.capacity, 'capacity');
  }

  if (body.basePrice !== undefined) {
    updates.basePrice = parseNonNegativeMoney(body.basePrice, 'basePrice');
  }

  if (body.description !== undefined) {
    const description = String(body.description).trim();
    if (!description) {
      throw new AppError('Hall description cannot be empty.', 400);
    }
    updates.description = description;
  }

  if (body.amenities !== undefined) {
    updates.amenities = parseStringArray(body.amenities, 'amenities');
  }

  if (body.images !== undefined) {
    updates.images = parseImageList(body.images);
    if (body.imageUrl === undefined) {
      updates.imageUrl = updates.images[0] || null;
    }
  }

  if (body.imageUrl !== undefined) {
    updates.imageUrl = body.imageUrl ? String(body.imageUrl).trim() : null;
  }

  if (body.isActive !== undefined) {
    updates.isActive = Boolean(body.isActive);
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('No valid fields provided to update hall.', 400);
  }

  return updates;
}

function validateCreatePackage(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name || name.length > 120) {
    throw new AppError('Package name is required and must be 120 characters or fewer.', 400);
  }

  const description = typeof body.description === 'string' ? body.description.trim() : '';
  if (!description) {
    throw new AppError('Package description is required.', 400);
  }

  const price = parseNonNegativeMoney(body.price, 'price');
  const inclusions = parseStringArray(body.inclusions, 'inclusions') || [];
  const images = parseImageList(body.images) || [];
  const isActive = body.isActive === undefined ? true : Boolean(body.isActive);

  return { name, description, price, inclusions, images, isActive };
}

function validateUpdatePackage(body) {
  const updates = {};

  if (body.name !== undefined) {
    const name = String(body.name).trim();
    if (!name || name.length > 120) {
      throw new AppError('Package name must be between 1 and 120 characters.', 400);
    }
    updates.name = name;
  }

  if (body.description !== undefined) {
    const description = String(body.description).trim();
    if (!description) {
      throw new AppError('Package description cannot be empty.', 400);
    }
    updates.description = description;
  }

  if (body.price !== undefined) {
    updates.price = parseNonNegativeMoney(body.price, 'price');
  }

  if (body.inclusions !== undefined) {
    updates.inclusions = parseStringArray(body.inclusions, 'inclusions');
  }

  if (body.images !== undefined) {
    updates.images = parseImageList(body.images);
  }

  if (body.isActive !== undefined) {
    updates.isActive = Boolean(body.isActive);
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('No valid fields provided to update package.', 400);
  }

  return updates;
}

function validateCreateService(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name || name.length > 120) {
    throw new AppError('Service name is required and must be 120 characters or fewer.', 400);
  }

  const description = body.description !== undefined ? String(body.description).trim() : null;
  const price = parseNonNegativeMoney(body.price, 'price');
  const isActive = body.isActive === undefined ? true : Boolean(body.isActive);

  return { name, description, price, isActive };
}

function validateUpdateService(body) {
  const updates = {};

  if (body.name !== undefined) {
    const name = String(body.name).trim();
    if (!name || name.length > 120) {
      throw new AppError('Service name must be between 1 and 120 characters.', 400);
    }
    updates.name = name;
  }

  if (body.description !== undefined) {
    updates.description = body.description ? String(body.description).trim() : null;
  }

  if (body.price !== undefined) {
    updates.price = parseNonNegativeMoney(body.price, 'price');
  }

  if (body.isActive !== undefined) {
    updates.isActive = Boolean(body.isActive);
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('No valid fields provided to update service.', 400);
  }

  return updates;
}

module.exports = {
  VALID_HALL_TYPES,
  parsePositiveInt,
  parseNonNegativeMoney,
  parseUtcDateOnly,
  parseUtcTimeOnly,
  parseImageList,
  validateHallListQuery,
  validateAvailabilityQuery,
  validateCreateHall,
  validateUpdateHall,
  validateCreatePackage,
  validateUpdatePackage,
  validateCreateService,
  validateUpdateService,
};
