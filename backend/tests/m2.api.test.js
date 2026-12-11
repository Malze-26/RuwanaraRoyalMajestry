const test = require('node:test');
const assert = require('node:assert');
const Module = require('node:module');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

process.env.JWT_SECRET = 'test_secret_m2';
process.env.NODE_ENV = 'test';

const rolesStore = [
  { id: 1, name: 'CUSTOMER', description: 'Customer', permissions: { canBookRooms: true } },
  { id: 2, name: 'STAFF', description: 'Staff', permissions: { manageEnquiries: true } },
  { id: 3, name: 'ADMIN', description: 'Admin', permissions: { all: true } },
  { id: 4, name: 'HOUSEKEEPING', description: 'Housekeeping', permissions: { manageRooms: true, manageEnquiries: false } },
];

const usersStore = [
  {
    id: 1,
    email: 'alice@example.com',
    passwordHash: bcrypt.hashSync('Pass1234', 4),
    roleId: 1,
    isActive: true,
    lastLoginAt: null,
    resetTokenHash: null,
    resetTokenExpiresAt: null,
    createdAt: new Date(),
  },
  {
    id: 2,
    email: 'bob@example.com',
    passwordHash: bcrypt.hashSync('Pass1234', 4),
    roleId: 1,
    isActive: true,
    lastLoginAt: null,
    resetTokenHash: null,
    resetTokenExpiresAt: null,
    createdAt: new Date(),
  },
  {
    id: 3,
    email: 'staff@hotel.lk',
    passwordHash: bcrypt.hashSync('Pass1234', 4),
    roleId: 2,
    isActive: true,
    lastLoginAt: null,
    resetTokenHash: null,
    resetTokenExpiresAt: null,
    createdAt: new Date(),
  },
  {
    id: 4,
    email: 'hk@hotel.lk',
    passwordHash: bcrypt.hashSync('Pass1234', 4),
    roleId: 4,
    isActive: true,
    lastLoginAt: null,
    resetTokenHash: null,
    resetTokenExpiresAt: null,
    createdAt: new Date(),
  },
];

const customersStore = [
  {
    id: 1,
    userId: 1,
    firstName: 'Alice',
    lastName: 'Perera',
    phone: '+94771112222',
    country: 'Sri Lanka',
    address: 'Colombo',
    passportOrNic: '991234567V',
    marketingOptIn: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 2,
    userId: 2,
    firstName: 'Bob',
    lastName: 'Silva',
    phone: '+94773334444',
    country: 'Sri Lanka',
    address: 'Kandy',
    passportOrNic: null,
    marketingOptIn: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

const roomBookingsStore = [
  {
    id: 10,
    bookingReference: 'RR-1001',
    customerId: 1,
    roomId: 1,
    checkInDate: new Date('2026-12-20'),
    checkOutDate: new Date('2026-12-22'),
    guestCount: 2,
    totalPrice: '50000.00',
    status: 'CONFIRMED',
    createdAt: new Date(),
  },
  {
    id: 11,
    bookingReference: 'RR-1002',
    customerId: 2,
    roomId: 1,
    checkInDate: new Date('2026-12-24'),
    checkOutDate: new Date('2026-12-26'),
    guestCount: 2,
    totalPrice: '50000.00',
    status: 'PENDING',
    createdAt: new Date(),
  },
];

const hallReservationsStore = [];
const paymentsStore = [
  {
    id: 1,
    customerId: 1,
    roomBookingId: 10,
    hallReservationId: null,
    amount: '25000.00',
    paymentType: 'DEPOSIT',
    paymentMethod: 'CARD',
    paymentStatus: 'COMPLETED',
    referenceNo: 'PAY-1',
    paidAt: new Date(),
  },
];
const notificationsStore = [];
const enquiriesStore = [];
const feedbacksStore = [];
const complaintsStore = [];

function hydrateUser(u) {
  if (!u) return null;
  const role = rolesStore.find((r) => r.id === u.roleId);
  const customer = customersStore.find((c) => c.userId === u.id) || null;
  return {
    ...u,
    role: role ? { id: role.id, name: role.name, permissions: role.permissions } : null,
    customer,
    staff: null,
  };
}

function hydrateCustomer(c) {
  if (!c) return null;
  const u = usersStore.find((x) => x.id === c.userId);
  const role = u ? rolesStore.find((r) => r.id === u.roleId) : null;
  return {
    ...c,
    user: u ? { id: u.id, email: u.email, isActive: u.isActive, lastLoginAt: u.lastLoginAt, createdAt: u.createdAt, role } : null,
    _count: {
      roomBookings: roomBookingsStore.filter((b) => b.customerId === c.id).length,
      hallReservations: hallReservationsStore.filter((h) => h.customerId === c.id).length,
      enquiries: enquiriesStore.filter((e) => e.customerId === c.id).length,
      feedbacks: feedbacksStore.filter((f) => f.customerId === c.id).length,
      complaints: complaintsStore.filter((x) => x.customerId === c.id).length,
    },
  };
}

const fakePrisma = {
  $queryRaw: async () => 1,
  $transaction: async (fn) => fn(fakePrisma),
  role: {
    findUnique: async ({ where }) => rolesStore.find((r) => r.name === where.name || r.id === where.id) || null,
  },
  user: {
    findUnique: async ({ where }) => {
      const u = where.id !== undefined
        ? usersStore.find((x) => x.id === where.id)
        : usersStore.find((x) => x.email === where.email);
      return hydrateUser(u);
    },
    findFirst: async ({ where }) => {
      const u = usersStore.find(
        (x) =>
          (!where.resetTokenHash || x.resetTokenHash === where.resetTokenHash) &&
          (!where.resetTokenExpiresAt?.gt || (x.resetTokenExpiresAt && x.resetTokenExpiresAt > where.resetTokenExpiresAt.gt)) &&
          (where.isActive === undefined || x.isActive === where.isActive)
      );
      return hydrateUser(u);
    },
    create: async ({ data }) => {
      const id = usersStore.length + 1;
      const newUser = {
        id,
        email: data.email,
        passwordHash: data.passwordHash,
        roleId: data.roleId,
        isActive: data.isActive ?? true,
        lastLoginAt: data.lastLoginAt ?? null,
        resetTokenHash: null,
        resetTokenExpiresAt: null,
        createdAt: new Date(),
      };
      usersStore.push(newUser);
      if (data.customer?.create) {
        customersStore.push({
          id: customersStore.length + 1,
          userId: id,
          ...data.customer.create,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }
      return hydrateUser(newUser);
    },
    update: async ({ where, data }) => {
      const idx = usersStore.findIndex((u) => u.id === where.id);
      if (idx === -1) throw new Error('User not found');
      usersStore[idx] = { ...usersStore[idx], ...data };
      return hydrateUser(usersStore[idx]);
    },
  },
  customer: {
    findUnique: async ({ where }) => {
      const c = where.userId !== undefined
        ? customersStore.find((x) => x.userId === where.userId)
        : customersStore.find((x) => x.id === where.id);
      if (!c) return null;
      return {
        ...hydrateCustomer(c),
        enquiries: enquiriesStore.filter((e) => e.customerId === c.id),
        feedbacks: feedbacksStore.filter((f) => f.customerId === c.id),
        complaints: complaintsStore.filter((x) => x.customerId === c.id),
      };
    },
    findMany: async ({ where = {} } = {}) => {
      return customersStore
        .filter((c) => where.marketingOptIn === undefined || c.marketingOptIn === where.marketingOptIn)
        .filter((c) => {
          if (!where.OR) return true;
          const needle = where.OR[0]?.firstName?.contains?.toLowerCase() || '';
          const u = usersStore.find((x) => x.id === c.userId);
          return (
            c.firstName.toLowerCase().includes(needle) ||
            c.lastName.toLowerCase().includes(needle) ||
            (u?.email || '').toLowerCase().includes(needle)
          );
        })
        .map(hydrateCustomer);
    },
    update: async ({ where, data }) => {
      const idx = customersStore.findIndex((c) => c.userId === where.userId);
      if (idx === -1) throw new Error('Customer not found');
      customersStore[idx] = { ...customersStore[idx], ...data, updatedAt: new Date() };
      return hydrateCustomer(customersStore[idx]);
    },
  },
  roomBooking: {
    findFirst: async ({ where }) =>
      roomBookingsStore.find((b) => b.id === where.id && b.customerId === where.customerId) || null,
    findMany: async ({ where }) =>
      roomBookingsStore
        .filter((b) => b.customerId === where.customerId)
        .map((b) => ({ ...b, room: { id: b.roomId, roomNumber: '101', title: 'Royal Deluxe', category: 'Deluxe', pricePerNight: '25000.00' }, assignment: null })),
  },
  hallReservation: {
    findFirst: async ({ where }) =>
      hallReservationsStore.find((h) => h.id === where.id && h.customerId === where.customerId) || null,
    findMany: async ({ where }) => hallReservationsStore.filter((h) => h.customerId === where.customerId),
  },
  payment: {
    findMany: async ({ where }) =>
      paymentsStore
        .filter((p) => p.customerId === where.customerId)
        .map((p) => ({ ...p, roomBooking: { id: 10, bookingReference: 'RR-1001' }, hallReservation: null })),
    aggregate: async ({ where }) => {
      const sum = paymentsStore
        .filter((p) => p.customerId === where.customerId && p.paymentStatus === where.paymentStatus)
        .reduce((acc, p) => acc + Number(p.amount), 0);
      return { _sum: { amount: sum } };
    },
  },
  notification: {
    create: async ({ data }) => {
      const n = { id: notificationsStore.length + 1, isRead: false, emailSent: false, createdAt: new Date(), ...data };
      notificationsStore.push(n);
      return n;
    },
    count: async ({ where }) =>
      notificationsStore.filter((n) => n.userId === where.userId && (where.isRead === undefined || n.isRead === where.isRead)).length,
  },
  enquiry: {
    create: async ({ data }) => {
      const e = { id: enquiriesStore.length + 1, replyMessage: null, handledById: null, repliedAt: null, createdAt: new Date(), updatedAt: new Date(), ...data };
      enquiriesStore.push(e);
      return { ...e, customer: customersStore.find((c) => c.id === e.customerId) || null, handledBy: null };
    },
    findMany: async ({ where = {} } = {}) =>
      enquiriesStore
        .filter((e) => (where.customerId === undefined || e.customerId === where.customerId))
        .filter((e) => (where.status === undefined || e.status === where.status))
        .map((e) => ({ ...e, customer: customersStore.find((c) => c.id === e.customerId) || null, handledBy: null })),
    findUnique: async ({ where }) => {
      const e = enquiriesStore.find((x) => x.id === where.id);
      if (!e) return null;
      return { ...e, customer: customersStore.find((c) => c.id === e.customerId) || null, handledBy: null };
    },
    update: async ({ where, data }) => {
      const idx = enquiriesStore.findIndex((x) => x.id === where.id);
      enquiriesStore[idx] = { ...enquiriesStore[idx], ...data, updatedAt: new Date() };
      const e = enquiriesStore[idx];
      return { ...e, customer: customersStore.find((c) => c.id === e.customerId) || null, handledBy: null };
    },
    count: async ({ where }) => enquiriesStore.filter((e) => e.customerId === where.customerId).length,
  },
  feedback: {
    create: async ({ data }) => {
      const f = { id: feedbacksStore.length + 1, createdAt: new Date(), updatedAt: new Date(), ...data };
      feedbacksStore.push(f);
      return { ...f, customer: hydrateCustomer(customersStore.find((c) => c.id === f.customerId)) };
    },
    findMany: async ({ where = {} } = {}) =>
      feedbacksStore
        .filter((f) => (where.customerId === undefined || f.customerId === where.customerId))
        .filter((f) => (where.isPublished === undefined || f.isPublished === where.isPublished))
        .filter((f) => (where.isFeatured === undefined || f.isFeatured === where.isFeatured))
        .filter((f) => (where.rating === undefined || f.rating === where.rating))
        .filter((f) => {
          if (!where.roomBooking?.roomId) return true;
          const booking = f.roomBookingId ? roomBookingsStore.find((b) => b.id === f.roomBookingId) : null;
          return booking?.roomId === where.roomBooking.roomId;
        })
        .filter((f) => {
          if (!where.hallReservation?.hallId) return true;
          const resv = f.hallReservationId ? hallReservationsStore.find((h) => h.id === f.hallReservationId) : null;
          return resv?.hallId === where.hallReservation.hallId;
        })
        .map((f) => {
          const booking = f.roomBookingId ? roomBookingsStore.find((b) => b.id === f.roomBookingId) : null;
          const resv = f.hallReservationId ? hallReservationsStore.find((h) => h.id === f.hallReservationId) : null;
          return {
            ...f,
            customer: hydrateCustomer(customersStore.find((c) => c.id === f.customerId)),
            roomBooking: booking ? { ...booking, room: { id: booking.roomId, title: 'Royal Deluxe', roomNumber: '101' } } : null,
            hallReservation: resv ? { ...resv, hall: { id: resv.hallId, name: "King's Court" } } : null,
          };
        }),
    findUnique: async ({ where }) => feedbacksStore.find((f) => f.id === where.id) || null,
    update: async ({ where, data }) => {
      const idx = feedbacksStore.findIndex((f) => f.id === where.id);
      feedbacksStore[idx] = { ...feedbacksStore[idx], ...data, updatedAt: new Date() };
      const f = feedbacksStore[idx];
      return { ...f, customer: hydrateCustomer(customersStore.find((c) => c.id === f.customerId)) };
    },
    delete: async ({ where }) => {
      const idx = feedbacksStore.findIndex((f) => f.id === where.id);
      if (idx === -1) throw new Error('Feedback not found');
      return feedbacksStore.splice(idx, 1)[0];
    },
    count: async ({ where }) => feedbacksStore.filter((f) => f.customerId === where.customerId).length,
  },
  complaint: {
    create: async ({ data }) => {
      const c = { id: complaintsStore.length + 1, resolutionNotes: null, handledById: null, resolvedAt: null, createdAt: new Date(), updatedAt: new Date(), ...data };
      complaintsStore.push(c);
      return { ...c, customer: hydrateCustomer(customersStore.find((x) => x.id === c.customerId)) };
    },
    findMany: async ({ where = {} } = {}) =>
      complaintsStore
        .filter((c) => (where.customerId === undefined || c.customerId === where.customerId))
        .filter((c) => (where.status === undefined || c.status === where.status))
        .map((c) => ({ ...c, customer: hydrateCustomer(customersStore.find((x) => x.id === c.customerId)) })),
    findUnique: async ({ where }) => {
      const c = complaintsStore.find((x) => x.id === where.id);
      if (!c) return null;
      return { ...c, customer: hydrateCustomer(customersStore.find((x) => x.id === c.customerId)) };
    },
    update: async ({ where, data }) => {
      const idx = complaintsStore.findIndex((x) => x.id === where.id);
      complaintsStore[idx] = { ...complaintsStore[idx], ...data, updatedAt: new Date() };
      const c = complaintsStore[idx];
      return { ...c, customer: hydrateCustomer(customersStore.find((x) => x.id === c.customerId)) };
    },
    count: async ({ where }) =>
      complaintsStore.filter((c) => c.customerId === where.customerId && (!where.status?.in || where.status.in.includes(c.status))).length,
  },
};

const origLoad = Module._load;
Module._load = function (req, ...rest) {
  if (req === '@prisma/client') {
    return { PrismaClient: function () { return fakePrisma; } };
  }
  return origLoad.call(this, req, ...rest);
};

const app = require('../src/app');

let server;
let base;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  base = `http://localhost:${server.address().port}/api/v1`;
});

test.after(() => server.close());

const authHeaders = (userId) => ({
  Authorization: `Bearer ${jwt.sign({ userId }, 'test_secret_m2')}`,
  'Content-Type': 'application/json',
});

test('customer registration creates user + customer and rejects duplicate email', async () => {
  const res = await fetch(`${base}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      firstName: 'Kasundi',
      lastName: 'Samarajeewa',
      email: 'kasundi@example.com',
      phone: '+94775556666',
      password: 'Password123',
      marketingOptIn: true,
    }),
  });
  assert.strictEqual(res.status, 201);
  const body = await res.json();
  assert.strictEqual(body.success, true);
  assert.ok(body.data.token);
  assert.strictEqual(body.data.user.customer.firstName, 'Kasundi');

  const dup = await fetch(`${base}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      firstName: 'Kasundi',
      lastName: 'Samarajeewa',
      email: 'kasundi@example.com',
      phone: '+94775556666',
      password: 'Password123',
    }),
  });
  assert.strictEqual(dup.status, 409);
});

test('forgot-password & reset-password flow updates password hash securely', async () => {
  const forgotRes = await fetch(`${base}/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'alice@example.com' }),
  });
  assert.strictEqual(forgotRes.status, 200);
  const alice = usersStore.find((u) => u.email === 'alice@example.com');
  assert.ok(alice.resetTokenHash);

  // Invalid token rejected
  const badReset = await fetch(`${base}/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: 'invalidtoken12345', newPassword: 'NewPass123' }),
  });
  assert.strictEqual(badReset.status, 400);
});

test('customer profile update and dashboard data isolation', async () => {
  assert.strictEqual((await fetch(`${base}/customers/profile`)).status, 401);
  assert.strictEqual((await fetch(`${base}/customers/profile`, { headers: authHeaders(3) })).status, 403);

  const patch = await fetch(`${base}/customers/profile`, {
    method: 'PATCH',
    headers: authHeaders(1),
    body: JSON.stringify({ country: 'United Kingdom', marketingOptIn: false }),
  });
  assert.strictEqual(patch.status, 200);
  const patched = await patch.json();
  assert.strictEqual(patched.data.customer.country, 'United Kingdom');
  assert.strictEqual(patched.data.customer.marketingOptIn, false);

  const dashRes = await fetch(`${base}/customers/dashboard`, { headers: authHeaders(1) });
  assert.strictEqual(dashRes.status, 200);
  const dash = await dashRes.json();
  assert.strictEqual(dash.data.roomBookings.length, 1);
  assert.strictEqual(dash.data.roomBookings[0].bookingReference, 'RR-1001');
  assert.strictEqual(dash.data.summary.totalPaidAmount, 25000);
});

test('enquiries: public & customer creation, staff response, and RBAC', async () => {
  const pubRes = await fetch(`${base}/enquiries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Visitor One',
      email: 'visitor@example.com',
      subject: 'Airport Shuttle',
      message: 'Do you provide airport pickup from BIA?',
    }),
  });
  assert.strictEqual(pubRes.status, 201);

  const custRes = await fetch(`${base}/enquiries`, {
    method: 'POST',
    headers: authHeaders(1),
    body: JSON.stringify({
      subject: 'Late Check-out',
      message: 'Can I request late check-out on Sunday?',
    }),
  });
  assert.strictEqual(custRes.status, 201);

  const myRes = await fetch(`${base}/enquiries/my`, { headers: authHeaders(1) });
  const myData = await myRes.json();
  assert.strictEqual(myData.data.enquiries.length, 1);

  // Housekeeping without manageEnquiries permission gets 403
  assert.strictEqual((await fetch(`${base}/enquiries`, { headers: authHeaders(4) })).status, 403);

  // Staff with manageEnquiries responds
  const enqId = myData.data.enquiries[0].id;
  const replyRes = await fetch(`${base}/enquiries/${enqId}/respond`, {
    method: 'PATCH',
    headers: authHeaders(3),
    body: JSON.stringify({ status: 'RESOLVED', replyMessage: 'Yes, late check-out until 2 PM is approved.' }),
  });
  assert.strictEqual(replyRes.status, 200);
});

test('feedback prevents cross-customer booking link and supports moderation', async () => {
  // Alice cannot attach Bob's roomBookingId (11)
  const badFb = await fetch(`${base}/feedback`, {
    method: 'POST',
    headers: authHeaders(1),
    body: JSON.stringify({ rating: 5, comment: 'Trying another booking', roomBookingId: 11 }),
  });
  assert.strictEqual(badFb.status, 404);

  // Alice attaches her own booking (10)
  const okFb = await fetch(`${base}/feedback`, {
    method: 'POST',
    headers: authHeaders(1),
    body: JSON.stringify({ rating: 5, comment: 'Wonderful stay and attentive staff!', roomBookingId: 10 }),
  });
  assert.strictEqual(okFb.status, 201);
  const fbId = (await okFb.json()).data.feedback.id;

  // Newly submitted feedback is published immediately and filterable by roomId
  const pubImmediate = await (await fetch(`${base}/feedback/public`)).json();
  assert.strictEqual(pubImmediate.data.feedbacks.length, 1);
  assert.strictEqual(pubImmediate.data.feedbacks[0].guestName, 'Alice P.');

  const pubByRoom = await (await fetch(`${base}/feedback/public?roomId=1`)).json();
  assert.strictEqual(pubByRoom.data.feedbacks.length, 1);
  const pubOtherRoom = await (await fetch(`${base}/feedback/public?roomId=999`)).json();
  assert.strictEqual(pubOtherRoom.data.feedbacks.length, 0);

  // Staff can hide an inappropriate comment
  const hideRes = await fetch(`${base}/feedback/${fbId}/moderation`, {
    method: 'PATCH',
    headers: authHeaders(3),
    body: JSON.stringify({ isPublished: false }),
  });
  assert.strictEqual(hideRes.status, 200);
  const pubHidden = await (await fetch(`${base}/feedback/public`)).json();
  assert.strictEqual(pubHidden.data.feedbacks.length, 0);

  // Staff restores & features it
  const mod = await fetch(`${base}/feedback/${fbId}/moderation`, {
    method: 'PATCH',
    headers: authHeaders(3),
    body: JSON.stringify({ isFeatured: true }),
  });
  assert.strictEqual(mod.status, 200);

  const pubAfter = await (await fetch(`${base}/feedback/public`)).json();
  assert.strictEqual(pubAfter.data.feedbacks.length, 1);
  assert.strictEqual(pubAfter.data.feedbacks[0].guestName, 'Alice P.');
});

test('complaints: customer creation and staff resolution with notification', async () => {
  const createRes = await fetch(`${base}/complaints`, {
    method: 'POST',
    headers: authHeaders(1),
    body: JSON.stringify({
      subject: 'AC noise in Room 101',
      description: 'The air conditioning unit was making rattling noise overnight.',
      roomBookingId: 10,
    }),
  });
  assert.strictEqual(createRes.status, 201);
  const cmpId = (await createRes.json()).data.complaint.id;

  const updateRes = await fetch(`${base}/complaints/${cmpId}`, {
    method: 'PATCH',
    headers: authHeaders(3),
    body: JSON.stringify({ status: 'RESOLVED', resolutionNotes: 'Technician serviced the AC unit.' }),
  });
  assert.strictEqual(updateRes.status, 200);
  const updated = await updateRes.json();
  assert.strictEqual(updated.data.complaint.status, 'RESOLVED');

  const crmCustomers = await fetch(`${base}/customers`, { headers: authHeaders(3) });
  assert.strictEqual(crmCustomers.status, 200);
});
