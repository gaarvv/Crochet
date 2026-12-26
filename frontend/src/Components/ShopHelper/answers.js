import { formatPrice } from '../../config'
import products, { COLOURS, productsIn } from '../../Data/products'

// What the chat helper says. It works from the rules below and the catalogue,
// with no AI service behind it, so it can only repeat what the shop knows.

export const QUICK_QUESTIONS = ['Help me find something', 'How do I order?', 'How does delivery work?', 'Can you make a custom piece?']

const CONTACT = ['Send us a message', '/contact']
const say = (text, ...links) => ({ text, links })

const CATEGORIES = [
  ['kids', 'Kids', /\b(kids?|child(ren)?|baby|babies|toddlers?|nursery|newborn|son|daughter|niece|nephew)\b/],
  ['toys', 'Toys', /\b(toys?|teddy|teddies|amigurumi|plush(ie)?s?|stuffed|dolls?)\b/],
  ['womens', 'Women', /\b(wom[ae]ns?|ladies|lady|her|girlfriend|wife|sister|mum|mom|mother)\b/],
  ['mens', 'Men', /\b(m[ae]ns?|male|guys?|him|boyfriend|husband|brother|dad|father)\b/],
]

const TYPES = [
  ['Cardigans', /\bcardigans?\b/],
  ['Jumpers', /\b(jumpers?|sweaters?|pullovers?)\b/],
  ['Tops', /\b(tops?|tees?|t ?shirts?|shirts?|blouses?|halters?)\b/],
  ['Vests', /\b(vests?|waistcoats?)\b/],
  ['Sets', /\b(sets?|co ?ords?)\b/],
  ['Dresses', /\b(dress(es)?|frocks?)\b/],
  ['Booties', /\b(booties?|bootees?|shoes?|slippers?|slip ons?)\b/],
  ['Blankets', /\b(blankets?|throws?)\b/],
  ['Accessories', /\baccessor(y|ies)\b/],
]

const COLOUR_WORDS = {
  purple: 'lilac|lavender|violet|plum',
  cream: 'white|ivory|beige|oat',
  blue: 'navy|teal|sky',
  green: 'olive|moss|mint',
  red: 'maroon|burgundy|crimson',
  yellow: 'gold|mustard',
  brown: 'tan|chocolate',
  black: 'gr[ae]y|charcoal',
  multi: 'multicolou?r(ed)?|colou?rful|rainbow',
}

// Things people ask for by another name than the one on the label.
const OTHER_NAMES = [
  [/\bbags?\b|\bhandbags?\b|\brucksacks?\b/, /backpack|tote|clutch/i],
  [/\bhats?\b|\bcaps?\b/, /beanie|beret/i],
  [/\banimals?\b/, /tiger|bear|bunny|mouse|cat|elephant|dinosaur|jellyfish/i],
  [/\brabbits?\b/, /bunny/i],
  [/\bflowers?\b|\bfloral\b/, /daisy|sunflower|marigold|garden|flower/i],
]

const NAME_WORDS = new Set(products.flatMap(({ name }) => name.toLowerCase().match(/[a-z]{3,}/g))
  .filter((word) => !['the', 'and', 'with', 'one', 'single', 'made'].includes(word)))

// Turns "a green cardigan under ₹2,000" into filters. Null if there are none.
function readRequest(text) {
  const category = CATEGORIES.find(([, , pattern]) => pattern.test(text))
  const type = TYPES.find(([, pattern]) => pattern.test(text))?.[0]
  const colour = Object.keys(COLOURS).find((name) => new RegExp(`\\b(${name}|${COLOUR_WORDS[name] ?? name})\\b`).test(text))
  const between = text.match(/\b(\d+) (?:to|and) (?:rs |inr )?(\d+)\b/)
  const under = between ? [between[0], between[2]] : text.match(/\b(?:under|below|less than|upto|up to|within|max(?:imum)?|budget(?: is| of)?) (?:rs |inr )?(\d+)/)
  const over = between ?? text.match(/\b(?:over|above|more than|at least) (?:rs |inr )?(\d+)/)
  const cheapest = /\b(cheap(est)?|lowest|affordable)\b/.test(text)
  const isNew = /\b(new|newest|latest)\b/.test(text)
  const other = OTHER_NAMES.find(([asked]) => asked.test(text))?.[1]

  // Whatever is left may be part of a product's name, such as "elephant".
  const used = [category?.[2], type && TYPES.find(([name]) => name === type)[1], ...OTHER_NAMES.map(([asked]) => asked)].filter(Boolean)
  const words = [...new Set(text.match(/[a-z]{3,}/g) ?? [])]
    .filter((word) => !used.some((pattern) => pattern.test(word)))
    .map((word) => [word, word.replace(/s$/, ''), word.replace(/ies$/, 'y')].find((form) => NAME_WORDS.has(form)))
    .filter((word) => word && word !== colour && !new RegExp(`^(${COLOUR_WORDS[colour] ?? colour})$`).test(word))

  if (!category && !type && !colour && !under && !over && !cheapest && !isNew && !other && !words.length) return null
  return { category, type, colour, max: under && Number(under[1]), min: over && Number(over[1]), cheapest, isNew, other, words }
}

function find({ category, type, colour, max, min, cheapest, isNew, other, words }) {
  const found = (category ? productsIn(category[0]) : products).filter((product) =>
    (!type || product.type === type) &&
    (!colour || product.colours.includes(colour)) &&
    (!max || product.price <= max) &&
    (!min || product.price >= min) &&
    (!isNew || product.isNew) &&
    (!other || other.test(product.name)) &&
    words.every((word) => product.name.toLowerCase().includes(word)))
  return cheapest ? found.sort((a, b) => a.price - b.price) : found
}

function suggest(request) {
  const found = find(request)
  const { category, type, colour, cheapest } = request

  if (!found.length) {
    return say('Nothing in the shop matches all of that. Try fewer details, or ask us to make it.',
      ['See everything', '/shop'], ['Ask for a custom piece', '/contact'])
  }

  const params = new URLSearchParams()
  if (type) params.set('type', type)
  if (colour) params.set('colour', colour)
  if (cheapest) params.set('sort', 'low')
  const path = `/${category?.[0] ?? 'shop'}?${params}`.replace(/\?$/, '')
  const prices = found.map((product) => product.price)
  const [low, high] = [Math.min(...prices), Math.max(...prices)]
  const text = found.length === 1
    ? 'This one fits:'
    : `I found ${found.length} pieces, ${low === high ? `all ${formatPrice(low)}` : `from ${formatPrice(low)} to ${formatPrice(high)}`}.${found.length > 3 ? ' Here are three:' : ''}`
  // The page can't filter by everything the chat can, so only link to it when it adds something.
  return { ...say(text, ...(found.length > 3 ? [[category ? `See ${category[1]}` : 'See more', path]] : [])), products: found.slice(0, 3) }
}

const FIND_HELP = {
  ...say('What are you after? Tell me who it’s for, a colour or a budget, such as “green cardigan under 2000”.'),
  choices: ['Something for men', 'Something for kids', 'Show me toys', 'Cardigans under 2000'],
}

const SIZES = say('Clothes come in XS to XL, and children’s clothes go by age, from newborn to 6 years. Most accessories, blankets and toys are one size. There’s no size chart yet, so if you’re between sizes, ask for a fit made to your measurements.', ['Ask about a fit', '/contact'])

// Checked in order. `weak` ones give way when the question also names a product.
const ANSWERS = [
  [/\b(are you|r u|is this) (a |an )?(real |ro)?(bot|robot|human|person|ai)\b|\b(your name|who are you)\b/, () => say('I’m an automated helper, not a person. I know the shop’s pieces and how it works. For anything else, use the contact form.', CONTACT)],
  [/\b(human|agent|someone|somebody|contact|call you|phone number|whatsapp|instagram|complain(t|ts)?|speak|talk to)\b/, () => say('The contact form is the way to reach the shop.', CONTACT)],
  [/\b(returns?|refunds?|exchanges?|cancel(lation)?|money back)\b/, () => say('There’s no returns policy on the site yet, so please ask before you order. Because this is a demo, nothing is charged and there’s nothing to send back.', ['Ask about returns', '/contact?topic=An order I placed'])],
  [/\b(track|tracking|order status|status of)\b|\bwhere\b.*\border\b/, () => say('This demo checks orders but doesn’t save them, so there’s nothing to track. You can see the order you placed in the demo admin panel, as the shop’s owner would.', ['See my order', '/demo/admin?view=orders'])],
  [/\b(deliver(y|ies|ed)?|shipping|ship|shipped|courier|postage|arrives?)\b/, () => say('Delivery isn’t included in the price. A real shop would confirm the cost and date with you before you pay. This is a demo, so nothing is sent.')],
  [/\bhow (long|soon|fast)\b/, () => say('Each piece is made by hand, and the site doesn’t give a making time. A real shop would confirm the date with you before you pay.', ['Ask about a date', '/contact'])],
  [/\b(pay|paid|payments?|upi|credit|debit|cards?|cash|cod|emi)\b/, () => say('There’s no payment step. You place the order, and a real shop would then write to you about paying. Nothing is charged here.')],
  [/\b(discounts?|coupons?|promo|voucher|sale|offers?)\b/, () => say('There are no discount codes. Pieces with a crossed-out price are already reduced.', ['See lowest prices first', '/shop?sort=low'])],
  [/\b(custom(ised|ized|ise|ize)?|bespoke|made to measure|personali[sz]ed?|my own design|measurements?|another colou?r|different colou?r|can you make|commission)\b/, () => say('Yes, you can ask for another colour, a fit made to your measurements, or your own idea. Say what you’d like in the form, and the shop would reply with whether it can be made and the cost.', ['Ask for a custom piece', '/contact'])],
  [/\b(wash(ing)?|clean(ing)?|iron|dry|shrink|look after)\b/, () => say('The product pages don’t give washing instructions yet. Please ask about the piece you like before you order.', CONTACT)],
  [/\b(yarn type|made of|materials?|wool|cotton|acrylic|allerg(y|ic|ies))\b/, () => say('The product pages don’t list what each yarn is made of. If it matters to you, such as for an allergy, please ask first.', CONTACT), true],
  [/\b(gift ?wrap(ping)?|wrap(ped)?)\b/, () => say('You can ask for gift wrapping in the “Note for the maker” box at checkout.')],
  [/\b(password|log ?in|sign ?(up|in)|register|account)\b/, ({ user }) => (user ? say('You’re logged in. Your account page is here.', ['Your account', '/account']) : say('You don’t need an account to order. If you’d like one, you can sign up here.', ['Log in or sign up', '/login']))],
  [/\b(cart|basket|check ?out)\b|\bhow\b.*\b(order|buy|purchase|work)\b|\bplace an order\b|^(order|buy)$/, ({ count }) => say(`Open a piece, choose a size and press “Add to cart”. Then check out from your cart. You can order up to 10 of each. ${count ? `Your cart has ${count} ${count === 1 ? 'piece' : 'pieces'} in it now.` : 'Your cart is empty at the moment.'}`, count ? ['Go to cart', '/cart'] : ['Shop all pieces', '/shop'])],
  [/\b(sizes|sizing|size (guide|chart))\b/, () => SIZES],
  [/\b(size|fits?|fitting|xs|xl)\b/, () => SIZES, true],
  [/\b(demo|real|fake|who made|owner|admin)\b/, () => say('This is a demo shop, so nothing is sold or shipped. You can shop as a customer, then see the same order as the shop’s owner.', ['Open the owner’s side', '/demo/admin'], ['About this project', '/'])],
  [/\bcolou?rs\b/, () => say(`You can shop by ${Object.keys(COLOURS).filter((name) => name !== 'multi').join(', ')} or multicoloured. Name one and I’ll look, or ask for a piece in your own colour.`, ['Ask for a colour', '/contact']), true],
  [/\bwhat\b.*\b(sell|have|make)\b/, () => say('Crochet pieces: cardigans, jumpers, tops, vests, bags, scarves, children’s clothes, blankets and toys.', ['Shop all pieces', '/shop'], ['See toys', '/toys']), true],
  [/\b(find something|recommend|suggest|looking for|ideas?|gifts?|presents?|browse|show me)\b/, () => FIND_HELP, true],
  [/^(hi|hii+|hey+|hello+|namaste|good (morning|afternoon|evening))\b/, () => ({ ...say('Hello! What can I help you with?'), choices: QUICK_QUESTIONS }), true],
  [/\b(thanks?|thank you|thx|great|perfect|ok(ay)?|cool)\b/, () => say('You’re welcome. Ask me anything else about the shop.'), true],
  [/\b(bye|goodbye)\b/, () => say('Bye! I’ll be down here if you need me.'), true],
]

// `shop` is what the helper may know about this visitor: { count, user }.
export function answer(question, shop) {
  const text = question.toLowerCase().replace(/(\d),(?=\d)/g, '$1').replace(/(\d)k\b/g, '$1000').replace(/[^a-z0-9]+/g, ' ').trim()
  const request = readRequest(text)
  const match = ANSWERS.find(([pattern, , weak]) => pattern.test(text) && !(weak && request))
  if (match) return match[1](shop)
  if (request) return suggest(request)
  return {
    ...say('I don’t know that one. I can find pieces and explain ordering, sizes, delivery and custom work. For anything else, ask the shop.', CONTACT),
    choices: QUICK_QUESTIONS,
  }
}
