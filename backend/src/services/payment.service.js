const crypto = require('crypto');
const { Prisma } = require('@prisma/client');
const prisma = require('../config/db');
const env = require('../config/env');
const { AppError } = require('../utils/apiResponse');
const { notifyUser } = require('./notification.service');

function getPayHereConfig() {
  const merchantId = (process.env.PAYHERE_MERCHANT_ID || '').trim();
  const merchantSecret = (process.env.PAYHERE_MERCHANT_SECRET || '').trim();
  const sandbox = process.env.PAYHERE_SANDBOX !== 'false';
  const configured = Boolean(merchantId && merchantSecret);
  return {
    provider: 'PAYHERE',
    mode: configured ? (sandbox ? 'PAYHERE_SANDBOX' : 'PAYHERE_LIVE') : 'SANDBOX_DEMO',
    configured,
    sandbox,
    merchantId,
    merchantSecret,
    currency: 'LKR',
    checkoutUrl: sandbox
      ? 'https://sandbox.payhere.lk/pay/checkout'
      : 'https://www.payhere.lk/pay/checkout',
    clientUrl: env.clientUrl.replace(/\/$/, ''),
    apiPublicUrl: (process.env.API_PUBLIC_URL || `http://localhost:${env.port}`).replace(/\/$/, ''),
  };
}

function md5Upper(value) {
  return crypto.createHash('md5').update(String(value)).digest('hex').toUpperCase();
}

function generatePayHereHash({ merchantId, orderId, amount, currency, merchantSecret }) {
  const hashedSecret = md5Upper(merchantSecret);
  const formattedAmount = new Prisma.Decimal(amount).toFixed(2);
  return md5Upper(`${merchantId}${orderId}${formattedAmount}${currency}${hashedSecret}`);
}

function generateOrderReference() {
  return `PH-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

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

async function initiateCustomerOnlinePayment(customerId, input) {
  const gateway = getPayHereConfig();

  const created = await prisma.$transaction(async (tx) => {
    if (input.roomBookingId) {
      await tx.$queryRaw`SELECT "id" FROM "RoomBookings" WHERE "id" = ${input.roomBookingId} FOR UPDATE`;
    } else {
      await tx.$queryRaw`SELECT "id" FROM "HallReservations" WHERE "id" = ${input.hallReservationId} FOR UPDATE`;
    }

    const reservation = input.roomBookingId
      ? await tx.roomBooking.findFirst({
          where: { id: input.roomBookingId, customerId },
          include: {
            payments: true,
            room: { select: { roomNumber: true, title: true } },
            customer: { include: { user: { select: { id: true, email: true } } } },
          },
        })
      : await tx.hallReservation.findFirst({
          where: { id: input.hallReservationId, customerId },
          include: {
            payments: true,
            hall: { select: { name: true } },
            customer: { include: { user: { select: { id: true, email: true } } } },
          },
        });

    if (!reservation) {
      throw new AppError('The selected booking or reservation was not found.', 404);
    }

    const allowedStatuses = input.roomBookingId
      ? ['CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT']
      : ['CONFIRMED', 'COMPLETED'];
    if (!allowedStatuses.includes(reservation.status)) {
      throw new AppError(
        'Online payments are only available after hotel staff confirm your reservation.',
        409
      );
    }

    const paid = sumCompletedPayments(reservation.payments);
    const total = new Prisma.Decimal(reservation.totalPrice);
    const amount = new Prisma.Decimal(input.amount);
    const balance = total.minus(paid).isNegative() ? new Prisma.Decimal(0) : total.minus(paid);

    if (balance.lessThanOrEqualTo(0)) {
      throw new AppError('This reservation has already been fully paid.', 409);
    }
    if (amount.greaterThan(balance)) {
      throw new AppError(`Payment exceeds the outstanding balance of ${balance.toFixed(2)}.`, 400);
    }
    if (input.paymentType === 'FULL' && !amount.equals(balance)) {
      throw new AppError('A FULL payment must equal the outstanding balance.', 400);
    }

    const orderId = generateOrderReference();
    const payment = await tx.payment.create({
      data: {
        customerId,
        roomBookingId: input.roomBookingId,
        hallReservationId: input.hallReservationId,
        amount,
        paymentType: input.paymentType,
        paymentMethod: input.paymentMethod,
        paymentStatus: 'PENDING',
        referenceNo: orderId,
        notes: `Online checkout initiated via ${gateway.mode}`,
        recordedById: null,
      },
      include: {
        roomBooking: { select: { id: true, bookingReference: true, totalPrice: true } },
        hallReservation: { select: { id: true, reservationReference: true, totalPrice: true } },
      },
    });

    return { payment, reservation, orderId, amount };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });

  const ref =
    created.reservation.bookingReference || created.reservation.reservationReference;
  const itemTitle = input.roomBookingId
    ? `Room #${created.reservation.room?.roomNumber || ''} - ${created.reservation.room?.title || 'Room Booking'} (${ref})`
    : `${created.reservation.hall?.name || 'Hall Reservation'} (${ref})`;

  const formattedAmount = created.amount.toFixed(2);
  let payherePayload = null;
  if (gateway.configured) {
    const hash = generatePayHereHash({
      merchantId: gateway.merchantId,
      orderId: created.orderId,
      amount: formattedAmount,
      currency: gateway.currency,
      merchantSecret: gateway.merchantSecret,
    });

    payherePayload = {
      merchant_id: gateway.merchantId,
      return_url: `${gateway.clientUrl}/customer/payments?payment=success&orderId=${encodeURIComponent(created.orderId)}`,
      cancel_url: `${gateway.clientUrl}/customer/payments?payment=cancelled&orderId=${encodeURIComponent(created.orderId)}`,
      notify_url: `${gateway.apiPublicUrl}/api/v1/payments/payhere/notify`,
      order_id: created.orderId,
      items: itemTitle,
      currency: gateway.currency,
      amount: formattedAmount,
      first_name: created.reservation.customer?.firstName || 'Guest',
      last_name: created.reservation.customer?.lastName || 'Customer',
      email: created.reservation.customer?.user?.email || '',
      phone: created.reservation.customer?.phone || '0000000000',
      address: created.reservation.customer?.address || 'Sri Lanka',
      city: 'Kurunegala',
      country: created.reservation.customer?.country || 'Sri Lanka',
      hash,
    };
  }

  return {
    provider: gateway.provider,
    mode: gateway.mode,
    checkoutUrl: gateway.configured ? gateway.checkoutUrl : null,
    orderId: created.orderId,
    amount: formattedAmount,
    currency: gateway.currency,
    itemTitle,
    reservationReference: ref,
    payment: created.payment,
    payherePayload,
  };
}

async function completeSandboxOnlinePayment(customerId, paymentId, input) {
  const gateway = getPayHereConfig();
  if (env.nodeEnv === 'production' && process.env.ALLOW_SANDBOX_DEMO !== 'true') {
    throw new AppError('Sandbox demo checkout is disabled in production.', 403);
  }
  if (gateway.mode === 'PAYHERE_LIVE') {
    throw new AppError('Sandbox completion cannot be used in live gateway mode.', 403);
  }

  const result = await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findFirst({
      where: { id: paymentId, customerId },
      include: {
        roomBooking: { select: { id: true, bookingReference: true, totalPrice: true, status: true } },
        hallReservation: { select: { id: true, reservationReference: true, totalPrice: true, status: true } },
      },
    });
    if (!payment) {
      throw new AppError('Payment session was not found.', 404);
    }
    if (payment.paymentStatus !== 'PENDING') {
      throw new AppError(`Payment has already been finalized (${payment.paymentStatus}).`, 409);
    }

    if (payment.roomBookingId) {
      await tx.$queryRaw`SELECT "id" FROM "RoomBookings" WHERE "id" = ${payment.roomBookingId} FOR UPDATE`;
    } else if (payment.hallReservationId) {
      await tx.$queryRaw`SELECT "id" FROM "HallReservations" WHERE "id" = ${payment.hallReservationId} FOR UPDATE`;
    }

    const cardTag = input.cardLast4
      ? `${input.cardBrand || 'Card'} •••• ${input.cardLast4}`
      : 'Online Sandbox';

    if (input.outcome === 'FAILED') {
      const failed = await tx.payment.update({
        where: { id: payment.id },
        data: {
          paymentStatus: 'FAILED',
          notes: `Online payment declined (${cardTag})`,
        },
        include: {
          roomBooking: { select: { id: true, bookingReference: true, totalPrice: true } },
          hallReservation: { select: { id: true, reservationReference: true, totalPrice: true } },
        },
      });
      return { payment: failed, ref: payment.roomBooking?.bookingReference || payment.hallReservation?.reservationReference || '' };
    }

    // Re-verify remaining balance before marking COMPLETED to prevent concurrent overpayments
    const siblingPayments = await tx.payment.findMany({
      where: payment.roomBookingId
        ? { roomBookingId: payment.roomBookingId, paymentStatus: 'COMPLETED' }
        : { hallReservationId: payment.hallReservationId, paymentStatus: 'COMPLETED' },
      select: { amount: true, paymentStatus: true, paymentType: true },
    });
    const total = new Prisma.Decimal(
      payment.roomBooking?.totalPrice || payment.hallReservation?.totalPrice || 0
    );
    const alreadyPaid = sumCompletedPayments(siblingPayments);
    const remaining = total.minus(alreadyPaid).isNegative() ? new Prisma.Decimal(0) : total.minus(alreadyPaid);
    if (new Prisma.Decimal(payment.amount).greaterThan(remaining)) {
      throw new AppError(
        `Payment exceeds remaining balance (${remaining.toFixed(2)}).`,
        409
      );
    }

    const completed = await tx.payment.update({
      where: { id: payment.id },
      data: {
        paymentStatus: 'COMPLETED',
        paidAt: new Date(),
        notes: `Verified online payment via PayHere Sandbox (${cardTag})`,
      },
      include: {
        roomBooking: { select: { id: true, bookingReference: true, totalPrice: true } },
        hallReservation: { select: { id: true, reservationReference: true, totalPrice: true } },
      },
    });
    return { payment: completed, ref: payment.roomBooking?.bookingReference || payment.hallReservation?.reservationReference || '' };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });

  if (result.payment.paymentStatus === 'COMPLETED') {
    const customer = await prisma.customer.findUnique({
      where: { id: customerId },
      select: { userId: true },
    });
    if (customer?.userId) {
      await notifyUser({
        userId: customer.userId,
        title: 'Online payment confirmed',
        message: `Your online payment of LKR ${new Prisma.Decimal(result.payment.amount).toFixed(2)} for ${result.ref} (${result.payment.referenceNo}) was completed.`,
        type: 'PAYMENT',
        referenceId: result.payment.id,
        referenceType: 'Payment',
        sendEmailNotification: true,
      });
    }
  }

  return result.payment;
}

async function handlePayHereNotify(body = {}) {
  const gateway = getPayHereConfig();
  if (!gateway.configured) {
    throw new AppError('PayHere credentials are not configured on this server.', 400);
  }

  const {
    merchant_id,
    order_id,
    payhere_amount,
    payhere_currency,
    status_code,
    md5sig,
    payment_id,
    method,
  } = body;

  if (!merchant_id || !order_id || !payhere_amount || !payhere_currency || status_code === undefined || !md5sig) {
    throw new AppError('Incomplete PayHere webhook payload.', 400);
  }
  if (String(merchant_id) !== gateway.merchantId) {
    throw new AppError('Merchant ID mismatch.', 400);
  }

  const expectedSig = md5Upper(
    `${merchant_id}${order_id}${payhere_amount}${payhere_currency}${status_code}${md5Upper(gateway.merchantSecret)}`
  );
  if (expectedSig !== String(md5sig).toUpperCase()) {
    throw new AppError('Invalid PayHere md5sig signature.', 400);
  }

  const code = Number(status_code);
  const existing = await prisma.payment.findFirst({
    where: { referenceNo: String(order_id) },
    include: {
      roomBooking: { select: { bookingReference: true } },
      hallReservation: { select: { reservationReference: true } },
    },
  });
  if (!existing) {
    throw new AppError('Matching payment order not found.', 404);
  }

  let nextStatus = existing.paymentStatus;
  if (code === 2) nextStatus = 'COMPLETED';
  else if (code === -1 || code === -2) nextStatus = 'FAILED';
  else if (code === -3) nextStatus = 'REFUNDED';

  const updated = await prisma.payment.update({
    where: { id: existing.id },
    data: {
      paymentStatus: nextStatus,
      ...(nextStatus === 'COMPLETED' ? { paidAt: new Date() } : {}),
      notes: `PayHere status=${status_code}${payment_id ? ` | gatewayId=${payment_id}` : ''}${method ? ` | method=${method}` : ''}`,
    },
  });

  if (nextStatus === 'COMPLETED' && existing.paymentStatus !== 'COMPLETED') {
    const customer = await prisma.customer.findUnique({
      where: { id: existing.customerId },
      select: { userId: true },
    });
    const ref = existing.roomBooking?.bookingReference || existing.hallReservation?.reservationReference || order_id;
    if (customer?.userId) {
      await notifyUser({
        userId: customer.userId,
        title: 'Online payment confirmed',
        message: `Your PayHere payment of LKR ${new Prisma.Decimal(updated.amount).toFixed(2)} for ${ref} was verified.`,
        type: 'PAYMENT',
        referenceId: updated.id,
        referenceType: 'Payment',
        sendEmailNotification: true,
      });
    }
  }

  return updated;
}

module.exports = {
  getPayHereConfig,
  generatePayHereHash,
  recordPayment,
  initiateCustomerOnlinePayment,
  completeSandboxOnlinePayment,
  handlePayHereNotify,
  listCustomerPayments,
  listPayableReservations,
  listStaffPayments,
};
