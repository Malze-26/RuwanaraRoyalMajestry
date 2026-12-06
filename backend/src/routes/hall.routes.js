const express = require('express');
const hallController = require('../controllers/hall.controller');
const { authenticate, authorize, requirePermission } = require('../middlewares/auth.middleware');
const { ROLES } = require('../constants');

const router = express.Router();

// Public routes stay public, but a valid staff token lets staff see inactive halls.
function optionalAuthenticate(req, res, next) {
  if (!(req.headers.authorization || '').startsWith('Bearer ')) return next();
  return authenticate(req, res, () => next());
}

// Public & Staff service endpoints (registered before /:id)
router.get('/services', hallController.getServices);
router.post('/services', authenticate, authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageHalls'), hallController.createService);
router.patch(
  '/services/:serviceId',
  authenticate,
  authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageHalls'),
  hallController.updateService
);
router.delete(
  '/services/:serviceId',
  authenticate,
  authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageHalls'),
  hallController.deleteService
);

// Public hall catalog & availability routes
router.get('/', optionalAuthenticate, hallController.getAllHalls);
router.get('/:id', optionalAuthenticate, hallController.getHallDetails);
router.get('/:id/availability', hallController.getHallAvailability);

// Staff & Admin hall and package management
router.post('/', authenticate, authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageHalls'), hallController.createHall);
router.patch('/:id', authenticate, authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageHalls'), hallController.updateHall);
router.delete('/:id', authenticate, authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageHalls'), hallController.deleteHall);

router.post(
  '/:id/packages',
  authenticate,
  authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageHalls'),
  hallController.createPackage
);
router.patch(
  '/:id/packages/:packageId',
  authenticate,
  authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageHalls'),
  hallController.updatePackage
);
router.delete(
  '/:id/packages/:packageId',
  authenticate,
  authorize(ROLES.STAFF, ROLES.ADMIN), requirePermission('manageHalls'),
  hallController.deletePackage
);

module.exports = router;
