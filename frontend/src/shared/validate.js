// The rules for everything a visitor can type. The browser runs them for quick
// answers, and the server runs the same file again, because a browser can be
// bypassed. Each validator returns { errors, value }: `errors` maps a field
// name to a message, which the form shows beside that field.
const text = (input, max) => (typeof input === 'string' ? input.trim().replace(/[^\S\n]+/g, ' ').slice(0, max) : '');
const compact = (errors) => Object.fromEntries(Object.entries(errors).filter(([, message]) => message));

export const TOPICS = ['Custom clothing', 'Kids', 'Toys', 'An order I placed', 'Something else'];

// Built from strings, or the build would spell out every letter in the world.
const LETTER = new RegExp('\\p{L}', 'gu');
const NAME = new RegExp("^[\\p{L}\\p{M} .'’-]+$", 'u');
const NOT_NAME = new RegExp("[^\\p{L}\\p{M} .'’-]", 'gu');

// "aaaa", "....", "1111": one character held down.
const isMashed = (value) => /(.)\1{3,}/iu.test(value);
const letters = (value) => (value.match(LETTER) ?? []).length;

// Names of people and places: letters, with the punctuation real ones use.
const isName = (value) => NAME.test(value) && letters(value) >= 2 && !/([^ .])\1\1/iu.test(value);

const EMAIL = /^[a-z0-9_%+-]+(\.[a-z0-9_%+-]+)*@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;

// Ten digits, with or without +91 or a leading 0. Returns '' if it isn't one.
function mobileNumber(value) {
  if (!/^\+?[\d ()-]+$/.test(value)) return '';
  const digits = value.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
  return /^[6-9]\d{9}$/.test(digits) && new Set(digits).size > 2 ? digits : '';
}

const nameError = (name) =>
  (!name && 'Enter your name.') || (!isName(name) && 'Enter a real name, using letters only.');
const emailError = (email) =>
  (!email && 'Enter your email address.') || (!EMAIL.test(email) && 'Enter an email address like name@example.com.');

function passwordError(password) {
  if (!password) return 'Choose a password.';
  if (password.length < 8) return 'Use at least 8 characters.';
  if (password.length > 200) return 'Use 200 characters or fewer.';
  return new Set(password).size < 4 && 'Use a mix of different characters.';
}

function messageError(message) {
  if (!message) return 'Tell us what you have in mind.';
  if (message.length < 10 || letters(message) < 6) return 'Write a little more, so we know what you mean.';
  return isMashed(message.replace(/[.\-_=*\s]/g, '')) && 'Write your message in words.';
}

function addressError(address) {
  if (!address) return 'Enter your street address.';
  return (address.length < 8 || letters(address) < 4 || isMashed(address.replace(/\d/g, ''))) &&
    'Enter a full street address, like 12 Garden Road.';
}

// Used as people type: characters that can never belong are dropped.
export const clean = {
  name: (value) => value.replace(NOT_NAME, ''),
  phone: (value) => value.replace(/[^\d +()-]/g, ''),
  pincode: (value) => value.replace(/\D/g, '').slice(0, 6),
};

export function validateSignup(body) {
  const value = {
    name: text(body.name, 80),
    email: text(body.email, 200).toLowerCase(),
    password: typeof body.password === 'string' ? body.password : '',
  };
  return {
    value,
    errors: compact({
      name: nameError(value.name),
      email: emailError(value.email),
      password: passwordError(value.password),
    }),
  };
}

// Only for the browser. The server never says which half of a login was wrong.
export const validateLogin = (body) => ({
  errors: compact({
    email: emailError(text(body.email, 200)),
    password: !body.password && 'Enter your password.',
  }),
});

export function validateEmail(body) {
  const value = { email: text(body.email, 200).toLowerCase() };
  return { value, errors: compact({ email: emailError(value.email) }) };
}

export function validateMessage(body) {
  const value = {
    name: text(body.name, 80),
    email: text(body.email, 200).toLowerCase(),
    topic: TOPICS.includes(body.topic) ? body.topic : 'Something else',
    message: text(body.message, 3000),
  };
  return {
    value,
    errors: compact({
      name: nameError(value.name),
      email: emailError(value.email),
      message: messageError(value.message),
    }),
  };
}

export function validateOrder(body, catalog) {
  const from = body.customer && typeof body.customer === 'object' ? body.customer : {};
  const phone = text(from.phone, 30);
  const customer = {
    name: text(from.name, 80),
    email: text(from.email, 200).toLowerCase(),
    phone: mobileNumber(phone),
    address: text(from.address, 300),
    city: text(from.city, 80),
    pincode: text(from.pincode, 10).replace(/ /g, ''),
  };
  const note = text(body.note, 1000);
  const errors = compact({
    name: nameError(customer.name),
    email: emailError(customer.email),
    phone: (!phone && 'Enter your phone number.') ||
      (!customer.phone && 'Enter a 10-digit mobile number that starts with 6, 7, 8 or 9.'),
    address: addressError(customer.address),
    city: (!customer.city && 'Enter your city.') || (!isName(customer.city) && 'Enter a real city name.'),
    pincode: (!customer.pincode && 'Enter your PIN code.') ||
      ((!/^[1-9]\d{5}$/.test(customer.pincode) || new Set(customer.pincode).size === 1) &&
        'Enter a 6-digit PIN code, like 302001.'),
    note: isMashed(note.replace(/[.\-_=*!?\s]/g, '')) && 'Write your note in words, or leave it empty.',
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
  return { errors, value: { customer, items, note, total } };
}
