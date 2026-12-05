const express = require('express');
const { authenticate, authorize, requirePermission } = require('../middlewares/auth.middleware');
const { ROLES } = require('../constants');
const controller = require('../controllers/roomBooking.controller');

const router = express.Router();
router.use(authenticate);

router.post('/', authorize(ROLES.CUSTOMER), controller.create);
router.get('/my', authorize(ROLES.CUSTOMER), controller.listMine);
router.patch('/:id/change-request', authorize(ROLES.CUSTOMER), controller.changeRequest);
router.patch('/:id/cancel', authorize(ROLES.CUSTOMER), controller.cancel);

router.get('/', authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageBookings'), controller.listAll);
router.patch('/:id/confirm', authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageBookings'), controller.confirm);
router.patch('/:id/reject', authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageBookings'), controller.reject);

module.exports = router;
