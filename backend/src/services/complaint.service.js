const prisma = require('../config/db');
const { NOTIFICATION_TYPES } = require('../constants');
const { AppError } = require('../utils/apiResponse');
const { assertBookingOwnership } = require('./customer.service');
const { notifyUser } = require('./notification.service');

const COMPLAINT_INCLUDE = {
  customer: {
    select: {
      id: true,
      userId: true,
      firstName: true,
      lastName: true,
      phone: true,
      user: { select: { id: true, email: true } },
    },
  },
  roomBooking: {
    select: { id: true, bookingReference: true },
  },
  hallReservation: {
    select: { id: true, reservationReference: true },
  },
  handledBy: {
    select: {
      id: true,
      email: true,
      staff: { select: { firstName: true, lastName: true } },
    },
  },
};

async function createComplaint(customerId, input) {
  await assertBookingOwnership(customerId, {
    roomBookingId: input.roomBookingId,
    hallReservationId: input.hallReservationId,
  });

  return prisma.complaint.create({
    data: {
      customerId,
      roomBookingId: input.roomBookingId,
      hallReservationId: input.hallReservationId,
      subject: input.subject,
      description: input.description,
      status: 'OPEN',
    },
    include: COMPLAINT_INCLUDE,
  });
}

async function listMyComplaints(customerId) {
  return prisma.complaint.findMany({
    where: { customerId },
    include: COMPLAINT_INCLUDE,
    orderBy: { createdAt: 'desc' },
  });
}

async function listAllComplaints({ status, search } = {}) {
  const where = {};
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { subject: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
      { customer: { firstName: { contains: search, mode: 'insensitive' } } },
      { customer: { lastName: { contains: search, mode: 'insensitive' } } },
    ];
  }

  return prisma.complaint.findMany({
    where,
    include: COMPLAINT_INCLUDE,
    orderBy: { createdAt: 'desc' },
  });
}

async function updateComplaint(id, staffUserId, payload) {
  const existing = await prisma.complaint.findUnique({
    where: { id },
    include: COMPLAINT_INCLUDE,
  });
  if (!existing) {
    throw new AppError('Complaint not found.', 404);
  }

  const nextStatus = payload.status ?? existing.status;
  const resolvedAt = ['RESOLVED', 'CLOSED'].includes(nextStatus)
    ? (existing.resolvedAt || new Date())
    : null;

  const updated = await prisma.complaint.update({
    where: { id },
    data: {
      status: nextStatus,
      ...(payload.resolutionNotes !== undefined ? { resolutionNotes: payload.resolutionNotes } : {}),
      handledById: staffUserId,
      resolvedAt,
    },
    include: COMPLAINT_INCLUDE,
  });

  await notifyUser({
    userId: updated.customer.userId,
    title: `Complaint status updated: ${updated.status.replaceAll('_', ' ')}`,
    message: updated.resolutionNotes
      ? `Your complaint "${updated.subject}" is now ${updated.status.replaceAll('_', ' ')}. Note: ${updated.resolutionNotes}`
      : `Your complaint "${updated.subject}" status has been updated to ${updated.status.replaceAll('_', ' ')}.`,
    type: NOTIFICATION_TYPES.ENQUIRY,
    referenceId: updated.id,
    referenceType: 'Complaint',
    sendEmailNotification: true,
  });

  return updated;
}

module.exports = {
  createComplaint,
  listMyComplaints,
  listAllComplaints,
  updateComplaint,
};
