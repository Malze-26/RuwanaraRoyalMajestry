const test = require('node:test');
const assert = require('node:assert');
const { calculateDiscount, appliesTo, validatePromoQuery } = require('../src/validators/promo.validator');

test('percentage discount is exact to the cent', () => {
  assert.deepStrictEqual(calculateDiscount({ discountType: 'PERCENTAGE', discountValue: 25 }, 45000), { originalAmount: 45000, discountAmount: 11250, finalAmount: 33750 });
  assert.deepStrictEqual(calculateDiscount({ discountType: 'PERCENTAGE', discountValue: 15 }, 199.99), { originalAmount: 199.99, discountAmount: 30, finalAmount: 169.99 });
});

test('fixed discount is capped at the amount', () => {
  assert.strictEqual(calculateDiscount({ discountType: 'FIXED_AMOUNT', discountValue: 150000 }, 400000).finalAmount, 250000);
  assert.strictEqual(calculateDiscount({ discountType: 'FIXED_AMOUNT', discountValue: 150000 }, 100000).finalAmount, 0);
});

test('rejects non-positive amounts', () => {
  assert.throws(() => calculateDiscount({ discountType: 'PERCENTAGE', discountValue: 10 }, 0), /positive/);
});

test('service applicability and query validation', () => {
  assert.ok(appliesTo({ applicableTo: 'ALL' }, 'HALLS'));
  assert.ok(appliesTo({ applicableTo: 'ROOMS' }, 'ROOMS'));
  assert.ok(!appliesTo({ applicableTo: 'ROOMS' }, 'HALLS'));
  assert.deepStrictEqual(validatePromoQuery({ code: 'xmas25', service: 'rooms', amount: '1000' }), { code: 'XMAS25', service: 'ROOMS', amount: 1000 });
  assert.throws(() => validatePromoQuery({ code: 'x', service: 'SPA', amount: -1 }), /Validation failed/);
});
