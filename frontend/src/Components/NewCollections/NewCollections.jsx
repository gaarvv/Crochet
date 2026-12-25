import React, { useRef } from 'react'
import './NewCollections.css'
import products from '../../Data/products'
import { prefersReducedMotion } from '../../motion'
import Item from '../Item/Item'

const newPieces = products.filter((product) => product.isNew)

export const NewCollections = () => {
  const railRef = useRef(null)

  const slide = (direction) => {
    const rail = railRef.current
    rail.scrollBy({
      left: direction * rail.clientWidth * 0.7,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    })
  }

  return (
    <section className="new-collections">
      <div className="new-collections-head">
        <h2>New collection</h2>
        <div>
          <button onClick={() => slide(-1)} aria-label="Previous pieces">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7" /></svg>
          </button>
          <button onClick={() => slide(1)} aria-label="Next pieces">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7" /></svg>
          </button>
        </div>
      </div>
      <ul className="new-collections-rail" ref={railRef}>
        {newPieces.map((product) => <li key={product.id}><Item product={product} /></li>)}
      </ul>
    </section>
  )
}
export default NewCollections
