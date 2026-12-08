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
      isPublished: false,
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

async function listPublicFeedback() {
  const items = await prisma.feedback.findMany({
    where: { isPublished: true },
    select: {
      id: true,
      rating: true,
      comment: true,
      isFeatured: true,
      createdAt: true,
      customer: { select: { firstName: true, lastName: true } },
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

module.exports = {
  createFeedback,
  listMyFeedback,
  listPublicFeedback,
  listAllFeedback,
  moderateFeedback,
};
