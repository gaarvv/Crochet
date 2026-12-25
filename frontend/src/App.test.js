import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import products from './Data/products';

const respond = (status, body) => ({ ok: status < 400, status, json: async () => body });
let requests;
let orderResponse;

async function open(path) {
  window.history.pushState({}, '', path);
  await act(async () => { render(<App />); });
}

// Uses one of the site's own dropdowns.
function pick(dropdown, option) {
  userEvent.click(dropdown);
  userEvent.click(screen.getByRole('option', { name: option }));
}

beforeEach(() => {
  localStorage.clear();
  window.scrollTo = () => Promise.resolve(); // as current Chrome does
  // jsdom can't measure SVG, which the curved text on the shop's home page needs.
  Object.assign(window.SVGElement.prototype, { getComputedTextLength: () => 0, getTotalLength: () => 0 });
  requests = [];
  orderResponse = respond(201, { order: { reference: 'CD-TEST', items: [], total: 1998 } });
  global.fetch = async (url, options) => {
    if (options) requests.push([url, JSON.parse(options.body)]);
    return url === '/api/orders' ? orderResponse : respond(200, { user: null });
  };
});

test('every product has a unique id, a price and a size', () => {
  expect(new Set(products.map((product) => product.id)).size).toBe(products.length);
  for (const product of products) {
    expect(product.price).toBeGreaterThan(0);
    expect(product.sizes.length).toBeGreaterThan(0);
  }
});

test('category pages show their pieces and filters narrow them', async () => {
  await open('/womens');
  const all = screen.getAllByRole('heading', { level: 3 }).length;
  userEvent.click(screen.getByRole('button', { name: 'purple' }));
  const purple = screen.getAllByRole('heading', { level: 3 }).length;
  expect(purple).toBeLessThan(all);
  expect(window.location.search).toBe('?colour=purple');
  userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
  expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(all);
});

test('a category with no pieces offers a request form', async () => {
  await open('/toys');
  expect(screen.getByRole('combobox')).toHaveTextContent('Toys');
  expect(screen.getByRole('button', { name: 'Send message' })).toBeInTheDocument();
});

test('adding to the cart needs a size, and quantity changes the total', async () => {
  await open('/product/5');
  userEvent.click(screen.getByRole('button', { name: 'Add to cart' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Choose a size first.');

  userEvent.click(screen.getByRole('radio', { name: 'M' }));
  userEvent.click(screen.getByRole('button', { name: 'Add to cart' }));
  userEvent.click(screen.getByRole('link', { name: 'Go to cart' }));

  pick(screen.getByLabelText('Quantity'), '3');
  expect(within(screen.getByRole('complementary')).getByText('₹5,997')).toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: /Remove/ }));
  expect(screen.getByRole('heading', { name: 'Your cart is empty' })).toBeInTheDocument();
});

test('a dropdown works from the keyboard', async () => {
  await open('/shop');
  const sort = screen.getByLabelText('Sort by');
  sort.focus();
  userEvent.keyboard('{arrowdown}{arrowdown}{enter}');
  expect(window.location.search).toMatch(/^\?sort=/);
  expect(sort).toHaveAttribute('aria-expanded', 'false');
  expect(sort).toHaveFocus();
});

test('checkout refuses details that make no sense, without asking the server', async () => {
  localStorage.setItem('crochet-cart', JSON.stringify([{ id: 1, size: 'One size', quantity: 1 }]));
  await open('/checkout');
  const type = (label, text) => userEvent.type(screen.getByLabelText(label), text);
  type('Full name', '12345');
  expect(screen.getByLabelText('Full name')).toHaveValue('');
  type('Phone', '1111111111');
  type('PIN code', '0123456789');
  expect(screen.getByLabelText('PIN code')).toHaveValue('012345');
  userEvent.click(screen.getByRole('button', { name: 'Place order' }));
  expect(await screen.findByText('Enter your name.')).toBeInTheDocument();
  expect(screen.getByLabelText('Full name')).toHaveFocus();
  expect(screen.getByText(/10-digit mobile number/)).toBeInTheDocument();
  expect(screen.getByText(/6-digit PIN code/)).toBeInTheDocument();
  expect(requests).toHaveLength(0);

  type('Full name', 'Asha Rao');
  expect(screen.queryByText('Enter your name.')).not.toBeInTheDocument();
});

test('checkout sends the order, then empties the cart', async () => {
  localStorage.setItem('crochet-cart', JSON.stringify([{ id: 1, size: 'One size', quantity: 2 }]));
  await open('/checkout');
  userEvent.click(screen.getByRole('button', { name: 'Fill in sample details' }));
  userEvent.click(screen.getByRole('button', { name: 'Place order' }));
  expect(await screen.findByText('CD-TEST')).toBeInTheDocument();
  expect(requests[0][1].items).toEqual([{ id: 1, size: 'One size', quantity: 2 }]);
  expect(JSON.parse(localStorage.getItem('crochet-cart'))).toEqual([]);
});

test('a refused order keeps the cart and shows what to fix', async () => {
  orderResponse = respond(400, { errors: { phone: 'Enter a phone number.' } });
  localStorage.setItem('crochet-cart', JSON.stringify([{ id: 1, size: 'One size', quantity: 1 }]));
  await open('/checkout');
  userEvent.click(screen.getByRole('button', { name: 'Fill in sample details' }));
  userEvent.click(screen.getByRole('button', { name: 'Place order' }));
  expect(await screen.findByText('Enter a phone number.')).toBeInTheDocument();
  expect(screen.getByLabelText('Phone')).toHaveFocus();
  expect(JSON.parse(localStorage.getItem('crochet-cart'))).toHaveLength(1);
});

test('a damaged saved cart is ignored', async () => {
  localStorage.setItem('crochet-cart', '[{"id":9999,"size":"M","quantity":1}]');
  await open('/cart');
  expect(screen.getByRole('heading', { name: 'Your cart is empty' })).toBeInTheDocument();
});

test('the admin page asks for a password, then lists orders and saves a new status', async () => {
  const order = {
    reference: 'CD-ADMIN', status: 'new', total: 999, note: 'Gift wrap', createdAt: '2026-01-02T10:00:00.000Z',
    items: [{ id: 1, name: 'Mikasa Scarf', size: 'One size', quantity: 1, price: 999 }],
    customer: { name: 'Asha', email: 'a@example.com', phone: '98765 43210', address: '1 Test St', city: 'Pune', pincode: '411001' },
  };
  let loggedIn = false;
  global.fetch = async (url, options) => {
    if (options) requests.push([url, JSON.parse(options.body)]);
    if (url === '/api/admin/login') { loggedIn = true; return respond(200, { ok: true }); }
    if (url === '/api/admin/inbox') {
      return loggedIn ? respond(200, { orders: [order], messages: [], subscribers: [] }) : respond(401, { message: 'Log in' });
    }
    if (url.endsWith('/status')) return respond(200, { status: 'shipped' });
    return respond(200, { user: null });
  };
  await open('/admin?view=orders');
  userEvent.type(await screen.findByLabelText('Password'), 'a long password');
  userEvent.click(within(screen.getByRole('main')).getByRole('button', { name: 'Log in' }));
  userEvent.click(await screen.findByRole('button', { name: 'Details of CD-ADMIN' }));
  expect(screen.getByText('Gift wrap')).toBeInTheDocument();

  pick(screen.getByLabelText('Status of CD-ADMIN'), 'Shipped');
  expect(await screen.findByRole('button', { name: 'Shipped 1' })).toBeInTheDocument();
  expect(requests).toContainEqual(['/api/admin/orders/CD-ADMIN/status', { status: 'shipped' }]);
  userEvent.click(screen.getByRole('button', { name: 'New 0' }));
  expect(screen.queryByText('CD-ADMIN')).not.toBeInTheDocument();
});

test('the front page leads to the shop and to the admin panel', async () => {
  await open('/');
  for (const link of screen.getAllByRole('link', { name: 'Try demo' })) expect(link).toHaveAttribute('href', '/demo');
  userEvent.click(screen.getByRole('link', { name: 'Open the admin panel' }));
  expect(screen.getByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument();
});

test('an order placed with the sample details appears in the demo admin panel', async () => {
  orderResponse = respond(201, {
    order: { reference: 'CD-MINE', total: 999, items: [{ id: 1, name: 'Mikasa Scarf', size: 'One size', quantity: 1, price: 999 }] },
  });
  localStorage.setItem('crochet-cart', JSON.stringify([{ id: 1, size: 'One size', quantity: 1 }]));
  await open('/checkout');
  userEvent.click(screen.getByRole('button', { name: 'Fill in sample details' }));
  userEvent.click(screen.getByRole('button', { name: 'Place order' }));
  userEvent.click(await screen.findByRole('link', { name: 'See it in the admin panel' }));
  expect(requests[0][1].customer.city).toBe('Jaipur');

  const order = screen.getAllByRole('listitem').find((item) => item.textContent.startsWith('CD-MINE'));
  expect(order).toHaveTextContent('from you');
  expect(order).toHaveTextContent('Marigold Example');
  const shipped = () => Number(screen.getByRole('button', { name: /^Shipped/ }).textContent.match(/\d+/)[0]);
  const before = shipped();
  pick(within(order).getByLabelText('Status of CD-MINE'), 'Shipped');
  await waitFor(() => expect(shipped()).toBe(before + 1));
  expect(order).toBeInTheDocument();
  expect(screen.getByText('CD-MINE')).toBeInTheDocument();

  userEvent.click(screen.getByRole('button', { name: 'Reset the demo' }));
  expect(screen.queryByText('CD-MINE')).not.toBeInTheDocument();
});

test('messages and signups say they aren’t saved, and appear in the demo admin panel', async () => {
  await open('/contact');
  userEvent.type(screen.getByLabelText('Name'), 'Asha Rao');
  userEvent.type(screen.getByLabelText('Email'), 'asha@example.com');
  userEvent.type(screen.getByLabelText('Message'), 'A whale, please');
  userEvent.click(screen.getByRole('button', { name: 'Send message' }));
  expect(await screen.findByText(/isn’t saved/)).toBeInTheDocument();
  cleanup();

  await open('/demo');
  userEvent.type(screen.getByLabelText('Email'), 'fan@example.com');
  userEvent.click(screen.getByRole('button', { name: 'Subscribe' }));
  userEvent.click(await screen.findByRole('link', { name: 'See it in the demo admin panel' }));
  userEvent.click(screen.getByRole('button', { name: /^Messages/ }));
  expect(screen.getByText('A whale, please')).toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: 'Newsletter' }));
  expect(screen.getByText('fan@example.com')).toBeInTheDocument();
});
