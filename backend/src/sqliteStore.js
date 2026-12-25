import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

function openDb(file) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY,
      reference TEXT NOT NULL UNIQUE,
      user_id TEXT REFERENCES users(id),
      customer TEXT NOT NULL,
      items TEXT NOT NULL,
      note TEXT NOT NULL,
      total INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS order_status (
      reference TEXT PRIMARY KEY REFERENCES orders(reference),
      status TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      topic TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS subscribers (
      email TEXT PRIMARY KEY,
      created_at TEXT NOT NULL
    );
  `);
  return db;
}

const toOrder = (row) => ({
  reference: row.reference,
  customer: JSON.parse(row.customer),
  items: JSON.parse(row.items),
  note: row.note,
  total: row.total,
  createdAt: row.created_at,
});

// Storage in one local file, for development and ordinary servers. SQLite
// ships inside Node, so there is nothing to install. Tests pass ':memory:'.
// blobStore.js has the same methods for Vercel.
export function createSqliteStore(file) {
  const db = openDb(file);
  const now = () => new Date().toISOString();

  return {
    async createUser({ name, email, passwordHash }) {
      const id = randomUUID();
      const result = db.prepare(
        'INSERT INTO users (id, name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(email) DO NOTHING'
      ).run(id, name, email, passwordHash, now());
      return result.changes ? { id, name, email } : null;
    },
    async findUserByEmail(email) {
      const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
      return row ? { id: row.id, name: row.name, email: row.email, passwordHash: row.password_hash } : null;
    },

    async createSession(tokenHash, user, expiresAt) {
      db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
      db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(tokenHash, user.id, expiresAt);
    },
    async findSessionUser(tokenHash) {
      return db.prepare(`
        SELECT users.id, users.name, users.email
        FROM sessions JOIN users ON users.id = sessions.user_id
        WHERE sessions.token_hash = ? AND sessions.expires_at > ?
      `).get(tokenHash, Date.now()) ?? null;
    },
    async deleteSession(tokenHash) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    },

    async createOrder({ reference, userId, customer, items, note, total }) {
      db.prepare('INSERT INTO orders (reference, user_id, customer, items, note, total, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(reference, userId, JSON.stringify(customer), JSON.stringify(items), note, total, now());
    },
    async listOrders(userId) {
      return db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC').all(userId).map(toOrder);
    },

    // Returns false if there is no such order.
    async setOrderStatus(reference, status) {
      if (!db.prepare('SELECT 1 FROM orders WHERE reference = ?').get(reference)) return false;
      db.prepare('INSERT INTO order_status (reference, status) VALUES (?, ?) ON CONFLICT(reference) DO UPDATE SET status = excluded.status')
        .run(reference, status);
      return true;
    },

    async createMessage({ name, email, topic, message }) {
      db.prepare('INSERT INTO messages (name, email, topic, message, created_at) VALUES (?, ?, ?, ?, ?)')
        .run(name, email, topic, message, now());
    },
    async addSubscriber(email) {
      db.prepare('INSERT INTO subscribers (email, created_at) VALUES (?, ?) ON CONFLICT(email) DO NOTHING').run(email, now());
    },

    async inbox() {
      return {
        orders: db.prepare(`
          SELECT orders.*, order_status.status
          FROM orders LEFT JOIN order_status USING (reference)
          ORDER BY orders.id DESC
        `).all().map((row) => ({ ...toOrder(row), status: row.status ?? 'new' })),
        messages: db.prepare('SELECT name, email, topic, message, created_at AS createdAt FROM messages ORDER BY id DESC').all(),
        subscribers: db.prepare('SELECT email, created_at AS createdAt FROM subscribers ORDER BY created_at DESC').all(),
      };
    },
  };
}
