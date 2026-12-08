const { AppError } = require('../utils/apiResponse');

const ALLOWED_ROOM_STATUSES = [
  'AVAILABLE',
  'OCCUPIED',
  'MAINTENANCE',
  'INACTIVE',
  'CLEANING',
  'OUT_OF_SERVICE',
];

function parsePositiveInt(value, fieldName = 'id') {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new AppError(`Invalid ${fieldName}: must be a positive integer.`, 400);
  }
  return parsed;
}

function validateRoomQuery(query = {}) {
  const filters = {};

  if (query.category && String(query.category).trim() !== '') {
    filters.category = String(query.category).trim();
  }

  if (query.status && String(query.status).trim() !== '') {
    const status = String(query.status).trim().toUpperCase();
    if (!ALLOWED_ROOM_STATUSES.includes(status)) {
      throw new AppError(`Invalid status filter. Allowed: ${ALLOWED_ROOM_STATUSES.join(', ')}`, 400);
    }
    filters.status = status;
  }

  if (query.minCapacity !== undefined && query.minCapacity !== '') {
    filters.minCapacity = parsePositiveInt(query.minCapacity, 'minCapacity');
  }

  if (query.minPrice !== undefined && query.minPrice !== '') {
    const minPrice = Number(query.minPrice);
    if (Number.isNaN(minPrice) || minPrice < 0) {
      throw new AppError('Invalid minPrice: must be a non-negative number.', 400);
    }
    filters.minPrice = minPrice;
  }

  if (query.maxPrice !== undefined && query.maxPrice !== '') {
    const maxPrice = Number(query.maxPrice);
    if (Number.isNaN(maxPrice) || maxPrice < 0) {
      throw new AppError('Invalid maxPrice: must be a non-negative number.', 400);
    }
    filters.maxPrice = maxPrice;
  }

  if (query.includeInactive !== undefined) {
    filters.includeInactive = String(query.includeInactive).toLowerCase() === 'true';
  } else {
    filters.includeInactive = false;
  }

  return filters;
}

function validateCreateRoomPayload(body = {}) {
  const {
    roomNumber,
    title,
    category,
    capacity,
    bedType,
    pricePerNight,
    description,
    amenities,
    status,
    isActive,
  } = body;

  if (!roomNumber || !String(roomNumber).trim()) {
    throw new AppError('roomNumber is required.', 400);
  }
  if (!title || !String(title).trim()) {
    throw new AppError('title is required.', 400);
  }
  if (!category || !String(category).trim()) {
    throw new AppError('category is required.', 400);
  }
  if (!description || !String(description).trim()) {
    throw new AppError('description is required.', 400);
  }

  const parsedCapacity = parsePositiveInt(capacity, 'capacity');

  const parsedPrice = Number(pricePerNight);
  if (pricePerNight === undefined || pricePerNight === null || Number.isNaN(parsedPrice) || parsedPrice <= 0) {
    throw new AppError('pricePerNight must be a positive number.', 400);
  }

  let normalizedStatus = 'AVAILABLE';
  if (status !== undefined) {
    const upperStatus = String(status).trim().toUpperCase();
    if (!ALLOWED_ROOM_STATUSES.includes(upperStatus)) {
      throw new AppError(`Invalid room status. Allowed: ${ALLOWED_ROOM_STATUSES.join(', ')}`, 400);
    }
    normalizedStatus = upperStatus;
  }

  const normalizedAmenities = Array.isArray(amenities)
    ? amenities.map((item) => String(item).trim()).filter(Boolean)
    : [];

  return {
    roomNumber: String(roomNumber).trim(),
    title: String(title).trim(),
    category: String(category).trim(),
    capacity: parsedCapacity,
    bedType: bedType ? String(bedType).trim() : null,
    pricePerNight: parsedPrice.toFixed(2),
    description: String(description).trim(),
    amenities: normalizedAmenities,
    status: normalizedStatus,
    isActive: isActive !== undefined ? Boolean(isActive) : true,
  };
}

function validateUpdateRoomPayload(body = {}) {
  const data = {};

  if (body.roomNumber !== undefined) {
    if (!String(body.roomNumber).trim()) {
      throw new AppError('roomNumber cannot be empty.', 400);
    }
    data.roomNumber = String(body.roomNumber).trim();
  }

  if (body.title !== undefined) {
    if (!String(body.title).trim()) {
      throw new AppError('title cannot be empty.', 400);
    }
    data.title = String(body.title).trim();
  }

  if (body.category !== undefined) {
    if (!String(body.category).trim()) {
      throw new AppError('category cannot be empty.', 400);
    }
    data.category = String(body.category).trim();
  }

  if (body.capacity !== undefined) {
    data.capacity = parsePositiveInt(body.capacity, 'capacity');
  }

  if (body.bedType !== undefined) {
    data.bedType = body.bedType ? String(body.bedType).trim() : null;
  }

  if (body.pricePerNight !== undefined) {
    const parsedPrice = Number(body.pricePerNight);
    if (Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      throw new AppError('pricePerNight must be a positive number.', 400);
    }
    data.pricePerNight = parsedPrice.toFixed(2);
  }

  if (body.description !== undefined) {
    if (!String(body.description).trim()) {
      throw new AppError('description cannot be empty.', 400);
    }
    data.description = String(body.description).trim();
  }

  if (body.amenities !== undefined) {
    if (!Array.isArray(body.amenities)) {
      throw new AppError('amenities must be an array of strings.', 400);
    }
    data.amenities = body.amenities.map((item) => String(item).trim()).filter(Boolean);
  }

  if (body.isActive !== undefined) {
    data.isActive = Boolean(body.isActive);
  }

  return data;
}

function validateStatusUpdatePayload(body = {}) {
  const { status, reason } = body;
  if (!status || !String(status).trim()) {
    throw new AppError('status is required.', 400);
  }

  const normalizedStatus = String(status).trim().toUpperCase();
  if (!ALLOWED_ROOM_STATUSES.includes(normalizedStatus)) {
    throw new AppError(`Invalid status. Allowed: ${ALLOWED_ROOM_STATUSES.join(', ')}`, 400);
  }

  if (reason !== undefined && reason !== null && String(reason).length > 255) {
    throw new AppError('reason must be 255 characters or fewer.', 400);
  }

  return {
    newStatus: normalizedStatus,
    reason: reason ? String(reason).trim() : null,
  };
}

function validateRoomImagePayload(body = {}) {
  const { imageUrl, caption, isPrimary, sortOrder } = body;
  if (!imageUrl || !String(imageUrl).trim()) {
    throw new AppError('imageUrl is required.', 400);
  }

  return {
    imageUrl: String(imageUrl).trim(),
    caption: caption ? String(caption).trim() : null,
    isPrimary: isPrimary !== undefined ? Boolean(isPrimary) : false,
    sortOrder: sortOrder !== undefined ? Number.parseInt(sortOrder, 10) || 0 : 0,
  };
}

module.exports = {
  ALLOWED_ROOM_STATUSES,
  parsePositiveInt,
  validateRoomQuery,
  validateCreateRoomPayload,
  validateUpdateRoomPayload,
  validateStatusUpdatePayload,
  validateRoomImagePayload,
};