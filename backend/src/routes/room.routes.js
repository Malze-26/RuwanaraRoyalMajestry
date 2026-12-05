const express = require('express');
const router = express.Router();
const roomController = require('../controllers/room.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

const STAFF_ROLES = ['ADMIN', 'MANAGER', 'STAFF', 'RECEPTIONIST'];
const MANAGEMENT_ROLES = ['ADMIN', 'MANAGER'];

// Public read endpoints
router.get('/', roomController.getRooms);
router.get('/:id', roomController.getRoom);

// Staff & Management endpoints
router.get('/:id/status-history', authenticate, authorize(...STAFF_ROLES), roomController.getRoomStatusHistory);
router.patch('/:id/status', authenticate, authorize(...STAFF_ROLES), roomController.updateRoomStatus);

router.post('/', authenticate, authorize(...MANAGEMENT_ROLES), roomController.createRoom);
router.put('/:id', authenticate, authorize(...MANAGEMENT_ROLES), roomController.updateRoom);
router.patch('/:id', authenticate, authorize(...MANAGEMENT_ROLES), roomController.updateRoom);
router.delete('/:id', authenticate, authorize(...MANAGEMENT_ROLES), roomController.deleteRoom);

router.post('/:id/images', authenticate, authorize(...MANAGEMENT_ROLES), roomController.addRoomImage);
router.delete('/:id/images/:imageId', authenticate, authorize(...MANAGEMENT_ROLES), roomController.removeRoomImage);

module.exports = router;