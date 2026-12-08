const express = require('express');
const roleController = require('../controllers/role.controller');
const { authenticate, requirePermission } = require('../middlewares/auth.middleware');

const router = express.Router();

const requireStaffAdminAccess = [authenticate, requirePermission('manageStaff')];

router.get('/', ...requireStaffAdminAccess, roleController.getAllRoles);
router.get('/:id', ...requireStaffAdminAccess, roleController.getRoleDetails);
router.post('/', ...requireStaffAdminAccess, roleController.createRole);
router.patch('/:id', ...requireStaffAdminAccess, roleController.updateRole);
router.delete('/:id', ...requireStaffAdminAccess, roleController.deleteRole);

module.exports = router;
