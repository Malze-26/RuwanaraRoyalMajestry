const express = require('express');
const controller = require('../controllers/menu.controller');
const { validateCategory, validateItem } = require('../validators/menu.validator');
const { authenticate, requireStaffMember, requirePermission } = require('../middlewares/auth.middleware');

const router = express.Router();

const staffOnly = [authenticate, requireStaffMember, requirePermission('manageMenus')];

// ---- Full menu ----
router.get('/restaurant/:restaurantId', controller.getPublicMenu);
router.get('/restaurant/:restaurantId/admin', ...staffOnly, controller.getStaffMenu);

// ---- Categories ----
router.get('/categories/:id', controller.getCategory);
router.post('/categories', ...staffOnly, validateCategory(false), controller.createCategory);
router.put('/categories/:id', ...staffOnly, validateCategory(true), controller.updateCategory);
router.delete('/categories/:id', ...staffOnly, controller.deleteCategory);

// ---- Items ----
router.get('/items/:id', controller.getItem);
router.post('/items', ...staffOnly, validateItem(false), controller.createItem);
router.put('/items/:id', ...staffOnly, validateItem(true), controller.updateItem);
router.delete('/items/:id', ...staffOnly, controller.deleteItem);

module.exports = router;
