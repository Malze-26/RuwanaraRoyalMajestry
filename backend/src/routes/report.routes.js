const express = require('express');
const reportController = require('../controllers/report.controller');
const { ROLES } = require('../constants');
const { authenticate, requirePermission } = require('../middlewares/auth.middleware');
const { AppError } = require('../utils/apiResponse');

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

router.get('/overview', authenticate, requireStaffMember, reportController.getOverview);
router.get(
  '/summary',
  authenticate,
  requireStaffMember,
  requirePermission('viewReports'),
  reportController.getSummary
);

module.exports = router;
