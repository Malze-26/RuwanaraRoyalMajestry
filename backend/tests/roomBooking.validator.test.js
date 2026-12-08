const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateAssignment,
  validateAvailabilitySearch,
  validateDecision,
  validatePayment,
  validateRoomBooking,
} = require('../src/validators/roomBooking.validator');

test('room booking accepts valid date ranges and normalizes optional requests & promoCode', () => {
  const checkIn = new Date();
  checkIn.setUTCHours(0, 0, 0, 0);
  checkIn.setUTCDate(checkIn.getUTCDate() + 30);
  const checkOut = new Date(checkIn);
  checkOut.setUTCDate(checkOut.getUTCDate() + 1);
  const booking = validateRoomBooking({
    roomId: '12',
    checkInDate: checkIn.toISOString().slice(0, 10),
    checkOutDate: checkOut.toISOString().slice(0, 10),
    guestCount: '2',
    specialRequests: '  Late arrival  ',
    promoCode: ' xmas25 ',
  });

  assert.equal(booking.roomId, 12);
  assert.equal(booking.guestCount, 2);
  assert.equal(booking.checkInDate.toISOString(), `${checkIn.toISOString().slice(0, 10)}T00:00:00.000Z`);
  assert.equal(booking.specialRequests, 'Late arrival');
  assert.equal(booking.promoCode, 'XMAS25');
});

test('room booking rejects impossible dates and zero-night stays', () => {
  assert.throws(
    () => validateRoomBooking({
      roomId: 1,
      checkInDate: '2027-02-29',
      checkOutDate: '2027-03-01',
      guestCount: 1,
    }),
    { statusCode: 400 }
  );
  assert.throws(
    () => validateRoomBooking({
      roomId: 1,
      checkInDate: '2027-03-01',
      checkOutDate: '2027-03-01',
      guestCount: 1,
    }),
    { statusCode: 400 }
  );
});

test('availability search validates dates and optional guest/category filters', () => {
  const checkIn = new Date();
  checkIn.setUTCHours(0, 0, 0, 0);
  checkIn.setUTCDate(checkIn.getUTCDate() + 10);
  const checkOut = new Date(checkIn);
  checkOut.setUTCDate(checkOut.getUTCDate() + 3);

  const query = validateAvailabilitySearch({
    checkInDate: checkIn.toISOString().slice(0, 10),
    checkOutDate: checkOut.toISOString().slice(0, 10),
    guestCount: '3',
    category: 'Deluxe',
  });
  assert.equal(query.guestCount, 3);
  assert.equal(query.category, 'Deluxe');

  assert.throws(
    () => validateAvailabilitySearch({
      checkInDate: checkOut.toISOString().slice(0, 10),
      checkOutDate: checkIn.toISOString().slice(0, 10),
    }),
    { statusCode: 400 }
  );
});

test('payment requires one reservation, valid type (incl REFUND), and positive two-decimal amount', () => {
  const payment = validatePayment({
    roomBookingId: '7',
    amount: '1250.50',
    paymentType: 'DEPOSIT',
    paymentMethod: 'BANK_TRANSFER',
  });
  assert.equal(payment.roomBookingId, 7);
  assert.equal(payment.amount, '1250.50');
  assert.equal(payment.hallReservationId, null);

  const refund = validatePayment({
    roomBookingId: 7,
    amount: '500.00',
    paymentType: 'REFUND',
    paymentMethod: 'CASH',
  });
  assert.equal(refund.paymentType, 'REFUND');

  for (const payload of [
    { amount: '100', paymentType: 'FULL', paymentMethod: 'CASH' },
    { roomBookingId: 1, hallReservationId: 2, amount: '100', paymentType: 'FULL', paymentMethod: 'CASH' },
    { roomBookingId: 1, amount: '0', paymentType: 'FULL', paymentMethod: 'CASH' },
    { roomBookingId: 1, amount: '1.999', paymentType: 'FULL', paymentMethod: 'CASH' },
  ]) {
    assert.throws(() => validatePayment(payload), { statusCode: 400 });
  }
});

test('staff decisions and assignments require valid input', () => {
  assert.equal(validateDecision({ reason: '  Dates unavailable ' }), 'Dates unavailable');
  assert.throws(() => validateDecision({ reason: ' ' }), { statusCode: 400 });
  assert.deepEqual(validateAssignment({ roomBookingId: '9' }), {
    roomBookingId: 9,
    roomId: undefined,
    notes: null,
  });
  assert.throws(() => validateAssignment({ roomBookingId: 9, roomId: 0 }), { statusCode: 400 });
});
