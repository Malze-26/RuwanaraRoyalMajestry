const express = require('express');
const hallController = require('../controllers/hall.controller');
const { authenticate, requireStaffMember, requirePermission } = require('../middlewares/auth.middleware');

const router = express.Router();
const hallStaffAccess = [authenticate, requireStaffMember, requirePermission('manageHalls')];

// Public routes stay public, but a valid staff token lets staff see inactive halls.
function optionalAuthenticate(req, res, next) {
  if (!(req.headers.authorization || '').startsWith('Bearer ')) return next();
  return authenticate(req, res, () => next());
}

// Public & Staff service endpoints (registered before /:id)
router.get('/services', hallController.getServices);
router.post('/services', ...hallStaffAccess, hallController.createService);
router.patch('/services/:serviceId', ...hallStaffAccess, hallController.updateService);
router.delete('/services/:serviceId', ...hallStaffAccess, hallController.deleteService);

// Public hall catalog & availability routes
router.get('/', optionalAuthenticate, hallController.getAllHalls);
router.get('/:id', optionalAuthenticate, hallController.getHallDetails);
router.get('/:id/availability', hallController.getHallAvailability);
router.get('/:id/slots', hallController.getHallSlots);

// Staff & Admin hall and package management
router.post('/', ...hallStaffAccess, hallController.createHall);
router.patch('/:id', ...hallStaffAccess, hallController.updateHall);
router.delete('/:id', ...hallStaffAccess, hallController.deleteHall);

router.post('/:id/packages', ...hallStaffAccess, hallController.createPackage);
router.patch('/:id/packages/:packageId', ...hallStaffAccess, hallController.updatePackage);
router.delete('/:id/packages/:packageId', ...hallStaffAccess, hallController.deletePackage);

module.exports = router;
