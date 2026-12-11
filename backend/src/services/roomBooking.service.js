const { randomBytes } = require('crypto');
const { Prisma } = require('@prisma/client');
const prisma = require('../config/db');
const { AppError } = require('../utils/apiResponse');
const { ACTIVE_ROOM_BLOCKING_STATUSES } = require('../constants');
const { notifyUser } = require('./notification.service');
const { validatePromoCode } = require('./offer.service');
const { PAYMENT_HOLD_MINUTES, blockingWhere, holdExpiresAt } = require('../utils/bookingHold');

// A customer can hold at most this many unpaid bookings at once.
const MAX_UNPAID_HOLDS_PER_CUSTOMER = 3;
const MAX_CALENDAR_DAYS = 180;
const DAY_MS = 86400000;

// Keep SQL enum filter to baseline RoomStatus values so queries work even before optional enum migrations;
// JS checks also guard against 'OUT_OF_SERVICE' if present on a room record.
const SQL_NON_BOOKABLE_ROOM_STATUSES = ['MAINTENANCE', 'INACTIVE'];
const NON_BOOKABLE_ROOM_STATUSES = ['MAINTENANCE', 'INACTIVE', 'OUT_OF_SERVICE'];

const BOOKING_INCLUDE = {
  room: {
    select: {
      id: true,
      roomNumber: true,
      title: true,
      category: true,
      capacity: true,
      bedType: true,
      pricePerNight: true,
      status: true,
      images: {
        orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }, { id: 'asc' }],
        take: 1,
        select: { imageUrl: true, caption: true },
      },
    },
  },
  customer: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      phone: true,
      country: true,
      user: { select: { id: true, email: true } },
    },
  },
  offer: {
    select: {
      id: true,
      title: true,
      promoCode: true,
      discountType: true,
      discountValue: true,
    },
  },
  statusUpdatedBy: {
    select: {
      id: true,
      email: true,
      staff: { select: { firstName: true, lastName: true } },
    },
  },
  assignment: {
    include: {
      room: { select: { id: true, roomNumber: true, title: true } },
    },
  },
  payments: { orderBy: { paidAt: 'desc' } },
};

function bookingReference() {
  return `RR-${Date.now()}-${randomBytes(3).toString('hex').toUpperCase()}`;
}

function nightCount(checkInDate, checkOutDate) {
  return Math.max(1, Math.round((checkOutDate.getTime() - checkInDate.getTime()) / 86400000));
}

function sumNetPaid(payments = []) {
  let paid = new Prisma.Decimal(0);
  for (const item of payments) {
    if (item.paymentStatus !== 'COMPLETED') continue;
    const amt = new Prisma.Decimal(item.amount || 0);
    paid = item.paymentType === 'REFUND' ? paid.minus(amt) : paid.plus(amt);
  }
  return paid.isNegative() ? new Prisma.Decimal(0) : paid;
}

function enrichBooking(booking) {
  const nights = nightCount(new Date(booking.checkInDate), new Date(booking.checkOutDate));
  const total = new Prisma.Decimal(booking.totalPrice || 0);
  const paid = sumNetPaid(booking.payments);
  const rawBalance = total.minus(paid);
  const remaining = rawBalance.isNegative() ? new Prisma.Decimal(0) : rawBalance;

  let paymentSummaryStatus = 'UNPAID';
  if (['CANCELLED', 'REJECTED'].includes(booking.status)) {
    paymentSummaryStatus = paid.greaterThan(0) ? 'REFUND_REVIEW' : 'CANCELLED';
  } else if (remaining.equals(0) && total.greaterThan(0)) {
    paymentSummaryStatus = 'PAID';
  } else if (paid.greaterThan(0)) {
    const hasDepositOnly = (booking.payments || []).every(
      (p) => p.paymentStatus !== 'COMPLETED' || p.paymentType === 'DEPOSIT'
    );
    paymentSummaryStatus = hasDepositOnly ? 'DEPOSIT_PAID' : 'PARTIALLY_PAID';
  }

  const holdEnds = holdExpiresAt(booking);
  return {
    ...booking,
    nights,
    paidAmount: paid.toFixed(2),
    remainingBalance: remaining.toFixed(2),
    paymentSummaryStatus,
    holdExpiresAt: holdEnds ? holdEnds.toISOString() : null,
    holdActive: Boolean(holdEnds && holdEnds.getTime() > Date.now()),
  };
}

async function resolveBookingPricing(pricePerNight, checkInDate, checkOutDate, promoCode) {
  const nights = nightCount(checkInDate, checkOutDate);
  const subtotal = new Prisma.Decimal(pricePerNight).mul(nights);

  if (!promoCode) {
    return {
      nights,
      subtotal,
      offerId: null,
      discountAmount: new Prisma.Decimal(0),
      totalPrice: subtotal,
    };
  }

  const promo = await validatePromoCode({
    code: promoCode,
    service: 'ROOMS',
    amount: subtotal.toFixed(2),
  });

  return {
    nights,
    subtotal,
    offerId: promo.offer.id,
    discountAmount: new Prisma.Decimal(promo.discountAmount),
    totalPrice: new Prisma.Decimal(promo.finalAmount),
  };
}

/** A booking that holds any night in the range: confirmed, checked in, or a PENDING booking being paid for. */
async function findBlockingBooking(client, { roomId, checkInDate, checkOutDate, excludeId }) {
  const conflict = await client.roomBooking.findFirst({
    where: {
      roomId,
      ...blockingWhere(ACTIVE_ROOM_BLOCKING_STATUSES),
      checkInDate: { lt: checkOutDate },
      checkOutDate: { gt: checkInDate },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: {
      id: true,
      customerId: true,
      checkInDate: true,
      checkOutDate: true,
      status: true,
      createdAt: true,
      payments: { select: { paymentStatus: true, createdAt: true } },
    },
  });
  return conflict;
}

/** Nights that are taken in the range, for the public availability calendar. Never says who booked. */
async function getRoomBookedDates({ roomId, from, to }) {
  const room = await prisma.room.findUnique({ where: { id: roomId }, select: { id: true, isActive: true } });
  if (!room || !room.isActive) {
    throw new AppError('Room was not found.', 404);
  }
  if (to <= from) {
    throw new AppError('to must be after from.', 400);
  }
  if ((to.getTime() - from.getTime()) / DAY_MS > MAX_CALENDAR_DAYS) {
    throw new AppError(`The calendar range can be at most ${MAX_CALENDAR_DAYS} days.`, 400);
  }

  const rows = await prisma.roomBooking.findMany({
    where: {
      roomId,
      ...blockingWhere(ACTIVE_ROOM_BLOCKING_STATUSES),
      checkInDate: { lt: to },
      checkOutDate: { gt: from },
    },
    select: { checkInDate: true, checkOutDate: true, status: true },
  });

  const booked = new Set();
  const held = new Set();
  for (const row of rows) {
    const start = Math.max(row.checkInDate.getTime(), from.getTime());
    const end = Math.min(row.checkOutDate.getTime(), to.getTime());
    for (let t = start; t < end; t += DAY_MS) {
      const day = new Date(t).toISOString().slice(0, 10);
      if (row.status === 'PENDING') held.add(day);
      else booked.add(day);
    }
  }
  for (const day of booked) held.delete(day);

  return {
    roomId,
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
    bookedNights: [...booked].sort(),
    heldNights: [...held].sort(),
  };
}

async function findAvailableRooms({ checkInDate, checkOutDate, guestCount, category }) {
  const nights = nightCount(checkInDate, checkOutDate);
  const rooms = (
    await prisma.room.findMany({
      where: {
        isActive: true,
        status: { notIn: SQL_NON_BOOKABLE_ROOM_STATUSES },
        ...(guestCount ? { capacity: { gte: guestCount } } : {}),
        ...(category ? { category: { equals: category, mode: 'insensitive' } } : {}),
      },
      include: {
        images: {
          orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }, { id: 'asc' }],
        },
      },
      orderBy: [{ pricePerNight: 'asc' }, { roomNumber: 'asc' }],
    })
  ).filter((r) => !NON_BOOKABLE_ROOM_STATUSES.includes(r.status));

  if (!rooms.length) {
    return { checkInDate: checkInDate.toISOString().slice(0, 10), checkOutDate: checkOutDate.toISOString().slice(0, 10), nights, rooms: [] };
  }

  const roomIds = rooms.map((r) => r.id);
  const overlapping = await prisma.roomBooking.findMany({
    where: {
      roomId: { in: roomIds },
      ...blockingWhere(ACTIVE_ROOM_BLOCKING_STATUSES),
      checkInDate: { lt: checkOutDate },
      checkOutDate: { gt: checkInDate },
    },
    select: { roomId: true },
  });
  const blockedIds = new Set(overlapping.map((row) => row.roomId));

  const availableRooms = rooms
    .filter((room) => !blockedIds.has(room.id))
    .map((room) => ({
      ...room,
      nights,
      estimatedTotal: new Prisma.Decimal(room.pricePerNight).mul(nights).toFixed(2),
    }));

  return {
    checkInDate: checkInDate.toISOString().slice(0, 10),
    checkOutDate: checkOutDate.toISOString().slice(0, 10),
    nights,
    rooms: availableRooms,
  };
}

async function checkRoomAvailability({ roomId, checkInDate, checkOutDate }) {
  const room = await prisma.room.findUnique({
    where: { id: roomId },
    include: {
      images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }, { id: 'asc' }] },
    },
  });
  if (!room || !room.isActive) {
    throw new AppError('Room was not found.', 404);
  }

  const nights = nightCount(checkInDate, checkOutDate);
  const estimatedTotal = new Prisma.Decimal(room.pricePerNight).mul(nights).toFixed(2);
  const roomInactive = NON_BOOKABLE_ROOM_STATUSES.includes(room.status);

  const conflicts = await prisma.roomBooking.findMany({
    where: {
      roomId,
      ...blockingWhere(ACTIVE_ROOM_BLOCKING_STATUSES),
      checkInDate: { lt: checkOutDate },
      checkOutDate: { gt: checkInDate },
    },
    select: { id: true, checkInDate: true, checkOutDate: true, status: true },
    orderBy: { checkInDate: 'asc' },
  });

  let unavailableReason = null;
  if (roomInactive) {
    unavailableReason = `Room is currently marked as ${room.status.replaceAll('_', ' ')}.`;
  } else if (conflicts.some((c) => c.status !== 'PENDING')) {
    unavailableReason = 'This room is already booked for some of these nights.';
  } else if (conflicts.length > 0) {
    unavailableReason = `Another guest is paying for these nights right now. Please try other dates, or check again in ${PAYMENT_HOLD_MINUTES} minutes.`;
  }

  return {
    available: !roomInactive && conflicts.length === 0,
    unavailableReason,
    room,
    checkInDate: checkInDate.toISOString().slice(0, 10),
    checkOutDate: checkOutDate.toISOString().slice(0, 10),
    nights,
    pricePerNight: new Prisma.Decimal(room.pricePerNight).toFixed(2),
    estimatedTotal,
    conflictingDates: conflicts.map((c) => ({
      checkInDate: c.checkInDate.toISOString().slice(0, 10),
      checkOutDate: c.checkOutDate.toISOString().slice(0, 10),
      status: c.status === 'PENDING' ? 'ON_HOLD' : 'BOOKED',
    })),
  };
}

/**
 * Instant booking: checks the dates and holds them in one locked step, so two guests
 * can never get the same room. The booking is confirmed as soon as it is paid.
 */
async function createRoomBooking(customerId, input) {
  const pricingRoom = await prisma.room.findFirst({
    where: { id: input.roomId, isActive: true, status: { notIn: SQL_NON_BOOKABLE_ROOM_STATUSES } },
    select: { pricePerNight: true },
  });
  if (!pricingRoom) {
    throw new AppError('The selected room is unavailable.', 404);
  }
  // Promo validation reads other tables, so it runs before the lock is taken.
  const pricing = await resolveBookingPricing(
    pricingRoom.pricePerNight,
    input.checkInDate,
    input.checkOutDate,
    input.promoCode
  );

  const { booking, reused } = await prisma.$transaction(async (tx) => {
    // Lock the room row so two guests booking the same room run one at a time.
    await tx.$queryRaw`SELECT "id" FROM "Rooms" WHERE "id" = ${input.roomId} FOR UPDATE`;
    const room = await tx.room.findUnique({
      where: { id: input.roomId },
      select: { id: true, capacity: true, pricePerNight: true, status: true, isActive: true },
    });
    if (!room || !room.isActive || NON_BOOKABLE_ROOM_STATUSES.includes(room.status)) {
      throw new AppError('The selected room is unavailable.', 404);
    }
    if (input.guestCount > room.capacity) {
      throw new AppError(`guestCount exceeds the room capacity (${room.capacity} guests max).`, 400);
    }
    if (!new Prisma.Decimal(room.pricePerNight).equals(new Prisma.Decimal(pricingRoom.pricePerNight))) {
      throw new AppError('The room rate changed just now. Please review the price and book again.', 409);
    }

    const conflict = await findBlockingBooking(tx, {
      roomId: room.id,
      checkInDate: input.checkInDate,
      checkOutDate: input.checkOutDate,
    });
    if (conflict) {
      const sameRequest =
        conflict.customerId === customerId &&
        conflict.status === 'PENDING' &&
        conflict.checkInDate.getTime() === input.checkInDate.getTime() &&
        conflict.checkOutDate.getTime() === input.checkOutDate.getTime() &&
        !conflict.payments.some((p) => p.paymentStatus === 'COMPLETED');
      if (sameRequest) {
        // The guest pressed Book again for the same stay: give back their existing hold.
        const existing = await tx.roomBooking.findUnique({ where: { id: conflict.id }, include: BOOKING_INCLUDE });
        return { booking: existing, reused: true };
      }
      throw new AppError(
        conflict.status === 'PENDING'
          ? `Another guest is paying for these nights right now. Please pick other dates, or try again in ${PAYMENT_HOLD_MINUTES} minutes.`
          : 'Sorry, this room is already booked for some of these nights.',
        409
      );
    }

    const unpaidHolds = await tx.roomBooking.count({
      where: {
        customerId,
        ...blockingWhere([]),
        payments: { none: { paymentStatus: 'COMPLETED' } },
      },
    });
    if (unpaidHolds >= MAX_UNPAID_HOLDS_PER_CUSTOMER) {
      throw new AppError(
        `You already have ${unpaidHolds} unpaid bookings waiting for payment. Please pay for or cancel one first.`,
        409
      );
    }

    const created = await tx.roomBooking.create({
      data: {
        bookingReference: bookingReference(),
        customerId,
        roomId: room.id,
        offerId: pricing.offerId,
        checkInDate: input.checkInDate,
        checkOutDate: input.checkOutDate,
        guestCount: input.guestCount,
        pricePerNight: room.pricePerNight,
        discountAmount: pricing.discountAmount,
        totalPrice: pricing.totalPrice,
        specialRequests: input.specialRequests,
      },
      include: BOOKING_INCLUDE,
    });
    return { booking: created, reused: false };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });

  if (!reused) {
    try {
      await notifyUser({
        userId: booking.customer.user.id,
        title: 'Room reserved: complete your payment',
        message: `Room #${booking.room.roomNumber} is held for you (${booking.bookingReference}). Pay online within ${PAYMENT_HOLD_MINUTES} minutes to confirm it.`,
        type: 'BOOKING_REQUEST',
        referenceId: booking.id,
        referenceType: 'RoomBooking',
        sendEmailNotification: false,
      });
    } catch (err) {
      console.error('[RoomBooking Notification Error]', err.message);
    }
  }
  return enrichBooking(booking);
}

async function listCustomerBookings(customerId) {
  const bookings = await prisma.roomBooking.findMany({
    where: { customerId },
    include: BOOKING_INCLUDE,
    orderBy: { createdAt: 'desc' },
  });
  return bookings.map(enrichBooking);
}

async function listStaffBookings({ status, from, to, search }) {
  const trimmedSearch = typeof search === 'string' ? search.trim() : '';
  const bookings = await prisma.roomBooking.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(from || to
        ? { checkInDate: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } }
        : {}),
      ...(trimmedSearch
        ? {
            OR: [
              { bookingReference: { contains: trimmedSearch, mode: 'insensitive' } },
              { room: { roomNumber: { contains: trimmedSearch, mode: 'insensitive' } } },
              { room: { title: { contains: trimmedSearch, mode: 'insensitive' } } },
              { customer: { firstName: { contains: trimmedSearch, mode: 'insensitive' } } },
              { customer: { lastName: { contains: trimmedSearch, mode: 'insensitive' } } },
              { customer: { user: { email: { contains: trimmedSearch, mode: 'insensitive' } } } },
            ],
          }
        : {}),
    },
    include: BOOKING_INCLUDE,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  });
  return bookings.map(enrichBooking);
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
    if (!room || !room.isActive || NON_BOOKABLE_ROOM_STATUSES.includes(room.status)) {
      throw new AppError('The selected room is not available for booking.', 409);
    }
    const conflict = await findBlockingBooking(tx, {
      roomId: current.roomId,
      checkInDate: current.checkInDate,
      checkOutDate: current.checkOutDate,
      excludeId: current.id,
    });
    if (conflict) {
      throw new AppError('Another booking already holds these dates (confirmed, or being paid for by a guest).', 409);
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
  return enrichBooking(booking);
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
  return enrichBooking(updated);
}

async function updatePendingRoomBooking(id, customerId, userId, input) {
  const existingMeta = await prisma.roomBooking.findFirst({
    where: { id, customerId },
    select: {
      id: true,
      roomId: true,
      status: true,
      offer: { select: { promoCode: true } },
    },
  });
  if (!existingMeta) throw new AppError('Room booking was not found.', 404);
  if (existingMeta.status !== 'PENDING') {
    throw new AppError('Only pending bookings can be changed directly; confirmed-booking changes require staff review.', 409);
  }
  if (input.roomId !== existingMeta.roomId) {
    throw new AppError('A pending booking cannot be moved to a different room.', 400);
  }

  const roomForPricing = await prisma.room.findUnique({
    where: { id: existingMeta.roomId },
    select: { capacity: true, pricePerNight: true, isActive: true, status: true },
  });
  if (!roomForPricing || !roomForPricing.isActive || NON_BOOKABLE_ROOM_STATUSES.includes(roomForPricing.status)) {
    throw new AppError('The selected room is unavailable.', 409);
  }
  if (input.guestCount > roomForPricing.capacity) {
    throw new AppError(`guestCount exceeds the room capacity (${roomForPricing.capacity} guests max).`, 400);
  }

  const effectivePromo = input.promoCode !== undefined ? input.promoCode : existingMeta.offer?.promoCode || null;
  const pricing = await resolveBookingPricing(
    roomForPricing.pricePerNight,
    input.checkInDate,
    input.checkOutDate,
    effectivePromo
  );

  const updated = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Rooms" WHERE "id" = ${existingMeta.roomId} FOR UPDATE`;
    const current = await tx.roomBooking.findFirst({
      where: { id, customerId },
      select: { id: true, roomId: true, status: true },
    });
    if (!current || current.status !== 'PENDING') {
      throw new AppError('Only pending bookings can be changed directly; confirmed-booking changes require staff review.', 409);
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
        offerId: pricing.offerId,
        pricePerNight: roomForPricing.pricePerNight,
        discountAmount: pricing.discountAmount,
        totalPrice: pricing.totalPrice,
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
  return enrichBooking(updated);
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
  return enrichBooking(updated);
}

async function listAssignableRoomsForBooking(bookingId) {
  const booking = await prisma.roomBooking.findUnique({
    where: { id: bookingId },
    select: { id: true, roomId: true, checkInDate: true, checkOutDate: true, guestCount: true },
  });
  if (!booking) throw new AppError('Room booking was not found.', 404);

  const candidateRooms = (
    await prisma.room.findMany({
      where: {
        isActive: true,
        status: { notIn: SQL_NON_BOOKABLE_ROOM_STATUSES },
        capacity: { gte: booking.guestCount },
      },
      select: { id: true, roomNumber: true, title: true, category: true, capacity: true, status: true },
      orderBy: [{ roomNumber: 'asc' }],
    })
  ).filter((r) => !NON_BOOKABLE_ROOM_STATUSES.includes(r.status));

  const blocking = await prisma.roomBooking.findMany({
    where: {
      id: { not: booking.id },
      roomId: { in: candidateRooms.map((r) => r.id) },
      status: { in: ACTIVE_ROOM_BLOCKING_STATUSES },
      checkInDate: { lt: booking.checkOutDate },
      checkOutDate: { gt: booking.checkInDate },
    },
    select: { roomId: true },
  });
  const blockedSet = new Set(blocking.map((b) => b.roomId));

  return candidateRooms
    .filter((room) => !blockedSet.has(room.id))
    .map((room) => ({ ...room, isBookedRoom: room.id === booking.roomId }));
}

async function createRoomAssignment(staffUserId, input) {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.roomBooking.findUnique({
      where: { id: input.roomBookingId },
      select: {
        id: true,
        roomId: true,
        status: true,
        checkInDate: true,
        checkOutDate: true,
        guestCount: true,
        assignment: { select: { id: true } },
      },
    });
    if (!booking) throw new AppError('Room booking was not found.', 404);
    if (booking.status !== 'CONFIRMED') {
      throw new AppError('Only confirmed bookings can be assigned a room.', 409);
    }
    if (booking.assignment) {
      throw new AppError('A room has already been assigned to this booking.', 409);
    }

    const targetRoomId = input.roomId !== undefined ? input.roomId : booking.roomId;
    await tx.$queryRaw`SELECT "id" FROM "Rooms" WHERE "id" = ${targetRoomId} FOR UPDATE`;

    const targetRoom = await tx.room.findUnique({
      where: { id: targetRoomId },
      select: { id: true, isActive: true, status: true, capacity: true },
    });
    if (!targetRoom || !targetRoom.isActive || NON_BOOKABLE_ROOM_STATUSES.includes(targetRoom.status)) {
      throw new AppError('The selected room is not available for assignment.', 409);
    }
    if (targetRoom.capacity < booking.guestCount) {
      throw new AppError('The selected room capacity is smaller than the booking guest count.', 400);
    }

    const conflict = await findBlockingBooking(tx, {
      roomId: targetRoomId,
      checkInDate: booking.checkInDate,
      checkOutDate: booking.checkOutDate,
      excludeId: booking.id,
    });
    if (conflict) {
      throw new AppError('The selected room already has an overlapping confirmed booking.', 409);
    }

    if (targetRoomId !== booking.roomId) {
      await tx.roomBooking.update({
        where: { id: booking.id },
        data: { roomId: targetRoomId },
      });
    }

    return tx.roomAssignment.create({
      data: {
        roomBookingId: booking.id,
        roomId: targetRoomId,
        assignedById: staffUserId,
        notes: input.notes,
      },
      include: { roomBooking: { include: BOOKING_INCLUDE }, room: true },
    });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
}

async function updateRoomAssignment(id, action, staffUserId) {
  return prisma.$transaction(async (tx) => {
    const assignment = await tx.roomAssignment.findUnique({
      where: { id },
      include: { roomBooking: true, room: { select: { id: true, status: true } } },
    });
    if (!assignment) throw new AppError('Room assignment was not found.', 404);

    const now = new Date();
    const todayDay = now.toISOString().slice(0, 10);
    const checkInDay = assignment.roomBooking.checkInDate.toISOString().slice(0, 10);
    const checkOutDay = assignment.roomBooking.checkOutDate.toISOString().slice(0, 10);

    if (action === 'check-in') {
      if (assignment.checkedInAt || assignment.checkedOutAt || assignment.roomBooking.status !== 'CONFIRMED') {
        throw new AppError('This assignment cannot be checked in.', 409);
      }
      if (todayDay < checkInDay || todayDay > checkOutDay) {
        throw new AppError(
          `Check-in is only allowed within the booking stay period (${checkInDay} to ${checkOutDay}).`,
          409
        );
      }
      if (NON_BOOKABLE_ROOM_STATUSES.includes(assignment.room?.status)) {
        throw new AppError(`Room cannot be checked in while status is ${assignment.room.status}.`, 409);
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

      if (assignment.room && assignment.room.status !== 'OCCUPIED') {
        await tx.room.update({ where: { id: assignment.roomId }, data: { status: 'OCCUPIED' } });
        await tx.roomStatusAuditLog.create({
          data: {
            roomId: assignment.roomId,
            previousStatus: assignment.room.status,
            newStatus: 'OCCUPIED',
            reason: `Guest checked in (${assignment.roomBooking.bookingReference})`,
            changedById: staffUserId,
          },
        });
      }
      return tx.roomAssignment.findUnique({ where: { id } });
    }

    if (!assignment.checkedInAt || assignment.checkedOutAt || assignment.roomBooking.status !== 'CHECKED_IN') {
      throw new AppError('This assignment cannot be checked out.', 409);
    }
    if (todayDay < checkInDay || todayDay > checkOutDay) {
      throw new AppError(
        `Check-out is only allowed within the booking stay period (${checkInDay} to ${checkOutDay}).`,
        409
      );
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

    if (assignment.room && assignment.room.status === 'OCCUPIED') {
      await tx.room.update({ where: { id: assignment.roomId }, data: { status: 'AVAILABLE' } });
      await tx.roomStatusAuditLog.create({
        data: {
          roomId: assignment.roomId,
          previousStatus: 'OCCUPIED',
          newStatus: 'AVAILABLE',
          reason: `Guest checked out (${assignment.roomBooking.bookingReference})`,
          changedById: staffUserId,
        },
      });
    }
    return tx.roomAssignment.findUnique({ where: { id } });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
}

module.exports = {
  findAvailableRooms,
  checkRoomAvailability,
  getRoomBookedDates,
  createRoomBooking,
  listCustomerBookings,
  listStaffBookings,
  confirmRoomBooking,
  rejectRoomBooking,
  updatePendingRoomBooking,
  cancelRoomBooking,
  listAssignableRoomsForBooking,
  createRoomAssignment,
  updateRoomAssignment,
};
