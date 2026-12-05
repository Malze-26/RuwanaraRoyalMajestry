const restaurantService = require('../services/restaurant.service');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const { TYPES } = require('../validators/restaurant.validator');

function parseId(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError('Invalid restaurant id', 400);
  }
  return id;
}

function parseType(req) {
  const { type } = req.query;
  if (type === undefined) return undefined;
  if (!TYPES.includes(type)) {
    throw new AppError(`type must be one of: ${TYPES.join(', ')}`, 400);
  }
  return type;
}

// Public: active restaurants/bars only (?type=BAR to filter)
exports.getPublicRestaurants = async (req, res, next) => {
  try {
    const data = await restaurantService.list({ type: parseType(req) });
    return sendSuccess(res, { message: 'Restaurants fetched successfully', data });
  } catch (error) {
    return next(error);
  }
};

exports.getPublicRestaurant = async (req, res, next) => {
  try {
    const data = await restaurantService.getById(parseId(req));
    return sendSuccess(res, { message: 'Restaurant fetched successfully', data });
  } catch (error) {
    return next(error);
  }
};

// Staff: includes inactive
exports.getAllForStaff = async (req, res, next) => {
  try {
    const data = await restaurantService.list({ type: parseType(req), includeInactive: true });
    return sendSuccess(res, { message: 'Restaurants fetched successfully', data });
  } catch (error) {
    return next(error);
  }
};

exports.createRestaurant = async (req, res, next) => {
  try {
    const data = await restaurantService.create(req.body);
    return sendSuccess(res, { statusCode: 201, message: 'Restaurant created successfully', data });
  } catch (error) {
    return next(error);
  }
};

exports.updateRestaurant = async (req, res, next) => {
  try {
    const data = await restaurantService.update(parseId(req), req.body);
    return sendSuccess(res, { message: 'Restaurant updated successfully', data });
  } catch (error) {
    return next(error);
  }
};

exports.deleteRestaurant = async (req, res, next) => {
  try {
    await restaurantService.remove(parseId(req));
    return sendSuccess(res, { message: 'Restaurant deleted successfully' });
  } catch (error) {
    return next(error);
  }
};
