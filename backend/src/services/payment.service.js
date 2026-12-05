const { Prisma } = require('@prisma/client');
const prisma = require('../config/db');
const { AppError } = require('../utils/apiResponse');
const { notifyUser } = require('./notification.service');

function sumCompletedPayments(payments) {
  return payments.reduce((sum, payment) => sum.plus(payment.amount), new Prisma.Decimal(0));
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
    const allowedStatuses = input.roomBookingId
      ? ['CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT']
      : ['CONFIRMED', 'COMPLETED'];
    if (!allowedStatuses.includes(reservation.status)) {
      throw new AppError('Payments can only be recorded for confirmed bookings or reservations.', 409);
    }

    const paid = sumCompletedPayments(reservation.payments.filter((item) => item.paymentStatus === 'COMPLETED'));
    const total = new Prisma.Decimal(reservation.totalPrice);
    const amount = new Prisma.Decimal(input.amount);
    const balance = total.minus(paid);
    if (amount.greaterThan(balance)) {
      throw new AppError(`Payment exceeds the outstanding balance of ${balance.toFixed(2)}.`, 400);
    }
    if (input.paymentType === 'FULL' && !amount.equals(balance)) {
      throw new AppError('A FULL payment must equal the outstanding balance.', 400);
    }

    return tx.payment.create({
      data: {
        customerId: reservation.customerId,
        roomBookingId: input.roomBookingId,
        hallReservationId: input.hallReservationId,
        amount,
        paymentType: input.paymentType,
        paymentMethod: input.paymentMethod,
        paymentStatus: 'COMPLETED',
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
  await notifyUser({
    userId: customer.userId,
    title: 'Payment recorded',
    message: `A payment of ${new Prisma.Decimal(payment.amount).toFixed(2)} was recorded for your booking.`,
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
        roomBooking: { select: { id: true, bookingReference: true, totalPrice: true } },
        hallReservation: { select: { id: true, reservationReference: true, totalPrice: true } },
      },
      orderBy: { paidAt: 'desc' },
    }),
    prisma.roomBooking.findMany({
      where: { customerId },
      select: { id: true, bookingReference: true, totalPrice: true, payments: { select: { amount: true, paymentStatus: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.hallReservation.findMany({
      where: { customerId },
      select: { id: true, reservationReference: true, totalPrice: true, payments: { select: { amount: true, paymentStatus: true } } },
      orderBy: { createdAt: 'desc' },
    }),
  ]);
  const balances = [...roomBookings, ...hallReservations].map((reservation) => {
    const paid = sumCompletedPayments(
      reservation.payments.filter((payment) => payment.paymentStatus === 'COMPLETED')
    );
    const total = new Prisma.Decimal(reservation.totalPrice);
    return {
      id: reservation.id,
      reference: reservation.bookingReference || reservation.reservationReference,
      total: total.toFixed(2),
      paid: paid.toFixed(2),
      balance: total.minus(paid).toFixed(2),
    };
  });
  return { payments, balances };
}

async function listStaffPayments({ roomBookingId, hallReservationId }) {
  return prisma.payment.findMany({
    where: {
      ...(roomBookingId ? { roomBookingId } : {}),
      ...(hallReservationId ? { hallReservationId } : {}),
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
  listStaffPayments,
};
