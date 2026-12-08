const express = require('express');
const router = express.Router();
const roomController = require('../controllers/room.controller');
const { authenticate, requireStaffMember, requirePermission } = require('../middlewares/auth.middleware');

const roomStaffAccess = [authenticate, requireStaffMember, requirePermission('manageRooms')];

// Public read endpoints
router.get('/', roomController.getRooms);
router.get('/:id', roomController.getRoom);

// Staff & Management endpoints
router.get('/:id/status-history', ...roomStaffAccess, roomController.getRoomStatusHistory);
router.patch('/:id/status', ...roomStaffAccess, roomController.updateRoomStatus);

router.post('/', ...roomStaffAccess, roomController.createRoom);
router.put('/:id', ...roomStaffAccess, roomController.updateRoom);
router.patch('/:id', ...roomStaffAccess, roomController.updateRoom);
router.delete('/:id', ...roomStaffAccess, roomController.deleteRoom);

router.post('/:id/images', ...roomStaffAccess, roomController.addRoomImage);
router.delete('/:id/images/:imageId', ...roomStaffAccess, roomController.removeRoomImage);

module.exports = router;