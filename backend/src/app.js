import { randomInt } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { DUMMY_HASH, checkPassword, currentUser, endSession, hashPassword, startSession } from './auth.js';
import { validateEmail, validateMessage, validateOrder, validateSignup } from './validate.js';

// No 0/O or 1/I, so a reference can be read out over the phone.
const REFERENCE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const newReference = () =>
  'CD-' + Array.from({ length: 8 }, () => REFERENCE_ALPHABET[randomInt(REFERENCE_ALPHABET.length)]).join('');

const hasErrors = (errors) => Object.keys(errors).length > 0;

export function createApp({ db, catalog, buildDir, limitRequests = true }) {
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

  api.get('/me', (req, res) => res.json({ user: currentUser(db, req) }));

  api.post('/signup', authLimit, async (req, res) => {
    const { errors, value } = validateSignup(req.body);
    if (hasErrors(errors)) return res.status(400).json({ errors });
    const passwordHash = await hashPassword(value.password);
    const result = db.prepare(
      'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?) ON CONFLICT(email) DO NOTHING'
    ).run(value.name, value.email, passwordHash);
    if (!result.changes) {
      return res.status(409).json({ errors: { email: 'This email already has an account. Log in instead.' } });
    }
    const id = Number(result.lastInsertRowid);
    startSession(db, res, id);
    res.status(201).json({ user: { id, name: value.name, email: value.email } });
  });

  api.post('/login', authLimit, async (req, res) => {
    const email = String(req.body.email ?? '').trim().toLowerCase();
    const password = String(req.body.password ?? '').slice(0, 200);
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    const matches = await checkPassword(password, user?.password_hash ?? DUMMY_HASH);
    if (!user || !matches) {
      return res.status(401).json({ message: 'That email and password don’t match an account.' });
    }
    startSession(db, res, user.id);
    res.json({ user: { id: user.id, name: user.name, email: user.email } });
  });

  api.post('/logout', (req, res) => {
    endSession(db, req, res);
    res.status(204).end();
  });

  api.post('/orders', formLimit, (req, res) => {
    const { errors, value } = validateOrder(req.body, catalog);
    if (hasErrors(errors)) return res.status(400).json({ errors });
    const reference = newReference();
    db.prepare('INSERT INTO orders (reference, user_id, customer, items, note, total) VALUES (?, ?, ?, ?, ?, ?)')
      .run(reference, currentUser(db, req)?.id ?? null, JSON.stringify(value.customer), JSON.stringify(value.items), value.note, value.total);
    res.status(201).json({ order: { reference, items: value.items, total: value.total } });
  });

  api.get('/orders', (req, res) => {
    const user = currentUser(db, req);
    if (!user) return res.status(401).json({ message: 'Log in to see your orders.' });
    const orders = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC').all(user.id);
    res.json({
      orders: orders.map((order) => ({
        reference: order.reference,
        items: JSON.parse(order.items),
        total: order.total,
        createdAt: order.created_at.replace(' ', 'T') + 'Z',
      })),
    });
  });

  api.post('/messages', formLimit, (req, res) => {
    const { errors, value } = validateMessage(req.body);
    if (hasErrors(errors)) return res.status(400).json({ errors });
    db.prepare('INSERT INTO messages (name, email, topic, message) VALUES (?, ?, ?, ?)')
      .run(value.name, value.email, value.topic, value.message);
    res.status(201).json({ ok: true });
  });

  api.post('/subscribers', formLimit, (req, res) => {
    const { errors, value } = validateEmail(req.body);
    if (hasErrors(errors)) return res.status(400).json({ errors });
    db.prepare('INSERT INTO subscribers (email) VALUES (?) ON CONFLICT(email) DO NOTHING').run(value.email);
    res.status(201).json({ ok: true });
  });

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
