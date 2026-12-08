const express = require('express');
const customerController = require('../controllers/customer.controller');
const { authenticate, authorize, requireStaffMember, requirePermission } = require('../middlewares/auth.middleware');
const { ROLES } = require('../constants');

const router = express.Router();

router.use(authenticate);

// Customer self-service endpoints
router.get('/profile', authorize(ROLES.CUSTOMER), customerController.getMyProfile);
router.patch('/profile', authorize(ROLES.CUSTOMER), customerController.updateMyProfile);
router.get('/dashboard', authorize(ROLES.CUSTOMER), customerController.getMyDashboard);

// Staff CRM customer directory endpoints
router.get('/', requireStaffMember, requirePermission('manageEnquiries'), customerController.listCustomers);
router.get('/:id', requireStaffMember, requirePermission('manageEnquiries'), customerController.getCustomerById);

module.exports = router;
