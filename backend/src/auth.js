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

const readToken = (req) =>
  (req.headers.cookie || '')
    .split(';')
    .map((part) => part.trim().split('='))
    .find(([name]) => name === COOKIE)?.[1];

// The browser holds a random token; the database holds only its hash, so a
// leaked database can't be used to sign in as anyone.
export function startSession(db, res, userId) {
  const token = randomBytes(32).toString('hex');
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
    .run(sha256(token), userId, Date.now() + THIRTY_DAYS);
  res.cookie(COOKIE, token, { ...cookieOptions(), maxAge: THIRTY_DAYS });
}

export function endSession(db, req, res) {
  const token = readToken(req);
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token));
  res.clearCookie(COOKIE, cookieOptions());
}

export function currentUser(db, req) {
  const token = readToken(req);
  if (!token) return null;
  return db.prepare(`
    SELECT users.id, users.name, users.email
    FROM sessions JOIN users ON users.id = sessions.user_id
    WHERE sessions.token_hash = ? AND sessions.expires_at > ?
  `).get(sha256(token), Date.now()) ?? null;
}
