const express = require('express');
const controller = require('../controllers/restaurant.controller');
const { validateRestaurant } = require('../validators/restaurant.validator');
const { authenticate, requireStaffMember, requirePermission } = require('../middlewares/auth.middleware');

const router = express.Router();

const staffOnly = [authenticate, requireStaffMember, requirePermission('manageMenus')];

// Public
router.get('/', controller.getPublicRestaurants);

// Staff (must be BEFORE '/:id')
router.get('/admin/all', ...staffOnly, controller.getAllForStaff);

router.get('/:id', controller.getPublicRestaurant);
router.post('/', ...staffOnly, validateRestaurant(false), controller.createRestaurant);
router.put('/:id', ...staffOnly, validateRestaurant(true), controller.updateRestaurant);
router.delete('/:id', ...staffOnly, controller.deleteRestaurant);

module.exports = router;
