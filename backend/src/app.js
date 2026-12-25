import { randomInt } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { createAdmin } from './admin.js';
import { DUMMY_HASH, checkPassword, currentUser, endSession, hashPassword, startSession } from './auth.js';
import { validateEmail, validateMessage, validateOrder, validateSignup } from '../../frontend/src/shared/validate.js';

// No 0/O or 1/I, so a reference can be read out over the phone.
const REFERENCE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const newReference = () =>
  'CD-' + Array.from({ length: 8 }, () => REFERENCE_ALPHABET[randomInt(REFERENCE_ALPHABET.length)]).join('');

const hasErrors = (errors) => Object.keys(errors).length > 0;

// The site is a demo, so orders, messages and newsletter signups are checked
// but not kept, unless SAVE_SUBMISSIONS is "true". Accounts are always kept.
export function createApp({
  store,
  catalog,
  buildDir,
  adminPassword = process.env.ADMIN_PASSWORD,
  saveSubmissions = process.env.SAVE_SUBMISSIONS === 'true',
  limitRequests = true,
}) {
  const app = express();
  app.disable('x-powered-by');
  // Set TRUST_PROXY=1 when hosting behind one reverse proxy, so rate limits
  // apply per visitor rather than to the proxy.
  if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY));
  app.use(express.json({ limit: '50kb' }));

  const limit = (max) => rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: max,
    skip: () => !limitRequests,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many attempts. Wait 15 minutes and try again.' },
  });
  const authLimit = limit(20);
  const formLimit = limit(30);

  const api = express.Router();
  api.use((req, res, next) => {
    req.body ??= {};
    next();
  });

  api.get('/me', async (req, res) => res.json({ user: await currentUser(store, req) }));

  api.post('/signup', authLimit, async (req, res) => {
    const { errors, value } = validateSignup(req.body);
    if (hasErrors(errors)) return res.status(400).json({ errors });
    const passwordHash = await hashPassword(value.password);
    const user = await store.createUser({ name: value.name, email: value.email, passwordHash });
    if (!user) {
      return res.status(409).json({ errors: { email: 'This email already has an account. Log in instead.' } });
    }
    await startSession(store, res, user);
    res.status(201).json({ user });
  });

  api.post('/login', authLimit, async (req, res) => {
    const email = String(req.body.email ?? '').trim().toLowerCase();
    const password = String(req.body.password ?? '').slice(0, 200);
    const found = await store.findUserByEmail(email);
    const matches = await checkPassword(password, found?.passwordHash ?? DUMMY_HASH);
    if (!found || !matches) {
      return res.status(401).json({ message: 'That email and password don’t match an account.' });
    }
    const user = { id: found.id, name: found.name, email: found.email };
    await startSession(store, res, user);
    res.json({ user });
  });

  api.post('/logout', async (req, res) => {
    await endSession(store, req, res);
    res.status(204).end();
  });

  api.post('/orders', formLimit, async (req, res) => {
    const { errors, value } = validateOrder(req.body, catalog);
    if (hasErrors(errors)) return res.status(400).json({ errors });
    const reference = newReference();
    if (saveSubmissions) {
      const user = await currentUser(store, req);
      await store.createOrder({ ...value, reference, userId: user?.id ?? null });
    }
    res.status(201).json({ order: { reference, items: value.items, total: value.total } });
  });

  api.get('/orders', async (req, res) => {
    const user = await currentUser(store, req);
    if (!user) return res.status(401).json({ message: 'Log in to see your orders.' });
    const orders = await store.listOrders(user.id);
    res.json({ orders: orders.map(({ reference, items, total, createdAt }) => ({ reference, items, total, createdAt })) });
  });

  api.post('/messages', formLimit, async (req, res) => {
    const { errors, value } = validateMessage(req.body);
    if (hasErrors(errors)) return res.status(400).json({ errors });
    if (saveSubmissions) await store.createMessage(value);
    res.status(201).json({ ok: true });
  });

  api.post('/subscribers', formLimit, async (req, res) => {
    const { errors, value } = validateEmail(req.body);
    if (hasErrors(errors)) return res.status(400).json({ errors });
    if (saveSubmissions) await store.addSubscriber(value.email);
    res.status(201).json({ ok: true });
  });

  api.use('/admin', createAdmin({ store, password: adminPassword, loginLimit: limit(10) }));

  api.use((req, res) => res.status(404).json({ message: 'Not found.' }));
  app.use('/api', api);

  // In production this server also hands out the built React app. Unknown
  // paths get index.html so that links like /product/7 work on refresh.
  if (buildDir && existsSync(buildDir)) {
    app.use(express.static(buildDir));
    app.use((req, res, next) => {
      if (req.method !== 'GET' || !req.accepts('html')) return next();
      res.sendFile(join(buildDir, 'index.html'));
    });
  }

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    const status = error.status ?? 500;
    if (status >= 500) console.error(error);
    res.status(status).json({
      message: status >= 500 ? 'Something broke on our side. Try again in a minute.' : 'That request couldn’t be read.',
    });
  });

  return app;
}
