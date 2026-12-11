const { AppError, sendSuccess } = require('../utils/apiResponse');
const { todayInColombo } = require('../validators/hallVisit.validator');
const hallService = require('../services/hall.service');
const {
  parsePositiveInt,
  parseUtcDateOnly,
  validateHallListQuery,
  validateAvailabilityQuery,
  validateCreateHall,
  validateUpdateHall,
  validateCreatePackage,
  validateUpdatePackage,
  validateCreateService,
  validateUpdateService,
} = require('../validators/hall.validator');

async function getAllHalls(req, res, next) {
  try {
    const filters = validateHallListQuery(req.query);
    const isStaff = Boolean(req.user?.role?.name && req.user.role.name !== 'CUSTOMER');
    const data = await hallService.listHalls(filters, isStaff);
    return sendSuccess(res, { message: 'Halls retrieved successfully.', data });
  } catch (error) {
    return next(error);
  }
}

async function getHallDetails(req, res, next) {
  try {
    const hallId = parsePositiveInt(req.params.id, 'hallId');
    const isStaff = Boolean(req.user?.role?.name && req.user.role.name !== 'CUSTOMER');
    const data = await hallService.getHallById(hallId, isStaff && req.query.includeInactive === 'true');
    return sendSuccess(res, { message: 'Hall details retrieved successfully.', data });
  } catch (error) {
    return next(error);
  }
}

async function getHallAvailability(req, res, next) {
  try {
    const hallId = parsePositiveInt(req.params.id, 'hallId');
    const query = validateAvailabilityQuery(req.query);
    const data = await hallService.checkHallAvailability(hallId, query);
    return sendSuccess(res, { message: 'Hall availability checked.', data });
  } catch (error) {
    return next(error);
  }
}

async function getHallSlots(req, res, next) {
  try {
    const hallId = parsePositiveInt(req.params.id, 'hallId');
    const from = req.query.from ? parseUtcDateOnly(String(req.query.from), 'from') : todayInColombo();
    const days = req.query.days !== undefined ? parsePositiveInt(req.query.days, 'days') : 35;
    if (days > 62) {
      throw new AppError('days must be 62 or fewer.', 400);
    }
    const data = await hallService.getHallSlotCalendar(hallId, { from, days });
    return sendSuccess(res, { message: 'Hall slot calendar retrieved.', data });
  } catch (error) {
    return next(error);
  }
}

async function createHall(req, res, next) {
  try {
    const payload = validateCreateHall(req.body);
    const hall = await hallService.createHall(payload);
    return sendSuccess(res, { statusCode: 201, message: 'Hall created successfully.', data: { hall } });
  } catch (error) {
    return next(error);
  }
}

async function updateHall(req, res, next) {
  try {
    const hallId = parsePositiveInt(req.params.id, 'hallId');
    const payload = validateUpdateHall(req.body);
    const hall = await hallService.updateHall(hallId, payload);
    return sendSuccess(res, { message: 'Hall updated successfully.', data: { hall } });
  } catch (error) {
    return next(error);
  }
}

async function deleteHall(req, res, next) {
  try {
    const hallId = parsePositiveInt(req.params.id, 'hallId');
    const result = await hallService.removeHall(hallId);
    return sendSuccess(res, {
      message: result.deactivated ? 'Hall deactivated because existing reservations reference it.' : 'Hall deleted successfully.',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

async function createPackage(req, res, next) {
  try {
    const hallId = parsePositiveInt(req.params.id, 'hallId');
    const payload = validateCreatePackage(req.body);
    const pkg = await hallService.createHallPackage(hallId, payload);
    return sendSuccess(res, { statusCode: 201, message: 'Hall package created.', data: { package: pkg } });
  } catch (error) {
    return next(error);
  }
}

async function updatePackage(req, res, next) {
  try {
    const hallId = parsePositiveInt(req.params.id, 'hallId');
    const packageId = parsePositiveInt(req.params.packageId, 'packageId');
    const payload = validateUpdatePackage(req.body);
    const pkg = await hallService.updateHallPackage(hallId, packageId, payload);
    return sendSuccess(res, { message: 'Hall package updated.', data: { package: pkg } });
  } catch (error) {
    return next(error);
  }
}

async function deletePackage(req, res, next) {
  try {
    const hallId = parsePositiveInt(req.params.id, 'hallId');
    const packageId = parsePositiveInt(req.params.packageId, 'packageId');
    const result = await hallService.removeHallPackage(hallId, packageId);
    return sendSuccess(res, { message: 'Hall package removed.', data: { package: result } });
  } catch (error) {
    return next(error);
  }
}

async function getServices(req, res, next) {
  try {
    const includeInactive = req.query.includeInactive === 'true';
    const services = await hallService.listHallServices(includeInactive);
    return sendSuccess(res, { message: 'Hall services retrieved.', data: { services } });
  } catch (error) {
    return next(error);
  }
}

async function createService(req, res, next) {
  try {
    const payload = validateCreateService(req.body);
    const service = await hallService.createHallService(payload);
    return sendSuccess(res, { statusCode: 201, message: 'Hall service created.', data: { service } });
  } catch (error) {
    return next(error);
  }
}

async function updateService(req, res, next) {
  try {
    const serviceId = parsePositiveInt(req.params.serviceId, 'serviceId');
    const payload = validateUpdateService(req.body);
    const service = await hallService.updateHallService(serviceId, payload);
    return sendSuccess(res, { message: 'Hall service updated.', data: { service } });
  } catch (error) {
    return next(error);
  }
}

async function deleteService(req, res, next) {
  try {
    const serviceId = parsePositiveInt(req.params.serviceId, 'serviceId');
    const service = await hallService.removeHallService(serviceId);
    return sendSuccess(res, { message: 'Hall service removed.', data: { service } });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getAllHalls,
  getHallDetails,
  getHallAvailability,
  getHallSlots,
  createHall,
  updateHall,
  deleteHall,
  createPackage,
  updatePackage,
  deletePackage,
  getServices,
  createService,
  updateService,
  deleteService,
};
