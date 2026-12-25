// `npm run inbox` prints everything customers have sent, newest first.
import { openDb } from './db.js';
import { DB_FILE } from './paths.js';

const db = openDb(DB_FILE);
const heading = (title, rows) => console.log(`\n${title} (${rows.length})\n${'-'.repeat(40)}`);

const orders = db.prepare('SELECT * FROM orders ORDER BY id DESC').all();
heading('Orders', orders);
for (const order of orders) {
  const customer = JSON.parse(order.customer);
  console.log(`${order.reference}  ₹${order.total}  ${order.created_at} UTC`);
  for (const item of JSON.parse(order.items)) console.log(`  ${item.quantity} x ${item.name} (${item.size}), ₹${item.price} each`);
  console.log(`  ${customer.name}, ${customer.phone}, ${customer.email}`);
  console.log(`  ${customer.address}, ${customer.city} ${customer.pincode}`);
  if (order.note) console.log(`  Note: ${order.note}`);
  console.log();
}

const messages = db.prepare('SELECT * FROM messages ORDER BY id DESC').all();
heading('Messages', messages);
for (const row of messages) console.log(`${row.created_at} UTC  [${row.topic}] ${row.name} <${row.email}>\n  ${row.message}\n`);

const subscribers = db.prepare('SELECT * FROM subscribers ORDER BY created_at DESC').all();
heading('Newsletter', subscribers);
for (const row of subscribers) console.log(row.email);
