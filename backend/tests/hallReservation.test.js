const test = require('node:test');
const assert = require('node:assert/strict');
const { hasTimeWindowOverlap } = require('../src/utils/dateOverlap');
const { calculateHallEstimateDecimal } = require('../src/services/hall.service');
const { summarizeReservationPayments } = require('../src/services/hallReservation.service');
const {
  validateAvailabilityQuery,
  validateCreateHall,
} = require('../src/validators/hall.validator');
const {
  validateCreateHallReservation,
  validateStaffQuotation,
  validateRejectBody,
  validateRecordDeposit,
} = require('../src/validators/hallReservation.validator');

test('hasTimeWindowOverlap separates Day and Night functions cleanly', () => {
  const dayStart = new Date('1970-01-01T09:00:00.000Z');
  const dayEnd = new Date('1970-01-01T16:30:00.000Z');
  const nightStart = new Date('1970-01-01T18:00:00.000Z');
  const nightEnd = new Date('1970-01-01T23:30:00.000Z');
  const overlapStart = new Date('1970-01-01T14:00:00.000Z');
  const overlapEnd = new Date('1970-01-01T19:00:00.000Z');

  assert.equal(hasTimeWindowOverlap(dayStart, dayEnd, nightStart, nightEnd), false);
  assert.equal(hasTimeWindowOverlap(dayStart, dayEnd, overlapStart, overlapEnd), true);
  assert.equal(hasTimeWindowOverlap(nightStart, nightEnd, overlapStart, overlapEnd), true);
});

test('calculateHallEstimateDecimal computes exact decimal pricing without float drift', () => {
  const result = calculateHallEstimateDecimal({
    basePrice: '250000.00',
    packagePrice: '450000.00',
    services: [{ price: '45000.00' }, { price: '25000.50' }],
    discountAmount: '10000.25',
  });

  assert.equal(result.baseOrPackagePrice, '450000.00');
  assert.equal(result.servicesTotal, '70000.50');
  assert.equal(result.discountAmount, '10000.25');
  assert.equal(result.estimatedTotal, '510000.25');
});

test('summarizeReservationPayments computes paid and remaining balance accurately', () => {
  const summary = summarizeReservationPayments({
    id: 1,
    totalPrice: '500000.00',
    payments: [
      { amount: '100000.00', paymentType: 'DEPOSIT', paymentStatus: 'COMPLETED' },
      { amount: '50000.00', paymentType: 'PARTIAL', paymentStatus: 'PENDING' },
      { amount: '25000.00', paymentType: 'PARTIAL', paymentStatus: 'COMPLETED' },
    ],
  });

  assert.equal(summary.paidAmount, '125000.00');
  assert.equal(summary.remainingBalance, '375000.00');
});

test('validators enforce date/time ordering and required reservation fields', () => {
  assert.throws(
    () =>
      validateAvailabilityQuery({
        eventDate: '2027-05-15',
        startTime: '18:00',
        endTime: '16:00',
      }),
    /endTime must be later than startTime/
  );

  const validRes = validateCreateHallReservation({
    hallId: 1,
    eventType: 'Wedding',
    eventDate: '2027-06-20',
    startTime: '09:00',
    endTime: '16:30',
    guestCount: 300,
    serviceIds: [1, 1, 2],
    promoCode: '  royal20 ',
  });
  assert.equal(validRes.hallId, 1);
  assert.deepEqual(validRes.serviceIds, [1, 2]);
  assert.equal(validRes.promoCode, 'ROYAL20');

  const quoteUpdate = validateStaffQuotation({ promoCode: ' wedding10 ' });
  assert.equal(quoteUpdate.promoCode, 'WEDDING10');

  assert.throws(() => validateRejectBody({ rejectionReason: 'no' }), /at least 3 characters/);
  assert.throws(() => validateRecordDeposit({ amount: '0' }), /greater than zero/);

  const hall = validateCreateHall({
    name: "King's Court",
    type: 'WEDDING',
    capacity: 350,
    basePrice: 250000,
    description: 'Grand air-conditioned banquet hall.',
    amenities: ['Central A/C', 'Stage'],
  });
  assert.equal(hall.basePrice, '250000.00');
});
