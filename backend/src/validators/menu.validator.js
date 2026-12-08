const { AppError } = require('../utils/apiResponse');

const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;
const isPositiveInt = (v) => Number.isInteger(v) && v > 0;

// price: positive number (or numeric string), max 2 decimals, fits Decimal(10,2)
function isValidPrice(v) {
  if (typeof v !== 'number' && typeof v !== 'string') return false;
  const s = String(v).trim();
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(s)) return false;
  return Number(s) > 0;
}

function finish(errors, next) {
  if (errors.length > 0) {
    return next(new AppError('Validation failed', 400, errors));
  }
  return next();
}

function validateCategory(isUpdate = false) {
  return (req, res, next) => {
    const b = req.body || {};
    const errors = [];

    if (!isUpdate || b.restaurantId !== undefined) {
      if (!isPositiveInt(b.restaurantId)) {
        errors.push({ field: 'restaurantId', message: 'restaurantId must be a positive integer' });
      }
    }
    if (!isUpdate || b.name !== undefined) {
      if (!isNonEmptyString(b.name) || b.name.trim().length > 100) {
        errors.push({ field: 'name', message: 'name is required (max 100 chars)' });
      }
    }
    if (b.description != null && typeof b.description !== 'string') {
      errors.push({ field: 'description', message: 'description must be a string' });
    }
    if (b.sortOrder !== undefined && !Number.isInteger(b.sortOrder)) {
      errors.push({ field: 'sortOrder', message: 'sortOrder must be an integer' });
    }
    if (b.isActive !== undefined && typeof b.isActive !== 'boolean') {
      errors.push({ field: 'isActive', message: 'isActive must be true or false' });
    }

    return finish(errors, next);
  };
}

function validateItem(isUpdate = false) {
  return (req, res, next) => {
    const b = req.body || {};
    const errors = [];

    if (!isUpdate || b.categoryId !== undefined) {
      if (!isPositiveInt(b.categoryId)) {
        errors.push({ field: 'categoryId', message: 'categoryId must be a positive integer' });
      }
    }
    if (!isUpdate || b.name !== undefined) {
      if (!isNonEmptyString(b.name) || b.name.trim().length > 120) {
        errors.push({ field: 'name', message: 'name is required (max 120 chars)' });
      }
    }
    if (!isUpdate || b.price !== undefined) {
      if (!isValidPrice(b.price)) {
        errors.push({ field: 'price', message: 'price must be a positive number with max 2 decimals' });
      }
    }
    if (b.description != null && typeof b.description !== 'string') {
      errors.push({ field: 'description', message: 'description must be a string' });
    }
    if (b.dietaryTags !== undefined) {
      const ok = Array.isArray(b.dietaryTags) && b.dietaryTags.every((t) => typeof t === 'string');
      if (!ok) {
        errors.push({ field: 'dietaryTags', message: 'dietaryTags must be an array of strings' });
      }
    }
    if (b.imageUrl != null && String(b.imageUrl).length > 500) {
      errors.push({ field: 'imageUrl', message: 'imageUrl max 500 chars' });
    }
    if (b.isAvailable !== undefined && typeof b.isAvailable !== 'boolean') {
      errors.push({ field: 'isAvailable', message: 'isAvailable must be true or false' });
    }

    return finish(errors, next);
  };
}

module.exports = { validateCategory, validateItem };
