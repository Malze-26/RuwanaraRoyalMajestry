const express = require('express');
const customerController = require('../controllers/customer.controller');
const { authenticate, authorize, requirePermission } = require('../middlewares/auth.middleware');
const { ROLES } = require('../constants');

const router = express.Router();

router.use(authenticate);

// Customer self-service endpoints
router.get('/profile', authorize(ROLES.CUSTOMER), customerController.getMyProfile);
router.patch('/profile', authorize(ROLES.CUSTOMER), customerController.updateMyProfile);
router.get('/dashboard', authorize(ROLES.CUSTOMER), customerController.getMyDashboard);

// Staff CRM customer directory endpoints
router.get('/', authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageEnquiries'), customerController.listCustomers);
router.get('/:id', authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageEnquiries'), customerController.getCustomerById);

module.exports = router;
