const test = require('node:test');
const assert = require('node:assert');
const { validateOfferPayload, computeOfferStatus, liveOfferWhere } = require('../src/validators/offer.validator');

const day = (n) => new Date(Date.now() + n * 86400000);
const base = { title: 'Poson Special', description: 'Stay two nights, get the third free.', discountType: 'PERCENTAGE', discountValue: 20, validFrom: day(1).toISOString(), validTo: day(10).toISOString() };

test('accepts a valid payload and normalises promo code', () => {
  const out = validateOfferPayload({ ...base, promoCode: 'poson-20' });
  assert.strictEqual(out.promoCode, 'POSON-20');
  assert.strictEqual(out.discountValue, 20);
});

test('rejects bad dates, >100% and missing fields', () => {
  assert.throws(() => validateOfferPayload({ ...base, validTo: day(0).toISOString() }), /Validation failed/);
  assert.throws(() => validateOfferPayload({ ...base, discountValue: 150 }), /Validation failed/);
  assert.throws(() => validateOfferPayload({}), /Validation failed/);
});

test('partial update only validates supplied fields', () => {
  assert.deepStrictEqual(validateOfferPayload({ isActive: false }, { partial: true }), { isActive: false });
});

test('status computation', () => {
  assert.strictEqual(computeOfferStatus({ isActive: true, validFrom: day(-1), validTo: day(5) }), 'LIVE');
  assert.strictEqual(computeOfferStatus({ isActive: true, validFrom: day(2), validTo: day(5) }), 'SCHEDULED');
  assert.strictEqual(computeOfferStatus({ isActive: false, validFrom: day(-1), validTo: day(5) }), 'INACTIVE');
  assert.strictEqual(computeOfferStatus({ isActive: true, validFrom: day(-9), validTo: day(-1) }), 'EXPIRED');
  assert.strictEqual(liveOfferWhere().isActive, true);
});

test('bannerImageUrl accepts http(s) and site paths, rejects protocol-relative and js', () => {
  assert.strictEqual(validateOfferPayload({ ...base, bannerImageUrl: '/assets/halls/kings-court.jpg' }).bannerImageUrl, '/assets/halls/kings-court.jpg');
  assert.strictEqual(validateOfferPayload({ ...base, bannerImageUrl: 'https://x.lk/a.jpg' }).bannerImageUrl, 'https://x.lk/a.jpg');
  assert.throws(() => validateOfferPayload({ ...base, bannerImageUrl: '//evil.com/x.jpg' }), /Validation failed/);
  assert.throws(() => validateOfferPayload({ ...base, bannerImageUrl: 'javascript:alert(1)' }), /Validation failed/);
});
