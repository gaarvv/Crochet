import { act, render, screen, within } from '@testing-library/react';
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

beforeEach(() => {
  localStorage.clear();
  window.scrollTo = () => Promise.resolve(); // as current Chrome does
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
  expect(screen.getByRole('combobox')).toHaveValue('Toys');
  expect(screen.getByRole('button', { name: 'Send message' })).toBeInTheDocument();
});

test('adding to the cart needs a size, and quantity changes the total', async () => {
  await open('/product/5');
  userEvent.click(screen.getByRole('button', { name: 'Add to cart' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Choose a size first.');

  userEvent.click(screen.getByRole('radio', { name: 'M' }));
  userEvent.click(screen.getByRole('button', { name: 'Add to cart' }));
  userEvent.click(screen.getByRole('link', { name: 'Go to cart' }));

  userEvent.selectOptions(screen.getByLabelText(/Quantity/), '3');
  expect(within(screen.getByRole('complementary')).getByText('₹5,997')).toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: /Remove/ }));
  expect(screen.getByRole('heading', { name: 'Your cart is empty' })).toBeInTheDocument();
});

test('checkout sends the order, then empties the cart', async () => {
  localStorage.setItem('crochet-cart', JSON.stringify([{ id: 1, size: 'One size', quantity: 2 }]));
  await open('/checkout');
  userEvent.type(screen.getByLabelText('Email'), 'buyer@example.com');
  userEvent.click(screen.getByRole('button', { name: 'Place order' }));
  expect(await screen.findByText('CD-TEST')).toBeInTheDocument();
  expect(requests[0][1].items).toEqual([{ id: 1, size: 'One size', quantity: 2 }]);
  expect(JSON.parse(localStorage.getItem('crochet-cart'))).toEqual([]);
});

test('a refused order keeps the cart and shows what to fix', async () => {
  orderResponse = respond(400, { errors: { phone: 'Enter a phone number.' } });
  localStorage.setItem('crochet-cart', JSON.stringify([{ id: 1, size: 'One size', quantity: 1 }]));
  await open('/checkout');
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
