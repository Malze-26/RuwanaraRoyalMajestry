const prisma = require('../config/db');
const { AppError } = require('../utils/apiResponse');
const { assertBookingOwnership } = require('./customer.service');

const FEEDBACK_INCLUDE = {
  customer: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      user: { select: { id: true, email: true } },
    },
  },
  roomBooking: {
    select: { id: true, bookingReference: true },
  },
  hallReservation: {
    select: { id: true, reservationReference: true },
  },
};

async function createFeedback(customerId, input) {
  await assertBookingOwnership(customerId, {
    roomBookingId: input.roomBookingId,
    hallReservationId: input.hallReservationId,
  });

  return prisma.feedback.create({
    data: {
      customerId,
      roomBookingId: input.roomBookingId,
      hallReservationId: input.hallReservationId,
      rating: input.rating,
      comment: input.comment,
      isPublished: true,
      isFeatured: false,
    },
    include: FEEDBACK_INCLUDE,
  });
}

async function listMyFeedback(customerId) {
  return prisma.feedback.findMany({
    where: { customerId },
    include: FEEDBACK_INCLUDE,
    orderBy: { createdAt: 'desc' },
  });
}

async function listPublicFeedback({ roomId, hallId } = {}) {
  const where = { isPublished: true };
  if (roomId !== undefined) {
    where.roomBooking = { roomId };
  }
  if (hallId !== undefined) {
    where.hallReservation = { hallId };
  }

  const items = await prisma.feedback.findMany({
    where,
    select: {
      id: true,
      rating: true,
      comment: true,
      isFeatured: true,
      createdAt: true,
      customer: { select: { firstName: true, lastName: true } },
      roomBooking: {
        select: {
          roomId: true,
          room: { select: { id: true, title: true, roomNumber: true } },
        },
      },
      hallReservation: {
        select: {
          hallId: true,
          eventType: true,
          hall: { select: { id: true, name: true } },
        },
      },
    },
    orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
  });

  return items.map((f) => ({
    id: f.id,
    rating: f.rating,
    comment: f.comment,
    isFeatured: f.isFeatured,
    createdAt: f.createdAt,
    guestName: `${f.customer.firstName} ${(f.customer.lastName || '').charAt(0)}.`.trim(),
    room: f.roomBooking?.room || null,
    hall: f.hallReservation?.hall || null,
    eventType: f.hallReservation?.eventType || null,
  }));
}

async function listAllFeedback({ isPublished, isFeatured, rating } = {}) {
  const where = {};
  if (isPublished !== undefined) where.isPublished = isPublished;
  if (isFeatured !== undefined) where.isFeatured = isFeatured;
  if (rating !== undefined) where.rating = rating;

  return prisma.feedback.findMany({
    where,
    include: FEEDBACK_INCLUDE,
    orderBy: { createdAt: 'desc' },
  });
}

async function moderateFeedback(id, payload) {
  const existing = await prisma.feedback.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) {
    throw new AppError('Feedback record not found.', 404);
  }

  return prisma.feedback.update({
    where: { id },
    data: payload,
    include: FEEDBACK_INCLUDE,
  });
}

async function deleteFeedback(id) {
  const existing = await prisma.feedback.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) {
    throw new AppError('Feedback record not found.', 404);
  }

  await prisma.feedback.delete({ where: { id } });
  return { deleted: true, id };
}

module.exports = {
  createFeedback,
  listMyFeedback,
  listPublicFeedback,
  listAllFeedback,
  moderateFeedback,
  deleteFeedback,
};
