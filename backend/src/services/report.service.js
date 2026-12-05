const prisma = require('../config/db');
const {
  BOOKING_STATUS,
  HALL_RESERVATION_STATUS,
  PAYMENT_STATUS,
} = require('../constants');

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function toCents(decimalVal) {
  if (decimalVal === null || decimalVal === undefined) return 0;
  return Math.round(Number(decimalVal) * 100);
}

function fromCents(cents) {
  return (cents / 100).toFixed(2);
}

function getTodayUtcRange() {
  const now = new Date();
  const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const tomorrowStart = new Date(todayStart.getTime() + MS_PER_DAY);
  return { todayStart, tomorrowStart };
}

function addDaysUtc(date, days) {
  return new Date(date.getTime() + days * MS_PER_DAY);
}

function buildCreatedAtRange(from, to) {
  if (!from && !to) return undefined;
  const range = {};
  if (from) range.gte = from;
  if (to) range.lt = addDaysUtc(to, 1);
  return range;
}

async function getDashboardOverview() {
  const { todayStart, tomorrowStart } = getTodayUtcRange();

  const [
    roomBookingGroups,
    hallReservationGroups,
    roomGroups,
    pendingRoomBookings,
    confirmedRoomBookings,
    todayCheckIns,
    todayCheckOuts,
    pendingHallReservations,
    upcomingHallEvents,
    openEnquiriesCount,
    openComplaintsCount,
  ] = await Promise.all([
    prisma.roomBooking.groupBy({
      by: ['status'],
      _count: { id: true },
    }),
    prisma.hallReservation.groupBy({
      by: ['status'],
      _count: { id: true },
    }),
    prisma.room.groupBy({
      by: ['status'],
      where: { isActive: true },
      _count: { id: true },
    }),
    prisma.roomBooking.findMany({
      where: { status: BOOKING_STATUS.PENDING },
      take: 10,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        bookingReference: true,
        checkInDate: true,
        checkOutDate: true,
        guestCount: true,
        totalPrice: true,
        status: true,
        createdAt: true,
        customer: { select: { id: true, firstName: true, lastName: true, phone: true } },
        room: { select: { id: true, roomNumber: true, title: true, category: true } },
      },
    }),
    prisma.roomBooking.findMany({
      where: {
        status: BOOKING_STATUS.CONFIRMED,
        checkOutDate: { gte: todayStart },
      },
      take: 10,
      orderBy: { checkInDate: 'asc' },
      select: {
        id: true,
        bookingReference: true,
        checkInDate: true,
        checkOutDate: true,
        guestCount: true,
        totalPrice: true,
        status: true,
        customer: { select: { id: true, firstName: true, lastName: true, phone: true } },
        room: { select: { id: true, roomNumber: true, title: true, category: true } },
      },
    }),
    prisma.roomBooking.findMany({
      where: {
        status: { in: [BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.CHECKED_IN] },
        checkInDate: { gte: todayStart, lt: tomorrowStart },
      },
      orderBy: { checkInDate: 'asc' },
      select: {
        id: true,
        bookingReference: true,
        checkInDate: true,
        checkOutDate: true,
        guestCount: true,
        status: true,
        customer: { select: { id: true, firstName: true, lastName: true, phone: true } },
        room: { select: { id: true, roomNumber: true, title: true } },
      },
    }),
    prisma.roomBooking.findMany({
      where: {
        status: { in: [BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.CHECKED_IN, BOOKING_STATUS.CHECKED_OUT] },
        checkOutDate: { gte: todayStart, lt: tomorrowStart },
      },
      orderBy: { checkOutDate: 'asc' },
      select: {
        id: true,
        bookingReference: true,
        checkInDate: true,
        checkOutDate: true,
        guestCount: true,
        status: true,
        customer: { select: { id: true, firstName: true, lastName: true, phone: true } },
        room: { select: { id: true, roomNumber: true, title: true } },
      },
    }),
    prisma.hallReservation.findMany({
      where: { status: HALL_RESERVATION_STATUS.PENDING },
      take: 10,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        reservationReference: true,
        eventType: true,
        eventDate: true,
        startTime: true,
        endTime: true,
        guestCount: true,
        totalPrice: true,
        status: true,
        createdAt: true,
        customer: { select: { id: true, firstName: true, lastName: true, phone: true } },
        hall: { select: { id: true, name: true, type: true } },
      },
    }),
    prisma.hallReservation.findMany({
      where: {
        status: HALL_RESERVATION_STATUS.CONFIRMED,
        eventDate: { gte: todayStart },
      },
      take: 10,
      orderBy: [{ eventDate: 'asc' }, { startTime: 'asc' }],
      select: {
        id: true,
        reservationReference: true,
        eventType: true,
        eventDate: true,
        startTime: true,
        endTime: true,
        guestCount: true,
        totalPrice: true,
        status: true,
        customer: { select: { id: true, firstName: true, lastName: true, phone: true } },
        hall: { select: { id: true, name: true, type: true } },
      },
    }),
    prisma.enquiry.count({ where: { status: { in: ['NEW', 'IN_PROGRESS'] } } }),
    prisma.complaint.count({ where: { status: { in: ['OPEN', 'IN_REVIEW'] } } }),
  ]);

  const roomBookingCounts = {};
  for (const status of Object.values(BOOKING_STATUS)) {
    roomBookingCounts[status] = 0;
  }
  for (const row of roomBookingGroups) {
    roomBookingCounts[row.status] = row._count.id;
  }

  const hallReservationCounts = {};
  for (const status of Object.values(HALL_RESERVATION_STATUS)) {
    hallReservationCounts[status] = 0;
  }
  for (const row of hallReservationGroups) {
    hallReservationCounts[row.status] = row._count.id;
  }

  const roomStatusCounts = { AVAILABLE: 0, OCCUPIED: 0, MAINTENANCE: 0, INACTIVE: 0 };
  for (const row of roomGroups) {
    roomStatusCounts[row.status] = row._count.id;
  }

  return {
    date: todayStart.toISOString().slice(0, 10),
    kpis: {
      pendingRoomBookings: roomBookingCounts[BOOKING_STATUS.PENDING],
      confirmedRoomBookings: roomBookingCounts[BOOKING_STATUS.CONFIRMED],
      checkedInBookings: roomBookingCounts[BOOKING_STATUS.CHECKED_IN],
      todayCheckInsCount: todayCheckIns.length,
      todayCheckOutsCount: todayCheckOuts.length,
      pendingHallReservations: hallReservationCounts[HALL_RESERVATION_STATUS.PENDING],
      confirmedHallReservations: hallReservationCounts[HALL_RESERVATION_STATUS.CONFIRMED],
      upcomingHallEventsCount: upcomingHallEvents.length,
      availableRooms: roomStatusCounts.AVAILABLE,
      openEnquiries: openEnquiriesCount,
      openComplaints: openComplaintsCount,
    },
    roomBookingCounts,
    hallReservationCounts,
    roomStatusCounts,
    pendingRoomBookings,
    confirmedRoomBookings,
    todayCheckIns,
    todayCheckOuts,
    pendingHallReservations,
    upcomingHallEvents,
  };
}

async function getReportsSummary({ from, to } = {}) {
  const { todayStart } = getTodayUtcRange();
  const createdRange = buildCreatedAtRange(from, to);

  // Occupancy uses the requested range, or defaults to the last 30 days ending today.
  const occStart = from || addDaysUtc(todayStart, -29);
  const occEndInclusive = to || todayStart;
  const occEndExclusive = addDaysUtc(occEndInclusive, 1);
  const occDays = Math.max(1, Math.round((occEndExclusive.getTime() - occStart.getTime()) / MS_PER_DAY));

  const bookingWhere = createdRange ? { createdAt: createdRange } : {};
  const reservationWhere = createdRange ? { createdAt: createdRange } : {};
  const paymentWhere = createdRange ? { paidAt: createdRange } : {};

  const [
    bookingRows,
    activeRooms,
    roomStatusGroups,
    overlappingBookings,
    reservationRows,
    paymentRows,
    activeRoomBalances,
    activeHallBalances,
    totalCustomers,
    newCustomersInPeriod,
    marketingOptInCount,
    customersWithHistory,
  ] = await Promise.all([
    prisma.roomBooking.findMany({
      where: bookingWhere,
      select: {
        id: true,
        status: true,
        totalPrice: true,
        discountAmount: true,
      },
    }),
    prisma.room.count({ where: { isActive: true } }),
    prisma.room.groupBy({
      by: ['status'],
      where: { isActive: true },
      _count: { id: true },
    }),
    prisma.roomBooking.findMany({
      where: {
        status: {
          in: [BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.CHECKED_IN, BOOKING_STATUS.CHECKED_OUT],
        },
        checkInDate: { lt: occEndExclusive },
        checkOutDate: { gt: occStart },
      },
      select: {
        checkInDate: true,
        checkOutDate: true,
      },
    }),
    prisma.hallReservation.findMany({
      where: reservationWhere,
      select: {
        id: true,
        status: true,
        totalPrice: true,
        hall: { select: { type: true } },
      },
    }),
    prisma.payment.findMany({
      where: paymentWhere,
      select: {
        id: true,
        amount: true,
        paymentType: true,
        paymentMethod: true,
        paymentStatus: true,
        roomBookingId: true,
        hallReservationId: true,
      },
    }),
    prisma.roomBooking.findMany({
      where: {
        status: { in: [BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.CHECKED_IN, BOOKING_STATUS.CHECKED_OUT] },
      },
      select: {
        id: true,
        totalPrice: true,
        payments: {
          where: { paymentStatus: PAYMENT_STATUS.COMPLETED },
          select: { amount: true, paymentType: true },
        },
      },
    }),
    prisma.hallReservation.findMany({
      where: {
        status: { in: [HALL_RESERVATION_STATUS.CONFIRMED, HALL_RESERVATION_STATUS.COMPLETED] },
      },
      select: {
        id: true,
        totalPrice: true,
        payments: {
          where: { paymentStatus: PAYMENT_STATUS.COMPLETED },
          select: { amount: true, paymentType: true },
        },
      },
    }),
    prisma.customer.count(),
    createdRange
      ? prisma.customer.count({ where: { createdAt: createdRange } })
      : prisma.customer.count(),
    prisma.customer.count({ where: { marketingOptIn: true } }),
    prisma.customer.findMany({
      select: {
        id: true,
        firstName: true,
        lastName: true,
        country: true,
        user: { select: { email: true } },
        roomBookings: {
          select: { status: true, totalPrice: true },
        },
        hallReservations: {
          select: { status: true, totalPrice: true },
        },
      },
    }),
  ]);

  // 1. Booking Report
  const bookingsByStatus = {};
  for (const status of Object.values(BOOKING_STATUS)) {
    bookingsByStatus[status] = { count: 0, totalCents: 0 };
  }
  let totalBookingCents = 0;
  for (const b of bookingRows) {
    const cents = toCents(b.totalPrice);
    bookingsByStatus[b.status].count += 1;
    bookingsByStatus[b.status].totalCents += cents;
    totalBookingCents += cents;
  }

  const formattedBookingsByStatus = Object.entries(bookingsByStatus).map(([status, stats]) => ({
    status,
    count: stats.count,
    totalValue: fromCents(stats.totalCents),
  }));

  // 2. Occupancy Report
  let occupiedRoomNights = 0;
  for (const b of overlappingBookings) {
    const startMs = Math.max(b.checkInDate.getTime(), occStart.getTime());
    const endMs = Math.min(b.checkOutDate.getTime(), occEndExclusive.getTime());
    if (endMs > startMs) {
      occupiedRoomNights += Math.round((endMs - startMs) / MS_PER_DAY);
    }
  }
  const availableRoomNights = activeRooms * occDays;
  const occupancyRatePercent =
    availableRoomNights > 0
      ? Number(((occupiedRoomNights / availableRoomNights) * 100).toFixed(2))
      : 0;

  const roomsByStatus = { AVAILABLE: 0, OCCUPIED: 0, MAINTENANCE: 0, INACTIVE: 0 };
  for (const row of roomStatusGroups) {
    roomsByStatus[row.status] = row._count.id;
  }

  // 3. Revenue Report
  let grossCompletedCents = 0;
  let refundedCents = 0;
  let pendingPaymentCents = 0;
  let roomRevenueCents = 0;
  let hallRevenueCents = 0;
  const revenueByMethodCents = { CASH: 0, CARD: 0, BANK_TRANSFER: 0, ONLINE: 0 };
  const revenueByTypeCents = { DEPOSIT: 0, PARTIAL: 0, FULL: 0, REFUND: 0 };

  for (const p of paymentRows) {
    const cents = toCents(p.amount);
    if (p.paymentStatus === PAYMENT_STATUS.PENDING) {
      pendingPaymentCents += cents;
      continue;
    }
    if (p.paymentStatus === PAYMENT_STATUS.REFUNDED || p.paymentType === 'REFUND') {
      refundedCents += cents;
      revenueByTypeCents.REFUND += cents;
      continue;
    }
    if (p.paymentStatus === PAYMENT_STATUS.COMPLETED) {
      grossCompletedCents += cents;
      if (p.roomBookingId) roomRevenueCents += cents;
      if (p.hallReservationId) hallRevenueCents += cents;
      if (revenueByMethodCents[p.paymentMethod] !== undefined) {
        revenueByMethodCents[p.paymentMethod] += cents;
      }
      if (revenueByTypeCents[p.paymentType] !== undefined) {
        revenueByTypeCents[p.paymentType] += cents;
      }
    }
  }

  const computeOutstandingCents = (items) => {
    let totalOutstanding = 0;
    for (const item of items) {
      const due = toCents(item.totalPrice);
      let paid = 0;
      for (const p of item.payments) {
        paid += p.paymentType === 'REFUND' ? -toCents(p.amount) : toCents(p.amount);
      }
      if (due > paid) {
        totalOutstanding += due - paid;
      }
    }
    return totalOutstanding;
  };

  const roomOutstandingCents = computeOutstandingCents(activeRoomBalances);
  const hallOutstandingCents = computeOutstandingCents(activeHallBalances);

  // 4. Hall Reservation Report
  const reservationsByStatus = {};
  for (const status of Object.values(HALL_RESERVATION_STATUS)) {
    reservationsByStatus[status] = { count: 0, totalCents: 0 };
  }
  const reservationsByHallType = { WEDDING: 0, CONFERENCE: 0, BANQUET: 0, MULTI_PURPOSE: 0 };
  let totalReservationCents = 0;

  for (const r of reservationRows) {
    const cents = toCents(r.totalPrice);
    reservationsByStatus[r.status].count += 1;
    reservationsByStatus[r.status].totalCents += cents;
    totalReservationCents += cents;
    if (r.hall?.type && reservationsByHallType[r.hall.type] !== undefined) {
      reservationsByHallType[r.hall.type] += 1;
    }
  }

  const formattedReservationsByStatus = Object.entries(reservationsByStatus).map(([status, stats]) => ({
    status,
    count: stats.count,
    totalValue: fromCents(stats.totalCents),
  }));

  // 5. Customer Report
  let repeatCustomers = 0;
  const customerSummaries = customersWithHistory.map((c) => {
    const roomCount = c.roomBookings.length;
    const hallCount = c.hallReservations.length;
    const totalActivity = roomCount + hallCount;
    if (totalActivity >= 2) repeatCustomers += 1;

    let totalValueCents = 0;
    for (const rb of c.roomBookings) {
      if ([BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.CHECKED_IN, BOOKING_STATUS.CHECKED_OUT].includes(rb.status)) {
        totalValueCents += toCents(rb.totalPrice);
      }
    }
    for (const hr of c.hallReservations) {
      if ([HALL_RESERVATION_STATUS.CONFIRMED, HALL_RESERVATION_STATUS.COMPLETED].includes(hr.status)) {
        totalValueCents += toCents(hr.totalPrice);
      }
    }

    return {
      id: c.id,
      name: `${c.firstName} ${c.lastName}`.trim(),
      email: c.user?.email || '',
      country: c.country || 'N/A',
      roomBookingsCount: roomCount,
      hallReservationsCount: hallCount,
      totalBookingsAndReservations: totalActivity,
      confirmedValueCents: totalValueCents,
      confirmedValue: fromCents(totalValueCents),
    };
  });

  const topCustomers = customerSummaries
    .filter((c) => c.totalBookingsAndReservations > 0)
    .sort((a, b) => b.confirmedValueCents - a.confirmedValueCents || b.totalBookingsAndReservations - a.totalBookingsAndReservations)
    .slice(0, 5)
    .map(({ confirmedValueCents, ...rest }) => rest);

  return {
    period: {
      from: from ? from.toISOString().slice(0, 10) : null,
      to: to ? to.toISOString().slice(0, 10) : null,
      isAllTime: !from && !to,
    },
    bookings: {
      totalCount: bookingRows.length,
      totalValue: fromCents(totalBookingCents),
      averageValue: bookingRows.length > 0 ? fromCents(Math.round(totalBookingCents / bookingRows.length)) : '0.00',
      byStatus: formattedBookingsByStatus,
    },
    occupancy: {
      windowFrom: occStart.toISOString().slice(0, 10),
      windowTo: occEndInclusive.toISOString().slice(0, 10),
      days: occDays,
      activeRooms,
      availableRoomNights,
      occupiedRoomNights,
      occupancyRatePercent,
      roomsByStatus,
    },
    revenue: {
      grossCompletedPayments: fromCents(grossCompletedCents),
      totalRefunds: fromCents(refundedCents),
      netRevenue: fromCents(grossCompletedCents - refundedCents),
      pendingPayments: fromCents(pendingPaymentCents),
      roomBookingRevenue: fromCents(roomRevenueCents),
      hallReservationRevenue: fromCents(hallRevenueCents),
      outstandingRoomBalance: fromCents(roomOutstandingCents),
      outstandingHallBalance: fromCents(hallOutstandingCents),
      totalOutstandingBalance: fromCents(roomOutstandingCents + hallOutstandingCents),
      byMethod: Object.entries(revenueByMethodCents).map(([method, cents]) => ({
        method,
        total: fromCents(cents),
      })),
      byType: Object.entries(revenueByTypeCents).map(([type, cents]) => ({
        type,
        total: fromCents(cents),
      })),
    },
    reservations: {
      totalCount: reservationRows.length,
      totalValue: fromCents(totalReservationCents),
      byStatus: formattedReservationsByStatus,
      byHallType: Object.entries(reservationsByHallType).map(([hallType, count]) => ({
        hallType,
        count,
      })),
    },
    customers: {
      totalCustomers,
      newCustomersInPeriod,
      marketingOptInCount,
      repeatCustomersCount: repeatCustomers,
      topCustomers,
    },
  };
}

module.exports = {
  getDashboardOverview,
  getReportsSummary,
};
