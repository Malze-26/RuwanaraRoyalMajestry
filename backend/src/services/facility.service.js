const prisma = require('../config/db');
const { AppError } = require('../utils/apiResponse');

const ALLOWED_FIELDS = ['name', 'category', 'description', 'openingHours', 'location', 'imageUrl', 'isActive'];

// Gallery photos (FacilityImages rows), first photo is the primary one
const withImages = {
  images: {
    select: { id: true, imageUrl: true, altText: true, isPrimary: true, displayOrder: true },
    orderBy: [{ isPrimary: 'desc' }, { displayOrder: 'asc' }, { id: 'asc' }],
  },
};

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

function cleanImageList(images) {
  if (!Array.isArray(images)) return undefined;
  return [...new Set(images.map((url) => String(url).trim()).filter(Boolean))];
}

function imageRows(images, name) {
  return images.map((imageUrl, index) => ({
    imageUrl,
    altText: name ? `${name} photo ${index + 1}` : null,
    isPrimary: index === 0,
    displayOrder: index,
  }));
}

async function list({ category, includeInactive = false } = {}) {
  return prisma.facility.findMany({
    where: {
      ...(includeInactive ? {} : { isActive: true }),
      ...(category ? { category } : {}),
    },
    include: withImages,
    orderBy: { name: 'asc' },
  });
}

async function getById(id, { includeInactive = false } = {}) {
  const facility = await prisma.facility.findUnique({ where: { id }, include: withImages });
  if (!facility || (!includeInactive && !facility.isActive)) {
    throw new AppError('Facility not found', 404);
  }
  return facility;
}

// Prisma errors (P2002 duplicate name, P2025 not found) are handled by errorHandler
async function create(body) {
  const data = pickFields(body);
  const images = cleanImageList(body.images) || [];
  if (images.length > 0 && !data.imageUrl) data.imageUrl = images[0];

  return prisma.facility.create({
    data: {
      ...data,
      ...(images.length > 0 ? { images: { create: imageRows(images, data.name) } } : {}),
    },
    include: withImages,
  });
}

async function update(id, body) {
  const data = pickFields(body);
  const images = cleanImageList(body.images);

  if (images === undefined) {
    return prisma.facility.update({ where: { id }, data, include: withImages });
  }

  // Replace the photo gallery with the list sent by the admin
  if (body.imageUrl === undefined) data.imageUrl = images[0] || null;
  return prisma.$transaction(async (tx) => {
    const existing = await tx.facility.findUnique({ where: { id }, select: { name: true } });
    if (!existing) throw new AppError('Facility not found', 404);
    await tx.facilityImages.deleteMany({ where: { facilityId: id } });
    return tx.facility.update({
      where: { id },
      data: {
        ...data,
        images: { create: imageRows(images, data.name || existing.name) },
      },
      include: withImages,
    });
  });
}

async function remove(id) {
  return prisma.facility.delete({ where: { id } });
}

module.exports = { list, getById, create, update, remove };
