import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import express from 'express';
import { readCookie } from './auth.js';

const COOKIE = 'admin';
const TWELVE_HOURS = 12 * 60 * 60 * 1000;
const MIN_LENGTH = 12;
export const ORDER_STATUSES = ['new', 'confirmed', 'shipped', 'cancelled'];

const sha256 = (text) => createHash('sha256').update(text).digest();
const matches = (a, b) => timingSafeEqual(sha256(a), sha256(b));

const cookieOptions = () => ({
  httpOnly: true,
  sameSite: 'strict',
  secure: process.env.NODE_ENV === 'production',
  path: '/api/admin',
});

// The shop owner's side of the API. There is one password, ADMIN_PASSWORD,
// and no admin account in the database. The cookie is an expiry time signed
// with that password, so changing the password logs every device out.
export function createAdmin({ store, password, loginLimit }) {
  const sign = (expiry) => createHmac('sha256', password).update(`admin:${expiry}`).digest('hex');
  const isAdmin = (req) => {
    const [expiry, signature] = (readCookie(req, COOKIE) ?? '').split('.');
    return Boolean(signature) && Number(expiry) > Date.now() && matches(signature, sign(expiry));
  };

  const admin = express.Router();
  admin.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (!password || password.length < MIN_LENGTH) {
      return res.status(503).json({
        message: `The admin page is off until ADMIN_PASSWORD is set to at least ${MIN_LENGTH} characters.`,
      });
    }
    next();
  });

  admin.post('/login', loginLimit, (req, res) => {
    if (typeof req.body.password !== 'string' || !matches(req.body.password, password)) {
      return res.status(401).json({ message: 'That password isn’t right.' });
    }
    const expiry = Date.now() + TWELVE_HOURS;
    res.cookie(COOKIE, `${expiry}.${sign(expiry)}`, { ...cookieOptions(), maxAge: TWELVE_HOURS });
    res.json({ ok: true });
  });

  admin.post('/logout', (req, res) => {
    res.clearCookie(COOKIE, cookieOptions());
    res.status(204).end();
  });

  // Everything below needs the cookie.
  admin.use((req, res, next) => {
    if (!isAdmin(req)) return res.status(401).json({ message: 'Log in to continue.' });
    next();
  });

  admin.get('/inbox', async (req, res) => res.json(await store.inbox()));

  admin.post('/orders/:reference/status', async (req, res) => {
    const { status } = req.body;
    if (!ORDER_STATUSES.includes(status)) return res.status(400).json({ message: 'That isn’t an order status.' });
    const found = await store.setOrderStatus(req.params.reference, status);
    if (!found) return res.status(404).json({ message: 'That order doesn’t exist.' });
    res.json({ status });
  });

  return admin;
}
