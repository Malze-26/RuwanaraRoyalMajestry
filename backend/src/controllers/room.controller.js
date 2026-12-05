const roomService = require('../services/room.service');
const { sendSuccess } = require('../utils/apiResponse');
const {
  parsePositiveInt,
  validateRoomQuery,
  validateCreateRoomPayload,
  validateUpdateRoomPayload,
  validateStatusUpdatePayload,
  validateRoomImagePayload,
} = require('../validators/room.validator');

async function getRooms(req, res, next) {
  try {
    const filters = validateRoomQuery(req.query);
    const isStaffOrAdmin =
      req.user && ['ADMIN', 'MANAGER', 'STAFF', 'RECEPTIONIST'].includes(req.user.role?.name);
    if (!isStaffOrAdmin) {
      filters.includeInactive = false;
    }

    const rooms = await roomService.listRooms(filters);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Rooms retrieved successfully.',
      data: rooms,
    });
  } catch (error) {
    return next(error);
  }
}

async function getRoom(req, res, next) {
  try {
    const roomId = parsePositiveInt(req.params.id, 'room id');
    const room = await roomService.getRoomById(roomId);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Room details retrieved successfully.',
      data: room,
    });
  } catch (error) {
    return next(error);
  }
}

async function createRoom(req, res, next) {
  try {
    const payload = validateCreateRoomPayload(req.body);
    const created = await roomService.createRoom(payload, req.user?.id);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Room created successfully.',
      data: created,
    });
  } catch (error) {
    return next(error);
  }
}

async function updateRoom(req, res, next) {
  try {
    const roomId = parsePositiveInt(req.params.id, 'room id');
    const payload = validateUpdateRoomPayload(req.body);
    const updated = await roomService.updateRoom(roomId, payload);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Room updated successfully.',
      data: updated,
    });
  } catch (error) {
    return next(error);
  }
}

async function updateRoomStatus(req, res, next) {
  try {
    const roomId = parsePositiveInt(req.params.id, 'room id');
    const payload = validateStatusUpdatePayload(req.body);
    const result = await roomService.updateRoomStatus(roomId, payload, req.user?.id);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Room status updated and logged.',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

async function getRoomStatusHistory(req, res, next) {
  try {
    const roomId = parsePositiveInt(req.params.id, 'room id');
    const history = await roomService.getRoomStatusHistory(roomId);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Room status audit history retrieved.',
      data: history,
    });
  } catch (error) {
    return next(error);
  }
}

async function addRoomImage(req, res, next) {
  try {
    const roomId = parsePositiveInt(req.params.id, 'room id');
    const payload = validateRoomImagePayload(req.body);
    const image = await roomService.addRoomImage(roomId, payload);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Room image added successfully.',
      data: image,
    });
  } catch (error) {
    return next(error);
  }
}

async function removeRoomImage(req, res, next) {
  try {
    const roomId = parsePositiveInt(req.params.id, 'room id');
    const imageId = parsePositiveInt(req.params.imageId, 'image id');
    const result = await roomService.removeRoomImage(roomId, imageId);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Room image removed successfully.',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

async function deleteRoom(req, res, next) {
  try {
    const roomId = parsePositiveInt(req.params.id, 'room id');
    const deleted = await roomService.softDeleteRoom(roomId);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Room deactivated successfully.',
      data: deleted,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getRooms,
  getRoom,
  createRoom,
  updateRoom,
  updateRoomStatus,
  getRoomStatusHistory,
  addRoomImage,
  removeRoomImage,
  deleteRoom,
};