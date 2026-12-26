import catalog from './catalog.json';

// catalog.json is shared with the backend, which uses it to price orders.
// Here each entry's image file name is swapped for its bundled URL. Entries
// marked "hidden" are left out of the shop, and the backend refuses them.
const products = catalog.filter((product) => !product.hidden).map((product) => ({
  ...product,
  image: require(`../Components/Assets/${product.image}`),
}));

export const findProduct = (id) => products.find((product) => product.id === Number(id));

// Four yarn shades per colour, from the centre of a flower square outwards: middle, petals,
// petal shading, background.
export const COLOURS = {
  green: ['#f3e3a0', '#8fbf8a', '#3f8a5f', '#0f4a38'],
  blue: ['#f4f1e6', '#9cc9dc', '#4c8fb8', '#1f4f86'],
  purple: ['#f6e7f3', '#cfb4e0', '#a282c4', '#6a4a94'],
  pink: ['#f7e3a4', '#f9d5dc', '#ee9db1', '#d25f84'],
  red: ['#f3c7bd', '#dc5a5f', '#b3243b', '#7a1430'],
  yellow: ['#fbeeb8', '#f6cf5a', '#f0b323', '#d88f12'],
  brown: ['#ead9b8', '#b98a5a', '#80532f', '#4a2c1b'],
  cream: ['#d9b98a', '#efe3c8', '#f7f0df', '#e6d6b4'],
  black: ['#f0e6d0', '#8b8780', '#46443f', '#1f1e1c'],
  multi: ['#f0b323', '#d25f84', '#4c8fb8', '#3f8a5f'],
};

export default products;

// A category's own pieces first, then those that mainly belong to another one.
// Men has more bags and scarves than clothes, so there the clothes lead.
export const productsIn = (category) => products
  .filter((product) => product.categories.includes(category))
  .sort((a, b) =>
    (category === 'mens' && (a.type === 'Accessories') - (b.type === 'Accessories')) ||
    a.categories.indexOf(category) - b.categories.indexOf(category));
