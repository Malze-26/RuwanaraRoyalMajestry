const { sendSuccess } = require('../utils/apiResponse');
const staffService = require('../services/staff.service');
const {
  parsePositiveInt,
  validateStaffListQuery,
  validateCreateStaff,
  validateUpdateStaff,
  validateResetPassword,
} = require('../validators/staff.validator');

async function getAllStaff(req, res, next) {
  try {
    const filters = validateStaffListQuery(req.query);
    const staff = await staffService.listStaff(filters);
    return sendSuccess(res, {
      message: 'Staff members retrieved successfully.',
      data: { staff },
    });
  } catch (error) {
    return next(error);
  }
}

async function getStaffDetails(req, res, next) {
  try {
    const staffId = parsePositiveInt(req.params.id, 'staffId');
    const staff = await staffService.getStaffById(staffId);
    return sendSuccess(res, {
      message: 'Staff member retrieved successfully.',
      data: { staff },
    });
  } catch (error) {
    return next(error);
  }
}

async function createStaff(req, res, next) {
  try {
    const payload = validateCreateStaff(req.body);
    const staff = await staffService.createStaff(payload);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Staff account created successfully.',
      data: { staff },
    });
  } catch (error) {
    return next(error);
  }
}

async function updateStaff(req, res, next) {
  try {
    const staffId = parsePositiveInt(req.params.id, 'staffId');
    const payload = validateUpdateStaff(req.body);
    const staff = await staffService.updateStaff(staffId, payload, req.user.id);
    return sendSuccess(res, {
      message: 'Staff account updated successfully.',
      data: { staff },
    });
  } catch (error) {
    return next(error);
  }
}

async function resetStaffPassword(req, res, next) {
  try {
    const staffId = parsePositiveInt(req.params.id, 'staffId');
    const { password } = validateResetPassword(req.body);
    const result = await staffService.resetStaffPassword(staffId, password);
    return sendSuccess(res, {
      message: 'Staff password updated successfully.',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getAllStaff,
  getStaffDetails,
  createStaff,
  updateStaff,
  resetStaffPassword,
};
