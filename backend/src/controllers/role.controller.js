const { sendSuccess } = require('../utils/apiResponse');
const roleService = require('../services/role.service');
const {
  STANDARD_PERMISSION_KEYS,
  parsePositiveInt,
  validateCreateRole,
  validateUpdateRole,
} = require('../validators/role.validator');

async function getAllRoles(req, res, next) {
  try {
    const roles = await roleService.listRoles();
    return sendSuccess(res, {
      message: 'Roles retrieved successfully.',
      data: {
        roles,
        permissionKeys: STANDARD_PERMISSION_KEYS,
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function getRoleDetails(req, res, next) {
  try {
    const roleId = parsePositiveInt(req.params.id, 'roleId');
    const role = await roleService.getRoleById(roleId);
    return sendSuccess(res, {
      message: 'Role retrieved successfully.',
      data: { role },
    });
  } catch (error) {
    return next(error);
  }
}

async function createRole(req, res, next) {
  try {
    const payload = validateCreateRole(req.body);
    const role = await roleService.createRole(payload);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Role created successfully.',
      data: { role },
    });
  } catch (error) {
    return next(error);
  }
}

async function updateRole(req, res, next) {
  try {
    const roleId = parsePositiveInt(req.params.id, 'roleId');
    const payload = validateUpdateRole(req.body);
    const role = await roleService.updateRole(roleId, payload);
    return sendSuccess(res, {
      message: 'Role updated successfully.',
      data: { role },
    });
  } catch (error) {
    return next(error);
  }
}

async function deleteRole(req, res, next) {
  try {
    const roleId = parsePositiveInt(req.params.id, 'roleId');
    const result = await roleService.deleteRole(roleId);
    return sendSuccess(res, {
      message: 'Role deleted successfully.',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getAllRoles,
  getRoleDetails,
  createRole,
  updateRole,
  deleteRole,
};
