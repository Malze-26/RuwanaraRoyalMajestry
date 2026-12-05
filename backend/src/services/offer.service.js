const prisma = require('../config/db');
const { AppError } = require('../utils/apiResponse');
const { computeOfferStatus, liveOfferWhere } = require('../validators/offer.validator');
const { calculateDiscount, appliesTo } = require('../validators/promo.validator');

const withStatus = (o) => ({ ...o, status: computeOfferStatus(o) });

/** Public: only active offers inside their date range. */
function listLiveOffers({ applicableTo } = {}) {
  const where = { ...liveOfferWhere() };
  if (applicableTo) where.applicableTo = { in: ['ALL', applicableTo] };
  return prisma.offer.findMany({
    where,
    orderBy: { validTo: 'asc' },
    select: { id: true, title: true, description: true, bannerImageUrl: true, discountType: true, discountValue: true, promoCode: true, applicableTo: true, validFrom: true, validTo: true },
  });
}

async function getLiveOffer(id) {
  const offer = await prisma.offer.findFirst({ where: { id, ...liveOfferWhere() } });
  if (!offer) throw new AppError('Offer not found.', 404);
  return offer;
}

async function listAllOffers() {
  const offers = await prisma.offer.findMany({ orderBy: { createdAt: 'desc' } });
  return offers.map(withStatus);
}

async function createOffer(data, userId) {
  return withStatus(await prisma.offer.create({ data: { ...data, createdById: userId } }));
}

async function updateOffer(id, data) {
  const existing = await prisma.offer.findUnique({ where: { id } });
  if (!existing) throw new AppError('Offer not found.', 404);
  const from = data.validFrom ?? existing.validFrom;
  const to = data.validTo ?? existing.validTo;
  if (new Date(to) <= new Date(from)) throw new AppError('Validation failed', 400, ['validTo must be after validFrom']);
  return withStatus(await prisma.offer.update({ where: { id }, data }));
}

async function setOfferActive(id, isActive) {
  const existing = await prisma.offer.findUnique({ where: { id } });
  if (!existing) throw new AppError('Offer not found.', 404);
  if (isActive && new Date(existing.validTo) < new Date()) {
    throw new AppError('This offer has expired. Extend validTo before activating it.', 400);
  }
  return withStatus(await prisma.offer.update({ where: { id }, data: { isActive } }));
}

async function deleteOffer(id) {
  await prisma.offer.delete({ where: { id } }); // P2025 -> 404 via error middleware
}

/**
 * Validate a promo code for a service and price it.
 * Also importable by Members 4 / 5 so booking prices are recalculated on the backend:
 *   const { validatePromoCode } = require('./offer.service');
 *   const { discountAmount, finalAmount } = await validatePromoCode({ code, service: 'ROOMS', amount });
 */
async function validatePromoCode({ code, service, amount }) {
  const offer = await prisma.offer.findFirst({ where: { promoCode: code, ...liveOfferWhere() } });
  if (!offer || !appliesTo(offer, service)) {
    throw new AppError('This promo code is invalid, expired or not applicable to this service.', 404);
  }
  return {
    valid: true,
    offer: { id: offer.id, title: offer.title, promoCode: offer.promoCode, discountType: offer.discountType, discountValue: offer.discountValue, applicableTo: offer.applicableTo },
    ...calculateDiscount(offer, amount),
  };
}

module.exports = { validatePromoCode, listLiveOffers, getLiveOffer, listAllOffers, createOffer, updateOffer, setOfferActive, deleteOffer };
