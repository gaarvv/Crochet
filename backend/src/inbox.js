// `npm run inbox` prints everything customers have sent, newest first. It
// reads the live site when BLOB_READ_WRITE_TOKEN is set, else the local file.
import { createBlobStore } from './blobStore.js';
import { DB_FILE } from './paths.js';
import { createSqliteStore } from './sqliteStore.js';

const live = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const store = live ? createBlobStore() : createSqliteStore(DB_FILE);
const { orders, messages, subscribers } = await store.inbox();
const heading = (title, rows) => console.log(`\n${title} (${rows.length})\n${'-'.repeat(40)}`);

console.log(live ? 'Reading the live site' : 'Reading the local database');

heading('Orders', orders);
for (const { reference, customer, items, note, total, createdAt, status } of orders) {
  console.log(`${reference}  ${status}  ₹${total}  ${createdAt}`);
  for (const item of items) console.log(`  ${item.quantity} x ${item.name} (${item.size}), ₹${item.price} each`);
  console.log(`  ${customer.name}, ${customer.phone}, ${customer.email}`);
  console.log(`  ${customer.address}, ${customer.city} ${customer.pincode}`);
  if (note) console.log(`  Note: ${note}`);
  console.log();
}

heading('Messages', messages);
for (const row of messages) console.log(`${row.createdAt}  [${row.topic}] ${row.name} <${row.email}>\n  ${row.message}\n`);

heading('Newsletter', subscribers);
for (const row of subscribers) console.log(row.email);
