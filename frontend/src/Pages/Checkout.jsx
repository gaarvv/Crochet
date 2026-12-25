import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './Cart.css'
import './Checkout.css'
import { api } from '../api'
import Field, { FormError } from '../Components/Field/Field'
import { formatPrice } from '../config'
import { useShop } from '../Context/ShopContext'
import { jumpToTop } from '../motion'
import useForm from '../useForm'
import usePageTitle from '../usePageTitle'
import Cart from './Cart'

export const OrderLines = ({ items }) => (
  <ul className="order-lines">
    {items.map((item) => (
      <li key={`${item.id}-${item.size}`}>
        <span>{item.quantity} × {item.name}, {item.size}</span>
        <span>{formatPrice(item.price * item.quantity)}</span>
      </li>
    ))}
  </ul>
)

const OrderPlaced = ({ order, email }) => {
  usePageTitle('Order placed')
  useEffect(jumpToTop, [])

  return (
    <div className="page order-placed" role="status">
      <h1>Order placed</h1>
      <p className="lead">
        Your order number is <strong>{order.reference}</strong>. We’ll write to {email} to confirm
        delivery and how to pay. You haven’t been charged.
      </p>
      <OrderLines items={order.items} />
      <p className="summary-total"><span>Total before delivery</span> <span>{formatPrice(order.total)}</span></p>
      <Link className="button" to="/shop">Keep shopping</Link>
    </div>
  )
}

export const Checkout = () => {
  const { lines, total, user, clearCart } = useShop()
  const [placed, setPlaced] = useState(null)
  const { errors, message, sending, onSubmit } = useForm(async ({ note, ...customer }) => {
    const items = lines.map(({ id, size, quantity }) => ({ id, size, quantity }))
    const { order } = await api('/orders', { customer, items, note })
    setPlaced({ order, email: customer.email })
    clearCart()
  })
  usePageTitle('Check out')

  if (placed) return <OrderPlaced {...placed} />
  if (lines.length === 0) return <Cart />

  return (
    <div className="page">
      <h1>Check out</h1>
      <form className="cart" key={user?.id} onSubmit={onSubmit} noValidate>
        <div className="checkout-fields">
          <Field label="Full name" name="name" autoComplete="name" defaultValue={user?.name} error={errors.name} className="wide" />
          <Field label="Email" name="email" type="email" autoComplete="email" defaultValue={user?.email} error={errors.email} />
          <Field label="Phone" name="phone" type="tel" autoComplete="tel" error={errors.phone} />
          <Field label="Street address" name="address" autoComplete="street-address" error={errors.address} className="wide" />
          <Field label="City" name="city" autoComplete="address-level2" error={errors.city} />
          <Field label="PIN code" name="pincode" inputMode="numeric" autoComplete="postal-code" error={errors.pincode} />
          <Field label="Note for the maker (optional)" name="note" as="textarea" className="wide" />
        </div>
        <aside className="summary">
          <OrderLines items={lines.map((line) => ({ ...line, name: line.product.name, price: line.product.price }))} />
          <p className="summary-total"><span>Total</span> <span>{formatPrice(total)}</span></p>
          <p>You won’t pay now. We’ll contact you to confirm the delivery cost and how to pay.</p>
          <button className="button" disabled={sending}>Place order</button>
          <FormError>{errors.items ?? message}</FormError>
        </aside>
      </form>
    </div>
  )
}
export default Checkout
