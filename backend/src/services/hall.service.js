const { Prisma } = require('@prisma/client');
const prisma = require('../config/db');
const { AppError } = require('../utils/apiResponse');
const { hasTimeWindowOverlap } = require('../utils/dateOverlap');
const { ACTIVE_HALL_BLOCKING_STATUSES, HALL_EVENT_SLOTS } = require('../constants');
const { blockingWhere } = require('../utils/bookingHold');
const { toTimeDate, todayInColombo } = require('../validators/hallVisit.validator');

const DAY_MS = 24 * 60 * 60 * 1000;

function calculateHallEstimateDecimal({
  basePrice,
  packagePrice = null,
  services = [],
  discountAmount = 0,
}) {
  const baseOrPkg = new Prisma.Decimal(packagePrice !== null ? packagePrice : basePrice);
  const servicesTotal = services.reduce(
    (sum, svc) => sum.plus(new Prisma.Decimal(svc.price)),
    new Prisma.Decimal(0)
  );
  const discount = new Prisma.Decimal(discountAmount || 0);
  const subtotal = baseOrPkg.plus(servicesTotal);
  const net = subtotal.minus(discount);
  if (net.isNegative()) {
    throw new AppError('Discount cannot exceed the total reservation price.', 400);
  }

  return {
    baseOrPackagePrice: baseOrPkg.toFixed(2),
    servicesTotal: servicesTotal.toFixed(2),
    discountAmount: discount.toFixed(2),
    estimatedTotal: net.toFixed(2),
  };
}

async function listHalls(filters = {}, isStaff = false) {
  const where = {};

  if (!filters.includeInactive || !isStaff) {
    where.isActive = true;
  }
  if (filters.type) {
    where.type =
      filters.type === 'MULTI_PURPOSE' ? 'MULTI_PURPOSE' : { in: [filters.type, 'MULTI_PURPOSE'] };
  }
  if (filters.minCapacity) {
    where.capacity = { gte: filters.minCapacity };
  }
  if (filters.search) {
    where.OR = [
      { name: { contains: filters.search, mode: 'insensitive' } },
      { description: { contains: filters.search, mode: 'insensitive' } },
    ];
  }

  const [halls, services] = await Promise.all([
    prisma.hall.findMany({
      where,
      orderBy: [{ capacity: 'desc' }, { id: 'asc' }],
      include: {
        packages: {
          where: isStaff && filters.includeInactive ? {} : { isActive: true },
          orderBy: { price: 'asc' },
        },
        _count: {
          select: { reservations: true },
        },
      },
    }),
    prisma.hallService.findMany({
      where: isStaff && filters.includeInactive ? {} : { isActive: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  return { halls, services };
}

async function getHallById(hallId, includeInactive = false) {
  const hall = await prisma.hall.findUnique({
    where: { id: hallId },
    include: {
      packages: {
        where: includeInactive ? {} : { isActive: true },
        orderBy: { price: 'asc' },
      },
    },
  });

  if (!hall || (!hall.isActive && !includeInactive)) {
    throw new AppError('Hall not found.', 404);
  }

  const services = await prisma.hallService.findMany({
    where: includeInactive ? {} : { isActive: true },
    orderBy: { name: 'asc' },
  });

  return { hall, services };
}

async function checkHallAvailability(hallId, { eventDate, startTime, endTime, packageId, serviceIds }) {
  const hall = await prisma.hall.findUnique({
    where: { id: hallId },
    include: {
      packages: { where: { isActive: true } },
    },
  });

  if (!hall || !hall.isActive) {
    throw new AppError('Hall not found or currently unavailable.', 404);
  }

  let selectedPackage = null;
  if (packageId) {
    selectedPackage = hall.packages.find((pkg) => pkg.id === packageId);
    if (!selectedPackage) {
      throw new AppError('Selected package is not active for this hall.', 400);
    }
  }

  let selectedServices = [];
  if (serviceIds && serviceIds.length > 0) {
    selectedServices = await prisma.hallService.findMany({
      where: { id: { in: serviceIds }, isActive: true },
    });
    if (selectedServices.length !== serviceIds.length) {
      throw new AppError('One or more selected hall services are unavailable.', 400);
    }
  }

  const confirmedOnDate = await prisma.hallReservation.findMany({
    where: {
      hallId,
      eventDate,
      ...blockingWhere(ACTIVE_HALL_BLOCKING_STATUSES),
    },
    select: {
      id: true,
      reservationReference: true,
      eventType: true,
      startTime: true,
      endTime: true,
      status: true,
    },
    orderBy: { startTime: 'asc' },
  });

  // Public endpoint: only say when the hall is busy, never whose booking it is.
  const conflictingSlots = confirmedOnDate
    .filter((existing) => hasTimeWindowOverlap(startTime, endTime, existing.startTime, existing.endTime))
    .map(({ startTime: busyStart, endTime: busyEnd }, index) => ({
      id: index + 1,
      startTime: busyStart,
      endTime: busyEnd,
    }));

  const pricing = calculateHallEstimateDecimal({
    basePrice: hall.basePrice,
    packagePrice: selectedPackage ? selectedPackage.price : null,
    services: selectedServices,
  });

  return {
    hallId: hall.id,
    hallName: hall.name,
    capacity: hall.capacity,
    eventDate: eventDate.toISOString().slice(0, 10),
    available: conflictingSlots.length === 0,
    conflictingSlots,
    pricing,
  };
}

/**
 * Public slot calendar: for each day, whether the Day and Night sessions are free,
 * booked, or held while another guest pays. Never says who booked.
 */
async function getHallSlotCalendar(hallId, { from, days }) {
  const hall = await prisma.hall.findUnique({ where: { id: hallId }, select: { id: true, name: true, isActive: true } });
  if (!hall || !hall.isActive) {
    throw new AppError('Hall not found or currently unavailable.', 404);
  }

  const to = new Date(from.getTime() + days * DAY_MS);
  const rows = await prisma.hallReservation.findMany({
    where: {
      hallId,
      eventDate: { gte: from, lt: to },
      ...blockingWhere(ACTIVE_HALL_BLOCKING_STATUSES),
    },
    select: { eventDate: true, startTime: true, endTime: true, status: true },
  });

  const firstBookable = todayInColombo().getTime() + DAY_MS;
  const dates = [];
  for (let i = 0; i < days; i += 1) {
    const day = new Date(from.getTime() + i * DAY_MS);
    const onDay = rows.filter((r) => r.eventDate.getTime() === day.getTime());
    const slots = HALL_EVENT_SLOTS.map((slot) => {
      const clashes = onDay.filter((r) =>
        hasTimeWindowOverlap(toTimeDate(slot.startTime), toTimeDate(slot.endTime), r.startTime, r.endTime)
      );
      let status = 'AVAILABLE';
      if (day.getTime() < firstBookable) status = 'PAST';
      else if (clashes.some((r) => r.status !== 'PENDING')) status = 'BOOKED';
      else if (clashes.length > 0) status = 'ON_HOLD';
      return { id: slot.id, status };
    });
    dates.push({ date: day.toISOString().slice(0, 10), slots });
  }

  return {
    hallId: hall.id,
    hallName: hall.name,
    from: from.toISOString().slice(0, 10),
    days,
    slotDefinitions: HALL_EVENT_SLOTS,
    dates,
  };
}

async function createHall(data) {
  return prisma.hall.create({
    data,
    include: { packages: true },
  });
}

async function updateHall(hallId, data) {
  const existing = await prisma.hall.findUnique({ where: { id: hallId } });
  if (!existing) {
    throw new AppError('Hall not found.', 404);
  }

  return prisma.hall.update({
    where: { id: hallId },
    data,
    include: { packages: true },
  });
}

async function removeHall(hallId) {
  const existing = await prisma.hall.findUnique({
    where: { id: hallId },
    include: { _count: { select: { reservations: true } } },
  });
  if (!existing) {
    throw new AppError('Hall not found.', 404);
  }

  if (existing._count.reservations > 0) {
    const deactivated = await prisma.hall.update({
      where: { id: hallId },
      data: { isActive: false },
    });
    return { deactivated: true, hall: deactivated };
  }

  await prisma.hall.delete({ where: { id: hallId } });
  return { deactivated: false, id: hallId };
}

async function createHallPackage(hallId, data) {
  const hall = await prisma.hall.findUnique({ where: { id: hallId } });
  if (!hall) {
    throw new AppError('Hall not found.', 404);
  }

  return prisma.hallPackage.create({
    data: { ...data, hallId },
  });
}

async function updateHallPackage(hallId, packageId, data) {
  const pkg = await prisma.hallPackage.findFirst({
    where: { id: packageId, hallId },
  });
  if (!pkg) {
    throw new AppError('Hall package not found for this hall.', 404);
  }

  return prisma.hallPackage.update({
    where: { id: packageId },
    data,
  });
}

async function removeHallPackage(hallId, packageId) {
  const pkg = await prisma.hallPackage.findFirst({
    where: { id: packageId, hallId },
    include: { _count: { select: { reservations: true } } },
  });
  if (!pkg) {
    throw new AppError('Hall package not found for this hall.', 404);
  }

  if (pkg._count.reservations > 0) {
    return prisma.hallPackage.update({
      where: { id: packageId },
      data: { isActive: false },
    });
  }

  return prisma.hallPackage.delete({ where: { id: packageId } });
}

async function listHallServices(includeInactive = false) {
  return prisma.hallService.findMany({
    where: includeInactive ? {} : { isActive: true },
    orderBy: { name: 'asc' },
  });
}

async function createHallService(data) {
  return prisma.hallService.create({ data });
}

async function updateHallService(serviceId, data) {
  const existing = await prisma.hallService.findUnique({ where: { id: serviceId } });
  if (!existing) {
    throw new AppError('Hall service not found.', 404);
  }

  return prisma.hallService.update({
    where: { id: serviceId },
    data,
  });
}

async function removeHallService(serviceId) {
  const existing = await prisma.hallService.findUnique({
    where: { id: serviceId },
    include: { _count: { select: { reservations: true } } },
  });
  if (!existing) {
    throw new AppError('Hall service not found.', 404);
  }

  if (existing._count.reservations > 0) {
    return prisma.hallService.update({
      where: { id: serviceId },
      data: { isActive: false },
    });
  }

  return prisma.hallService.delete({ where: { id: serviceId } });
}

module.exports = {
  calculateHallEstimateDecimal,
  listHalls,
  getHallById,
  checkHallAvailability,
  getHallSlotCalendar,
  createHall,
  updateHall,
  removeHall,
  createHallPackage,
  updateHallPackage,
  removeHallPackage,
  listHallServices,
  createHallService,
  updateHallService,
  removeHallService,
};
