const { Prisma } = require('@prisma/client');
const prisma = require('../config/db');
const { AppError } = require('../utils/apiResponse');
const { notifyUser } = require('./notification.service');

function sumCompletedPayments(payments = []) {
  let paid = new Prisma.Decimal(0);
  for (const payment of payments) {
    if (payment.paymentStatus !== 'COMPLETED') continue;
    const amt = new Prisma.Decimal(payment.amount || 0);
    paid = payment.paymentType === 'REFUND' ? paid.minus(amt) : paid.plus(amt);
  }
  return paid.isNegative() ? new Prisma.Decimal(0) : paid;
}

function derivePaymentSummaryStatus(status, total, paid, payments = []) {
  if (['CANCELLED', 'REJECTED'].includes(status)) {
    return paid.greaterThan(0) ? 'REFUND_REVIEW' : 'CANCELLED';
  }
  const remaining = total.minus(paid);
  if (remaining.lessThanOrEqualTo(0) && total.greaterThan(0)) {
    return 'PAID';
  }
  if (paid.greaterThan(0)) {
    const onlyDeposit = payments.every(
      (p) => p.paymentStatus !== 'COMPLETED' || p.paymentType === 'DEPOSIT'
    );
    return onlyDeposit ? 'DEPOSIT_PAID' : 'PARTIALLY_PAID';
  }
  return 'UNPAID';
}

async function recordPayment(staffUserId, input) {
  const payment = await prisma.$transaction(async (tx) => {
    if (input.roomBookingId) {
      await tx.$queryRaw`SELECT "id" FROM "RoomBookings" WHERE "id" = ${input.roomBookingId} FOR UPDATE`;
    } else {
      await tx.$queryRaw`SELECT "id" FROM "HallReservations" WHERE "id" = ${input.hallReservationId} FOR UPDATE`;
    }
    const where = input.roomBookingId
      ? { id: input.roomBookingId }
      : { id: input.hallReservationId };
    const reservation = input.roomBookingId
      ? await tx.roomBooking.findUnique({ where, include: { payments: true } })
      : await tx.hallReservation.findUnique({ where, include: { payments: true } });

    if (!reservation) throw new AppError('The selected booking or reservation was not found.', 404);

    const paid = sumCompletedPayments(reservation.payments);
    const total = new Prisma.Decimal(reservation.totalPrice);
    const amount = new Prisma.Decimal(input.amount);
    const balance = total.minus(paid).isNegative() ? new Prisma.Decimal(0) : total.minus(paid);

    if (input.paymentType === 'REFUND') {
      if (paid.lessThanOrEqualTo(0)) {
        throw new AppError('No completed payments are available to refund for this reservation.', 409);
      }
      if (amount.greaterThan(paid)) {
        throw new AppError(`Refund exceeds total paid amount of ${paid.toFixed(2)}.`, 400);
      }
    } else {
      const allowedStatuses = input.roomBookingId
        ? ['CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT']
        : ['CONFIRMED', 'COMPLETED'];
      if (!allowedStatuses.includes(reservation.status)) {
        throw new AppError('Payments can only be recorded for confirmed bookings or reservations.', 409);
      }
      if (amount.greaterThan(balance)) {
        throw new AppError(`Payment exceeds the outstanding balance of ${balance.toFixed(2)}.`, 400);
      }
      if (input.paymentType === 'FULL' && !amount.equals(balance)) {
        throw new AppError('A FULL payment must equal the outstanding balance.', 400);
      }
    }

    return tx.payment.create({
      data: {
        customerId: reservation.customerId,
        roomBookingId: input.roomBookingId,
        hallReservationId: input.hallReservationId,
        amount,
        paymentType: input.paymentType,
        paymentMethod: input.paymentMethod,
        paymentStatus: input.paymentType === 'REFUND' ? 'COMPLETED' : 'COMPLETED',
        referenceNo: input.referenceNo,
        notes: input.notes,
        recordedById: staffUserId,
      },
      include: {
        customer: { select: { id: true, firstName: true, lastName: true } },
        roomBooking: { select: { id: true, bookingReference: true, totalPrice: true } },
        hallReservation: { select: { id: true, reservationReference: true, totalPrice: true } },
      },
    });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });

  const customer = await prisma.customer.findUnique({
    where: { id: payment.customerId },
    select: { userId: true },
  });
  if (!customer) {
    throw new AppError('The payment was recorded but its customer profile could not be loaded.', 500);
  }
  const ref = payment.roomBooking?.bookingReference || payment.hallReservation?.reservationReference || '';
  await notifyUser({
    userId: customer.userId,
    title: payment.paymentType === 'REFUND' ? 'Refund recorded' : 'Payment recorded',
    message:
      payment.paymentType === 'REFUND'
        ? `A refund of LKR ${new Prisma.Decimal(payment.amount).toFixed(2)} was processed for ${ref}.`
        : `A payment of LKR ${new Prisma.Decimal(payment.amount).toFixed(2)} was recorded for ${ref}.`,
    type: 'PAYMENT',
    referenceId: payment.id,
    referenceType: 'Payment',
    sendEmailNotification: true,
  });
  return payment;
}

async function listCustomerPayments(customerId) {
  const [payments, roomBookings, hallReservations] = await Promise.all([
    prisma.payment.findMany({
      where: { customerId },
      include: {
        roomBooking: {
          select: {
            id: true,
            bookingReference: true,
            totalPrice: true,
            room: { select: { title: true, roomNumber: true } },
          },
        },
        hallReservation: {
          select: {
            id: true,
            reservationReference: true,
            totalPrice: true,
            hall: { select: { name: true } },
          },
        },
      },
      orderBy: { paidAt: 'desc' },
    }),
    prisma.roomBooking.findMany({
      where: { customerId },
      select: {
        id: true,
        bookingReference: true,
        status: true,
        checkInDate: true,
        checkOutDate: true,
        totalPrice: true,
        room: { select: { title: true, roomNumber: true } },
        payments: { select: { amount: true, paymentStatus: true, paymentType: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.hallReservation.findMany({
      where: { customerId },
      select: {
        id: true,
        reservationReference: true,
        status: true,
        eventDate: true,
        totalPrice: true,
        hall: { select: { name: true } },
        payments: { select: { amount: true, paymentStatus: true, paymentType: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  const mapBalance = (reservation, type) => {
    const paid = sumCompletedPayments(reservation.payments);
    const total = new Prisma.Decimal(reservation.totalPrice);
    const isInactive = ['CANCELLED', 'REJECTED'].includes(reservation.status);
    const rawBalance = total.minus(paid);
    const balance = isInactive || rawBalance.isNegative() ? new Prisma.Decimal(0) : rawBalance;

    return {
      id: reservation.id,
      reservationType: type,
      reference: reservation.bookingReference || reservation.reservationReference,
      title:
        type === 'ROOM'
          ? `${reservation.room?.title || 'Room'} (#${reservation.room?.roomNumber || '-'})`
          : reservation.hall?.name || 'Event Hall',
      status: reservation.status,
      total: total.toFixed(2),
      paid: paid.toFixed(2),
      balance: balance.toFixed(2),
      paymentSummaryStatus: derivePaymentSummaryStatus(
        reservation.status,
        total,
        paid,
        reservation.payments
      ),
    };
  };

  const balances = [
    ...roomBookings.map((r) => mapBalance(r, 'ROOM')),
    ...hallReservations.map((h) => mapBalance(h, 'HALL')),
  ];
  return { payments, balances };
}

async function listPayableReservations() {
  const [rooms, halls] = await Promise.all([
    prisma.roomBooking.findMany({
      where: { status: { in: ['CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED'] } },
      select: {
        id: true,
        bookingReference: true,
        status: true,
        checkInDate: true,
        checkOutDate: true,
        totalPrice: true,
        customer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            user: { select: { email: true } },
          },
        },
        room: { select: { roomNumber: true, title: true } },
        payments: { select: { amount: true, paymentStatus: true, paymentType: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.hallReservation.findMany({
      where: { status: { in: ['CONFIRMED', 'COMPLETED', 'CANCELLED'] } },
      select: {
        id: true,
        reservationReference: true,
        status: true,
        eventDate: true,
        eventType: true,
        totalPrice: true,
        customer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            user: { select: { email: true } },
          },
        },
        hall: { select: { name: true } },
        payments: { select: { amount: true, paymentStatus: true, paymentType: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  const roomBookings = rooms
    .map((b) => {
      const paid = sumCompletedPayments(b.payments);
      const total = new Prisma.Decimal(b.totalPrice);
      const isCancelled = b.status === 'CANCELLED';
      if (isCancelled && paid.lessThanOrEqualTo(0)) return null;
      const balance = isCancelled || total.minus(paid).isNegative() ? new Prisma.Decimal(0) : total.minus(paid);
      return {
        id: b.id,
        reservationType: 'ROOM',
        reference: b.bookingReference,
        title: `Room #${b.room?.roomNumber} · ${b.room?.title}`,
        customerName: `${b.customer?.firstName || ''} ${b.customer?.lastName || ''}`.trim(),
        customerEmail: b.customer?.user?.email || '',
        status: b.status,
        totalPrice: total.toFixed(2),
        paidAmount: paid.toFixed(2),
        remainingBalance: balance.toFixed(2),
        paymentSummaryStatus: derivePaymentSummaryStatus(b.status, total, paid, b.payments),
      };
    })
    .filter(Boolean);

  const hallReservations = halls
    .map((h) => {
      const paid = sumCompletedPayments(h.payments);
      const total = new Prisma.Decimal(h.totalPrice);
      const isCancelled = h.status === 'CANCELLED';
      if (isCancelled && paid.lessThanOrEqualTo(0)) return null;
      const balance = isCancelled || total.minus(paid).isNegative() ? new Prisma.Decimal(0) : total.minus(paid);
      return {
        id: h.id,
        reservationType: 'HALL',
        reference: h.reservationReference,
        title: `${h.hall?.name} · ${h.eventType}`,
        customerName: `${h.customer?.firstName || ''} ${h.customer?.lastName || ''}`.trim(),
        customerEmail: h.customer?.user?.email || '',
        status: h.status,
        totalPrice: total.toFixed(2),
        paidAmount: paid.toFixed(2),
        remainingBalance: balance.toFixed(2),
        paymentSummaryStatus: derivePaymentSummaryStatus(h.status, total, paid, h.payments),
      };
    })
    .filter(Boolean);

  return { roomBookings, hallReservations };
}

async function listStaffPayments({ roomBookingId, hallReservationId, paymentType, paymentMethod, search }) {
  const trimmed = typeof search === 'string' ? search.trim() : '';
  return prisma.payment.findMany({
    where: {
      ...(roomBookingId ? { roomBookingId } : {}),
      ...(hallReservationId ? { hallReservationId } : {}),
      ...(paymentType ? { paymentType } : {}),
      ...(paymentMethod ? { paymentMethod } : {}),
      ...(trimmed
        ? {
            OR: [
              { referenceNo: { contains: trimmed, mode: 'insensitive' } },
              { roomBooking: { bookingReference: { contains: trimmed, mode: 'insensitive' } } },
              { hallReservation: { reservationReference: { contains: trimmed, mode: 'insensitive' } } },
              { customer: { firstName: { contains: trimmed, mode: 'insensitive' } } },
              { customer: { lastName: { contains: trimmed, mode: 'insensitive' } } },
            ],
          }
        : {}),
    },
    include: {
      customer: { select: { id: true, firstName: true, lastName: true } },
      roomBooking: { select: { id: true, bookingReference: true, totalPrice: true } },
      hallReservation: { select: { id: true, reservationReference: true, totalPrice: true } },
      recordedBy: { select: { id: true, email: true } },
    },
    orderBy: { paidAt: 'desc' },
  });
}

module.exports = {
  recordPayment,
  listCustomerPayments,
  listPayableReservations,
  listStaffPayments,
};
