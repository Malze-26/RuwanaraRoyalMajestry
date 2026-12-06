const { sendSuccess } = require('../utils/apiResponse');
const customerService = require('../services/customer.service');
const {
  parsePositiveInt,
  validateUpdateCustomerProfile,
  validateCustomerListQuery,
} = require('../validators/customer.validator');

async function getMyProfile(req, res, next) {
  try {
    const customer = await customerService.getMyProfile(req.user.id);
    return sendSuccess(res, {
      message: 'Customer profile retrieved.',
      data: { customer },
    });
  } catch (error) {
    return next(error);
  }
}

async function updateMyProfile(req, res, next) {
  try {
    const payload = validateUpdateCustomerProfile(req.body);
    const customer = await customerService.updateMyProfile(req.user.id, payload);
    return sendSuccess(res, {
      message: 'Profile updated successfully.',
      data: { customer },
    });
  } catch (error) {
    return next(error);
  }
}

async function getMyDashboard(req, res, next) {
  try {
    const dashboard = await customerService.getMyDashboard(req.user.id);
    return sendSuccess(res, {
      message: 'Customer dashboard retrieved.',
      data: dashboard,
    });
  } catch (error) {
    return next(error);
  }
}

async function listCustomers(req, res, next) {
  try {
    const filters = validateCustomerListQuery(req.query);
    const customers = await customerService.listCustomers(filters);
    return sendSuccess(res, {
      message: 'Customers retrieved successfully.',
      data: { customers },
    });
  } catch (error) {
    return next(error);
  }
}

async function getCustomerById(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'Customer id');
    const customer = await customerService.getCustomerById(id);
    return sendSuccess(res, {
      message: 'Customer details retrieved.',
      data: { customer },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getMyProfile,
  updateMyProfile,
  getMyDashboard,
  listCustomers,
  getCustomerById,
};
