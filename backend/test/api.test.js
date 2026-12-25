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
    server = createApp({ store, catalog, limitRequests: false }).listen(0);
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
    const bad = [{ ...good, id: 9999 }, { ...good, size: 'XXXL' }, { ...good, quantity: -1 }, { ...good, quantity: 1.5 }, null];
    for (const line of bad) {
      const res = await call('POST', '/orders', { customer, items: [line] });
      assert.equal(res.status, 400);
      assert.ok(res.body.errors.items);
    }
    assert.ok((await call('POST', '/orders', { customer, items: [] })).body.errors.items);
    const noPhone = await call('POST', '/orders', { customer: { ...customer, phone: '' }, items: [good] });
    assert.ok(noPhone.body.errors.phone);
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
    assert.equal((await call('POST', '/messages', { name: 'Asha', email: 'a@example.com', topic: 'Toys', message: 'A whale?' })).status, 201);
    assert.ok((await call('POST', '/messages', { name: 'Asha', email: 'a@example.com' })).body.errors.message);
    await call('POST', '/subscribers', { email: 'news@example.com' });
    assert.equal((await call('POST', '/subscribers', { email: 'news@example.com' })).status, 201);
    assert.equal((await call('POST', '/subscribers', { email: 'nope' })).status, 400);
    const inbox = await store.inbox();
    assert.equal(inbox.subscribers.length, 1);
    assert.equal(inbox.messages[0].message, 'A whale?');
    assert.ok(inbox.orders.length > 0);
  });
});
