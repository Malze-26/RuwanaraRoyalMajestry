const prisma = require('../config/db');
const { AppError } = require('../utils/apiResponse');

const CUSTOMER_PROFILE_SELECT = {
  id: true,
  userId: true,
  firstName: true,
  lastName: true,
  phone: true,
  country: true,
  address: true,
  passportOrNic: true,
  marketingOptIn: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: {
      id: true,
      email: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true,
      role: {
        select: { id: true, name: true },
      },
    },
  },
};

async function requireCustomerByUserId(userId) {
  const customer = await prisma.customer.findUnique({
    where: { userId },
    select: CUSTOMER_PROFILE_SELECT,
  });
  if (!customer) {
    throw new AppError('Customer profile not found.', 404);
  }
  return customer;
}

/**
 * Shared ownership check for feedback/complaints optionally linked to a booking or reservation.
 */
async function assertBookingOwnership(customerId, { roomBookingId, hallReservationId }) {
  if (roomBookingId) {
    const booking = await prisma.roomBooking.findFirst({
      where: { id: roomBookingId, customerId },
      select: { id: true },
    });
    if (!booking) {
      throw new AppError('Referenced room booking was not found for your account.', 404);
    }
  }
  if (hallReservationId) {
    const reservation = await prisma.hallReservation.findFirst({
      where: { id: hallReservationId, customerId },
      select: { id: true },
    });
    if (!reservation) {
      throw new AppError('Referenced hall reservation was not found for your account.', 404);
    }
  }
}

async function getMyProfile(userId) {
  return requireCustomerByUserId(userId);
}

async function updateMyProfile(userId, payload) {
  const existing = await prisma.customer.findUnique({
    where: { userId },
    select: { id: true },
  });
  if (!existing) {
    throw new AppError('Customer profile not found.', 404);
  }

  return prisma.customer.update({
    where: { userId },
    data: payload,
    select: CUSTOMER_PROFILE_SELECT,
  });
}

async function getMyDashboard(userId) {
  const customer = await requireCustomerByUserId(userId);

  const [
    roomBookings,
    hallReservations,
    recentPayments,
    completedPaymentsAgg,
    unreadNotifications,
    enquiriesCount,
    feedbackCount,
    openComplaintsCount,
  ] = await Promise.all([
    prisma.roomBooking.findMany({
      where: { customerId: customer.id },
      include: {
        room: { select: { id: true, roomNumber: true, title: true, category: true, pricePerNight: true } },
        assignment: { select: { id: true, checkedInAt: true, checkedOutAt: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.hallReservation.findMany({
      where: { customerId: customer.id },
      include: {
        hall: { select: { id: true, name: true, type: true } },
        package: { select: { id: true, name: true, price: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.payment.findMany({
      where: { customerId: customer.id },
      orderBy: { paidAt: 'desc' },
      take: 10,
      select: {
        id: true,
        amount: true,
        paymentType: true,
        paymentMethod: true,
        paymentStatus: true,
        referenceNo: true,
        paidAt: true,
        roomBooking: { select: { id: true, bookingReference: true } },
        hallReservation: { select: { id: true, reservationReference: true } },
      },
    }),
    prisma.payment.aggregate({
      where: { customerId: customer.id, paymentStatus: 'COMPLETED' },
      _sum: { amount: true },
    }),
    prisma.notification.count({
      where: { userId, isRead: false },
    }),
    prisma.enquiry.count({ where: { customerId: customer.id } }),
    prisma.feedback.count({ where: { customerId: customer.id } }),
    prisma.complaint.count({
      where: { customerId: customer.id, status: { in: ['OPEN', 'IN_REVIEW'] } },
    }),
  ]);

  const summary = {
    totalRoomBookings: roomBookings.length,
    pendingRoomBookings: roomBookings.filter((b) => b.status === 'PENDING').length,
    confirmedRoomBookings: roomBookings.filter((b) => ['CONFIRMED', 'CHECKED_IN'].includes(b.status)).length,
    totalHallReservations: hallReservations.length,
    pendingHallReservations: hallReservations.filter((r) => r.status === 'PENDING').length,
    confirmedHallReservations: hallReservations.filter((r) => r.status === 'CONFIRMED').length,
    totalPaidAmount: Number(completedPaymentsAgg._sum?.amount || 0),
    unreadNotifications,
    enquiriesCount,
    feedbackCount,
    openComplaintsCount,
  };

  return {
    customer,
    summary,
    roomBookings,
    hallReservations,
    recentPayments,
  };
}

async function listCustomers({ search, marketingOptIn } = {}) {
  const where = {};
  if (marketingOptIn !== undefined) {
    where.marketingOptIn = marketingOptIn;
  }
  if (search) {
    where.OR = [
      { firstName: { contains: search, mode: 'insensitive' } },
      { lastName: { contains: search, mode: 'insensitive' } },
      { phone: { contains: search, mode: 'insensitive' } },
      { country: { contains: search, mode: 'insensitive' } },
      { user: { email: { contains: search, mode: 'insensitive' } } },
    ];
  }

  return prisma.customer.findMany({
    where,
    select: {
      ...CUSTOMER_PROFILE_SELECT,
      _count: {
        select: {
          roomBookings: true,
          hallReservations: true,
          enquiries: true,
          feedbacks: true,
          complaints: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

async function getCustomerById(id) {
  const customer = await prisma.customer.findUnique({
    where: { id },
    select: {
      ...CUSTOMER_PROFILE_SELECT,
      _count: {
        select: {
          roomBookings: true,
          hallReservations: true,
          enquiries: true,
          feedbacks: true,
          complaints: true,
        },
      },
      enquiries: {
        orderBy: { createdAt: 'desc' },
        take: 5,
      },
      feedbacks: {
        orderBy: { createdAt: 'desc' },
        take: 5,
      },
      complaints: {
        orderBy: { createdAt: 'desc' },
        take: 5,
      },
    },
  });

  if (!customer) {
    throw new AppError('Customer not found.', 404);
  }
  return customer;
}

module.exports = {
  requireCustomerByUserId,
  assertBookingOwnership,
  getMyProfile,
  updateMyProfile,
  getMyDashboard,
  listCustomers,
  getCustomerById,
};
