const crypto = require('crypto');
const { Prisma } = require('@prisma/client');
const prisma = require('../config/db');
const { AppError } = require('../utils/apiResponse');
const { hasTimeWindowOverlap } = require('../utils/dateOverlap');
const { notifyUser } = require('./notification.service');
const {
  HALL_RESERVATION_STATUS,
  ACTIVE_HALL_BLOCKING_STATUSES,
  NOTIFICATION_TYPES,
  PAYMENT_STATUS,
} = require('../constants');
const { calculateHallEstimateDecimal } = require('./hall.service');
const { validatePromoCode } = require('./offer.service');
const { packageFitsEventType } = require('../validators/hallReservation.validator');

const RESERVATION_INCLUDE = {
  hall: {
    select: { id: true, name: true, type: true, capacity: true, basePrice: true, imageUrl: true },
  },
  package: {
    select: { id: true, name: true, price: true, inclusions: true },
  },
  offer: {
    select: { id: true, title: true, promoCode: true, discountType: true, discountValue: true },
  },
  services: {
    select: { id: true, name: true, price: true },
    orderBy: { name: 'asc' },
  },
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
  statusUpdatedBy: {
    select: { id: true, email: true, role: { select: { name: true } } },
  },
  payments: {
    select: {
      id: true,
      amount: true,
      paymentType: true,
      paymentMethod: true,
      paymentStatus: true,
      referenceNo: true,
      notes: true,
      paidAt: true,
    },
    orderBy: { paidAt: 'desc' },
  },
};

function generateReservationReference(eventDate) {
  const datePart = eventDate.toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `HR-${datePart}-${randPart}`;
}

function summarizeReservationPayments(reservation) {
  const total = new Prisma.Decimal(reservation.totalPrice || 0);
  let paid = new Prisma.Decimal(0);

  for (const p of reservation.payments || []) {
    if (p.paymentStatus === PAYMENT_STATUS.COMPLETED) {
      if (p.paymentType === 'REFUND') {
        paid = paid.minus(new Prisma.Decimal(p.amount));
      } else {
        paid = paid.plus(new Prisma.Decimal(p.amount));
      }
    }
  }

  if (paid.isNegative()) paid = new Prisma.Decimal(0);
  const remaining = total.minus(paid);

  return {
    ...reservation,
    paidAmount: paid.toFixed(2),
    remainingBalance: (remaining.isNegative() ? new Prisma.Decimal(0) : remaining).toFixed(2),
  };
}

async function safeNotify(payload) {
  try {
    await notifyUser(payload);
  } catch (err) {
    console.error('[HallReservation Notification Error]', err.message);
  }
}

async function findOverlappingConfirmed(tx, { hallId, eventDate, startTime, endTime, excludeId = null }) {
  const existing = await tx.hallReservation.findMany({
    where: {
      hallId,
      eventDate,
      status: { in: ACTIVE_HALL_BLOCKING_STATUSES },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: {
      id: true,
      reservationReference: true,
      eventType: true,
      startTime: true,
      endTime: true,
    },
  });

  return existing.filter((row) =>
    hasTimeWindowOverlap(startTime, endTime, row.startTime, row.endTime)
  );
}

async function createHallReservation(user, payload) {
  if (!user.customer?.id) {
    throw new AppError('Only registered customer profiles can submit hall reservations.', 403);
  }

  return createReservationRecord({
    customerId: user.customer.id,
    customerUserId: user.id,
    actorUserId: user.id,
    payload,
  });
}

// Staff create the reservation for a customer after their hall visit.
async function createReservationFromVisit(staffUser, visitId, payload) {
  const visit = await prisma.hallVisit.findUnique({
    where: { id: visitId },
    include: { customer: { select: { id: true, userId: true } } },
  });
  if (!visit) {
    throw new AppError('Hall visit not found.', 404);
  }
  if (!['CONFIRMED', 'VISITED'].includes(visit.status)) {
    throw new AppError(`A reservation can only be created from a CONFIRMED or VISITED visit (this one is ${visit.status}).`, 400);
  }

  return createReservationRecord({
    customerId: visit.customer.id,
    customerUserId: visit.customer.userId,
    actorUserId: staffUser.id,
    payload: { ...payload, hallId: visit.hallId },
    createdByStaff: true,
    visitReference: visit.visitReference,
  });
}

async function createReservationRecord({ customerId, customerUserId, actorUserId, payload, createdByStaff = false, visitReference = null }) {
  const hall = await prisma.hall.findUnique({ where: { id: payload.hallId } });
  if (!hall || !hall.isActive) {
    throw new AppError('Selected hall is not available.', 404);
  }

  if (payload.guestCount > hall.capacity) {
    throw new AppError(
      `Guest count (${payload.guestCount}) exceeds ${hall.name} maximum capacity (${hall.capacity}).`,
      400
    );
  }

  let selectedPackage = null;
  if (payload.packageId) {
    selectedPackage = await prisma.hallPackage.findFirst({
      where: { id: payload.packageId, hallId: hall.id, isActive: true },
    });
    if (!selectedPackage) {
      throw new AppError('Selected package is invalid or inactive for this hall.', 400);
    }
    if (!packageFitsEventType(selectedPackage.name, payload.eventType)) {
      throw new AppError(`${selectedPackage.name} does not suit a ${payload.eventType} event. Pick a matching package or venue only.`, 400);
    }
  }

  let selectedServices = [];
  if (payload.serviceIds.length > 0) {
    selectedServices = await prisma.hallService.findMany({
      where: { id: { in: payload.serviceIds }, isActive: true },
    });
    if (selectedServices.length !== payload.serviceIds.length) {
      throw new AppError('One or more selected services are unavailable.', 400);
    }
  }

  const conflicts = await findOverlappingConfirmed(prisma, {
    hallId: hall.id,
    eventDate: payload.eventDate,
    startTime: payload.startTime,
    endTime: payload.endTime,
  });

  if (conflicts.length > 0) {
    throw new AppError(
      `${hall.name} already has a confirmed reservation overlapping this date and time window.`,
      409
    );
  }

  const pricing = calculateHallEstimateDecimal({
    basePrice: hall.basePrice,
    packagePrice: selectedPackage ? selectedPackage.price : null,
    services: selectedServices,
  });

  let offerId = null;
  let discountAmount = '0.00';
  let finalTotal = pricing.estimatedTotal;

  if (payload.promoCode) {
    const promo = await validatePromoCode({
      code: payload.promoCode,
      service: 'HALLS',
      amount: pricing.estimatedTotal,
    });
    offerId = promo.offer.id;
    discountAmount = new Prisma.Decimal(promo.discountAmount).toFixed(2);
    finalTotal = new Prisma.Decimal(promo.finalAmount).toFixed(2);
  }

  const created = await prisma.hallReservation.create({
    data: {
      reservationReference: generateReservationReference(payload.eventDate),
      customerId,
      hallId: hall.id,
      packageId: selectedPackage ? selectedPackage.id : null,
      offerId,
      eventType: payload.eventType,
      eventDate: payload.eventDate,
      startTime: payload.startTime,
      endTime: payload.endTime,
      guestCount: payload.guestCount,
      discountAmount,
      totalPrice: finalTotal,
      specialRequests: payload.specialRequests,
      status: HALL_RESERVATION_STATUS.PENDING,
      statusUpdatedAt: new Date(),
      statusUpdatedById: actorUserId,
      ...(selectedServices.length > 0
        ? { services: { connect: selectedServices.map((s) => ({ id: s.id })) } }
        : {}),
    },
    include: RESERVATION_INCLUDE,
  });

  const eventDay = payload.eventDate.toISOString().slice(0, 10);
  await safeNotify({
    userId: customerUserId,
    title: createdByStaff ? 'Hall Reservation Created' : 'Hall Reservation Request Received',
    message: createdByStaff
      ? `Following your hall visit${visitReference ? ` (${visitReference})` : ''}, our staff created your ${created.eventType} reservation (${created.reservationReference}) for ${hall.name} on ${eventDay}. We will send your quotation and deposit details soon.`
      : `Your ${created.eventType} reservation request (${created.reservationReference}) for ${hall.name} on ${eventDay} has been received and is pending staff confirmation.`,
    type: NOTIFICATION_TYPES.HALL_RESERVATION,
    referenceId: created.id,
    referenceType: 'HallReservation',
    sendEmailNotification: true,
  });

  return summarizeReservationPayments(created);
}

async function listMyHallReservations(user) {
  if (!user.customer?.id) {
    throw new AppError('Customer profile not found.', 404);
  }

  const rows = await prisma.hallReservation.findMany({
    where: { customerId: user.customer.id },
    include: RESERVATION_INCLUDE,
    orderBy: [{ createdAt: 'desc' }],
  });

  return rows.map(summarizeReservationPayments);
}

async function submitCustomerChangeRequest(user, reservationId, updates) {
  if (!user.customer?.id) {
    throw new AppError('Customer profile not found.', 404);
  }

  const existing = await prisma.hallReservation.findUnique({
    where: { id: reservationId },
    include: { hall: true, package: true, services: true },
  });

  if (!existing || existing.customerId !== user.customer.id) {
    throw new AppError('Hall reservation not found.', 404);
  }

  if (existing.status !== HALL_RESERVATION_STATUS.PENDING) {
    throw new AppError(
      'Only PENDING reservations can be modified directly. Please contact hotel staff for confirmed events.',
      400
    );
  }

  const nextStart = updates.startTime || existing.startTime;
  const nextEnd = updates.endTime || existing.endTime;
  if (nextStart.getTime() >= nextEnd.getTime()) {
    throw new AppError('endTime must be later than startTime.', 400);
  }

  const nextDate = updates.eventDate || existing.eventDate;
  const conflicts = await findOverlappingConfirmed(prisma, {
    hallId: existing.hallId,
    eventDate: nextDate,
    startTime: nextStart,
    endTime: nextEnd,
    excludeId: existing.id,
  });
  if (conflicts.length > 0) {
    throw new AppError(
      `${existing.hall.name} already has a confirmed reservation overlapping this date and time window.`,
      409
    );
  }

  const nextGuestCount = updates.guestCount !== undefined ? updates.guestCount : existing.guestCount;
  if (nextGuestCount > existing.hall.capacity) {
    throw new AppError(
      `Guest count (${nextGuestCount}) exceeds ${existing.hall.name} capacity (${existing.hall.capacity}).`,
      400
    );
  }

  let nextPackage = existing.package;
  if (updates.packageId !== undefined) {
    if (updates.packageId === null) {
      nextPackage = null;
    } else {
      nextPackage = await prisma.hallPackage.findFirst({
        where: { id: updates.packageId, hallId: existing.hallId, isActive: true },
      });
      if (!nextPackage) {
        throw new AppError('Selected package is invalid for this hall.', 400);
      }
    }
  }
  const nextEventType = updates.eventType !== undefined ? updates.eventType : existing.eventType;
  if (nextPackage && !packageFitsEventType(nextPackage.name, nextEventType)) {
    throw new AppError(`${nextPackage.name} does not suit a ${nextEventType} event.`, 400);
  }

  let nextServices = existing.services;
  if (updates.serviceIds !== undefined) {
    if (updates.serviceIds.length === 0) {
      nextServices = [];
    } else {
      nextServices = await prisma.hallService.findMany({
        where: { id: { in: updates.serviceIds }, isActive: true },
      });
      if (nextServices.length !== updates.serviceIds.length) {
        throw new AppError('One or more selected services are unavailable.', 400);
      }
    }
  }

  const pricing = calculateHallEstimateDecimal({
    basePrice: existing.hall.basePrice,
    packagePrice: nextPackage ? nextPackage.price : null,
    services: nextServices,
    discountAmount: existing.discountAmount,
  });

  const updated = await prisma.hallReservation.update({
    where: { id: reservationId },
    data: {
      ...(updates.eventType !== undefined ? { eventType: updates.eventType } : {}),
      ...(updates.eventDate !== undefined ? { eventDate: updates.eventDate } : {}),
      ...(updates.startTime !== undefined ? { startTime: updates.startTime } : {}),
      ...(updates.endTime !== undefined ? { endTime: updates.endTime } : {}),
      ...(updates.guestCount !== undefined ? { guestCount: updates.guestCount } : {}),
      ...(updates.packageId !== undefined ? { packageId: updates.packageId } : {}),
      ...(updates.specialRequests !== undefined ? { specialRequests: updates.specialRequests } : {}),
      totalPrice: pricing.estimatedTotal,
      statusUpdatedAt: new Date(),
      statusUpdatedById: user.id,
      ...(updates.serviceIds !== undefined
        ? { services: { set: nextServices.map((s) => ({ id: s.id })) } }
        : {}),
    },
    include: RESERVATION_INCLUDE,
  });

  await safeNotify({
    userId: user.id,
    title: 'Hall Reservation Change Updated',
    message: `Your change request for ${updated.reservationReference} at ${existing.hall.name} on ${updated.eventDate.toISOString().slice(0, 10)} has been saved and is pending staff confirmation.`,
    type: NOTIFICATION_TYPES.HALL_RESERVATION,
    referenceId: updated.id,
    referenceType: 'HallReservation',
    sendEmailNotification: true,
  });

  return summarizeReservationPayments(updated);
}

async function cancelCustomerHallReservation(user, reservationId) {
  if (!user.customer?.id) {
    throw new AppError('Customer profile not found.', 404);
  }

  const existing = await prisma.hallReservation.findUnique({
    where: { id: reservationId },
    include: { hall: true },
  });

  if (!existing || existing.customerId !== user.customer.id) {
    throw new AppError('Hall reservation not found.', 404);
  }

  if (
    existing.status !== HALL_RESERVATION_STATUS.PENDING &&
    existing.status !== HALL_RESERVATION_STATUS.CONFIRMED
  ) {
    throw new AppError(`Cannot cancel a reservation in ${existing.status} status.`, 400);
  }

  const cancelled = await prisma.hallReservation.update({
    where: { id: reservationId },
    data: {
      status: HALL_RESERVATION_STATUS.CANCELLED,
      statusUpdatedAt: new Date(),
      statusUpdatedById: user.id,
    },
    include: RESERVATION_INCLUDE,
  });

  await safeNotify({
    userId: user.id,
    title: 'Hall Reservation Cancelled',
    message: `Your reservation ${cancelled.reservationReference} for ${existing.hall.name} on ${cancelled.eventDate.toISOString().slice(0, 10)} has been cancelled.`,
    type: NOTIFICATION_TYPES.HALL_RESERVATION,
    referenceId: cancelled.id,
    referenceType: 'HallReservation',
    sendEmailNotification: true,
  });

  return summarizeReservationPayments(cancelled);
}

async function listAllHallReservations(filters = {}) {
  const where = {};

  if (filters.status) {
    where.status = filters.status;
  }
  if (filters.hallId) {
    where.hallId = filters.hallId;
  }
  if (filters.eventDate) {
    where.eventDate = filters.eventDate;
  }
  if (filters.search) {
    where.OR = [
      { reservationReference: { contains: filters.search, mode: 'insensitive' } },
      { eventType: { contains: filters.search, mode: 'insensitive' } },
      { customer: { firstName: { contains: filters.search, mode: 'insensitive' } } },
      { customer: { lastName: { contains: filters.search, mode: 'insensitive' } } },
    ];
  }

  const rows = await prisma.hallReservation.findMany({
    where,
    include: RESERVATION_INCLUDE,
    orderBy: [{ eventDate: 'asc' }, { startTime: 'asc' }],
  });

  return rows.map(summarizeReservationPayments);
}

async function updateStaffQuotation(staffUser, reservationId, payload) {
  const existing = await prisma.hallReservation.findUnique({
    where: { id: reservationId },
    include: { hall: true, package: true, services: true, customer: true },
  });

  if (!existing) {
    throw new AppError('Hall reservation not found.', 404);
  }

  if (
    existing.status === HALL_RESERVATION_STATUS.REJECTED ||
    existing.status === HALL_RESERVATION_STATUS.CANCELLED
  ) {
    throw new AppError(`Cannot adjust quotation for a ${existing.status} reservation.`, 400);
  }

  const nextGuestCount =
    payload.guestCount !== undefined ? payload.guestCount : existing.guestCount;
  if (nextGuestCount > existing.hall.capacity) {
    throw new AppError(
      `Guest count (${nextGuestCount}) exceeds ${existing.hall.name} capacity (${existing.hall.capacity}).`,
      400
    );
  }

  let nextPackage = existing.package;
  if (payload.packageId !== undefined) {
    if (payload.packageId === null) {
      nextPackage = null;
    } else {
      nextPackage = await prisma.hallPackage.findFirst({
        where: { id: payload.packageId, hallId: existing.hallId },
      });
      if (!nextPackage) {
        throw new AppError('Package does not belong to this reservation hall.', 400);
      }
      if (!packageFitsEventType(nextPackage.name, existing.eventType)) {
        throw new AppError(`${nextPackage.name} does not suit a ${existing.eventType} event.`, 400);
      }
    }
  }

  let nextServices = existing.services;
  if (payload.serviceIds !== undefined) {
    if (payload.serviceIds.length === 0) {
      nextServices = [];
    } else {
      nextServices = await prisma.hallService.findMany({
        where: { id: { in: payload.serviceIds } },
      });
      if (nextServices.length !== payload.serviceIds.length) {
        throw new AppError('One or more selected hall services were not found.', 400);
      }
    }
  }

  let offerId = existing.offerId;
  let discount =
    payload.discountAmount !== undefined ? payload.discountAmount : existing.discountAmount;
  let finalTotal = payload.totalPrice;

  if (payload.promoCode !== undefined) {
    if (payload.promoCode === null) {
      offerId = null;
      if (payload.discountAmount === undefined) discount = '0.00';
    } else {
      const subtotalPricing = calculateHallEstimateDecimal({
        basePrice: existing.hall.basePrice,
        packagePrice: nextPackage ? nextPackage.price : null,
        services: nextServices,
      });
      const promo = await validatePromoCode({
        code: payload.promoCode,
        service: 'HALLS',
        amount: subtotalPricing.estimatedTotal,
      });
      offerId = promo.offer.id;
      discount = new Prisma.Decimal(promo.discountAmount).toFixed(2);
      if (finalTotal === undefined) {
        finalTotal = new Prisma.Decimal(promo.finalAmount).toFixed(2);
      }
    }
  }

  if (finalTotal === undefined) {
    const pricing = calculateHallEstimateDecimal({
      basePrice: existing.hall.basePrice,
      packagePrice: nextPackage ? nextPackage.price : null,
      services: nextServices,
      discountAmount: discount,
    });
    finalTotal = pricing.estimatedTotal;
  }

  const updated = await prisma.hallReservation.update({
    where: { id: reservationId },
    data: {
      ...(payload.packageId !== undefined ? { packageId: payload.packageId } : {}),
      ...(payload.guestCount !== undefined ? { guestCount: payload.guestCount } : {}),
      ...(payload.specialRequests !== undefined ? { specialRequests: payload.specialRequests } : {}),
      offerId,
      discountAmount: discount,
      totalPrice: finalTotal,
      statusUpdatedAt: new Date(),
      statusUpdatedById: staffUser.id,
      ...(payload.serviceIds !== undefined
        ? { services: { set: nextServices.map((s) => ({ id: s.id })) } }
        : {}),
    },
    include: RESERVATION_INCLUDE,
  });

  await safeNotify({
    userId: existing.customer.userId,
    title: 'Quotation Updated for Hall Reservation',
    message: `Staff updated the quotation for ${updated.reservationReference}. Revised total: Rs. ${updated.totalPrice}.`,
    type: NOTIFICATION_TYPES.HALL_RESERVATION,
    referenceId: updated.id,
    referenceType: 'HallReservation',
    sendEmailNotification: true,
  });

  return summarizeReservationPayments(updated);
}

async function confirmHallReservation(staffUser, reservationId) {
  const confirmed = await prisma.$transaction(async (tx) => {
    const reservation = await tx.hallReservation.findUnique({
      where: { id: reservationId },
      include: { hall: true, customer: true },
    });

    if (!reservation) {
      throw new AppError('Hall reservation not found.', 404);
    }

    if (reservation.status !== HALL_RESERVATION_STATUS.PENDING) {
      throw new AppError(
        `Reservation ${reservation.reservationReference} cannot be confirmed from ${reservation.status} status.`,
        400
      );
    }

    // Lock the hall row so two staff confirmations for the same hall run one at a time.
    await tx.$queryRaw`SELECT "id" FROM "Halls" WHERE "id" = ${reservation.hallId} FOR UPDATE`;

    const overlaps = await findOverlappingConfirmed(tx, {
      hallId: reservation.hallId,
      eventDate: reservation.eventDate,
      startTime: reservation.startTime,
      endTime: reservation.endTime,
      excludeId: reservation.id,
    });

    if (overlaps.length > 0) {
      throw new AppError(
        `Cannot confirm: ${reservation.hall.name} already has a confirmed reservation (${overlaps[0].reservationReference}) overlapping this date and time slot.`,
        409
      );
    }

    return tx.hallReservation.update({
      where: { id: reservation.id },
      data: {
        status: HALL_RESERVATION_STATUS.CONFIRMED,
        rejectionReason: null,
        statusUpdatedAt: new Date(),
        statusUpdatedById: staffUser.id,
      },
      include: RESERVATION_INCLUDE,
    });
  });

  await safeNotify({
    userId: confirmed.customer.userId,
    title: 'Hall Reservation Confirmed',
    message: `Your ${confirmed.eventType} reservation (${confirmed.reservationReference}) at ${confirmed.hall.name} on ${confirmed.eventDate.toISOString().slice(0, 10)} is now CONFIRMED.`,
    type: NOTIFICATION_TYPES.HALL_RESERVATION,
    referenceId: confirmed.id,
    referenceType: 'HallReservation',
    sendEmailNotification: true,
  });

  return summarizeReservationPayments(confirmed);
}

async function rejectHallReservation(staffUser, reservationId, rejectionReason) {
  const existing = await prisma.hallReservation.findUnique({
    where: { id: reservationId },
    include: { hall: true, customer: true },
  });

  if (!existing) {
    throw new AppError('Hall reservation not found.', 404);
  }

  if (existing.status !== HALL_RESERVATION_STATUS.PENDING) {
    throw new AppError(
      `Only PENDING reservations can be rejected (current status: ${existing.status}).`,
      400
    );
  }

  const rejected = await prisma.hallReservation.update({
    where: { id: reservationId },
    data: {
      status: HALL_RESERVATION_STATUS.REJECTED,
      rejectionReason,
      statusUpdatedAt: new Date(),
      statusUpdatedById: staffUser.id,
    },
    include: RESERVATION_INCLUDE,
  });

  await safeNotify({
    userId: existing.customer.userId,
    title: 'Hall Reservation Request Declined',
    message: `Your reservation request ${rejected.reservationReference} for ${existing.hall.name} could not be approved. Reason: ${rejectionReason}`,
    type: NOTIFICATION_TYPES.HALL_RESERVATION,
    referenceId: rejected.id,
    referenceType: 'HallReservation',
    sendEmailNotification: true,
  });

  return summarizeReservationPayments(rejected);
}

async function completeHallReservation(staffUser, reservationId) {
  const existing = await prisma.hallReservation.findUnique({
    where: { id: reservationId },
    include: { hall: true, customer: true },
  });

  if (!existing) {
    throw new AppError('Hall reservation not found.', 404);
  }

  if (existing.status !== HALL_RESERVATION_STATUS.CONFIRMED) {
    throw new AppError(
      `Only CONFIRMED reservations can be marked as completed (current status: ${existing.status}).`,
      400
    );
  }

  const now = new Date();
  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  if (existing.eventDate.getTime() > todayUtc.getTime()) {
    throw new AppError(
      `Reservation ${existing.reservationReference} cannot be completed before its event date (${existing.eventDate
        .toISOString()
        .slice(0, 10)}).`,
      400
    );
  }

  const completed = await prisma.hallReservation.update({
    where: { id: reservationId },
    data: {
      status: HALL_RESERVATION_STATUS.COMPLETED,
      statusUpdatedAt: new Date(),
      statusUpdatedById: staffUser.id,
    },
    include: RESERVATION_INCLUDE,
  });

  await safeNotify({
    userId: existing.customer.userId,
    title: 'Thank You for Celebrating With Us',
    message: `Your ${completed.eventType} at ${existing.hall.name} (${completed.reservationReference}) is now completed. We would love to hear about your experience in Feedback & Enquiries.`,
    type: NOTIFICATION_TYPES.HALL_RESERVATION,
    referenceId: completed.id,
    referenceType: 'HallReservation',
    sendEmailNotification: true,
  });

  return summarizeReservationPayments(completed);
}

async function recordHallDeposit(staffUser, reservationId, payload) {
  const reservation = await prisma.hallReservation.findUnique({
    where: { id: reservationId },
    include: { hall: true, customer: true },
  });

  if (!reservation) {
    throw new AppError('Hall reservation not found.', 404);
  }

  if (
    reservation.status === HALL_RESERVATION_STATUS.REJECTED ||
    reservation.status === HALL_RESERVATION_STATUS.CANCELLED
  ) {
    throw new AppError(`Cannot record payments for a ${reservation.status} reservation.`, 400);
  }

  // A deposit on a PENDING (pencil note) request locks the date: the reservation is confirmed
  // in the same transaction unless another confirmed booking already overlaps it.
  const { payment, autoConfirmed, conflict } = await prisma.$transaction(async (tx) => {
    const created = await tx.payment.create({
      data: {
        customerId: reservation.customerId,
        hallReservationId: reservation.id,
        amount: payload.amount,
        paymentType: payload.paymentType,
        paymentMethod: payload.paymentMethod,
        paymentStatus: PAYMENT_STATUS.COMPLETED,
        referenceNo: payload.referenceNo,
        notes: payload.notes,
        recordedById: staffUser.id,
        paidAt: new Date(),
      },
    });

    if (reservation.status !== HALL_RESERVATION_STATUS.PENDING) {
      return { payment: created, autoConfirmed: false, conflict: null };
    }

    await tx.$queryRaw`SELECT "id" FROM "Halls" WHERE "id" = ${reservation.hallId} FOR UPDATE`;

    const overlaps = await findOverlappingConfirmed(tx, {
      hallId: reservation.hallId,
      eventDate: reservation.eventDate,
      startTime: reservation.startTime,
      endTime: reservation.endTime,
      excludeId: reservation.id,
    });

    if (overlaps.length > 0) {
      return { payment: created, autoConfirmed: false, conflict: overlaps[0] };
    }

    // Conditional update so a reservation cancelled or rejected meanwhile is not confirmed.
    const { count } = await tx.hallReservation.updateMany({
      where: { id: reservation.id, status: HALL_RESERVATION_STATUS.PENDING },
      data: {
        status: HALL_RESERVATION_STATUS.CONFIRMED,
        rejectionReason: null,
        statusUpdatedAt: new Date(),
        statusUpdatedById: staffUser.id,
      },
    });

    return { payment: created, autoConfirmed: count === 1, conflict: null };
  });

  const refreshed = await prisma.hallReservation.findUnique({
    where: { id: reservationId },
    include: RESERVATION_INCLUDE,
  });

  if (autoConfirmed) {
    await safeNotify({
      userId: reservation.customer.userId,
      title: 'Hall Reservation Confirmed',
      message: `Your ${refreshed.eventType} reservation (${refreshed.reservationReference}) at ${refreshed.hall.name} on ${refreshed.eventDate.toISOString().slice(0, 10)} is now CONFIRMED after your advance payment.`,
      type: NOTIFICATION_TYPES.HALL_RESERVATION,
      referenceId: refreshed.id,
      referenceType: 'HallReservation',
      sendEmailNotification: true,
    });
  }

  await safeNotify({
    userId: reservation.customer.userId,
    title: 'Hall Reservation Deposit Recorded',
    message: `A ${payload.paymentType.toLowerCase()} payment of Rs. ${payload.amount} has been recorded for ${reservation.reservationReference}.`,
    type: NOTIFICATION_TYPES.PAYMENT,
    referenceId: payment.id,
    referenceType: 'Payment',
    sendEmailNotification: true,
  });

  return {
    payment,
    reservation: summarizeReservationPayments(refreshed),
    autoConfirmed,
    warning: conflict
      ? `Deposit saved, but ${reservation.hall.name} already has a confirmed reservation (${conflict.reservationReference}) overlapping this date and time, so this request stays PENDING.`
      : null,
  };
}

module.exports = {
  summarizeReservationPayments,
  createHallReservation,
  createReservationFromVisit,
  listMyHallReservations,
  submitCustomerChangeRequest,
  cancelCustomerHallReservation,
  listAllHallReservations,
  updateStaffQuotation,
  confirmHallReservation,
  rejectHallReservation,
  completeHallReservation,
  recordHallDeposit,
};
