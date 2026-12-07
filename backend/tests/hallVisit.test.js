const test = require('node:test');
const assert = require('node:assert/strict');
const {
  VISIT_SLOT_STARTS,
  slotEnd,
  todayInColombo,
  validateCreateVisit,
  validateReschedule,
  validateStaffNote,
  validateOutcome,
  validateStaffVisitQuery,
} = require('../src/validators/hallVisit.validator');

const daysFromToday = (n) =>
  new Date(todayInColombo().getTime() + n * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

test('visit slots are one hour within office hours', () => {
  assert.equal(VISIT_SLOT_STARTS[0], '09:00');
  assert.equal(slotEnd(VISIT_SLOT_STARTS[VISIT_SLOT_STARTS.length - 1]), '17:00');
  assert.equal(slotEnd('12:00'), '13:00');
});

test('validateCreateVisit accepts a slot from tomorrow onwards', () => {
  const data = validateCreateVisit({ hallId: '4', visitDate: daysFromToday(3), startTime: '10:00', contactPhone: ' 077 123 4567 ', customerNote: '  Wedding  ' });
  assert.equal(data.hallId, 4);
  assert.equal(data.startTime.toISOString().slice(11, 16), '10:00');
  assert.equal(data.endTime.toISOString().slice(11, 16), '11:00');
  assert.equal(data.customerNote, 'Wedding');
  assert.equal(data.contactPhone, '077 123 4567');
});

test('validateCreateVisit needs a valid contact phone', () => {
  const base = { hallId: 4, visitDate: daysFromToday(2), startTime: '10:00' };
  assert.throws(() => validateCreateVisit(base), /contact phone/);
  assert.throws(() => validateCreateVisit({ ...base, contactPhone: '   ' }), /contact phone/);
  assert.throws(() => validateCreateVisit({ ...base, contactPhone: '12345' }), /valid phone/);
  assert.equal(validateCreateVisit({ ...base, contactPhone: '+94 77-123-4567' }).contactPhone, '+94 77-123-4567');
});

test('validateCreateVisit rejects today, far-future dates and off-grid times', () => {
  const base = { hallId: 4, startTime: '10:00', contactPhone: '0771234567' };
  assert.throws(() => validateCreateVisit({ ...base, visitDate: daysFromToday(0) }), /tomorrow/);
  assert.throws(() => validateCreateVisit({ ...base, visitDate: daysFromToday(120) }), /90 days/);
  assert.throws(() => validateCreateVisit({ ...base, visitDate: daysFromToday(2), startTime: '10:30' }), /visit slots/);
  assert.throws(() => validateCreateVisit({ ...base, visitDate: daysFromToday(2), startTime: '18:00' }), /visit slots/);
  assert.throws(() => validateCreateVisit({ ...base, visitDate: 'not-a-date' }), /YYYY-MM-DD/);
});

test('staff actions validate their inputs', () => {
  assert.equal(validateReschedule({ visitDate: daysFromToday(5), startTime: '15:00' }).endTime.toISOString().slice(11, 16), '16:00');
  assert.throws(() => validateStaffNote({ staffNote: '   ' }, { required: true }), /reason/);
  assert.equal(validateOutcome({ outcome: 'visited' }).outcome, 'VISITED');
  assert.throws(() => validateOutcome({ outcome: 'CONFIRMED' }), /VISITED or NO_SHOW/);
  assert.deepEqual(validateStaffVisitQuery({ status: 'requested', hallId: '5', upcoming: 'true' }), {
    status: 'REQUESTED',
    hallId: 5,
    upcoming: true,
  });
  assert.throws(() => validateStaffVisitQuery({ status: 'DONE' }), /Invalid/);
});
