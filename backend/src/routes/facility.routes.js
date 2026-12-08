const express = require('express');
const controller = require('../controllers/facility.controller');
const { validateFacility } = require('../validators/facility.validator');
const { authenticate, requireStaffMember, requirePermission } = require('../middlewares/auth.middleware');

const router = express.Router();

const staffOnly = [authenticate, requireStaffMember, requirePermission('manageFacilities', 'manageMenus')];

// Public
router.get('/', controller.getPublicFacilities);

// Staff (must be BEFORE '/:id')
router.get('/admin/all', ...staffOnly, controller.getAllForStaff);

router.get('/:id', controller.getPublicFacility);
router.post('/', ...staffOnly, validateFacility(false), controller.createFacility);
router.put('/:id', ...staffOnly, validateFacility(true), controller.updateFacility);
router.delete('/:id', ...staffOnly, controller.deleteFacility);

module.exports = router;
