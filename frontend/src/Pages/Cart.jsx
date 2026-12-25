import React, { useId } from 'react'
import { Link } from 'react-router-dom'
import './Cart.css'
import Select from '../Components/Select/Select'
import { formatPrice } from '../config'
import { MAX_QUANTITY, useShop } from '../Context/ShopContext'
import usePageTitle from '../usePageTitle'

const QUANTITIES = Array.from({ length: MAX_QUANTITY }, (_, i) => [i + 1, i + 1])

const CartLine = ({ line }) => {
  const { setQuantity, removeFromCart } = useShop()
  const { product, size, quantity } = line
  const id = useId()

  return (
    <li className="cart-line">
      <Link to={`/product/${product.id}`} tabIndex={-1} aria-hidden="true"><img src={product.image} alt="" /></Link>
      <div>
        <h2><Link to={`/product/${product.id}`}>{product.name}</Link></h2>
        <p>{size === 'One size' ? size : `Size ${size}`}</p>
        <div className="cart-controls">
          <div className="cart-quantity">
            <label htmlFor={id}>Quantity</label>
            <Select id={id} value={quantity} options={QUANTITIES} onChange={(next) => setQuantity(product.id, size, next)} />
          </div>
          <button className="text-button" onClick={() => removeFromCart(product.id, size)}>
            Remove<span className="visually-hidden"> {product.name}, {size}</span>
          </button>
        </div>
      </div>
      <p className="cart-line-total">{formatPrice(product.price * quantity)}</p>
    </li>
  )
}

export const Cart = () => {
  usePageTitle('Cart')
  const { lines, total } = useShop()

  if (lines.length === 0) {
    return (
      <div className="page cart-empty">
        <h1>Your cart is empty</h1>
        <p className="lead">Pieces you add will wait here, even if you close the page.</p>
        <Link className="button" to="/shop">Shop all pieces</Link>
      </div>
    )
  }

  return (
    <div className="page">
      <h1>Cart</h1>
      <div className="cart">
        <ul>
          {lines.map((line) => <CartLine key={`${line.id}-${line.size}`} line={line} />)}
        </ul>
        <aside className="summary">
          <p className="summary-total"><span>Total</span> <span>{formatPrice(total)}</span></p>
          <p>Delivery isn’t included. We’ll confirm the cost with you before you pay.</p>
          <Link className="button" to="/checkout">Check out</Link>
        </aside>
      </div>
    </div>
  )
}
export default Cart
