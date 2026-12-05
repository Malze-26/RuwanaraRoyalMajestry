const { AppError } = require('../utils/apiResponse');

const SERVICES = ['ROOMS', 'HALLS', 'DINING'];

/** Money maths in whole cents so we never hit floating-point errors. */
const toCents = (n) => Math.round(Number(n) * 100);

/**
 * Discount for a given amount.
 * PERCENTAGE: amount * pct / 100 (rounded to the cent).  FIXED_AMOUNT: value, never more than the amount.
 */
function calculateDiscount(offer, amount) {
  const total = toCents(amount);
  if (!Number.isFinite(total) || total <= 0) throw new AppError('amount must be a positive number', 400);
  const value = Number(offer.discountValue);
  let discount = offer.discountType === 'PERCENTAGE' ? Math.round((total * value) / 100) : toCents(value);
  discount = Math.min(discount, total);
  return {
    originalAmount: total / 100,
    discountAmount: discount / 100,
    finalAmount: (total - discount) / 100,
  };
}

/** Does this offer apply to the requested service? (ALL applies to everything) */
const appliesTo = (offer, service) => offer.applicableTo === 'ALL' || offer.applicableTo === service;

function validatePromoQuery(q = {}) {
  const errors = [];
  const code = typeof q.code === 'string' ? q.code.trim().toUpperCase() : '';
  if (!/^[A-Z0-9_-]{3,40}$/.test(code)) errors.push('code is required (3-40 letters, digits, - or _)');
  const service = typeof q.service === 'string' ? q.service.toUpperCase() : '';
  if (!SERVICES.includes(service)) errors.push(`service must be one of ${SERVICES.join(', ')}`);
  const amount = Number(q.amount);
  if (!Number.isFinite(amount) || amount <= 0) errors.push('amount must be a positive number');
  if (errors.length) throw new AppError('Validation failed', 400, errors);
  return { code, service, amount };
}

module.exports = { calculateDiscount, appliesTo, validatePromoQuery, SERVICES };
