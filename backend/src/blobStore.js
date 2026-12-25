import { createHash, randomUUID } from 'node:crypto';
import * as vercelBlob from '@vercel/blob';

// Storage for Vercel, where functions can't keep a local file. Every record
// is its own small JSON file in a private Blob store:
//
//   users/<hash of email>.json        orders/<user id or guest>/<time>-<reference>.json
//   sessions/<hash of token>.json     messages/<time>-<id>.json
//   order-status/<reference>.json     subscribers/<hash of email>.json
//
// Writing never overwrites, so two people can't both claim one email and no
// order can replace another. The one exception is order-status, which is kept
// apart from the orders so that changing it can't damage one. Times lead the file names, so names sort by date.
const hash = (text) => createHash('sha256').update(text).digest('hex');

export function createBlobStore(blob = vercelBlob) {
  const write = (path, record, options = {}) =>
    blob.put(path, JSON.stringify(record, null, 2), { access: 'private', contentType: 'application/json', ...options });

  async function read(path) {
    const result = await blob.get(path, { access: 'private', useCache: false });
    return result?.statusCode === 200 ? new Response(result.stream).json() : null;
  }

  async function listPaths(prefix) {
    const paths = [];
    let cursor;
    do {
      const page = await blob.list({ prefix, cursor });
      paths.push(...page.blobs.map(({ pathname }) => pathname));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return paths;
  }

  // Newest first.
  async function readAll(prefix) {
    const records = await Promise.all((await listPaths(prefix)).map(read));
    return records.filter(Boolean).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  // Returns false if the record was already there. Any other failure throws.
  async function writeOnce(path, record) {
    try {
      await write(path, record);
      return true;
    } catch (error) {
      if (await read(path)) return false;
      throw error;
    }
  }

  const now = () => new Date().toISOString();
  const userPath = (email) => `users/${hash(email)}.json`;
  const statusPath = (reference) => `order-status/${reference}.json`;
  const sessionPath = (tokenHash) => `sessions/${tokenHash}.json`;

  return {
    async createUser({ name, email, passwordHash }) {
      const id = randomUUID();
      const created = await writeOnce(userPath(email), { id, name, email, passwordHash, createdAt: now() });
      return created ? { id, name, email } : null;
    },
    findUserByEmail: (email) => read(userPath(email)),

    // Vercel deletes the file itself once the days are up.
    async createSession(tokenHash, user, expiresAt) {
      const ttlDays = Math.max(1, Math.ceil((expiresAt - Date.now()) / 86_400_000));
      await write(sessionPath(tokenHash), { user, expiresAt }, { ttlDays });
    },
    async findSessionUser(tokenHash) {
      const session = await read(sessionPath(tokenHash));
      return session && session.expiresAt > Date.now() ? session.user : null;
    },
    deleteSession: (tokenHash) => blob.del(sessionPath(tokenHash)),

    async createOrder({ reference, userId, customer, items, note, total }) {
      const createdAt = now();
      await write(`orders/${userId ?? 'guest'}/${createdAt}-${reference}.json`, { reference, customer, items, note, total, createdAt });
    },
    listOrders: (userId) => readAll(`orders/${userId}/`),

    // Returns false if there is no such order.
    async setOrderStatus(reference, status) {
      const paths = await listPaths('orders/');
      if (!/^CD-[A-Z0-9]+$/.test(reference) || !paths.some((path) => path.endsWith(`-${reference}.json`))) return false;
      await write(statusPath(reference), { reference, status, createdAt: now() }, { allowOverwrite: true });
      return true;
    },

    async createMessage({ name, email, topic, message }) {
      const createdAt = now();
      await write(`messages/${createdAt}-${randomUUID()}.json`, { name, email, topic, message, createdAt });
    },
    async addSubscriber(email) {
      await writeOnce(`subscribers/${hash(email)}.json`, { email, createdAt: now() });
    },

    async inbox() {
      const [orders, messages, subscribers, statuses] =
        await Promise.all(['orders/', 'messages/', 'subscribers/', 'order-status/'].map(readAll));
      const statusOf = new Map(statuses.map(({ reference, status }) => [reference, status]));
      return {
        orders: orders.map((order) => ({ ...order, status: statusOf.get(order.reference) ?? 'new' })),
        messages,
        subscribers,
      };
    },
  };
}
