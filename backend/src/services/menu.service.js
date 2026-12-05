const prisma = require('../config/db');
const { AppError } = require('../utils/apiResponse');

const CATEGORY_FIELDS = ['restaurantId', 'name', 'description', 'sortOrder', 'isActive'];
const ITEM_FIELDS = ['categoryId', 'name', 'description', 'price', 'dietaryTags', 'imageUrl', 'isAvailable'];

function pick(body, allowed) {
  const data = {};
  allowed.forEach((key) => {
    if (body[key] !== undefined) {
      data[key] = typeof body[key] === 'string' ? body[key].trim() : body[key];
    }
  });
  return data;
}

// ---------- Full menu of a restaurant ----------
async function getMenuByRestaurant(restaurantId, { includeInactive = false } = {}) {
  const restaurant = await prisma.restaurant.findUnique({
    where: { id: restaurantId },
    select: { id: true, name: true, type: true, description: true, openingHours: true, location: true, imageUrl: true, isActive: true },
  });
  if (!restaurant || (!includeInactive && !restaurant.isActive)) {
    throw new AppError('Restaurant not found', 404);
  }

  const categories = await prisma.menuCategory.findMany({
    where: {
      restaurantId,
      ...(includeInactive ? {} : { isActive: true }),
    },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: {
      items: {
        where: includeInactive ? {} : { isAvailable: true },
        orderBy: { name: 'asc' },
      },
    },
  });

  return { restaurant, categories };
}

// ---------- Categories ----------
async function getCategory(id) {
  const category = await prisma.menuCategory.findUnique({
    where: { id },
    include: { items: { where: { isAvailable: true }, orderBy: { name: 'asc' } } },
  });
  if (!category || !category.isActive) {
    throw new AppError('Menu category not found', 404);
  }
  return category;
}

async function createCategory(body) {
  return prisma.menuCategory.create({ data: pick(body, CATEGORY_FIELDS) });
}

async function updateCategory(id, body) {
  return prisma.menuCategory.update({ where: { id }, data: pick(body, CATEGORY_FIELDS) });
}

async function removeCategory(id) {
  return prisma.menuCategory.delete({ where: { id } });
}

// ---------- Items ----------
async function getItem(id) {
  const item = await prisma.menuItem.findUnique({ where: { id } });
  if (!item || !item.isAvailable) {
    throw new AppError('Menu item not found', 404);
  }
  return item;
}

async function createItem(body) {
  return prisma.menuItem.create({ data: pick(body, ITEM_FIELDS) });
}

async function updateItem(id, body) {
  return prisma.menuItem.update({ where: { id }, data: pick(body, ITEM_FIELDS) });
}

async function removeItem(id) {
  return prisma.menuItem.delete({ where: { id } });
}

module.exports = {
  getMenuByRestaurant,
  getCategory,
  createCategory,
  updateCategory,
  removeCategory,
  getItem,
  createItem,
  updateItem,
  removeItem,
};
