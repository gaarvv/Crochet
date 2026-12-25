// Each validator returns { errors, value }. `errors` maps a field name to a
// message, which the matching form shows beside that field.
const text = (input, max) => (typeof input === 'string' ? input.trim().slice(0, max) : '');
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const emailError = (email) => (EMAIL.test(email) ? null : 'Enter an email address like name@example.com.');
const compact = (errors) => Object.fromEntries(Object.entries(errors).filter(([, message]) => message));

export function validateSignup(body) {
  const value = {
    name: text(body.name, 80),
    email: text(body.email, 200).toLowerCase(),
    password: typeof body.password === 'string' ? body.password : '',
  };
  const { length } = value.password;
  return {
    value,
    errors: compact({
      name: !value.name && 'Enter your name.',
      email: emailError(value.email),
      password: (length < 8 && 'Use at least 8 characters.') || (length > 200 && 'Use 200 characters or fewer.'),
    }),
  };
}

export function validateEmail(body) {
  const value = { email: text(body.email, 200).toLowerCase() };
  return { value, errors: compact({ email: emailError(value.email) }) };
}

export function validateMessage(body) {
  const value = {
    name: text(body.name, 80),
    email: text(body.email, 200).toLowerCase(),
    topic: text(body.topic, 80) || 'General',
    message: text(body.message, 3000),
  };
  return {
    value,
    errors: compact({
      name: !value.name && 'Enter your name.',
      email: emailError(value.email),
      message: !value.message && 'Tell us what you have in mind.',
    }),
  };
}

export function validateOrder(body, catalog) {
  const from = body.customer && typeof body.customer === 'object' ? body.customer : {};
  const customer = {
    name: text(from.name, 80),
    email: text(from.email, 200).toLowerCase(),
    phone: text(from.phone, 20),
    address: text(from.address, 300),
    city: text(from.city, 80),
    pincode: text(from.pincode, 10),
  };
  const errors = compact({
    name: !customer.name && 'Enter your name.',
    email: emailError(customer.email),
    phone: customer.phone.replace(/\D/g, '').length < 10 && 'Enter a phone number with at least 10 digits.',
    address: !customer.address && 'Enter your street address.',
    city: !customer.city && 'Enter your city.',
    pincode: !/^\d{6}$/.test(customer.pincode) && 'Enter a 6-digit PIN code.',
  });

  // Only the id, size and quantity come from the browser. Names and prices
  // are looked up here, so nobody can edit a price before checking out.
  const lines = Array.isArray(body.items) ? body.items.slice(0, 50) : [];
  const items = [];
  for (const line of lines) {
    const product = catalog.find((entry) => entry.id === line?.id && !entry.hidden);
    const quantity = line?.quantity;
    if (!product || !product.sizes.includes(line.size) || !Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
      errors.items = 'Something in your cart is no longer available. Remove it and try again.';
      break;
    }
    items.push({ id: product.id, name: product.name, size: line.size, quantity, price: product.price });
  }
  if (!items.length && !errors.items) errors.items = 'Your cart is empty.';

  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return { errors, value: { customer, items, note: text(body.note, 1000), total } };
}
