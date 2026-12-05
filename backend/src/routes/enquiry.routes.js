const express = require('express');
const enquiryController = require('../controllers/enquiry.controller');
const { authenticate, authorize, requirePermission } = require('../middlewares/auth.middleware');
const { ROLES } = require('../constants');

const router = express.Router();

function optionalAuthenticate(req, res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return next();
  }
  return authenticate(req, res, (err) => {
    if (err) req.user = null;
    return next();
  });
}

router.post('/', optionalAuthenticate, enquiryController.createEnquiry);

router.get('/my', authenticate, authorize(ROLES.CUSTOMER), enquiryController.listMyEnquiries);

router.get('/', authenticate, authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageEnquiries'), enquiryController.listAllEnquiries);
router.patch('/:id', authenticate, authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageEnquiries'), enquiryController.respondToEnquiry);
router.patch('/:id/respond', authenticate, authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageEnquiries'), enquiryController.respondToEnquiry);

module.exports = router;
