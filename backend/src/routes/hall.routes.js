const express = require('express');
const hallController = require('../controllers/hall.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { ROLES } = require('../constants');

const router = express.Router();

// Public & Staff service endpoints (registered before /:id)
router.get('/services', hallController.getServices);
router.post('/services', authenticate, authorize(ROLES.STAFF, ROLES.ADMIN), hallController.createService);
router.patch(
  '/services/:serviceId',
  authenticate,
  authorize(ROLES.STAFF, ROLES.ADMIN),
  hallController.updateService
);
router.delete(
  '/services/:serviceId',
  authenticate,
  authorize(ROLES.STAFF, ROLES.ADMIN),
  hallController.deleteService
);

// Public hall catalog & availability routes
router.get('/', hallController.getAllHalls);
router.get('/:id', hallController.getHallDetails);
router.get('/:id/availability', hallController.getHallAvailability);

// Staff & Admin hall and package management
router.post('/', authenticate, authorize(ROLES.STAFF, ROLES.ADMIN), hallController.createHall);
router.patch('/:id', authenticate, authorize(ROLES.STAFF, ROLES.ADMIN), hallController.updateHall);
router.delete('/:id', authenticate, authorize(ROLES.STAFF, ROLES.ADMIN), hallController.deleteHall);

router.post(
  '/:id/packages',
  authenticate,
  authorize(ROLES.STAFF, ROLES.ADMIN),
  hallController.createPackage
);
router.patch(
  '/:id/packages/:packageId',
  authenticate,
  authorize(ROLES.STAFF, ROLES.ADMIN),
  hallController.updatePackage
);
router.delete(
  '/:id/packages/:packageId',
  authenticate,
  authorize(ROLES.STAFF, ROLES.ADMIN),
  hallController.deletePackage
);

module.exports = router;
