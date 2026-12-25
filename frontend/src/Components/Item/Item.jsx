import React from 'react'
import { Link } from 'react-router-dom'
import './Item.css'
import { formatPrice } from '../../config'

export const Price = ({ product }) => (
  <p className="price">
    {product.oldPrice && <><span className="visually-hidden">Was </span><s>{formatPrice(product.oldPrice)}</s><span className="visually-hidden">, now </span></>}
    <span className={product.oldPrice ? 'price-sale' : undefined}>{formatPrice(product.price)}</span>
  </p>
)

export const Item = ({ product }) => {
  return (
    <Link className="item" to={`/product/${product.id}`}>
      <div className="item-photo"><img src={product.image} alt="" loading="lazy" /></div>
      <h3>{product.name}</h3>
      <Price product={product} />
    </Link>
  )
}
export default Item
