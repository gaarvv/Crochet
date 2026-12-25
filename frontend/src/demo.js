import { useSyncExternalStore } from 'react';
import { findProduct } from './Data/products';

// The demo's admin panel. It shows a few invented customers plus whatever
// this visitor did, and it lives in their own browser. The real /admin reads
// the server instead, so one visitor can never see another's details.
const KEY = 'crochet-demo-inbox';

const daysAgo = (days) => new Date(Date.now() - days * 86_400_000).toISOString();

function sampleOrder(reference, status, days, customer, picks, note = '') {
  const items = picks.map(([id, size, quantity]) => {
    const { name, price } = findProduct(id);
    return { id, name, size, quantity, price };
  });
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return { reference, status, createdAt: daysAgo(days), customer, items, note, total };
}

const samples = () => ({
  orders: [
    sampleOrder('CD-R0SEBUD2', 'new', 0.3,
      { name: 'Rosie Example', email: 'rosie@example.com', phone: '00000 00001', address: '3 Tulip Lane', city: 'Pune', pincode: '411001' },
      [[31, 'S', 1], [1, 'One size', 1]], 'It’s a birthday present. Could you gift wrap it?'),
    sampleOrder('CD-DA1SY444', 'confirmed', 2,
      { name: 'Daisy Example', email: 'daisy@example.com', phone: '00000 00002', address: '18 Meadow Road', city: 'Jaipur', pincode: '302001' },
      [[14, 'M', 1]]),
    sampleOrder('CD-VI0LET77', 'shipped', 6,
      { name: 'Violet Example', email: 'violet@example.com', phone: '00000 00003', address: '5 Orchard Close', city: 'Kochi', pincode: '682001' },
      [[29, 'L', 2]]),
  ],
  messages: [
    { name: 'Poppy Example', email: 'poppy@example.com', topic: 'Toys', createdAt: daysAgo(1), message: 'Could you make a small whale, about the size of a mug? Blue, with a pink bow.' },
  ],
  subscribers: [
    { email: 'fern@example.com', createdAt: daysAgo(3) },
    { email: 'ivy@example.com', createdAt: daysAgo(9) },
  ],
});

function read() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && ['orders', 'messages', 'subscribers'].every((list) => Array.isArray(saved[list]))) return saved;
  } catch {
    // Unreadable or blocked storage: start from the samples.
  }
  return samples();
}

let inbox = null;
const listeners = new Set();
const snapshot = () => (inbox ??= read());

function save(next) {
  inbox = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage is full or blocked: the demo still works until the tab closes.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Keeps a shop open in one tab and the admin panel in another in step.
window.addEventListener('storage', (event) => {
  if (event.key !== KEY) return;
  inbox = null;
  listeners.forEach((listener) => listener());
});

export const useDemoInbox = () => useSyncExternalStore(subscribe, snapshot);

// `list` is orders, messages or subscribers.
export function addToDemo(list, record) {
  const entry = { ...record, yours: true, createdAt: new Date().toISOString() };
  save({ ...snapshot(), [list]: [entry, ...snapshot()[list]] });
}

export async function setDemoStatus(reference, status) {
  const orders = snapshot().orders.map((order) => (order.reference === reference ? { ...order, status } : order));
  save({ ...snapshot(), orders });
}

export const resetDemo = () => save(samples());
