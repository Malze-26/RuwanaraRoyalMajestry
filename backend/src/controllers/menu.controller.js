const menuService = require('../services/menu.service');
const { sendSuccess, AppError } = require('../utils/apiResponse');

function parseId(value, label = 'id') {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(`Invalid ${label}`, 400);
  }
  return id;
}

const wrap = (fn) => async (req, res, next) => {
  try {
    return await fn(req, res);
  } catch (error) {
    return next(error);
  }
};

// ---------- Menu ----------
exports.getPublicMenu = wrap(async (req, res) => {
  const data = await menuService.getMenuByRestaurant(parseId(req.params.restaurantId, 'restaurant id'));
  return sendSuccess(res, { message: 'Menu fetched successfully', data });
});

exports.getStaffMenu = wrap(async (req, res) => {
  const data = await menuService.getMenuByRestaurant(
    parseId(req.params.restaurantId, 'restaurant id'),
    { includeInactive: true },
  );
  return sendSuccess(res, { message: 'Menu fetched successfully', data });
});

// ---------- Categories ----------
exports.getCategory = wrap(async (req, res) => {
  const data = await menuService.getCategory(parseId(req.params.id, 'category id'));
  return sendSuccess(res, { message: 'Menu category fetched successfully', data });
});

exports.createCategory = wrap(async (req, res) => {
  const data = await menuService.createCategory(req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Menu category created successfully', data });
});

exports.updateCategory = wrap(async (req, res) => {
  const data = await menuService.updateCategory(parseId(req.params.id, 'category id'), req.body);
  return sendSuccess(res, { message: 'Menu category updated successfully', data });
});

exports.deleteCategory = wrap(async (req, res) => {
  await menuService.removeCategory(parseId(req.params.id, 'category id'));
  return sendSuccess(res, { message: 'Menu category deleted successfully' });
});

// ---------- Items ----------
exports.getItem = wrap(async (req, res) => {
  const data = await menuService.getItem(parseId(req.params.id, 'item id'));
  return sendSuccess(res, { message: 'Menu item fetched successfully', data });
});

exports.createItem = wrap(async (req, res) => {
  const data = await menuService.createItem(req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Menu item created successfully', data });
});

exports.updateItem = wrap(async (req, res) => {
  const data = await menuService.updateItem(parseId(req.params.id, 'item id'), req.body);
  return sendSuccess(res, { message: 'Menu item updated successfully', data });
});

exports.deleteItem = wrap(async (req, res) => {
  await menuService.removeItem(parseId(req.params.id, 'item id'));
  return sendSuccess(res, { message: 'Menu item deleted successfully' });
});
