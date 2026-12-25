import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, describe, test } from 'node:test';
import { createApp } from '../src/app.js';
import { createBlobStore } from '../src/blobStore.js';
import { CATALOG_FILE } from '../src/paths.js';
import { createSqliteStore } from '../src/sqliteStore.js';
import { fakeBlob } from './fakeBlob.js';

const catalog = JSON.parse(readFileSync(CATALOG_FILE, 'utf8'));
const customer = {
  name: 'Test Buyer', email: 'buyer@example.com', phone: '9876543210',
  address: '1 Test Street', city: 'Pune', pincode: '411001',
};
const adminPassword = 'correct horse battery';
const account = (email) => ({ name: 'Asha', email, password: 'longenough' });

// The local store and the Vercel store must behave the same way.
const stores = {
  sqlite: createSqliteStore(':memory:'),
  blob: createBlobStore(fakeBlob()),
};

for (const [name, store] of Object.entries(stores)) describe(name, () => {
  let server;
  let base;

  before(async () => {
    server = createApp({ store, catalog, adminPassword, saveSubmissions: true, limitRequests: false }).listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    base = `http://localhost:${server.address().port}/api`;
  });
  after(() => server.close());

  async function call(method, path, body, cookie) {
    const res = await fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) },
      body: body && JSON.stringify(body),
    });
    const raw = await res.text();
    return {
      status: res.status,
      body: raw ? JSON.parse(raw) : null,
      setCookie: res.headers.get('set-cookie'),
      cookie: res.headers.get('set-cookie')?.split(';')[0],
    };
  }

  test('signing up starts a session that logging out ends', async () => {
    const signup = await call('POST', '/signup', account('Asha@Example.com'));
    assert.equal(signup.status, 201);
    assert.match(signup.setCookie, /HttpOnly/);
    assert.equal((await call('GET', '/me', null, signup.cookie)).body.user.email, 'asha@example.com');

    await call('POST', '/logout', {}, signup.cookie);
    assert.equal((await call('GET', '/me', null, signup.cookie)).body.user, null);
  });

  test('login accepts the right password only', async () => {
    await call('POST', '/signup', account('login@example.com'));
    assert.equal((await call('POST', '/login', { email: 'login@example.com', password: 'wrong' })).status, 401);
    assert.equal((await call('POST', '/login', { email: 'nobody@example.com', password: 'longenough' })).status, 401);
    assert.equal((await call('POST', '/login', { email: 'LOGIN@example.com', password: 'longenough' })).status, 200);
  });

  test('an email can only sign up once', async () => {
    await call('POST', '/signup', account('twice@example.com'));
    const second = await call('POST', '/signup', account('twice@example.com'));
    assert.equal(second.status, 409);
    assert.ok(second.body.errors.email);
  });

  test('order totals use catalogue prices, whatever the browser sends', async () => {
    const [product] = catalog;
    const items = [{ id: product.id, size: product.sizes[0], quantity: 2, price: 1 }];
    const res = await call('POST', '/orders', { customer, items });
    assert.equal(res.status, 201);
    assert.equal(res.body.order.total, product.price * 2);
  });

  test('orders with bad lines or missing details are refused', async () => {
    const good = { id: catalog[0].id, size: catalog[0].sizes[0], quantity: 1 };
    const hidden = { ...catalog[0], id: 9998, hidden: true };
    catalog.push(hidden);
    const bad = [{ ...good, id: 9999 }, { ...good, id: hidden.id, size: hidden.sizes[0] }, { ...good, size: 'XXXL' }, { ...good, quantity: -1 }, { ...good, quantity: 1.5 }, null];
    for (const line of bad) {
      const res = await call('POST', '/orders', { customer, items: [line] });
      assert.equal(res.status, 400);
      assert.ok(res.body.errors.items);
    }
    assert.ok((await call('POST', '/orders', { customer, items: [] })).body.errors.items);
    const noPhone = await call('POST', '/orders', { customer: { ...customer, phone: '' }, items: [good] });
    assert.ok(noPhone.body.errors.phone);
  });

  test('details that make no sense are refused', async () => {
    const items = [{ id: catalog[0].id, size: catalog[0].sizes[0], quantity: 1 }];
    const bad = {
      name: ['12345', 'a', 'aaaaaa', '<b>Asha</b>', { a: 1 }],
      email: ['asha', 'a@b', 'a..b@example.com', 'a@-example.com', 'a b@example.com'],
      phone: ['12345', '1234567890', '9999999999', '98765432101', 'call me'],
      address: ['x', '12345678', 'aaaaaaaaaa'],
      city: ['411001', 'x', '???'],
      pincode: ['000000', '111111', '41100', '011001', 'abcdef'],
    };
    for (const [field, values] of Object.entries(bad)) for (const value of values) {
      const res = await call('POST', '/orders', { customer: { ...customer, [field]: value }, items });
      assert.deepEqual(Object.keys(res.body.errors ?? {}), [field], `${field}: ${JSON.stringify(value)}`);
    }
  });

  test('real details are accepted, however they are written', async () => {
    const items = [{ id: catalog[0].id, size: catalog[0].sizes[0], quantity: 1 }];
    const good = {
      name: ['Asha', 'Zoë O’Brien-Rao', 'आशा राव', 'Dr. A. P. J. Kalam', 'Ng'],
      email: ['a.b+shop@mail.example.co.in', 'ASHA@example.com'],
      phone: ['+91 98765 43210', '098765-43210', '91 9876543210', '9876543210'],
      address: ['12 MG Road', 'Flat 1111, Rose Tower'],
      city: ['Pune', 'St. Thomas’ Mount', 'पुणे'],
      pincode: ['302 001', '110001'],
    };
    for (const [field, values] of Object.entries(good)) for (const value of values) {
      const res = await call('POST', '/orders', { customer: { ...customer, [field]: value }, items });
      assert.equal(res.status, 201, `${field}: ${value} ${JSON.stringify(res.body)}`);
    }
  });

  test('people see their own orders and nobody else’s', async () => {
    const mine = await call('POST', '/signup', account('mine@example.com'));
    const other = await call('POST', '/signup', account('other@example.com'));
    const items = [{ id: catalog[0].id, size: catalog[0].sizes[0], quantity: 1 }];
    await call('POST', '/orders', { customer, items }, mine.cookie);
    assert.equal((await call('GET', '/orders', null, mine.cookie)).body.orders.length, 1);
    assert.equal((await call('GET', '/orders', null, other.cookie)).body.orders.length, 0);
    assert.equal((await call('GET', '/orders')).status, 401);
  });

  test('messages and newsletter signups are stored', async () => {
    assert.equal((await call('POST', '/messages', { name: 'Asha', email: 'a@example.com', topic: 'Toys', message: 'A whale, please' })).status, 201);
    assert.ok((await call('POST', '/messages', { name: 'Asha', email: 'a@example.com' })).body.errors.message);
    await call('POST', '/subscribers', { email: 'news@example.com' });
    assert.equal((await call('POST', '/subscribers', { email: 'news@example.com' })).status, 201);
    assert.equal((await call('POST', '/subscribers', { email: 'nope' })).status, 400);
    const inbox = await store.inbox();
    assert.equal(inbox.subscribers.length, 1);
    assert.equal(inbox.messages[0].message, 'A whale, please');
    assert.ok(inbox.orders.length > 0);
  });

  test('the admin side is closed without the password', async () => {
    const customerLogin = await call('POST', '/signup', account('nosy@example.com'));
    const later = Date.now() + 1e9;
    for (const cookie of [undefined, customerLogin.cookie, 'admin=', `admin=${later}`, `admin=${later}.${'0'.repeat(64)}`]) {
      assert.equal((await call('GET', '/admin/inbox', null, cookie)).status, 401);
      assert.equal((await call('POST', '/admin/orders/CD-X/status', { status: 'shipped' }, cookie)).status, 401);
    }
    for (const password of ['wrong', '', null, ['x'], { length: 21 }]) {
      const res = await call('POST', '/admin/login', { password });
      assert.equal(res.status, 401);
      assert.equal(res.cookie, undefined);
    }
  });

  test('an admin login can’t be stretched past its expiry', async () => {
    const { cookie } = await call('POST', '/admin/login', { password: adminPassword });
    const stretched = cookie.replace(/=(\d+)/, (_, expiry) => `=${Number(expiry) + 1000}`);
    assert.equal((await call('GET', '/admin/inbox', null, cookie)).status, 200);
    assert.equal((await call('GET', '/admin/inbox', null, stretched)).status, 401);
  });

  test('the admin sees everything and can change an order’s status', async () => {
    const login = await call('POST', '/admin/login', { password: adminPassword });
    assert.match(login.setCookie, /HttpOnly/);
    assert.match(login.setCookie, /SameSite=Strict/);
    const items = [{ id: catalog[0].id, size: catalog[0].sizes[0], quantity: 1 }];
    const { reference } = (await call('POST', '/orders', { customer, items })).body.order;
    const find = async () =>
      (await call('GET', '/admin/inbox', null, login.cookie)).body.orders.find((order) => order.reference === reference);
    const set = (ref, status) => call('POST', `/admin/orders/${ref}/status`, { status }, login.cookie);

    assert.equal((await find()).status, 'new');
    assert.equal((await find()).customer.phone, customer.phone);
    assert.equal((await set(reference, 'confirmed')).status, 200);
    assert.equal((await set(reference, 'shipped')).status, 200);
    assert.equal((await find()).status, 'shipped');
    assert.equal((await set(reference, 'lost')).status, 400);
    assert.equal((await set('CD-NOTREAL', 'shipped')).status, 404);
    assert.equal((await set(reference.slice(3), 'shipped')).status, 404);
  });
});

test('the demo checks orders, messages and signups without keeping them', async () => {
  for (const makeStore of [() => createSqliteStore(':memory:'), () => createBlobStore(fakeBlob())]) {
    const store = makeStore();
    const server = createApp({ store, catalog, adminPassword }).listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const send = (path, body) => fetch(`http://localhost:${server.address().port}/api${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const { id, sizes, price } = catalog.find((product) => !product.hidden);
    const items = [{ id, size: sizes[0], quantity: 2 }];

    const placed = await send('/orders', { customer, items });
    assert.equal(placed.status, 201);
    const body = await placed.json();
    assert.match(body.order.reference, /^CD-/);
    assert.equal(body.order.total, price * 2);
    assert.equal((await send('/orders', { customer: {}, items })).status, 400);

    const { name, email } = customer;
    assert.equal((await send('/messages', { name, email, message: 'A whale, please' })).status, 201);
    assert.equal((await send('/messages', { name, email })).status, 400);
    assert.equal((await send('/subscribers', { email })).status, 201);
    assert.equal((await send('/subscribers', { email: 'nope' })).status, 400);

    assert.deepEqual(await store.inbox(), { orders: [], messages: [], subscribers: [] });
    server.close();
  }
});

test('the admin side stays off without a long enough password', async () => {
  for (const adminPassword of ['', 'short']) {
    const server = createApp({ store: stores.sqlite, catalog, adminPassword }).listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const res = await fetch(`http://localhost:${server.address().port}/api/admin/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: adminPassword }),
    });
    assert.equal(res.status, 503);
    server.close();
  }
});
