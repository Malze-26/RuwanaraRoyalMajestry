const express = require('express');
const { authenticate, authorize, requirePermission } = require('../middlewares/auth.middleware');
const { ROLES } = require('../constants');
const { AppError } = require('../utils/apiResponse');
const controller = require('../controllers/payment.controller');

const router = express.Router();

function requireStaffMember(req, res, next) {
  if (!req.user || !req.user.role) {
    return next(new AppError('Authentication required.', 401));
  }
  if (req.user.role.name === ROLES.CUSTOMER) {
    return next(new AppError('You do not have permission to perform this action.', 403));
  }
  return next();
}

// Public PayHere server-to-server webhook (authenticated via md5sig)
router.post('/payhere/notify', controller.payhereNotify);

router.use(authenticate);

router.get('/gateway-config', controller.getGatewayConfig);
router.post('/online/initiate', authorize(ROLES.CUSTOMER), controller.initiateOnline);
router.post('/online/:id/complete', authorize(ROLES.CUSTOMER), controller.completeSandbox);

router.get('/my', authorize(ROLES.CUSTOMER), controller.listMine);
router.get('/payable-reservations', requireStaffMember, requirePermission('recordPayments'), controller.listPayable);
router.get('/', requireStaffMember, requirePermission('recordPayments'), controller.listAll);
router.post('/', requireStaffMember, requirePermission('recordPayments'), controller.create);

module.exports = router;
