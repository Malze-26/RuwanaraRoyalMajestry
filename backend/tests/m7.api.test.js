const test = require('node:test');
const assert = require('node:assert');
const Module = require('node:module');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test_secret_m7';

const rolesStore = [
  {
    id: 1,
    name: 'CUSTOMER',
    description: 'Customer',
    permissions: { canBookRooms: true },
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 2,
    name: 'STAFF',
    description: 'Staff',
    permissions: { manageBookings: true, viewReports: true, manageStaff: false },
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 3,
    name: 'ADMIN',
    description: 'Administrator',
    permissions: { all: true },
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 4,
    name: 'HOUSEKEEPING',
    description: 'Limited staff',
    permissions: { manageRooms: true, viewReports: false, manageStaff: false },
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

const usersStore = [
  { id: 1, email: 'cust@hotel.lk', passwordHash: 'hash', roleId: 1, isActive: true, lastLoginAt: null, createdAt: new Date() },
  { id: 2, email: 'staff@hotel.lk', passwordHash: 'hash', roleId: 2, isActive: true, lastLoginAt: null, createdAt: new Date() },
  { id: 3, email: 'admin@hotel.lk', passwordHash: 'hash', roleId: 3, isActive: true, lastLoginAt: null, createdAt: new Date() },
  { id: 4, email: 'hk@hotel.lk', passwordHash: 'hash', roleId: 4, isActive: true, lastLoginAt: null, createdAt: new Date() },
];

const staffStore = [
  {
    id: 1,
    userId: 3,
    employeeCode: 'EMP-001',
    firstName: 'System',
    lastName: 'Admin',
    phone: '+94110000000',
    department: 'Administration',
    position: 'GM',
    joinedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

const attachRole = (u) => {
  if (!u) return null;
  const role = rolesStore.find((r) => r.id === u.roleId);
  const staff = staffStore.find((s) => s.userId === u.id) || null;
  return {
    id: u.id,
    email: u.email,
    isActive: u.isActive,
    role: { id: role.id, name: role.name, permissions: role.permissions },
    customer: null,
    staff,
  };
};

const enrichStaff = (s) => {
  const u = usersStore.find((x) => x.id === s.userId);
  const role = rolesStore.find((r) => r.id === u.roleId);
  return {
    ...s,
    user: {
      id: u.id,
      email: u.email,
      isActive: u.isActive,
      lastLoginAt: u.lastLoginAt,
      createdAt: u.createdAt,
      role,
    },
  };
};

const fakePrisma = {
  user: {
    findUnique: async ({ where, select }) => {
      const found = where.id !== undefined
        ? usersStore.find((u) => u.id === where.id)
        : usersStore.find((u) => u.email === where.email);
      if (!found) return null;
      if (select && select.role) {
        const withRole = attachRole(found);
        if (select.passwordHash) withRole.passwordHash = found.passwordHash;
        return withRole;
      }
      return found;
    },
    create: async ({ data }) => {
      const id = usersStore.length + 1;
      const user = {
        id,
        email: data.email,
        passwordHash: data.passwordHash,
        roleId: data.roleId,
        isActive: data.isActive ?? true,
        lastLoginAt: null,
        createdAt: new Date(),
      };
      usersStore.push(user);
      if (data.staff?.create) {
        const sid = staffStore.length + 1;
        const staff = {
          id: sid,
          userId: id,
          ...data.staff.create,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        staffStore.push(staff);
        return { staff: enrichStaff(staff) };
      }
      return user;
    },
    update: async ({ where, data }) => {
      const u = usersStore.find((x) => x.id === where.id);
      Object.assign(u, data);
      return u;
    },
  },
  role: {
    findMany: async () => rolesStore.map((r) => ({ ...r, _count: { users: usersStore.filter((u) => u.roleId === r.id).length } })),
    findUnique: async ({ where }) => {
      const r = where.id !== undefined
        ? rolesStore.find((x) => x.id === where.id)
        : rolesStore.find((x) => x.name === where.name);
      if (!r) return null;
      return { ...r, _count: { users: usersStore.filter((u) => u.roleId === r.id).length } };
    },
    create: async ({ data }) => {
      const r = { id: rolesStore.length + 1, ...data, createdAt: new Date(), updatedAt: new Date() };
      rolesStore.push(r);
      return { ...r, _count: { users: 0 } };
    },
    update: async ({ where, data }) => {
      const r = rolesStore.find((x) => x.id === where.id);
      Object.assign(r, data, { updatedAt: new Date() });
      return { ...r, _count: { users: usersStore.filter((u) => u.roleId === r.id).length } };
    },
    delete: async ({ where }) => {
      const idx = rolesStore.findIndex((x) => x.id === where.id);
      const [removed] = rolesStore.splice(idx, 1);
      return removed;
    },
  },
  staff: {
    findMany: async () => staffStore.map(enrichStaff),
    findUnique: async ({ where }) => {
      const s = where.id !== undefined
        ? staffStore.find((x) => x.id === where.id)
        : staffStore.find((x) => x.employeeCode === where.employeeCode);
      return s ? enrichStaff(s) : null;
    },
    update: async ({ where, data }) => {
      const s = staffStore.find((x) => x.id === where.id);
      Object.assign(s, data, { updatedAt: new Date() });
      return enrichStaff(s);
    },
  },
  roomBooking: {
    groupBy: async () => [{ status: 'PENDING', _count: { id: 2 } }, { status: 'CONFIRMED', _count: { id: 1 } }],
    findMany: async () => [
      {
        id: 1,
        bookingReference: 'RB-1001',
        checkInDate: new Date('2026-12-05T00:00:00.000Z'),
        checkOutDate: new Date('2026-12-07T00:00:00.000Z'),
        guestCount: 2,
        totalPrice: '50000.00',
        discountAmount: '0.00',
        status: 'CONFIRMED',
        createdAt: new Date(),
        customer: { id: 1, firstName: 'Nimal', lastName: 'Perera', phone: '0771234567' },
        room: { id: 1, roomNumber: '101', title: 'Royal Deluxe', category: 'Deluxe' },
        payments: [{ amount: '20000.00', paymentType: 'DEPOSIT' }],
      },
    ],
  },
  hallReservation: {
    groupBy: async () => [{ status: 'CONFIRMED', _count: { id: 1 } }],
    findMany: async () => [
      {
        id: 1,
        reservationReference: 'HR-2001',
        eventType: 'Wedding',
        eventDate: new Date('2026-12-20T00:00:00.000Z'),
        startTime: new Date('1970-01-01T10:00:00.000Z'),
        endTime: new Date('1970-01-01T18:00:00.000Z'),
        guestCount: 200,
        totalPrice: '300000.00',
        status: 'CONFIRMED',
        createdAt: new Date(),
        customer: { id: 1, firstName: 'Nimal', lastName: 'Perera', phone: '0771234567' },
        hall: { id: 1, name: 'Grand Ballroom', type: 'WEDDING' },
        payments: [{ amount: '100000.00', paymentType: 'DEPOSIT' }],
      },
    ],
  },
  room: {
    groupBy: async () => [{ status: 'AVAILABLE', _count: { id: 5 } }],
    count: async () => 5,
  },
  payment: {
    findMany: async () => [
      {
        id: 1,
        amount: '20000.00',
        paymentType: 'DEPOSIT',
        paymentMethod: 'CARD',
        paymentStatus: 'COMPLETED',
        roomBookingId: 1,
        hallReservationId: null,
      },
      {
        id: 2,
        amount: '100000.00',
        paymentType: 'DEPOSIT',
        paymentMethod: 'BANK_TRANSFER',
        paymentStatus: 'COMPLETED',
        roomBookingId: null,
        hallReservationId: 1,
      },
    ],
  },
  customer: {
    count: async () => 12,
    findMany: async () => [
      {
        id: 1,
        firstName: 'Nimal',
        lastName: 'Perera',
        country: 'Sri Lanka',
        user: { email: 'nimal@example.com' },
        roomBookings: [{ status: 'CONFIRMED', totalPrice: '50000.00' }],
        hallReservations: [{ status: 'CONFIRMED', totalPrice: '300000.00' }],
      },
    ],
  },
  enquiry: { count: async () => 3 },
  complaint: { count: async () => 1 },
  $transaction: async (fn) => fn(fakePrisma),
  $queryRaw: async () => 1,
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
  Authorization: `Bearer ${jwt.sign({ userId }, 'test_secret_m7')}`,
  'Content-Type': 'application/json',
});

test('unauthenticated requests to Member 7 endpoints return 401', async () => {
  for (const path of ['/roles', '/staff', '/reports/overview', '/reports/summary']) {
    const res = await fetch(`${base}${path}`);
    assert.strictEqual(res.status, 401, `${path} should require auth`);
  }
});

test('customer is blocked with 403 on all Member 7 endpoints', async () => {
  for (const path of ['/roles', '/staff', '/reports/overview', '/reports/summary']) {
    const res = await fetch(`${base}${path}`, { headers: authHeaders(1) });
    assert.strictEqual(res.status, 403, `${path} should reject customer`);
  }
});

test('staff permissions control access to roles, staff, overview, and reports', async () => {
  assert.strictEqual((await fetch(`${base}/roles`, { headers: authHeaders(2) })).status, 403);
  assert.strictEqual((await fetch(`${base}/staff`, { headers: authHeaders(2) })).status, 403);
  assert.strictEqual((await fetch(`${base}/reports/overview`, { headers: authHeaders(2) })).status, 200);
  assert.strictEqual((await fetch(`${base}/reports/summary`, { headers: authHeaders(2) })).status, 200);
  assert.strictEqual((await fetch(`${base}/reports/summary`, { headers: authHeaders(4) })).status, 403);
});

test('admin can create/update roles and create/update staff without leaking passwordHash', async () => {
  const createRoleRes = await fetch(`${base}/roles`, {
    method: 'POST',
    headers: authHeaders(3),
    body: JSON.stringify({
      name: 'receptionist',
      description: 'Front desk staff',
      permissions: { manageBookings: true, viewReports: false },
    }),
  });
  assert.strictEqual(createRoleRes.status, 201);
  const roleJson = await createRoleRes.json();
  assert.strictEqual(roleJson.data.role.name, 'RECEPTIONIST');

  const createStaffRes = await fetch(`${base}/staff`, {
    method: 'POST',
    headers: authHeaders(3),
    body: JSON.stringify({
      email: 'frontdesk@hotel.lk',
      password: 'Password123',
      roleId: roleJson.data.role.id,
      employeeCode: 'emp-009',
      firstName: 'Kasun',
      lastName: 'Silva',
      phone: '+94771234567',
      department: 'Front Office',
      position: 'Receptionist',
      joinedAt: '2026-12-01',
    }),
  });
  assert.strictEqual(createStaffRes.status, 201);
  const staffJson = await createStaffRes.json();
  assert.strictEqual(staffJson.data.staff.employeeCode, 'EMP-009');
  assert.strictEqual(staffJson.data.staff.passwordHash, undefined);

  const selfDeactivateRes = await fetch(`${base}/staff/1`, {
    method: 'PATCH',
    headers: authHeaders(3),
    body: JSON.stringify({ isActive: false }),
  });
  assert.strictEqual(selfDeactivateRes.status, 400);
});

test('reports summary validates date range and returns exact decimal aggregates', async () => {
  const badRange = await fetch(`${base}/reports/summary?from=2026-12-10&to=2026-12-01`, {
    headers: authHeaders(3),
  });
  assert.strictEqual(badRange.status, 400);

  const okRes = await fetch(`${base}/reports/summary?from=2026-12-01&to=2026-12-31`, {
    headers: authHeaders(3),
  });
  assert.strictEqual(okRes.status, 200);
  const json = await okRes.json();
  assert.strictEqual(json.data.revenue.netRevenue, '120000.00');
  assert.strictEqual(json.data.revenue.totalOutstandingBalance, '230000.00');
  assert.strictEqual(json.data.customers.repeatCustomersCount, 1);
});

test('created staff user can login via /auth/login and fetch /auth/me', async () => {
  const badLogin = await fetch(`${base}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'frontdesk@hotel.lk', password: 'WrongPassword1' }),
  });
  assert.strictEqual(badLogin.status, 401);

  const loginRes = await fetch(`${base}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'frontdesk@hotel.lk', password: 'Password123' }),
  });
  assert.strictEqual(loginRes.status, 200);
  const loginJson = await loginRes.json();
  assert.ok(loginJson.data.token);
  assert.strictEqual(loginJson.data.user.email, 'frontdesk@hotel.lk');
  assert.strictEqual(loginJson.data.user.passwordHash, undefined);
  assert.strictEqual(loginJson.data.user.role.name, 'RECEPTIONIST');

  const meRes = await fetch(`${base}/auth/me`, {
    headers: { Authorization: `Bearer ${loginJson.data.token}` },
  });
  assert.strictEqual(meRes.status, 200);
  const meJson = await meRes.json();
  assert.strictEqual(meJson.data.user.email, 'frontdesk@hotel.lk');
});
