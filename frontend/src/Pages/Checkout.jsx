import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './Cart.css'
import './Checkout.css'
import { api } from '../api'
import Field, { FormError } from '../Components/Field/Field'
import { formatPrice } from '../config'
import { useShop } from '../Context/ShopContext'
import { addToDemo } from '../demo'
import { jumpToTop } from '../motion'
import products from '../Data/products'
import { clean, validateOrder } from '../shared/validate'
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

const SAMPLE = {
  name: 'Marigold Example',
  email: 'marigold@example.com',
  phone: '98765 43210',
  address: '7 Petal Street',
  city: 'Jaipur',
  pincode: '302001',
  note: 'Pink buttons, please.',
}

// Fills each field as typing would, so any error message clears itself.
const fillSample = (event) => {
  const { elements } = event.currentTarget.form
  for (const [name, value] of Object.entries(SAMPLE)) {
    elements[name].value = value
    elements[name].dispatchEvent(new Event('input', { bubbles: true }))
  }
}

const OrderPlaced = ({ order, email }) => {
  usePageTitle('Order placed')
  useEffect(jumpToTop, [])

  return (
    <div className="page order-placed" role="status">
      <h1>Order placed</h1>
      <p className="lead">
        Your order number is <strong>{order.reference}</strong>. In a real shop, we’d now write
        to {email} about delivery and payment. This is a demo, so nothing will be charged or sent.
      </p>
      <OrderLines items={order.items} />
      <p className="summary-total"><span>Total before delivery</span> <span>{formatPrice(order.total)}</span></p>
      <Link className="button" to="/demo/admin?view=orders">See it in the admin panel</Link>{' '}
      <Link className="button button-plain" to="/shop">Keep shopping</Link>
    </div>
  )
}

export const Checkout = () => {
  const { lines, total, user, clearCart } = useShop()
  const [placed, setPlaced] = useState(null)
  const items = lines.map(({ id, size, quantity }) => ({ id, size, quantity }))
  const { errors, message, sending, form } = useForm(async ({ note, ...customer }) => {
    const { order } = await api('/orders', { customer, items, note })
    addToDemo('orders', { ...order, customer, note, status: 'new' })
    setPlaced({ order, email: customer.email })
    clearCart()
  }, ({ note, ...customer }) => validateOrder({ customer, items, note }, products))
  usePageTitle('Check out')

  if (placed) return <OrderPlaced {...placed} />
  if (lines.length === 0) return <Cart />

  return (
    <div className="page">
      <h1>Check out</h1>
      <form className="cart" key={user?.id} {...form}>
        <div className="checkout-fields">
          <p className="wide checkout-sample">
            This is a demo, so please don’t use your real details.
            <button type="button" className="button button-plain" onClick={fillSample}>Fill in sample details</button>
          </p>
          <Field label="Full name" name="name" autoComplete="name" defaultValue={user?.name} maxLength={80} clean={clean.name} error={errors.name} className="wide" />
          <Field label="Email" name="email" type="email" autoComplete="email" defaultValue={user?.email} error={errors.email} />
          <Field label="Phone" name="phone" type="tel" autoComplete="tel" maxLength={20} clean={clean.phone} error={errors.phone} />
          <Field label="Street address" name="address" autoComplete="street-address" maxLength={300} error={errors.address} className="wide" />
          <Field label="City" name="city" autoComplete="address-level2" maxLength={80} clean={clean.name} error={errors.city} />
          <Field label="PIN code" name="pincode" inputMode="numeric" autoComplete="postal-code" clean={clean.pincode} error={errors.pincode} />
          <Field label="Note for the maker (optional)" name="note" as="textarea" maxLength={1000} error={errors.note} className="wide" />
        </div>
        <aside className="summary">
          <OrderLines items={lines.map((line) => ({ ...line, name: line.product.name, price: line.product.price }))} />
          <p className="summary-total"><span>Total</span> <span>{formatPrice(total)}</span></p>
          <p>There’s no payment step. The server checks your order but doesn’t save it, and you can see it in the demo admin panel.</p>
          <button className="button" disabled={sending}>Place order</button>
          <FormError>{errors.items ?? message}</FormError>
        </aside>
      </form>
    </div>
  )
}
export default Checkout
