const { AppError } = require('../utils/apiResponse');

const DISCOUNT_TYPES = ['PERCENTAGE', 'FIXED_AMOUNT'];
const TARGETS = ['ALL', 'ROOMS', 'HALLS', 'DINING'];

/** LIVE | SCHEDULED | INACTIVE | EXPIRED (what staff see in the dashboard) */
function computeOfferStatus(offer, now = new Date()) {
  if (new Date(offer.validTo) < now) return 'EXPIRED';
  if (!offer.isActive) return 'INACTIVE';
  if (new Date(offer.validFrom) > now) return 'SCHEDULED';
  return 'LIVE';
}

/** Prisma `where` for offers customers may see right now. */
function liveOfferWhere(now = new Date()) {
  return { isActive: true, validFrom: { lte: now }, validTo: { gte: now } };
}

function str(v) {
  return typeof v === 'string' ? v.trim() : v;
}

/**
 * Validate create (partial=false) or update (partial=true) payloads.
 * Returns a clean object, or throws AppError(400) with field errors.
 */
function validateOfferPayload(body = {}, { partial = false } = {}) {
  const errors = [];
  const out = {};
  const has = (k) => body[k] !== undefined;

  if (!partial || has('title')) {
    const v = str(body.title);
    if (!v || v.length < 3 || v.length > 150) errors.push('title must be 3-150 characters');
    else out.title = v;
  }
  if (!partial || has('description')) {
    const v = str(body.description);
    if (!v || v.length < 10 || v.length > 5000) errors.push('description must be 10-5000 characters');
    else out.description = v;
  }
  if (has('bannerImageUrl')) {
    const v = str(body.bannerImageUrl);
    if (!v) out.bannerImageUrl = null;
    else if (!/^(https?:\/\/|\/(?!\/))\S+$/i.test(v) || v.length > 500) errors.push('bannerImageUrl must be an http(s) URL or a site path like /assets/...');
    else out.bannerImageUrl = v;
  }
  if (!partial || has('discountType')) {
    if (!DISCOUNT_TYPES.includes(body.discountType)) errors.push(`discountType must be one of ${DISCOUNT_TYPES.join(', ')}`);
    else out.discountType = body.discountType;
  }
  if (!partial || has('discountValue')) {
    const n = Number(body.discountValue);
    if (body.discountValue === '' || body.discountValue == null || !Number.isFinite(n) || n <= 0) errors.push('discountValue must be a positive number');
    else out.discountValue = Math.round(n * 100) / 100;
  }
  if (has('promoCode')) {
    const v = str(body.promoCode);
    if (!v) out.promoCode = null;
    else if (!/^[A-Za-z0-9_-]{3,40}$/.test(v)) errors.push('promoCode must be 3-40 letters, digits, - or _');
    else out.promoCode = v.toUpperCase();
  }
  if (has('applicableTo')) {
    if (!TARGETS.includes(body.applicableTo)) errors.push(`applicableTo must be one of ${TARGETS.join(', ')}`);
    else out.applicableTo = body.applicableTo;
  }
  for (const k of ['validFrom', 'validTo']) {
    if (!partial || has(k)) {
      const d = new Date(body[k]);
      if (!body[k] || Number.isNaN(d.getTime())) errors.push(`${k} must be a valid date`);
      else out[k] = d;
    }
  }
  if (has('isActive')) {
    if (typeof body.isActive !== 'boolean') errors.push('isActive must be true or false');
    else out.isActive = body.isActive;
  }

  const type = out.discountType ?? body.discountType;
  const value = out.discountValue ?? Number(body.discountValue);
  if (type === 'PERCENTAGE' && value > 100) errors.push('Percentage discount cannot exceed 100');

  if (out.validFrom && out.validTo && out.validTo <= out.validFrom) errors.push('validTo must be after validFrom');

  if (errors.length) throw new AppError('Validation failed', 400, errors);
  return out;
}

module.exports = { validateOfferPayload, computeOfferStatus, liveOfferWhere, DISCOUNT_TYPES, TARGETS };
