const { AppError } = require('../utils/apiResponse');

const CATEGORIES = ['POOL', 'SPA', 'GYM', 'PARKING', 'RECREATION', 'OTHER'];

const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;

function validateFacility(isUpdate = false) {
  return (req, res, next) => {
    const b = req.body || {};
    const errors = [];

    const check = (field, ok, message) => {
      // create: required, update: validate only if the field is sent
      if (isUpdate && b[field] === undefined) return;
      if (!ok) errors.push({ field, message });
    };

    check('name', isNonEmptyString(b.name) && b.name.trim().length <= 120, 'name is required (max 120 chars)');
    check('category', CATEGORIES.includes(b.category), `category must be one of: ${CATEGORIES.join(', ')}`);
    check('description', isNonEmptyString(b.description), 'description is required');

    if (b.openingHours != null && String(b.openingHours).length > 120) {
      errors.push({ field: 'openingHours', message: 'openingHours max 120 chars' });
    }
    if (b.location != null && String(b.location).length > 150) {
      errors.push({ field: 'location', message: 'location max 150 chars' });
    }
    if (b.imageUrl != null && String(b.imageUrl).length > 500) {
      errors.push({ field: 'imageUrl', message: 'imageUrl max 500 chars' });
    }
    if (b.images !== undefined) {
      const okList =
        Array.isArray(b.images) &&
        b.images.length <= 12 &&
        b.images.every((url) => typeof url === 'string' && url.length <= 500 && (/^https?:\/\//i.test(url) || url.startsWith('/')));
      if (!okList) {
        errors.push({ field: 'images', message: 'images must be a list of up to 12 image URLs' });
      }
    }
    if (b.isActive !== undefined && typeof b.isActive !== 'boolean') {
      errors.push({ field: 'isActive', message: 'isActive must be true or false' });
    }

    if (errors.length > 0) {
      return next(new AppError('Validation failed', 400, errors));
    }
    return next();
  };
}

module.exports = { validateFacility, CATEGORIES };
