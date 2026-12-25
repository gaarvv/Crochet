import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);
const COOKIE = 'session';
const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;

const sha256 = (text) => createHash('sha256').update(text).digest('hex');

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const key = await scryptAsync(password, salt, 64);
  return `${salt}:${key.toString('hex')}`;
}

export async function checkPassword(password, stored) {
  const [salt, key] = stored.split(':');
  const attempt = await scryptAsync(password, salt, 64);
  return timingSafeEqual(attempt, Buffer.from(key, 'hex'));
}

// Checked when the email is unknown, so that "no such account" takes as long
// as "wrong password" and response time doesn't reveal who has an account.
export const DUMMY_HASH = await hashPassword(randomBytes(16).toString('hex'));

const cookieOptions = () => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
});

export const readCookie = (req, wanted) =>
  (req.headers.cookie || '')
    .split(';')
    .map((part) => part.trim().split('='))
    .find(([name]) => name === wanted)?.[1];

const readToken = (req) => readCookie(req, COOKIE);

// The browser holds a random token; the database holds only its hash, so a
// leaked database can't be used to sign in as anyone.
export async function startSession(store, res, user) {
  const token = randomBytes(32).toString('hex');
  await store.createSession(sha256(token), user, Date.now() + THIRTY_DAYS);
  res.cookie(COOKIE, token, { ...cookieOptions(), maxAge: THIRTY_DAYS });
}

export async function endSession(store, req, res) {
  const token = readToken(req);
  if (token) await store.deleteSession(sha256(token));
  res.clearCookie(COOKIE, cookieOptions());
}

export async function currentUser(store, req) {
  const token = readToken(req);
  return token ? store.findSessionUser(sha256(token)) : null;
}
