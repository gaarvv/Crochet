import { useSyncExternalStore } from 'react';
import { findProduct } from './Data/products';

// The demo's admin panel. It shows invented customers plus whatever this
// visitor did, and it lives in their own browser. The real /admin reads the
// server instead, so one visitor can never see another's details.
//
// Only the visitor's own additions and status changes are stored. The invented
// customers are made fresh on each visit, so their dates are always recent.
const KEY = 'crochet-demo-activity';
const EMPTY = { orders: [], messages: [], subscribers: [], statuses: {} };

const daysAgo = (days) => new Date(Date.now() - days * 86_400_000).toISOString();

const person = (name, address, city, pincode) =>
  ({ name: `${name} Example`, email: `${name.toLowerCase()}@example.com`, phone: '9876543210', address, city, pincode });

const ROSIE = person('Rosie', '3 Tulip Lane', 'Pune', '411001');
const DAISY = person('Daisy', '18 Meadow Road', 'Jaipur', '302001');
const VIOLET = person('Violet', '5 Orchard Close', 'Kochi', '682001');
const HAZEL = person('Hazel', '42 Fern Street', 'Mumbai', '400050');
const LILY = person('Lily', '9 Pond View', 'Bengaluru', '560001');
const HEATHER = person('Heather', '27 Hill Road', 'Shimla', '171001');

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
    sampleOrder('CD-R7SEBUD2', 'new', 0.3, ROSIE, [[31, 'S', 1], [1, 'One size', 1]], 'It’s a birthday present. Could you gift wrap it?'),
    sampleOrder('CD-HAZEL824', 'new', 1.2, HAZEL, [[8, 'M', 1]]),
    sampleOrder('CD-DA6SY444', 'confirmed', 2.1, DAISY, [[14, 'M', 1]]),
    sampleOrder('CD-P2NDL6LY', 'confirmed', 3.4, LILY, [[5, 'L', 1], [1, 'One size', 2]], 'Please call before delivering.'),
    sampleOrder('CD-ROSE5EZ3', 'shipped', 5.2, ROSIE, [[14, 'S', 1]]),
    sampleOrder('CD-V6ZLET77', 'shipped', 6.5, VIOLET, [[29, 'L', 2]]),
    sampleOrder('CD-HEATH392', 'cancelled', 7.3, HEATHER, [[9, 'XL', 1]], 'Ordered the wrong size, sorry.'),
    sampleOrder('CD-FERN8W4K', 'shipped', 9.6, HAZEL, [[46, 'M', 1], [29, 'M', 1]]),
    sampleOrder('CD-MEADW559', 'shipped', 12.4, DAISY, [[8, 'L', 1]]),
  ].map((order) => ({ ...order, sample: true })),
  messages: [
    { name: 'Poppy Example', email: 'poppy@example.com', topic: 'Toys', createdAt: daysAgo(0.8), message: 'Could you make a small whale, about the size of a mug? Blue, with a pink bow.' },
    { name: 'Violet Example', email: 'violet@example.com', topic: 'An order I placed', createdAt: daysAgo(4.2), message: 'My tops arrived today and they fit perfectly. Thank you!' },
  ],
  subscribers: ['fern', 'ivy', 'olive', 'juniper'].map((name, i) => ({ email: `${name}@example.com`, createdAt: daysAgo(3 + i * 2.7) })),
});

function read() {
  try {
    localStorage.removeItem('crochet-demo-inbox'); // where the first version kept everything
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && ['orders', 'messages', 'subscribers'].every((list) => Array.isArray(saved[list]))) return { ...EMPTY, ...saved };
  } catch {
    // Unreadable or blocked storage: start afresh.
  }
  return EMPTY;
}

function combine({ statuses, ...added }) {
  const base = samples();
  return {
    orders: [...added.orders, ...base.orders].map((order) => ({ ...order, status: statuses[order.reference] ?? order.status })),
    messages: [...added.messages, ...base.messages],
    subscribers: [...added.subscribers, ...base.subscribers],
  };
}

let activity = null;
let inbox = null;
const listeners = new Set();
const current = () => (activity ??= read());
const snapshot = () => (inbox ??= combine(current()));

function changed(next) {
  activity = next;
  inbox = null;
  listeners.forEach((listener) => listener());
}

function save(next) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage is full or blocked: the demo still works until the tab closes.
  }
  changed(next);
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Keeps a shop open in one tab and the admin panel in another in step.
window.addEventListener('storage', (event) => {
  if (event.key === KEY) changed(null);
});

export const useDemoInbox = () => useSyncExternalStore(subscribe, snapshot);

// `list` is orders, messages or subscribers.
export function addToDemo(list, record) {
  const entry = { ...record, yours: true, createdAt: new Date().toISOString() };
  save({ ...current(), [list]: [entry, ...current()[list]] });
}

export async function setDemoStatus(reference, status) {
  save({ ...current(), statuses: { ...current().statuses, [reference]: status } });
}

export const resetDemo = () => save(EMPTY);
