import React from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import './ShopCategory.css'
import { FlowerSquare } from '../Components/PixelFlower/PixelFlower'
import Item from '../Components/Item/Item'
import Select from '../Components/Select/Select'
import products, { COLOURS, productsIn } from '../Data/products'
import usePageTitle from '../usePageTitle'

const CATEGORIES = {
  womens: { title: 'Women' },
  mens: { title: 'Men', intro: 'Boxy jumpers, jackets and shirts that fit anyone, with scarves and bags.' },
  kids: {
    title: 'Kids',
    intro: 'A party dress, booties and a beret, with blankets for small beds.',
    ask: ['Want something else in a small size?', 'Ask us to make it', '/contact?topic=Kids'],
  },
  toys: {
    title: 'Toys',
    intro: 'Stitched, stuffed and dressed for the day.',
    ask: ['Can’t see your favourite animal?', 'Ask us to make it', '/contact?topic=Toys'],
  },
}
const ALL = { title: 'All pieces' }

const SORTS = {
  featured: ['Featured', null],
  low: ['Price, low to high', (a, b) => a.price - b.price],
  high: ['Price, high to low', (a, b) => b.price - a.price],
}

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

  const inCategory = category ? productsIn(category) : products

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
      {details.intro && (
        <p className="lead category-intro">
          {details.intro}
          {details.ask && <> {details.ask[0]} <Link className="text-link" to={details.ask[2]}>{details.ask[1]}</Link>.</>}
        </p>
      )}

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
