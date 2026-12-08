// Integration & RBAC tests for Member 4 (Room Bookings, Room Assignments, Payments)
// Uses an in-memory Prisma mock so tests run fast and deterministically without mutating the shared DB.
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const jwt = require('jsonwebtoken');
const { Prisma } = require('@prisma/client');

process.env.JWT_SECRET = 'test_secret_m4';

const users = {
  1: {
    id: 1,
    email: 'guest1@hotel.lk',
    isActive: true,
    role: { id: 1, name: 'CUSTOMER', permissions: { canBookRooms: true } },
    customer: { id: 101, firstName: 'Kasun', lastName: 'Perera', phone: '+94771112222', country: 'Sri Lanka' },
    staff: null,
  },
  2: {
    id: 2,
    email: 'guest2@hotel.lk',
    isActive: true,
    role: { id: 1, name: 'CUSTOMER', permissions: { canBookRooms: true } },
    customer: { id: 102, firstName: 'Emma', lastName: 'Clarke', phone: '+447700900111', country: 'UK' },
    staff: null,
  },
  3: {
    id: 3,
    email: 'reception@hotel.lk',
    isActive: true,
    role: {
      id: 4,
      name: 'RECEPTIONIST',
      permissions: { manageBookings: true, recordPayments: true },
    },
    customer: null,
    staff: { id: 201, firstName: 'Nimal', lastName: 'Silva', department: 'Front Office', position: 'Receptionist' },
  },
  4: {
    id: 4,
    email: 'cashier@hotel.lk',
    isActive: true,
    role: {
      id: 5,
      name: 'CASHIER',
      permissions: { manageBookings: false, recordPayments: true },
    },
    customer: null,
    staff: { id: 202, firstName: 'Dilani', lastName: 'Fernando', department: 'Accounts', position: 'Cashier' },
  },
};

const state = {
  rooms: [
    {
      id: 1,
      roomNumber: '101',
      title: 'Royal Deluxe King Room',
      category: 'Deluxe',
      capacity: 2,
      bedType: 'King Bed',
      pricePerNight: new Prisma.Decimal('25000.00'),
      description: 'Deluxe room',
      amenities: ['Wi-Fi', 'AC'],
      status: 'AVAILABLE',
      isActive: true,
      images: [{ imageUrl: 'https://example.com/101.jpg', caption: '101', isPrimary: true, sortOrder: 1 }],
    },
    {
      id: 2,
      roomNumber: '102',
      title: 'Garden View Standard Twin',
      category: 'Standard',
      capacity: 2,
      bedType: 'Twin Beds',
      pricePerNight: new Prisma.Decimal('16500.00'),
      description: 'Standard room',
      amenities: ['Wi-Fi'],
      status: 'AVAILABLE',
      isActive: true,
      images: [],
    },
  ],
  bookings: [],
  assignments: [],
  payments: [],
  notifications: [],
  roomAuditLogs: [],
  nextId: 1,
};

function customerById(id) {
  const u = Object.values(users).find((item) => item.customer?.id === id);
  return u ? { ...u.customer, userId: u.id, user: { id: u.id, email: u.email } } : null;
}

function hydrateBooking(b) {
  if (!b) return null;
  const room = state.rooms.find((r) => r.id === b.roomId) || null;
  const assignment = state.assignments.find((a) => a.roomBookingId === b.id) || null;
  const payments = state.payments.filter((p) => p.roomBookingId === b.id);
  return {
    ...b,
    room,
    customer: customerById(b.customerId),
    offer: null,
    statusUpdatedBy: null,
    assignment: assignment
      ? { ...assignment, room: state.rooms.find((r) => r.id === assignment.roomId) }
      : null,
    payments,
  };
}

function matchesBookingWhere(b, where = {}) {
  if (where.id !== undefined) {
    if (typeof where.id === 'object' && where.id.not !== undefined) {
      if (b.id === where.id.not) return false;
    } else if (b.id !== where.id) {
      return false;
    }
  }
  if (where.customerId !== undefined && b.customerId !== where.customerId) return false;
  if (where.roomId !== undefined) {
    if (typeof where.roomId === 'object' && Array.isArray(where.roomId.in)) {
      if (!where.roomId.in.includes(b.roomId)) return false;
    } else if (b.roomId !== where.roomId) {
      return false;
    }
  }
  if (where.status !== undefined) {
    if (typeof where.status === 'object' && Array.isArray(where.status.in)) {
      if (!where.status.in.includes(b.status)) return false;
    } else if (b.status !== where.status) {
      return false;
    }
  }
  if (where.checkInDate?.lt && !(b.checkInDate < where.checkInDate.lt)) return false;
  if (where.checkOutDate?.gt && !(b.checkOutDate > where.checkOutDate.gt)) return false;
  return true;
}

const fakePrisma = {
  $queryRaw: async () => [{ id: 1 }],
  $transaction: async (fn) => fn(fakePrisma),
  user: {
    findUnique: async ({ where }) => users[where.id] || null,
  },
  customer: {
    findUnique: async ({ where }) => customerById(where.id),
  },
  room: {
    findMany: async ({ where = {} } = {}) =>
      state.rooms.filter((r) => {
        if (where.isActive !== undefined && r.isActive !== where.isActive) return false;
        if (where.status?.notIn && where.status.notIn.includes(r.status)) return false;
        if (where.capacity?.gte && r.capacity < where.capacity.gte) return false;
        if (where.category?.equals && r.category.toLowerCase() !== where.category.equals.toLowerCase()) {
          return false;
        }
        return true;
      }),
    findFirst: async ({ where = {} }) =>
      state.rooms.find((r) => {
        if (where.id !== undefined && r.id !== where.id) return false;
        if (where.isActive !== undefined && r.isActive !== where.isActive) return false;
        if (where.status?.notIn && where.status.notIn.includes(r.status)) return false;
        return true;
      }) || null,
    findUnique: async ({ where }) => state.rooms.find((r) => r.id === where.id) || null,
    update: async ({ where, data }) => {
      const r = state.rooms.find((item) => item.id === where.id);
      Object.assign(r, data);
      return r;
    },
  },
  roomStatusAuditLog: {
    create: async ({ data }) => {
      const row = { id: state.nextId++, ...data, changedAt: new Date() };
      state.roomAuditLogs.push(row);
      return row;
    },
  },
  roomBooking: {
    findFirst: async ({ where }) => {
      const found = state.bookings.find((b) => matchesBookingWhere(b, where));
      return found ? hydrateBooking(found) : null;
    },
    findUnique: async ({ where }) => {
      const found = state.bookings.find((b) => b.id === where.id);
      return found ? hydrateBooking(found) : null;
    },
    findMany: async ({ where = {} } = {}) =>
      state.bookings.filter((b) => matchesBookingWhere(b, where)).map(hydrateBooking),
    create: async ({ data }) => {
      const row = {
        id: state.nextId++,
        status: 'PENDING',
        rejectionReason: null,
        statusUpdatedAt: null,
        statusUpdatedById: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        ...data,
      };
      state.bookings.push(row);
      return hydrateBooking(row);
    },
    update: async ({ where, data }) => {
      const found = state.bookings.find((b) => b.id === where.id);
      Object.assign(found, data, { updatedAt: new Date() });
      return hydrateBooking(found);
    },
    updateMany: async ({ where, data }) => {
      let count = 0;
      for (const b of state.bookings) {
        if (matchesBookingWhere(b, where)) {
          Object.assign(b, data, { updatedAt: new Date() });
          count += 1;
        }
      }
      return { count };
    },
  },
  roomAssignment: {
    create: async ({ data }) => {
      const row = {
        id: state.nextId++,
        assignedAt: new Date(),
        checkedInAt: null,
        checkedOutAt: null,
        ...data,
      };
      state.assignments.push(row);
      return {
        ...row,
        roomBooking: hydrateBooking(state.bookings.find((b) => b.id === row.roomBookingId)),
        room: state.rooms.find((r) => r.id === row.roomId),
      };
    },
    findUnique: async ({ where }) => {
      const a = state.assignments.find((item) => item.id === where.id);
      if (!a) return null;
      return {
        ...a,
        roomBooking: state.bookings.find((b) => b.id === a.roomBookingId),
        room: state.rooms.find((r) => r.id === a.roomId),
      };
    },
    updateMany: async ({ where, data }) => {
      let count = 0;
      for (const a of state.assignments) {
        if (where.id !== undefined && a.id !== where.id) continue;
        if (where.checkedInAt === null && a.checkedInAt !== null) continue;
        if (where.checkedInAt?.not === null && a.checkedInAt === null) continue;
        if (where.checkedOutAt === null && a.checkedOutAt !== null) continue;
        Object.assign(a, data);
        count += 1;
      }
      return { count };
    },
  },
  hallReservation: {
    findMany: async () => [],
    findUnique: async () => null,
  },
  payment: {
    create: async ({ data }) => {
      const row = { id: state.nextId++, paidAt: new Date(), ...data };
      state.payments.push(row);
      const booking = state.bookings.find((b) => b.id === row.roomBookingId);
      return {
        ...row,
        customer: customerById(row.customerId),
        roomBooking: booking ? { id: booking.id, bookingReference: booking.bookingReference, totalPrice: booking.totalPrice } : null,
        hallReservation: null,
      };
    },
    findFirst: async ({ where = {} } = {}) => {
      const found = state.payments.find((p) => {
        if (where.id !== undefined && p.id !== where.id) return false;
        if (where.customerId !== undefined && p.customerId !== where.customerId) return false;
        if (where.referenceNo !== undefined && p.referenceNo !== where.referenceNo) return false;
        return true;
      });
      if (!found) return null;
      const booking = state.bookings.find((b) => b.id === found.roomBookingId);
      return {
        ...found,
        roomBooking: booking ? { id: booking.id, bookingReference: booking.bookingReference, totalPrice: booking.totalPrice, status: booking.status } : null,
        hallReservation: null,
      };
    },
    update: async ({ where, data }) => {
      const found = state.payments.find((p) => p.id === where.id);
      Object.assign(found, data);
      const booking = state.bookings.find((b) => b.id === found.roomBookingId);
      return {
        ...found,
        roomBooking: booking ? { id: booking.id, bookingReference: booking.bookingReference, totalPrice: booking.totalPrice } : null,
        hallReservation: null,
      };
    },
    findMany: async ({ where = {} } = {}) =>
      state.payments
        .filter((p) => {
          if (where.customerId !== undefined && p.customerId !== where.customerId) return false;
          if (where.roomBookingId !== undefined && p.roomBookingId !== where.roomBookingId) return false;
          if (where.paymentType !== undefined && p.paymentType !== where.paymentType) return false;
          if (where.paymentStatus !== undefined && p.paymentStatus !== where.paymentStatus) return false;
          return true;
        })
        .map((p) => {
          const booking = state.bookings.find((b) => b.id === p.roomBookingId);
          return {
            ...p,
            customer: customerById(p.customerId),
            roomBooking: booking
              ? {
                  id: booking.id,
                  bookingReference: booking.bookingReference,
                  totalPrice: booking.totalPrice,
                  room: state.rooms.find((r) => r.id === booking.roomId),
                }
              : null,
            hallReservation: null,
            recordedBy: users[p.recordedById] ? { id: p.recordedById, email: users[p.recordedById].email } : null,
          };
        }),
  },
  notification: {
    create: async ({ data }) => {
      const row = { id: state.nextId++, ...data, createdAt: new Date() };
      state.notifications.push(row);
      return row;
    },
    update: async ({ where, data }) => {
      const row = state.notifications.find((n) => n.id === where.id);
      if (row) Object.assign(row, data);
      return row;
    },
  },
};

const origLoad = Module._load;
Module._load = function (req, ...rest) {
  if (req === '@prisma/client') {
    return { Prisma, PrismaClient: function () { return fakePrisma; } };
  }
  return origLoad.call(this, req, ...rest);
};

const app = require('../src/app');
let server;
let base;

function authHeaders(userId) {
  return {
    Authorization: `Bearer ${jwt.sign({ userId }, 'test_secret_m4')}`,
    'Content-Type': 'application/json',
  };
}

function futureDate(daysAhead) {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  base = `http://127.0.0.1:${server.address().port}/api/v1`;
});

test.after(() => server.close());

test('public availability search and room check work without login', async () => {
  const checkIn = futureDate(10);
  const checkOut = futureDate(12);

  const searchRes = await fetch(
    `${base}/room-bookings/available-rooms?checkInDate=${checkIn}&checkOutDate=${checkOut}&guestCount=2`
  );
  assert.equal(searchRes.status, 200);
  const searchJson = await searchRes.json();
  assert.equal(searchJson.data.nights, 2);
  assert.equal(searchJson.data.rooms.length, 2);

  const availRes = await fetch(
    `${base}/room-bookings/availability?roomId=1&checkInDate=${checkIn}&checkOutDate=${checkOut}`
  );
  assert.equal(availRes.status, 200);
  const availJson = await availRes.json();
  assert.equal(availJson.data.available, true);
  assert.equal(availJson.data.estimatedTotal, '50000.00');
});

test('protected Member 4 routes enforce 401/403 and allow custom staff roles with permissions', async () => {
  assert.equal((await fetch(`${base}/room-bookings/my`)).status, 401);
  assert.equal((await fetch(`${base}/payments/my`)).status, 401);

  // Customer cannot access staff list
  const custToStaff = await fetch(`${base}/room-bookings`, { headers: authHeaders(1) });
  assert.equal(custToStaff.status, 403);

  // Cashier without manageBookings cannot list bookings, but CAN access payable-reservations
  const cashierBookings = await fetch(`${base}/room-bookings`, { headers: authHeaders(4) });
  assert.equal(cashierBookings.status, 403);

  const cashierPayable = await fetch(`${base}/payments/payable-reservations`, {
    headers: authHeaders(4),
  });
  assert.equal(cashierPayable.status, 200);
});

test('full booking lifecycle: pending request, double-booking conflict protection, assignment, check-in/out & payments', async () => {
  const checkIn = futureDate(20);
  const checkOut = futureDate(22);

  // 1. Customer 1 submits a room booking request (starts PENDING)
  const create1 = await fetch(`${base}/room-bookings`, {
    method: 'POST',
    headers: authHeaders(1),
    body: JSON.stringify({
      roomId: 1,
      checkInDate: checkIn,
      checkOutDate: checkOut,
      guestCount: 2,
      specialRequests: 'Late arrival',
    }),
  });
  assert.equal(create1.status, 201);
  const b1 = (await create1.json()).data;
  assert.equal(b1.status, 'PENDING');
  assert.match(b1.bookingReference, /^RR-/);
  assert.equal(b1.totalPrice.toString(), '50000');

  // 2. Customer 2 submits an overlapping pending request for the same room
  const create2 = await fetch(`${base}/room-bookings`, {
    method: 'POST',
    headers: authHeaders(2),
    body: JSON.stringify({
      roomId: 1,
      checkInDate: checkIn,
      checkOutDate: checkOut,
      guestCount: 1,
    }),
  });
  assert.equal(create2.status, 201);
  const b2 = (await create2.json()).data;

  // 3. Customer isolation: Guest 1 sees only b1
  const myRes = await fetch(`${base}/room-bookings/my`, { headers: authHeaders(1) });
  assert.equal(myRes.status, 200);
  const myList = (await myRes.json()).data;
  assert.equal(myList.length, 1);
  assert.equal(myList[0].id, b1.id);

  // 4. Receptionist confirms b1 -> succeeds
  const confirm1 = await fetch(`${base}/room-bookings/${b1.id}/confirm`, {
    method: 'PATCH',
    headers: authHeaders(3),
  });
  assert.equal(confirm1.status, 200);
  assert.equal((await confirm1.json()).data.status, 'CONFIRMED');

  // 5. Double-booking prevention: Receptionist tries to confirm overlapping b2 -> 409 Conflict!
  const confirm2 = await fetch(`${base}/room-bookings/${b2.id}/confirm`, {
    method: 'PATCH',
    headers: authHeaders(3),
  });
  assert.equal(confirm2.status, 409);

  // 6. Receptionist rejects b2 with reason
  const reject2 = await fetch(`${base}/room-bookings/${b2.id}/reject`, {
    method: 'PATCH',
    headers: authHeaders(3),
    body: JSON.stringify({ reason: 'Room already confirmed for another guest.' }),
  });
  assert.equal(reject2.status, 200);
  assert.equal((await reject2.json()).data.status, 'REJECTED');

  // 7. Assign room; early check-in before checkInDate is blocked (409)
  const assignRes = await fetch(`${base}/room-assignments`, {
    method: 'POST',
    headers: authHeaders(3),
    body: JSON.stringify({ roomBookingId: b1.id, notes: 'Key card issued' }),
  });
  assert.equal(assignRes.status, 201);
  const assignment = (await assignRes.json()).data;

  const earlyCheckInRes = await fetch(`${base}/room-assignments/${assignment.id}/check-in`, {
    method: 'PATCH',
    headers: authHeaders(3),
  });
  assert.equal(earlyCheckInRes.status, 409);
  assert.equal(state.rooms[0].status, 'AVAILABLE');

  // 8. Cashier records deposit (20,000), rejects overpayment (40,000), then records full remaining (30,000)
  const depRes = await fetch(`${base}/payments`, {
    method: 'POST',
    headers: authHeaders(4),
    body: JSON.stringify({
      roomBookingId: b1.id,
      amount: '20000.00',
      paymentType: 'DEPOSIT',
      paymentMethod: 'BANK_TRANSFER',
      referenceNo: 'SLIP-001',
    }),
  });
  assert.equal(depRes.status, 201);

  const overpayRes = await fetch(`${base}/payments`, {
    method: 'POST',
    headers: authHeaders(4),
    body: JSON.stringify({
      roomBookingId: b1.id,
      amount: '40000.00',
      paymentType: 'PARTIAL',
      paymentMethod: 'CASH',
    }),
  });
  assert.equal(overpayRes.status, 400);

  const fullRes = await fetch(`${base}/payments`, {
    method: 'POST',
    headers: authHeaders(4),
    body: JSON.stringify({
      roomBookingId: b1.id,
      amount: '30000.00',
      paymentType: 'FULL',
      paymentMethod: 'CARD',
    }),
  });
  assert.equal(fullRes.status, 201);

  // 9. Customer views payment history & zero remaining balance
  const myPayRes = await fetch(`${base}/payments/my`, { headers: authHeaders(1) });
  assert.equal(myPayRes.status, 200);
  const myPay = (await myPayRes.json()).data;
  assert.equal(myPay.payments.length, 2);
  assert.equal(myPay.balances[0].paid, '50000.00');
  assert.equal(myPay.balances[0].balance, '0.00');
  assert.equal(myPay.balances[0].paymentSummaryStatus, 'PAID');

  // 10. Current-stay booking allows check-in and check-out within stay period
  const stayCreate = await fetch(`${base}/room-bookings`, {
    method: 'POST',
    headers: authHeaders(1),
    body: JSON.stringify({
      roomId: 1,
      checkInDate: futureDate(0),
      checkOutDate: futureDate(2),
      guestCount: 2,
    }),
  });
  assert.equal(stayCreate.status, 201);
  const stayBooking = (await stayCreate.json()).data;
  const stayConfirm = await fetch(`${base}/room-bookings/${stayBooking.id}/confirm`, {
    method: 'PATCH',
    headers: authHeaders(3),
  });
  assert.equal(stayConfirm.status, 200);
  const stayAssign = await fetch(`${base}/room-assignments`, {
    method: 'POST',
    headers: authHeaders(3),
    body: JSON.stringify({ roomBookingId: stayBooking.id }),
  });
  assert.equal(stayAssign.status, 201);
  const stayAssignment = (await stayAssign.json()).data;

  const checkInRes = await fetch(`${base}/room-assignments/${stayAssignment.id}/check-in`, {
    method: 'PATCH',
    headers: authHeaders(3),
  });
  assert.equal(checkInRes.status, 200);
  assert.equal(state.rooms[0].status, 'OCCUPIED');

  const checkOutRes = await fetch(`${base}/room-assignments/${stayAssignment.id}/check-out`, {
    method: 'PATCH',
    headers: authHeaders(3),
  });
  assert.equal(checkOutRes.status, 200);
  assert.equal(state.rooms[0].status, 'AVAILABLE');
});

test('online payment gateway: pending booking blocked, confirmed booking sandbox checkout & PayHere md5sig webhook', async () => {
  const crypto = require('crypto');
  const checkIn = futureDate(40);
  const checkOut = futureDate(42);

  // Create booking for Guest 2 on Room 2 (2 nights * 16500 = 33000)
  const createRes = await fetch(`${base}/room-bookings`, {
    method: 'POST',
    headers: authHeaders(2),
    body: JSON.stringify({ roomId: 2, checkInDate: checkIn, checkOutDate: checkOut, guestCount: 2 }),
  });
  assert.equal(createRes.status, 201);
  const booking = (await createRes.json()).data;

  // Online payment BEFORE confirmation -> 409
  const blockedRes = await fetch(`${base}/payments/online/initiate`, {
    method: 'POST',
    headers: authHeaders(2),
    body: JSON.stringify({ roomBookingId: booking.id, amount: '10000.00', paymentType: 'DEPOSIT', paymentMethod: 'CARD' }),
  });
  assert.equal(blockedRes.status, 409);

  // Confirm booking as receptionist
  const confirmRes = await fetch(`${base}/room-bookings/${booking.id}/confirm`, {
    method: 'PATCH',
    headers: authHeaders(3),
  });
  assert.equal(confirmRes.status, 200);

  // Cross-customer isolation: Guest 1 cannot pay Guest 2's booking -> 404
  const foreignRes = await fetch(`${base}/payments/online/initiate`, {
    method: 'POST',
    headers: authHeaders(1),
    body: JSON.stringify({ roomBookingId: booking.id, amount: '10000.00', paymentType: 'DEPOSIT', paymentMethod: 'CARD' }),
  });
  assert.equal(foreignRes.status, 404);

  // Guest 2 initiates sandbox checkout (10,000 deposit) -> PENDING
  const initRes = await fetch(`${base}/payments/online/initiate`, {
    method: 'POST',
    headers: authHeaders(2),
    body: JSON.stringify({ roomBookingId: booking.id, amount: '10000.00', paymentType: 'DEPOSIT', paymentMethod: 'CARD' }),
  });
  assert.equal(initRes.status, 201);
  const session = (await initRes.json()).data;
  assert.equal(session.payment.paymentStatus, 'PENDING');
  assert.match(session.orderId, /^PH-/);

  // Complete sandbox checkout -> COMPLETED
  const doneRes = await fetch(`${base}/payments/online/${session.payment.id}/complete`, {
    method: 'POST',
    headers: authHeaders(2),
    body: JSON.stringify({ outcome: 'SUCCESS', cardLast4: '4242', cardBrand: 'Visa' }),
  });
  assert.equal(doneRes.status, 200);
  assert.equal((await doneRes.json()).data.paymentStatus, 'COMPLETED');

  // Test PayHere md5sig webhook verification for remaining 23,000
  process.env.PAYHERE_MERCHANT_ID = '1220001';
  process.env.PAYHERE_MERCHANT_SECRET = 'test_payhere_secret';
  try {
    const init2 = await fetch(`${base}/payments/online/initiate`, {
      method: 'POST',
      headers: authHeaders(2),
      body: JSON.stringify({ roomBookingId: booking.id, amount: '23000.00', paymentType: 'FULL', paymentMethod: 'ONLINE' }),
    });
    assert.equal(init2.status, 201);
    const s2 = (await init2.json()).data;
    assert.equal(s2.mode, 'PAYHERE_SANDBOX');
    assert.ok(s2.payherePayload.hash);

    // Invalid signature -> 400
    const badWebhook = await fetch(`${base}/payments/payhere/notify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        merchant_id: '1220001',
        order_id: s2.orderId,
        payhere_amount: '23000.00',
        payhere_currency: 'LKR',
        status_code: '2',
        md5sig: 'INVALID',
      }),
    });
    assert.equal(badWebhook.status, 400);

    // Valid md5sig -> 200 COMPLETED
    const hashedSecret = crypto.createHash('md5').update('test_payhere_secret').digest('hex').toUpperCase();
    const validSig = crypto
      .createHash('md5')
      .update(`1220001${s2.orderId}23000.00LKR2${hashedSecret}`)
      .digest('hex')
      .toUpperCase();

    const okWebhook = await fetch(`${base}/payments/payhere/notify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        merchant_id: '1220001',
        order_id: s2.orderId,
        payhere_amount: '23000.00',
        payhere_currency: 'LKR',
        status_code: '2',
        md5sig: validSig,
        payment_id: 'PH-GW-9911',
        method: 'VISA',
      }),
    });
    assert.equal(okWebhook.status, 200);
    assert.equal((await okWebhook.json()).data.paymentStatus, 'COMPLETED');
  } finally {
    delete process.env.PAYHERE_MERCHANT_ID;
    delete process.env.PAYHERE_MERCHANT_SECRET;
  }
});
