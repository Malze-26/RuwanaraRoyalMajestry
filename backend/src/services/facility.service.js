const prisma = require('../config/db');
const { AppError } = require('../utils/apiResponse');

const ALLOWED_FIELDS = ['name', 'category', 'description', 'openingHours', 'location', 'imageUrl', 'isActive'];

// Only pass known fields to Prisma
function pickFields(body) {
  const data = {};
  ALLOWED_FIELDS.forEach((key) => {
    if (body[key] !== undefined) {
      data[key] = typeof body[key] === 'string' ? body[key].trim() : body[key];
    }
  });
  return data;
}

async function list({ category, includeInactive = false } = {}) {
  return prisma.facility.findMany({
    where: {
      ...(includeInactive ? {} : { isActive: true }),
      ...(category ? { category } : {}),
    },
    orderBy: { name: 'asc' },
  });
}

async function getById(id, { includeInactive = false } = {}) {
  const facility = await prisma.facility.findUnique({ where: { id } });
  if (!facility || (!includeInactive && !facility.isActive)) {
    throw new AppError('Facility not found', 404);
  }
  return facility;
}

// Prisma errors (P2002 duplicate name, P2025 not found) are handled by errorHandler
async function create(body) {
  return prisma.facility.create({ data: pickFields(body) });
}

async function update(id, body) {
  return prisma.facility.update({ where: { id }, data: pickFields(body) });
}

async function remove(id) {
  return prisma.facility.delete({ where: { id } });
}

module.exports = { list, getById, create, update, remove };
