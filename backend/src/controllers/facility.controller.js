const facilityService = require('../services/facility.service');
const { sendSuccess, AppError } = require('../utils/apiResponse');

function parseId(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError('Invalid facility id', 400);
  }
  return id;
}

// Public: active facilities only
exports.getPublicFacilities = async (req, res, next) => {
  try {
    const data = await facilityService.list({ category: req.query.category });
    return sendSuccess(res, { message: 'Facilities fetched successfully', data });
  } catch (error) {
    return next(error);
  }
};

exports.getPublicFacility = async (req, res, next) => {
  try {
    const data = await facilityService.getById(parseId(req));
    return sendSuccess(res, { message: 'Facility fetched successfully', data });
  } catch (error) {
    return next(error);
  }
};

// Staff: includes inactive facilities
exports.getAllForStaff = async (req, res, next) => {
  try {
    const data = await facilityService.list({
      category: req.query.category,
      includeInactive: true,
    });
    return sendSuccess(res, { message: 'Facilities fetched successfully', data });
  } catch (error) {
    return next(error);
  }
};

exports.createFacility = async (req, res, next) => {
  try {
    const data = await facilityService.create(req.body);
    return sendSuccess(res, { statusCode: 201, message: 'Facility created successfully', data });
  } catch (error) {
    return next(error);
  }
};

exports.updateFacility = async (req, res, next) => {
  try {
    const data = await facilityService.update(parseId(req), req.body);
    return sendSuccess(res, { message: 'Facility updated successfully', data });
  } catch (error) {
    return next(error);
  }
};

exports.deleteFacility = async (req, res, next) => {
  try {
    await facilityService.remove(parseId(req));
    return sendSuccess(res, { message: 'Facility deleted successfully' });
  } catch (error) {
    return next(error);
  }
};
