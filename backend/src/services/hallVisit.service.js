const crypto = require('crypto');
const prisma = require('../config/db');
const { AppError } = require('../utils/apiResponse');
const { hasTimeWindowOverlap } = require('../utils/dateOverlap');
const { notifyUser } = require('./notification.service');
const { ACTIVE_HALL_BLOCKING_STATUSES, NOTIFICATION_TYPES } = require('../constants');
const { VISIT_SLOT_STARTS, slotEnd, toTimeDate, todayInColombo } = require('../validators/hallVisit.validator');

// A visit in one of these states holds its hall slot.
const ACTIVE_VISIT_STATUSES = ['REQUESTED', 'CONFIRMED'];
const MAX_ACTIVE_VISITS_PER_CUSTOMER = 3;

const VISIT_INCLUDE = {
  hall: { select: { id: true, name: true, type: true, capacity: true, imageUrl: true } },
  customer: {
    select: {
      id: true,
      userId: true,
      firstName: true,
      lastName: true,
      phone: true,
      user: { select: { email: true } },
    },
  },
  handledBy: { select: { id: true, email: true } },
};

const dateStr = (d) => d.toISOString().slice(0, 10);
const timeStr = (d) => d.toISOString().slice(11, 16);
const describe = (visit, hallName) =>
  `${hallName || visit.hall?.name} on ${dateStr(visit.visitDate)} at ${timeStr(visit.startTime)}`;

function generateVisitReference(visitDate) {
  const datePart = dateStr(visitDate).replace(/-/g, '');
  return `HV-${datePart}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
}

// Not awaited by callers: e-mail can take several seconds and the visit is already saved.
async function safeNotify(payload) {
  try {
    await notifyUser({ type: NOTIFICATION_TYPES.HALL_RESERVATION, referenceType: 'HallVisit', ...payload });
  } catch (err) {
    console.error('[HallVisit Notification Error]', err.message);
  }
}

/** Why a slot cannot be booked, or null if it is free. Never reveals who holds it. */
async function findSlotBlocker(tx, { hallId, visitDate, startTime, endTime, excludeVisitId = null }) {
  const visits = await tx.hallVisit.findMany({
    where: {
      hallId,
      visitDate,
      status: { in: ACTIVE_VISIT_STATUSES },
      ...(excludeVisitId ? { id: { not: excludeVisitId } } : {}),
    },
    select: { startTime: true, endTime: true },
  });
  if (visits.some((v) => hasTimeWindowOverlap(startTime, endTime, v.startTime, v.endTime))) {
    return 'Another visit is already booked for this slot.';
  }

  const events = await tx.hallReservation.findMany({
    where: { hallId, eventDate: visitDate, status: { in: ACTIVE_HALL_BLOCKING_STATUSES } },
    select: { startTime: true, endTime: true },
  });
  if (events.some((e) => hasTimeWindowOverlap(startTime, endTime, e.startTime, e.endTime))) {
    return 'The hall is in use for an event at this time.';
  }
  return null;
}

async function lockActiveHall(tx, hallId) {
  // Lock the hall row so two bookings for the same slot run one at a time.
  await tx.$queryRaw`SELECT "id" FROM "Halls" WHERE "id" = ${hallId} FOR UPDATE`;
  const hall = await tx.hall.findUnique({ where: { id: hallId } });
  if (!hall || !hall.isActive) throw new AppError('Selected hall is not available.', 404);
  return hall;
}

async function getVisitSlots({ hallId, visitDate }) {
  const hall = await prisma.hall.findUnique({ where: { id: hallId } });
  if (!hall || !hall.isActive) throw new AppError('Hall not found or currently unavailable.', 404);

  const bookable = visitDate.getTime() > todayInColombo().getTime();
  const slots = [];
  for (const start of VISIT_SLOT_STARTS) {
    const end = slotEnd(start);
    let reason = bookable ? null : 'Please choose a date from tomorrow onwards.';
    if (!reason) {
      reason = await findSlotBlocker(prisma, {
        hallId,
        visitDate,
        startTime: toTimeDate(start),
        endTime: toTimeDate(end),
      });
    }
    slots.push({ startTime: start, endTime: end, available: !reason, reason });
  }
  return { hallId: hall.id, hallName: hall.name, visitDate: dateStr(visitDate), slots };
}

async function createVisit(user, payload) {
  if (!user.customer?.id) throw new AppError('Customer profile not found.', 404);

  const visit = await prisma.$transaction(async (tx) => {
    const hall = await lockActiveHall(tx, payload.hallId);

    const activeCount = await tx.hallVisit.count({
      where: {
        customerId: user.customer.id,
        status: { in: ACTIVE_VISIT_STATUSES },
        visitDate: { gte: todayInColombo() },
      },
    });
    if (activeCount >= MAX_ACTIVE_VISITS_PER_CUSTOMER) {
      throw new AppError(
        `You already have ${activeCount} upcoming hall visits. Please cancel one before booking another.`,
        400
      );
    }

    const blocker = await findSlotBlocker(tx, { hallId: hall.id, ...payload });
    if (blocker) throw new AppError(`${blocker} Please pick another time.`, 409);

    // The slot was free, so the visit is confirmed straight away (no staff approval).
    return tx.hallVisit.create({
      data: {
        visitReference: generateVisitReference(payload.visitDate),
        customerId: user.customer.id,
        hallId: hall.id,
        status: 'CONFIRMED',
        statusUpdatedAt: new Date(),
        visitDate: payload.visitDate,
        startTime: payload.startTime,
        endTime: payload.endTime,
        contactPhone: payload.contactPhone,
        customerNote: payload.customerNote,
      },
      include: VISIT_INCLUDE,
    });
  });

  safeNotify({
    userId: user.id,
    title: 'Hall Visit Confirmed',
    message: `Your visit (${visit.visitReference}) to see ${describe(visit)} is confirmed. Please come to the front desk at that time. If you can't make it, cancel it in My Hall Visits.`,
    referenceId: visit.id,
  });
  return visit;
}

async function listMyVisits(user) {
  if (!user.customer?.id) throw new AppError('Customer profile not found.', 404);
  return prisma.hallVisit.findMany({
    where: { customerId: user.customer.id },
    include: VISIT_INCLUDE,
    orderBy: [{ visitDate: 'desc' }, { startTime: 'desc' }],
  });
}

async function cancelMyVisit(user, visitId) {
  if (!user.customer?.id) throw new AppError('Customer profile not found.', 404);
  const visit = await prisma.hallVisit.findUnique({ where: { id: visitId }, include: VISIT_INCLUDE });
  if (!visit || visit.customerId !== user.customer.id) throw new AppError('Hall visit not found.', 404);
  if (!ACTIVE_VISIT_STATUSES.includes(visit.status)) {
    throw new AppError(`This visit is already ${visit.status} and cannot be cancelled.`, 400);
  }

  const updated = await prisma.hallVisit.update({
    where: { id: visitId },
    data: { status: 'CANCELLED', statusUpdatedAt: new Date() },
    include: VISIT_INCLUDE,
  });
  safeNotify({
    userId: user.id,
    title: 'Hall Visit Cancelled',
    message: `Your visit (${visit.visitReference}) to see ${describe(visit)} has been cancelled.`,
    referenceId: visit.id,
  });
  return updated;
}

async function listAllVisits(filters) {
  const where = {};
  if (filters.status) where.status = filters.status;
  if (filters.hallId) where.hallId = filters.hallId;
  if (filters.upcoming) where.visitDate = { gte: todayInColombo() };
  return prisma.hallVisit.findMany({
    where,
    include: VISIT_INCLUDE,
    orderBy: [{ visitDate: 'asc' }, { startTime: 'asc' }],
  });
}

async function getVisitOrThrow(visitId) {
  const visit = await prisma.hallVisit.findUnique({ where: { id: visitId }, include: VISIT_INCLUDE });
  if (!visit) throw new AppError('Hall visit not found.', 404);
  return visit;
}

async function confirmVisit(staffUser, visitId, { staffNote }) {
  const visit = await getVisitOrThrow(visitId);
  if (visit.status !== 'REQUESTED') {
    throw new AppError(`Only REQUESTED visits can be confirmed. This one is ${visit.status}.`, 400);
  }
  const updated = await prisma.hallVisit.update({
    where: { id: visitId },
    data: {
      status: 'CONFIRMED',
      ...(staffNote ? { staffNote } : {}),
      statusUpdatedAt: new Date(),
      handledById: staffUser.id,
    },
    include: VISIT_INCLUDE,
  });
  safeNotify({
    userId: visit.customer.userId,
    title: 'Hall Visit Confirmed',
    message: `We look forward to showing you ${describe(updated)} (${visit.visitReference}). Please bring your guest count and preferred date so we can discuss menus and packages.${staffNote ? ` Note from our team: ${staffNote}` : ''}`,
    referenceId: visit.id,
    sendEmailNotification: true,
  });
  return updated;
}

async function rescheduleVisit(staffUser, visitId, payload) {
  const visit = await getVisitOrThrow(visitId);
  if (!ACTIVE_VISIT_STATUSES.includes(visit.status)) {
    throw new AppError(`Only REQUESTED or CONFIRMED visits can be rescheduled. This one is ${visit.status}.`, 400);
  }

  const updated = await prisma.$transaction(async (tx) => {
    await lockActiveHall(tx, visit.hallId);
    const blocker = await findSlotBlocker(tx, {
      hallId: visit.hallId,
      visitDate: payload.visitDate,
      startTime: payload.startTime,
      endTime: payload.endTime,
      excludeVisitId: visit.id,
    });
    if (blocker) throw new AppError(`${blocker} Please pick another time.`, 409);

    return tx.hallVisit.update({
      where: { id: visitId },
      data: {
        visitDate: payload.visitDate,
        startTime: payload.startTime,
        endTime: payload.endTime,
        status: 'CONFIRMED',
        ...(payload.staffNote ? { staffNote: payload.staffNote } : {}),
        statusUpdatedAt: new Date(),
        handledById: staffUser.id,
      },
      include: VISIT_INCLUDE,
    });
  });

  safeNotify({
    userId: visit.customer.userId,
    title: 'Hall Visit Rescheduled',
    message: `Your visit (${visit.visitReference}) has been moved to ${describe(updated)} and is confirmed.${payload.staffNote ? ` Note from our team: ${payload.staffNote}` : ''}`,
    referenceId: visit.id,
    sendEmailNotification: true,
  });
  return updated;
}

async function cancelVisitByStaff(staffUser, visitId, { staffNote }) {
  const visit = await getVisitOrThrow(visitId);
  if (!ACTIVE_VISIT_STATUSES.includes(visit.status)) {
    throw new AppError(`This visit is already ${visit.status}.`, 400);
  }
  const updated = await prisma.hallVisit.update({
    where: { id: visitId },
    data: { status: 'CANCELLED', staffNote, statusUpdatedAt: new Date(), handledById: staffUser.id },
    include: VISIT_INCLUDE,
  });
  safeNotify({
    userId: visit.customer.userId,
    title: 'Hall Visit Cancelled',
    message: `Sorry, we had to cancel your visit (${visit.visitReference}) to see ${describe(visit)}. Reason: ${staffNote} You are welcome to book another time.`,
    referenceId: visit.id,
    sendEmailNotification: true,
  });
  return updated;
}

async function recordVisitOutcome(staffUser, visitId, { outcome, staffNote }) {
  const visit = await getVisitOrThrow(visitId);
  if (visit.status !== 'CONFIRMED') {
    throw new AppError(`Only CONFIRMED visits can be marked ${outcome}. This one is ${visit.status}.`, 400);
  }
  if (visit.visitDate.getTime() > todayInColombo().getTime()) {
    throw new AppError('This visit has not happened yet.', 400);
  }
  const updated = await prisma.hallVisit.update({
    where: { id: visitId },
    data: {
      status: outcome,
      ...(staffNote ? { staffNote } : {}),
      statusUpdatedAt: new Date(),
      handledById: staffUser.id,
    },
    include: VISIT_INCLUDE,
  });
  if (outcome === 'VISITED') {
    safeNotify({
      userId: visit.customer.userId,
      title: 'Thank You for Visiting',
      message: `Thank you for visiting ${visit.hall.name}. When you are ready, open the hall page on our website and send your reservation request for your event date.`,
      referenceId: visit.id,
    });
  }
  return updated;
}

module.exports = {
  getVisitSlots,
  createVisit,
  listMyVisits,
  cancelMyVisit,
  listAllVisits,
  confirmVisit,
  rescheduleVisit,
  cancelVisitByStaff,
  recordVisitOutcome,
};
