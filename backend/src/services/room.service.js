const prisma = require('../config/db');
const { AppError } = require('../utils/apiResponse');

const roomIncludeConfig = {
  images: {
    orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }, { id: 'asc' }],
  },
};

async function listRooms(filters = {}) {
  const where = {};

  if (!filters.includeInactive) {
    where.isActive = true;
  }
  if (filters.category) {
    where.category = { equals: filters.category, mode: 'insensitive' };
  }
  if (filters.status) {
    where.status = filters.status;
  }
  if (filters.minCapacity) {
    where.capacity = { gte: filters.minCapacity };
  }
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    where.pricePerNight = {};
    if (filters.minPrice !== undefined) {
      where.pricePerNight.gte = filters.minPrice;
    }
    if (filters.maxPrice !== undefined) {
      where.pricePerNight.lte = filters.maxPrice;
    }
  }

  return prisma.room.findMany({
    where,
    include: roomIncludeConfig,
    orderBy: [{ roomNumber: 'asc' }, { id: 'asc' }],
  });
}

async function getRoomById(roomId) {
  const room = await prisma.room.findUnique({
    where: { id: roomId },
    include: {
      ...roomIncludeConfig,
      statusAudits: {
        orderBy: { changedAt: 'desc' },
        take: 20,
        include: {
          changedBy: {
            select: {
              id: true,
              email: true,
              staff: { select: { firstName: true, lastName: true, position: true } },
            },
          },
        },
      },
    },
  });

  if (!room) {
    throw new AppError('Room not found.', 404);
  }

  return room;
}

async function createRoom(data, actorUserId) {
  const existing = await prisma.room.findUnique({
    where: { roomNumber: data.roomNumber },
    select: { id: true },
  });
  if (existing) {
    throw new AppError(`Room number "${data.roomNumber}" already exists.`, 409);
  }

  return prisma.$transaction(async (tx) => {
    const createdRoom = await tx.room.create({
      data,
      include: roomIncludeConfig,
    });

    if (actorUserId) {
      await tx.roomStatusAuditLog.create({
        data: {
          roomId: createdRoom.id,
          previousStatus: createdRoom.status,
          newStatus: createdRoom.status,
          reason: 'Initial room creation',
          changedById: actorUserId,
        },
      });
    }

    return createdRoom;
  });
}

async function updateRoom(roomId, data) {
  const existing = await prisma.room.findUnique({
    where: { id: roomId },
    select: { id: true, roomNumber: true },
  });
  if (!existing) {
    throw new AppError('Room not found.', 404);
  }

  if (data.roomNumber && data.roomNumber !== existing.roomNumber) {
    const duplicate = await prisma.room.findUnique({
      where: { roomNumber: data.roomNumber },
      select: { id: true },
    });
    if (duplicate) {
      throw new AppError(`Room number "${data.roomNumber}" already exists.`, 409);
    }
  }

  return prisma.room.update({
    where: { id: roomId },
    data,
    include: roomIncludeConfig,
  });
}

async function updateRoomStatus(roomId, { newStatus, reason }, changedById) {
  if (!changedById) {
    throw new AppError('Authenticated user is required to update room status.', 401);
  }

  return prisma.$transaction(async (tx) => {
    const existingRoom = await tx.room.findUnique({
      where: { id: roomId },
      select: { id: true, status: true },
    });

    if (!existingRoom) {
      throw new AppError('Room not found.', 404);
    }

    const previousStatus = existingRoom.status;

    const updatedRoom = await tx.room.update({
      where: { id: roomId },
      data: { status: newStatus },
      include: roomIncludeConfig,
    });

    const auditLog = await tx.roomStatusAuditLog.create({
      data: {
        roomId,
        previousStatus,
        newStatus,
        reason,
        changedById,
      },
      include: {
        changedBy: {
          select: {
            id: true,
            email: true,
            staff: { select: { firstName: true, lastName: true, position: true } },
          },
        },
      },
    });

    return { room: updatedRoom, auditLog };
  });
}

async function getRoomStatusHistory(roomId) {
  const room = await prisma.room.findUnique({
    where: { id: roomId },
    select: { id: true, roomNumber: true, title: true, status: true },
  });
  if (!room) {
    throw new AppError('Room not found.', 404);
  }

  const logs = await prisma.roomStatusAuditLog.findMany({
    where: { roomId },
    orderBy: { changedAt: 'desc' },
    include: {
      changedBy: {
        select: {
          id: true,
          email: true,
          staff: { select: { firstName: true, lastName: true, position: true } },
        },
      },
    },
  });

  return { room, logs };
}

async function addRoomImage(roomId, imageData) {
  const room = await prisma.room.findUnique({
    where: { id: roomId },
    select: { id: true },
  });
  if (!room) {
    throw new AppError('Room not found.', 404);
  }

  return prisma.$transaction(async (tx) => {
    if (imageData.isPrimary) {
      await tx.roomImage.updateMany({
        where: { roomId },
        data: { isPrimary: false },
      });
    }

    return tx.roomImage.create({
      data: {
        roomId,
        ...imageData,
      },
    });
  });
}

async function removeRoomImage(roomId, imageId) {
  const image = await prisma.roomImage.findFirst({
    where: { id: imageId, roomId },
  });
  if (!image) {
    throw new AppError('Room image not found.', 404);
  }

  await prisma.roomImage.delete({
    where: { id: imageId },
  });

  return { deleted: true, id: imageId };
}

async function softDeleteRoom(roomId) {
  const room = await prisma.room.findUnique({
    where: { id: roomId },
    select: { id: true },
  });
  if (!room) {
    throw new AppError('Room not found.', 404);
  }

  return prisma.room.update({
    where: { id: roomId },
    data: { isActive: false, status: 'INACTIVE' },
    include: roomIncludeConfig,
  });
}

module.exports = {
  listRooms,
  getRoomById,
  createRoom,
  updateRoom,
  updateRoomStatus,
  getRoomStatusHistory,
  addRoomImage,
  removeRoomImage,
  softDeleteRoom,
};