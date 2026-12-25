import React from 'react'
import './Popular.css'
import { findProduct } from '../../Data/products'
import Item from '../Item/Item'

const POPULAR_IDS = [1, 2, 3, 4]

export const Popular = () => {
  return (
    <section className="popular section">
      <h2>Popular in women’s</h2>
      <div className="product-grid">
        {POPULAR_IDS.map((id) => <Item key={id} product={findProduct(id)} />)}
      </div>
    </section>
  )
}
export default Popular
