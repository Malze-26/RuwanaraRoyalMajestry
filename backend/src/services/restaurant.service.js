const prisma = require('../config/db');
const { AppError } = require('../utils/apiResponse');

const ALLOWED_FIELDS = ['name', 'type', 'description', 'openingHours', 'location', 'imageUrl', 'isActive'];

function pickFields(body) {
  const data = {};
  ALLOWED_FIELDS.forEach((key) => {
    if (body[key] !== undefined) {
      data[key] = typeof body[key] === 'string' ? body[key].trim() : body[key];
    }
  });
  return data;
}

async function list({ type, includeInactive = false } = {}) {
  return prisma.restaurant.findMany({
    where: {
      ...(includeInactive ? {} : { isActive: true }),
      ...(type ? { type } : {}),
    },
    orderBy: { name: 'asc' },
  });
}

async function getById(id, { includeInactive = false } = {}) {
  const restaurant = await prisma.restaurant.findUnique({ where: { id } });
  if (!restaurant || (!includeInactive && !restaurant.isActive)) {
    throw new AppError('Restaurant not found', 404);
  }
  return restaurant;
}

// Prisma errors (P2002 duplicate name, P2025 not found) are handled by errorHandler
async function create(body) {
  return prisma.restaurant.create({ data: pickFields(body) });
}

async function update(id, body) {
  return prisma.restaurant.update({ where: { id }, data: pickFields(body) });
}

async function remove(id) {
  return prisma.restaurant.delete({ where: { id } });
}

module.exports = { list, getById, create, update, remove };
