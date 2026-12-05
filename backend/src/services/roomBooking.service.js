const { randomBytes } = require('crypto');
const { Prisma } = require('@prisma/client');
const prisma = require('../config/db');
const { AppError } = require('../utils/apiResponse');
const { ACTIVE_ROOM_BLOCKING_STATUSES } = require('../constants');
const { notifyUser } = require('./notification.service');

const BOOKING_INCLUDE = {
  room: {
    select: { id: true, roomNumber: true, title: true, category: true, pricePerNight: true },
  },
  customer: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      user: { select: { id: true, email: true } },
    },
  },
  assignment: true,
  payments: { orderBy: { paidAt: 'desc' } },
};

function bookingReference() {
  return `RR-${Date.now()}-${randomBytes(3).toString('hex').toUpperCase()}`;
}

function nightCount(checkInDate, checkOutDate) {
  return (checkOutDate.getTime() - checkInDate.getTime()) / 86400000;
}

async function findBlockingBooking(client, { roomId, checkInDate, checkOutDate, excludeId }) {
  const conflict = await client.roomBooking.findFirst({
    where: {
      roomId,
      status: { in: ACTIVE_ROOM_BLOCKING_STATUSES },
      checkInDate: { lt: checkOutDate },
      checkOutDate: { gt: checkInDate },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { id: true },
  });
  return conflict;
}

async function createRoomBooking(customerId, input) {
  const room = await prisma.room.findFirst({
    where: { id: input.roomId, isActive: true, status: { notIn: ['MAINTENANCE', 'INACTIVE'] } },
    select: { id: true, capacity: true, pricePerNight: true },
  });
  if (!room) {
    throw new AppError('The selected room is unavailable.', 404);
  }
  if (input.guestCount > room.capacity) {
    throw new AppError('guestCount exceeds the room capacity.', 400);
  }

  const conflict = await findBlockingBooking(prisma, {
    roomId: room.id,
    checkInDate: input.checkInDate,
    checkOutDate: input.checkOutDate,
  });
  if (conflict) {
    throw new AppError('The room is not available for the selected dates.', 409);
  }

  const totalPrice = new Prisma.Decimal(room.pricePerNight).mul(nightCount(input.checkInDate, input.checkOutDate));
  const booking = await prisma.roomBooking.create({
    data: {
      bookingReference: bookingReference(),
      customerId,
      roomId: room.id,
      checkInDate: input.checkInDate,
      checkOutDate: input.checkOutDate,
      guestCount: input.guestCount,
      pricePerNight: room.pricePerNight,
      discountAmount: new Prisma.Decimal(0),
      totalPrice,
      specialRequests: input.specialRequests,
    },
    include: BOOKING_INCLUDE,
  });

  await notifyUser({
    userId: booking.customer.user.id,
    title: 'Room booking request received',
    message: `Your room booking request ${booking.bookingReference} is pending staff review.`,
    type: 'BOOKING_REQUEST',
    referenceId: booking.id,
    referenceType: 'RoomBooking',
    sendEmailNotification: true,
  });
  return booking;
}

async function listCustomerBookings(customerId) {
  return prisma.roomBooking.findMany({
    where: { customerId },
    include: BOOKING_INCLUDE,
    orderBy: { createdAt: 'desc' },
  });
}

async function listStaffBookings({ status, from, to }) {
  return prisma.roomBooking.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(from || to
        ? { checkInDate: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } }
        : {}),
    },
    include: BOOKING_INCLUDE,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  });
}

async function confirmRoomBooking(id, staffUserId) {
  const booking = await prisma.$transaction(async (tx) => {
    const bookingRoom = await tx.roomBooking.findUnique({
      where: { id },
      select: { roomId: true },
    });
    if (!bookingRoom) throw new AppError('Room booking was not found.', 404);

    await tx.$queryRaw`SELECT "id" FROM "Rooms" WHERE "id" = ${bookingRoom.roomId} FOR UPDATE`;
    const current = await tx.roomBooking.findUnique({
      where: { id },
      select: { id: true, roomId: true, checkInDate: true, checkOutDate: true, status: true },
    });
    if (!current) throw new AppError('Room booking was not found.', 404);
    if (current.status !== 'PENDING') {
      throw new AppError('Only pending room bookings can be confirmed.', 409);
    }

    const room = await tx.room.findUnique({
      where: { id: current.roomId },
      select: { isActive: true, status: true },
    });
    if (!room || !room.isActive || ['MAINTENANCE', 'INACTIVE'].includes(room.status)) {
      throw new AppError('The selected room is not available for booking.', 409);
    }
    const conflict = await findBlockingBooking(tx, {
      roomId: current.roomId,
      checkInDate: current.checkInDate,
      checkOutDate: current.checkOutDate,
      excludeId: current.id,
    });
    if (conflict) {
      throw new AppError('The room has another confirmed booking during these dates.', 409);
    }

    const changed = await tx.roomBooking.updateMany({
      where: { id, status: 'PENDING' },
      data: {
        status: 'CONFIRMED',
        statusUpdatedAt: new Date(),
        statusUpdatedById: staffUserId,
      },
    });
    if (!changed.count) {
      throw new AppError('The booking status changed before it could be confirmed.', 409);
    }
    return tx.roomBooking.findUnique({ where: { id }, include: BOOKING_INCLUDE });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });

  await notifyUser({
    userId: booking.customer.user.id,
    title: 'Room booking confirmed',
    message: `Your room booking ${booking.bookingReference} has been confirmed.`,
    type: 'BOOKING_CONFIRMED',
    referenceId: booking.id,
    referenceType: 'RoomBooking',
    sendEmailNotification: true,
  });
  return booking;
}

async function rejectRoomBooking(id, staffUserId, reason) {
  const result = await prisma.roomBooking.updateMany({
    where: { id, status: 'PENDING' },
    data: {
      status: 'REJECTED',
      rejectionReason: reason,
      statusUpdatedAt: new Date(),
      statusUpdatedById: staffUserId,
    },
  });
  if (!result.count) {
    const exists = await prisma.roomBooking.findUnique({ where: { id }, select: { id: true } });
    if (!exists) throw new AppError('Room booking was not found.', 404);
    throw new AppError('Only pending room bookings can be rejected.', 409);
  }
  const updated = await prisma.roomBooking.findUnique({ where: { id }, include: BOOKING_INCLUDE });
  await notifyUser({
    userId: updated.customer.user.id,
    title: 'Room booking rejected',
    message: `Your room booking ${updated.bookingReference} was rejected. Reason: ${reason}`,
    type: 'BOOKING_REJECTED',
    referenceId: updated.id,
    referenceType: 'RoomBooking',
    sendEmailNotification: true,
  });
  return updated;
}

async function updatePendingRoomBooking(id, customerId, userId, input) {
  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.roomBooking.findFirst({
      where: { id, customerId },
      select: { id: true, roomId: true, status: true },
    });
    if (!existing) throw new AppError('Room booking was not found.', 404);
    if (existing.status !== 'PENDING') {
      throw new AppError('Only pending bookings can be changed directly; confirmed-booking changes require staff review.', 409);
    }

    await tx.$queryRaw`SELECT "id" FROM "Rooms" WHERE "id" = ${existing.roomId} FOR UPDATE`;
    const current = await tx.roomBooking.findFirst({
      where: { id, customerId },
      select: { id: true, roomId: true, status: true },
    });
    if (!current || current.status !== 'PENDING') {
      throw new AppError('Only pending bookings can be changed directly; confirmed-booking changes require staff review.', 409);
    }
    if (input.roomId !== current.roomId) {
      throw new AppError('A pending booking cannot be moved to a different room.', 400);
    }

    const room = await tx.room.findUnique({
      where: { id: current.roomId },
      select: { capacity: true, pricePerNight: true, isActive: true, status: true },
    });
    if (!room || !room.isActive || ['MAINTENANCE', 'INACTIVE'].includes(room.status)) {
      throw new AppError('The selected room is unavailable.', 409);
    }
    if (input.guestCount > room.capacity) {
      throw new AppError('guestCount exceeds the room capacity.', 400);
    }
    const conflict = await findBlockingBooking(tx, {
      roomId: current.roomId,
      checkInDate: input.checkInDate,
      checkOutDate: input.checkOutDate,
      excludeId: id,
    });
    if (conflict) {
      throw new AppError('The room is not available for the selected dates.', 409);
    }

    const changed = await tx.roomBooking.updateMany({
      where: { id, customerId, status: 'PENDING' },
      data: {
        checkInDate: input.checkInDate,
        checkOutDate: input.checkOutDate,
        guestCount: input.guestCount,
        pricePerNight: room.pricePerNight,
        totalPrice: new Prisma.Decimal(room.pricePerNight).mul(nightCount(input.checkInDate, input.checkOutDate)),
        specialRequests: input.specialRequests,
        statusUpdatedAt: new Date(),
        statusUpdatedById: userId,
      },
    });
    if (!changed.count) throw new AppError('The booking status changed before it could be updated.', 409);
    return tx.roomBooking.findUnique({ where: { id }, include: BOOKING_INCLUDE });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });

  await notifyUser({
    userId: updated.customer.user.id,
    title: 'Room booking request updated',
    message: `Your pending room booking ${updated.bookingReference} was updated.`,
    type: 'BOOKING_UPDATED',
    referenceId: updated.id,
    referenceType: 'RoomBooking',
    sendEmailNotification: true,
  });
  return updated;
}

async function cancelRoomBooking(id, customerId, userId) {
  const booking = await prisma.roomBooking.findFirst({
    where: { id, customerId },
    select: { id: true, status: true, bookingReference: true, customer: { select: { userId: true } } },
  });
  if (!booking) throw new AppError('Room booking was not found.', 404);
  if (!['PENDING', 'CONFIRMED'].includes(booking.status)) {
    throw new AppError('This room booking can no longer be cancelled.', 409);
  }

  const result = await prisma.roomBooking.updateMany({
    where: { id, customerId, status: { in: ['PENDING', 'CONFIRMED'] } },
    data: {
      status: 'CANCELLED',
      statusUpdatedAt: new Date(),
      statusUpdatedById: userId,
    },
  });
  if (!result.count) throw new AppError('This room booking can no longer be cancelled.', 409);

  const updated = await prisma.roomBooking.findUnique({ where: { id }, include: BOOKING_INCLUDE });
  await notifyUser({
    userId: booking.customer.userId,
    title: 'Room booking cancelled',
    message: `Your room booking ${booking.bookingReference} has been cancelled.`,
    type: 'BOOKING_CANCELLED',
    referenceId: id,
    referenceType: 'RoomBooking',
    sendEmailNotification: true,
  });
  return updated;
}

async function createRoomAssignment(staffUserId, input) {
  const booking = await prisma.roomBooking.findUnique({
    where: { id: input.roomBookingId },
    select: { id: true, roomId: true, status: true },
  });
  if (!booking) throw new AppError('Room booking was not found.', 404);
  if (booking.status !== 'CONFIRMED') {
    throw new AppError('Only confirmed bookings can be assigned a room.', 409);
  }
  if (input.roomId !== undefined && input.roomId !== booking.roomId) {
    throw new AppError('The assigned room must match the room on the booking.', 400);
  }
  return prisma.roomAssignment.create({
    data: {
      roomBookingId: booking.id,
      roomId: booking.roomId,
      assignedById: staffUserId,
      notes: input.notes,
    },
    include: { roomBooking: { include: BOOKING_INCLUDE }, room: true },
  });
}

async function updateRoomAssignment(id, action, staffUserId) {
  return prisma.$transaction(async (tx) => {
    const assignment = await tx.roomAssignment.findUnique({
      where: { id },
      include: { roomBooking: true },
    });
    if (!assignment) throw new AppError('Room assignment was not found.', 404);

    const now = new Date();
    if (action === 'check-in') {
      if (assignment.checkedInAt || assignment.checkedOutAt || assignment.roomBooking.status !== 'CONFIRMED') {
        throw new AppError('This assignment cannot be checked in.', 409);
      }
      const changed = await tx.roomAssignment.updateMany({
        where: { id, checkedInAt: null, checkedOutAt: null },
        data: { checkedInAt: now },
      });
      if (!changed.count) throw new AppError('This assignment has already been checked in.', 409);
      const bookingChanged = await tx.roomBooking.updateMany({
        where: { id: assignment.roomBookingId, status: 'CONFIRMED' },
        data: { status: 'CHECKED_IN', statusUpdatedAt: now, statusUpdatedById: staffUserId },
      });
      if (!bookingChanged.count) throw new AppError('The booking status changed before check-in.', 409);
      return tx.roomAssignment.findUnique({ where: { id } });
    }

    if (!assignment.checkedInAt || assignment.checkedOutAt || assignment.roomBooking.status !== 'CHECKED_IN') {
      throw new AppError('This assignment cannot be checked out.', 409);
    }
    const changed = await tx.roomAssignment.updateMany({
      where: { id, checkedInAt: { not: null }, checkedOutAt: null },
      data: { checkedOutAt: now },
    });
    if (!changed.count) throw new AppError('This assignment has already been checked out.', 409);
    const bookingChanged = await tx.roomBooking.updateMany({
      where: { id: assignment.roomBookingId, status: 'CHECKED_IN' },
      data: { status: 'CHECKED_OUT', statusUpdatedAt: now, statusUpdatedById: staffUserId },
    });
    if (!bookingChanged.count) throw new AppError('The booking status changed before check-out.', 409);
    return tx.roomAssignment.findUnique({ where: { id } });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
}

module.exports = {
  createRoomBooking,
  listCustomerBookings,
  listStaffBookings,
  confirmRoomBooking,
  rejectRoomBooking,
  updatePendingRoomBooking,
  cancelRoomBooking,
  createRoomAssignment,
  updateRoomAssignment,
};
