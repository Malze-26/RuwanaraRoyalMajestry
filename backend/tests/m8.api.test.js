// Smoke test for Member 8 routes with a fake Prisma client (no database needed).
const test = require('node:test');
const assert = require('node:assert');
const Module = require('node:module');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test_secret';
const db = { offers: [], notes: [{ id: 1, userId: 5, isRead: false, title: 'Hi', message: 'm', type: 'SYSTEM', createdAt: new Date() }] };
const user = (id, role) => ({ id, email: `u${id}@x.lk`, isActive: true, role: { id: 1, name: role, permissions: {} }, customer: null, staff: null });

const fakePrisma = {
  user: { findUnique: async ({ where }) => (where.id === 5 ? user(5, 'CUSTOMER') : where.id === 9 ? user(9, 'STAFF') : null), count: async () => 2, findMany: async () => [] },
  offer: {
    findMany: async () => db.offers,
    findFirst: async ({ where }) => db.offers.find((o) => o.promoCode === where.promoCode) || null,
    create: async ({ data }) => { const o = { id: 1, ...data }; db.offers.push(o); return o; },
  },
  notification: {
    findMany: async ({ where }) => db.notes.filter((n) => n.userId === where.userId),
    count: async ({ where }) => db.notes.filter((n) => n.userId === where.userId).length,
    updateMany: async ({ where }) => ({ count: db.notes.filter((n) => n.id === where.id && n.userId === where.userId).length }),
  },
  $queryRaw: async () => 1,
};
const origLoad = Module._load;
Module._load = function (req, ...rest) {
  if (req === '@prisma/client') return { PrismaClient: function () { return fakePrisma; } };
  return origLoad.call(this, req, ...rest);
};

const app = require('../src/app');
let server; let base;
test.before(async () => { await new Promise((r) => { server = app.listen(0, r); }); base = `http://localhost:${server.address().port}/api/v1`; });
test.after(() => server.close());

const tok = (id) => ({ Authorization: `Bearer ${jwt.sign({ userId: id }, 'test_secret')}`, 'Content-Type': 'application/json' });

test('public offers list works without login', async () => {
  const r = await fetch(`${base}/offers`);
  assert.strictEqual(r.status, 200);
  assert.strictEqual((await r.json()).success, true);
});

test('notifications require login', async () => {
  assert.strictEqual((await fetch(`${base}/notifications`)).status, 401);
});

test('customer sees only own notifications; foreign id -> 404', async () => {
  const mine = await (await fetch(`${base}/notifications`, { headers: tok(5) })).json();
  assert.strictEqual(mine.data.items.length, 1);
  const other = await fetch(`${base}/notifications/1/read`, { method: 'PATCH', headers: tok(9) });
  assert.strictEqual(other.status, 404);
});

test('customer cannot create offers (403); staff can; invalid -> 400', async () => {
  const body = JSON.stringify({ title: 'Winter Deal', description: 'Ten percent off all rooms.', discountType: 'PERCENTAGE', discountValue: 10, validFrom: '2026-12-01', validTo: '2026-12-31' });
  assert.strictEqual((await fetch(`${base}/offers`, { method: 'POST', headers: tok(5), body })).status, 403);
  assert.strictEqual((await fetch(`${base}/offers`, { method: 'POST', headers: tok(9), body })).status, 201);
  assert.strictEqual((await fetch(`${base}/offers`, { method: 'POST', headers: tok(9), body: '{}' })).status, 400);
});

test('validate-code needs login, prices a live code, and 404s unknown / wrong service', async () => {
  db.offers.push({ id: 7, title: 'Xmas', promoCode: 'XMAS25', discountType: 'PERCENTAGE', discountValue: 25, applicableTo: 'ROOMS' });
  const q = (code, service) => fetch(`${base}/offers/validate-code?code=${code}&service=${service}&amount=40000`, { headers: tok(5) });
  assert.strictEqual((await fetch(`${base}/offers/validate-code?code=XMAS25&service=ROOMS&amount=1`)).status, 401);
  const ok = await (await q('XMAS25', 'ROOMS')).json();
  assert.strictEqual(ok.data.finalAmount, 30000);
  assert.strictEqual((await q('NOPE99', 'ROOMS')).status, 404);
  assert.strictEqual((await q('XMAS25', 'HALLS')).status, 404);
  assert.strictEqual((await fetch(`${base}/offers/validate-code?code=XMAS25&service=SPA&amount=1`, { headers: tok(5) })).status, 400);
});
