import React from 'react'
import { useSearchParams } from 'react-router-dom'
import './ShopCategory.css'
import ContactForm from '../Components/ContactForm/ContactForm'
import { FlowerSquare } from '../Components/PixelFlower/PixelFlower'
import Item from '../Components/Item/Item'
import Select from '../Components/Select/Select'
import products, { COLOURS } from '../Data/products'
import usePageTitle from '../usePageTitle'

const CATEGORIES = {
  womens: { title: 'Women' },
  mens: { title: 'Men', intro: 'Boxy, oversized pieces that fit anyone.' },
  kids: {
    title: 'Kids',
    intro: 'There’s nothing in kids’ sizes yet, but you can ask for it. Tell us what you’d like and we’ll reply with whether we can make it and what it would cost.',
    hint: 'What you’d like, the child’s size, and colours.',
  },
  toys: {
    title: 'Toys',
    intro: 'There are no toys to buy yet, but you can ask for one. Tell us what you’d like and we’ll reply with whether we can make it and what it would cost.',
    hint: 'The animal or character, roughly how big, and colours.',
  },
}
const ALL = { title: 'All pieces' }

const SORTS = {
  featured: ['Featured', null],
  low: ['Price, low to high', (a, b) => a.price - b.price],
  high: ['Price, high to low', (a, b) => b.price - a.price],
}

// A category with no products yet becomes a request page. Add products with
// that category to catalog.json and the normal grid takes over.
const RequestPage = ({ title, intro, hint }) => (
  <div className="request page">
    <div>
      <h1>{title}</h1>
      <p className="lead">{intro}</p>
      <div className="request-squares">
        {['yellow', 'blue', 'pink'].map((name) => <FlowerSquare key={name} shades={COLOURS[name]} animate />)}
      </div>
    </div>
    <ContactForm topic={title} messageLabel="What should we make?" messageHint={hint} />
  </div>
)

export const ShopCategory = ({ category }) => {
  const details = CATEGORIES[category] ?? ALL
  usePageTitle(details.title)

  // Filters live in the URL, so a filtered page can be shared or refreshed.
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const type = params.get('type') ?? ''
  const colour = params.get('colour') ?? ''
  const sort = params.get('sort') ?? 'featured'

  const setFilter = (name, value) => setParams((current) => {
    const next = new URLSearchParams(current)
    if (value) next.set(name, value)
    else next.delete(name)
    return next
  }, { replace: true })

  const inCategory = category ? products.filter((product) => product.categories.includes(category)) : products
  if (inCategory.length === 0) return <RequestPage {...details} />

  const types = [...new Set(inCategory.map((product) => product.type))].sort()
  const colours = Object.keys(COLOURS).filter((name) => inCategory.some((product) => product.colours.includes(name)))

  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const shown = inCategory.filter((product) => {
    const searchable = `${product.name} ${product.type} ${product.colours.join(' ')} ${product.description}`.toLowerCase()
    return (!type || product.type === type) &&
      (!colour || product.colours.includes(colour)) &&
      words.every((word) => searchable.includes(word))
  })
  const compare = SORTS[sort]?.[1]
  if (compare) shown.sort(compare)

  return (
    <div className="page">
      <h1>{details.title}</h1>
      {details.intro && <p className="lead category-intro">{details.intro}</p>}

      <div className="filters">
        <label className="filter-search">
          <span>Search</span>
          <input type="search" value={query} onChange={(event) => setFilter('q', event.target.value)} />
        </label>
        <div>
          <label htmlFor="filter-type"><span>Type</span></label>
          <Select
            id="filter-type"
            value={type}
            options={[['', 'Everything'], ...types.map((name) => [name, name])]}
            onChange={(value) => setFilter('type', value)}
          />
        </div>
        <div>
          <label htmlFor="filter-sort"><span>Sort by</span></label>
          <Select
            id="filter-sort"
            value={sort in SORTS ? sort : 'featured'}
            options={Object.entries(SORTS).map(([value, [label]]) => [value, label])}
            onChange={(value) => setFilter('sort', value)}
          />
        </div>
        <div className="filter-colours" role="group" aria-label="Yarn colour">
          {colours.map((name) => (
            <button key={name} aria-pressed={colour === name} onClick={() => setFilter('colour', colour === name ? '' : name)}>
              <FlowerSquare shades={COLOURS[name]} />
              {name}
            </button>
          ))}
        </div>
      </div>

      <div className="filter-result">
        <p role="status">{shown.length} {shown.length === 1 ? 'piece' : 'pieces'}</p>
        {(query || type || colour) && (
          <button className="text-button" onClick={() => setParams({}, { replace: true })}>Clear filters</button>
        )}
      </div>

      {shown.length > 0 ? (
        <div className="product-grid">
          {shown.map((product) => <Item key={product.id} product={product} />)}
        </div>
      ) : (
        <p className="lead">Nothing matches all of those filters. Clear them, or try a different colour.</p>
      )}
    </div>
  )
}
export default ShopCategory
