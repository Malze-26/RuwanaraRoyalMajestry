const express = require('express');
const staffController = require('../controllers/staff.controller');
const { authenticate, requirePermission } = require('../middlewares/auth.middleware');

const router = express.Router();

const requireStaffAdminAccess = [authenticate, requirePermission('manageStaff')];

router.get('/', ...requireStaffAdminAccess, staffController.getAllStaff);
router.get('/:id', ...requireStaffAdminAccess, staffController.getStaffDetails);
router.post('/', ...requireStaffAdminAccess, staffController.createStaff);
router.patch('/:id', ...requireStaffAdminAccess, staffController.updateStaff);
router.patch('/:id/password', ...requireStaffAdminAccess, staffController.resetStaffPassword);

module.exports = router;
