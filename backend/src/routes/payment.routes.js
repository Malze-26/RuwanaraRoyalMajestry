const express = require('express');
const { authenticate, authorize, requirePermission } = require('../middlewares/auth.middleware');
const { ROLES } = require('../constants');
const controller = require('../controllers/payment.controller');

const router = express.Router();
router.use(authenticate);

router.get('/my', authorize(ROLES.CUSTOMER), controller.listMine);
router.get('/', authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('recordPayments'), controller.listAll);
router.post('/', authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('recordPayments'), controller.create);

module.exports = router;
