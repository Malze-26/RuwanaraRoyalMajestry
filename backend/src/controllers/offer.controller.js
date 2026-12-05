const svc = require('../services/offer.service');
const { validateOfferPayload, TARGETS } = require('../validators/offer.validator');
const { validatePromoQuery } = require('../validators/promo.validator');
const { sendSuccess, AppError } = require('../utils/apiResponse');

const toId = (v) => {
  const n = Number.parseInt(v, 10);
  if (!Number.isFinite(n)) throw new AppError('Invalid id.', 400);
  return n;
};

// ---- public ----
exports.listPublic = async (req, res, next) => {
  try {
    const applicableTo = TARGETS.includes(req.query.applicableTo) ? req.query.applicableTo : undefined;
    return sendSuccess(res, { data: await svc.listLiveOffers({ applicableTo }) });
  } catch (e) { return next(e); }
};

exports.getPublic = async (req, res, next) => {
  try { return sendSuccess(res, { data: await svc.getLiveOffer(toId(req.params.id)) }); } catch (e) { return next(e); }
};

// ---- staff / admin ----
exports.listManage = async (req, res, next) => {
  try { return sendSuccess(res, { data: await svc.listAllOffers() }); } catch (e) { return next(e); }
};

exports.create = async (req, res, next) => {
  try {
    const data = validateOfferPayload(req.body);
    return sendSuccess(res, { statusCode: 201, message: 'Offer created', data: await svc.createOffer(data, req.user.id) });
  } catch (e) { return next(e); }
};

exports.update = async (req, res, next) => {
  try {
    const data = validateOfferPayload(req.body, { partial: true });
    return sendSuccess(res, { message: 'Offer updated', data: await svc.updateOffer(toId(req.params.id), data) });
  } catch (e) { return next(e); }
};

exports.setStatus = async (req, res, next) => {
  try {
    if (typeof req.body.isActive !== 'boolean') throw new AppError('isActive must be true or false', 400);
    return sendSuccess(res, { message: req.body.isActive ? 'Offer activated' : 'Offer deactivated', data: await svc.setOfferActive(toId(req.params.id), req.body.isActive) });
  } catch (e) { return next(e); }
};

exports.remove = async (req, res, next) => {
  try { await svc.deleteOffer(toId(req.params.id)); return sendSuccess(res, { message: 'Offer deleted' }); } catch (e) { return next(e); }
};

// ---- customer (logged in): price a promo code ----
exports.validateCode = async (req, res, next) => {
  try { return sendSuccess(res, { data: await svc.validatePromoCode(validatePromoQuery(req.query)) }); } catch (e) { return next(e); }
};
