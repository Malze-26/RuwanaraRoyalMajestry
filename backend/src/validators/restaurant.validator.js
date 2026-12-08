const { AppError } = require('../utils/apiResponse');

const TYPES = ['RESTAURANT', 'BAR', 'CAFE', 'LOUNGE'];

const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;

function validateRestaurant(isUpdate = false) {
  return (req, res, next) => {
    const b = req.body || {};
    const errors = [];

    const check = (field, ok, message) => {
      if (isUpdate && b[field] === undefined) return;
      if (!ok) errors.push({ field, message });
    };

    check('name', isNonEmptyString(b.name) && b.name.trim().length <= 120, 'name is required (max 120 chars)');
    check('description', isNonEmptyString(b.description), 'description is required');
    check('openingHours', isNonEmptyString(b.openingHours) && b.openingHours.trim().length <= 120, 'openingHours is required (max 120 chars)');

    // type is optional on create (defaults to RESTAURANT), but must be valid if sent
    if (b.type !== undefined && !TYPES.includes(b.type)) {
      errors.push({ field: 'type', message: `type must be one of: ${TYPES.join(', ')}` });
    }
    if (b.location != null && String(b.location).length > 150) {
      errors.push({ field: 'location', message: 'location max 150 chars' });
    }
    if (b.imageUrl != null && String(b.imageUrl).length > 500) {
      errors.push({ field: 'imageUrl', message: 'imageUrl max 500 chars' });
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

module.exports = { validateRestaurant, TYPES };
