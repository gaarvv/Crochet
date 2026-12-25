import React, { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import './Dashboard.css'
import { formatPrice } from '../../config'
import products, { findProduct } from '../../Data/products'
import { jumpToTop } from '../../motion'
import { FLOWER_COLOURS } from '../../pixels'
import { FormError } from '../Field/Field'
import PixelFlower from '../PixelFlower/PixelFlower'
import Select from '../Select/Select'
import SalesChart, { dailySales } from './SalesChart'

// The same list as ORDER_STATUSES in backend/src/admin.js.
const STATUSES = { new: 'New', confirmed: 'Confirmed', shipped: 'Shipped', cancelled: 'Cancelled' }

const formatTime = (iso) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
const formatPhone = (phone) => phone.replace(/^(\d{5})(\d{5})$/, '$1 $2')
const mailto = (email, subject) => `mailto:${email}?subject=${encodeURIComponent(subject)}`
const pieces = (items) => items.reduce((sum, item) => sum + item.quantity, 0)
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`
const matches = (query, ...values) => values.join(' ').toLowerCase().includes(query.trim().toLowerCase())

const Yours = () => <span className="dash-yours">from you</span>
const Empty = ({ children }) => <p className="dash-empty">{children}</p>

const Search = ({ label, value, onChange }) => (
  <input className="dash-search" type="search" placeholder={label} aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} />
)

// Invented people have no real inbox to write to, so only real ones get links.
const Email = ({ address, subject, plain }) => (plain ? address : <a href={mailto(address, subject)}>{address}</a>)

const OrderDetails = ({ order, explain }) => {
  const { reference, customer, items, note, total, sample } = order

  return (
    <div className="dash-details">
      <div>
        <h3>Pieces</h3>
        <ul>
          {items.map((item) => (
            <li key={`${item.id}-${item.size}`}>
              <span>{item.quantity} × {item.name}, {item.size}</span>
              <span>{formatPrice(item.price * item.quantity)}</span>
            </li>
          ))}
          <li className="dash-total"><span>Total before delivery</span> <span>{formatPrice(total)}</span></li>
        </ul>
        {note && <p className="dash-note"><strong>Note:</strong> {note}</p>}
      </div>
      <address>
        <h3>Deliver to</h3>
        <span>{customer.name}</span>
        <span>{customer.address}</span>
        <span>{customer.city} {customer.pincode}</span>
        {sample
          ? <span>{formatPhone(customer.phone)}</span>
          : <a href={`tel:${customer.phone.replace(/[^\d+]/g, '')}`}>{formatPhone(customer.phone)}</a>}
        <Email address={customer.email} subject={`Your crochet.designer order ${reference}`} plain={sample} />
      </address>
      {explain?.(order)}
    </div>
  )
}

const OrderRow = ({ order, onStatus, explain, startOpen }) => {
  const { reference, customer, items, total, createdAt, status, yours } = order
  const [open, setOpen] = useState(Boolean(startOpen))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const change = async (next) => {
    setSaving(true)
    setError('')
    try {
      await onStatus(reference, next)
    } catch (problem) {
      setError(problem.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <li className={`dash-order is-${status}`}>
      <div className="dash-row">
        <p className="dash-ref"><strong>{reference}</strong>{yours && <Yours />}<small>{formatTime(createdAt)}</small></p>
        <p className="dash-who">{customer.name}<small>{customer.city}</small></p>
        <p className="dash-count">{plural(pieces(items), 'piece')}</p>
        <p className="dash-money">{formatPrice(total)}</p>
        <Select
          className="dash-status"
          aria-label={`Status of ${reference}`}
          value={status}
          options={Object.entries(STATUSES)}
          onChange={change}
          disabled={saving}
        />
        <button className="dash-more" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Close' : 'Details'}<span className="visually-hidden"> of {reference}</span>
        </button>
      </div>
      <FormError>{error}</FormError>
      {open && <OrderDetails order={order} explain={explain} />}
    </li>
  )
}

const Orders = ({ inbox: { orders }, onStatus, explain }) => {
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const count = (status) => orders.filter((order) => order.status === status).length
  const shown = orders.filter((order) =>
    (filter === 'all' || order.status === filter) &&
    matches(query, order.reference, order.customer.name, order.customer.city, ...order.items.map((item) => item.name)))
  const latest = orders.find((order) => order.yours)

  if (!orders.length) return <Empty>No orders saved. The site is a demo, so it checks orders without keeping them.</Empty>

  return (
    <>
      <div className="dash-tools">
        <div className="dash-chips" role="group" aria-label="Filter by status">
          {[['all', 'All', orders.length], ...Object.entries(STATUSES).map(([key, label]) => [key, label, count(key)])].map(([key, label, total]) => (
            <button key={key} aria-pressed={key === filter} onClick={() => setFilter(key)}>{label} <span>{total}</span></button>
          ))}
        </div>
        <Search label="Search orders" value={query} onChange={setQuery} />
      </div>
      {shown.length ? (
        <div className="dash-card">
          <div className="dash-row dash-heads" aria-hidden="true">
            <span>Order</span><span>Customer</span><span>Pieces</span><span className="dash-money">Total</span><span>Status</span>
          </div>
          <ul>
            {shown.map((order) => (
              <OrderRow key={order.reference} order={order} onStatus={onStatus} explain={explain} startOpen={order === latest} />
            ))}
          </ul>
        </div>
      ) : <Empty>No orders match. Try another status or search.</Empty>}
    </>
  )
}

function bestSellers(orders) {
  const sold = new Map()
  for (const { items, status } of orders) {
    if (status === 'cancelled') continue
    for (const { id, quantity } of items) sold.set(id, (sold.get(id) ?? 0) + quantity)
  }
  return sold
}

const Overview = ({ inbox, go }) => {
  const { orders, messages, subscribers } = inbox
  const days = dailySales(orders)
  const value = days.reduce((sum, day) => sum + day.value, 0)
  const count = days.reduce((sum, day) => sum + day.count, 0)
  const top = [...bestSellers(orders)].filter(([id]) => findProduct(id)).sort((a, b) => b[1] - a[1]).slice(0, 4)

  return (
    <>
      <dl className="dash-tiles">
        <div><dt>Orders to confirm</dt><dd>{orders.filter((order) => order.status === 'new').length}</dd></div>
        <div><dt>Order value, 14 days</dt><dd>{formatPrice(value)}</dd></div>
        <div><dt>Average order, 14 days</dt><dd>{formatPrice(count ? Math.round(value / count) : 0)}</dd></div>
        <div><dt>Newsletter signups</dt><dd>{subscribers.length}</dd></div>
      </dl>
      <div className="dash-pair">
        <section className="dash-card"><SalesChart days={days} /></section>
        <section className="dash-card">
          <h2>Best sellers</h2>
          {top.length ? (
            <ol className="dash-best">
              {top.map(([id, sold]) => {
                const { name, image } = findProduct(id)
                return <li key={id}><img src={image} alt="" /><span>{name}</span><b>{sold} sold</b></li>
              })}
            </ol>
          ) : <p>Nothing sold yet.</p>}
        </section>
      </div>
      <div className="dash-pair">
        <section className="dash-card">
          <h2>Latest orders</h2>
          {orders.length ? (
            <ul className="dash-latest">
              {orders.slice(0, 5).map(({ reference, customer, total, status, yours }) => (
                <li key={reference}>
                  <p><strong>{customer.name}</strong>{yours && <Yours />}<small>{reference}</small></p>
                  <span className={`dash-badge is-${status}`}>{STATUSES[status]}</span>
                  <b>{formatPrice(total)}</b>
                </li>
              ))}
            </ul>
          ) : <p>No orders yet.</p>}
          <button className="text-button" onClick={() => go('orders')}>See all orders</button>
        </section>
        <section className="dash-card">
          <h2>Latest message</h2>
          {messages.length ? (
            <blockquote>
              <p>{messages[0].message}</p>
              <footer>{messages[0].name}, about {messages[0].topic.toLowerCase()}</footer>
            </blockquote>
          ) : <p>No messages yet.</p>}
          <button className="text-button" onClick={() => go('messages')}>See all messages</button>
        </section>
      </div>
    </>
  )
}

function customersFrom(orders) {
  const people = new Map()
  for (const { customer, total, status, createdAt, yours, sample } of orders) {
    const person = people.get(customer.email) ??
      { email: customer.email, name: customer.name, city: customer.city, count: 0, spent: 0, last: createdAt, yours, sample }
    person.count += 1
    if (status !== 'cancelled') person.spent += total
    if (createdAt > person.last) person.last = createdAt
    people.set(customer.email, person)
  }
  return [...people.values()].sort((a, b) => b.spent - a.spent)
}

const Customers = ({ inbox: { orders } }) => {
  const [query, setQuery] = useState('')
  const people = customersFrom(orders)
  const shown = people.filter(({ name, email, city }) => matches(query, name, email, city))
  if (!people.length) return <Empty>Customers appear here once they have ordered.</Empty>

  return (
    <>
      <div className="dash-tools"><Search label="Search customers" value={query} onChange={setQuery} /></div>
      {shown.length ? (
        <ul className="dash-card dash-list dash-customers">
          {shown.map(({ email, name, city, count, spent, last, yours, sample }) => (
            <li key={email}>
              <p><strong>{name}</strong>{yours && <Yours />}<small><Email address={email} subject="crochet.designer" plain={sample} /></small></p>
              <p>{city}<small>Last order {formatTime(last)}</small></p>
              <p className="dash-money">{formatPrice(spent)}<small>{plural(count, 'order')}</small></p>
            </li>
          ))}
        </ul>
      ) : <Empty>No customers match that search.</Empty>}
    </>
  )
}

const TYPES = [...new Set(products.map((product) => product.type))].sort()

const Products = ({ inbox: { orders } }) => {
  const [query, setQuery] = useState('')
  const [type, setType] = useState('')
  const sold = bestSellers(orders)
  const shown = products.filter((product) => (!type || product.type === type) && matches(query, product.name, ...product.colours))

  return (
    <>
      <div className="dash-tools">
        <Select aria-label="Type" value={type} onChange={setType} options={[['', 'Every type'], ...TYPES.map((name) => [name, name])]} />
        <Search label="Search products" value={query} onChange={setQuery} />
      </div>
      {shown.length ? (
        <ul className="dash-card dash-list dash-products">
          {shown.map(({ id, name, image, type: kind, price, sizes }) => (
            <li key={id}>
              <img src={image} alt="" loading="lazy" />
              <p><strong><Link to={`/product/${id}`}>{name}</Link></strong><small>{kind}</small></p>
              <p>{sizes.length > 1 ? `${sizes[0]} to ${sizes[sizes.length - 1]}` : sizes[0]}<small>{sold.get(id) ?? 0} sold</small></p>
              <p className="dash-money">{formatPrice(price)}</p>
            </li>
          ))}
        </ul>
      ) : <Empty>No products match. Try another type or search.</Empty>}
    </>
  )
}

const Messages = ({ inbox: { messages } }) => (
  messages.length ? (
    <ul className="dash-messages">
      {messages.map(({ name, email, topic, message, createdAt, yours }) => (
        <li className="dash-card" key={createdAt + email}>
          <h2>{topic}{yours && <Yours />}</h2>
          <p className="dash-meta">{name}, <Email address={email} subject={`Your message to crochet.designer: ${topic}`} plain={email.endsWith('@example.com')} />, {formatTime(createdAt)}</p>
          <p className="dash-message">{message}</p>
        </li>
      ))}
    </ul>
  ) : <Empty>No messages saved. The site is a demo, so it checks messages without keeping them.</Empty>
)

const Newsletter = ({ inbox: { subscribers } }) => (
  subscribers.length ? (
    <ul className="dash-card dash-list dash-newsletter">
      {subscribers.map(({ email, createdAt, yours }) => (
        <li key={createdAt + email}><p>{email}{yours && <Yours />}</p><p className="dash-money"><small>Joined {formatTime(createdAt)}</small></p></li>
      ))}
    </ul>
  ) : <Empty>No newsletter signups saved. The site is a demo, so it doesn’t keep email addresses.</Empty>
)

const VIEWS = {
  overview: ['Overview', Overview],
  orders: ['Orders', Orders, (inbox) => inbox.orders.filter((order) => order.status === 'new').length],
  customers: ['Customers', Customers],
  products: ['Products', Products],
  messages: ['Messages', Messages, (inbox) => inbox.messages.length],
  newsletter: ['Newsletter', Newsletter],
}

// The owner's side of the shop. `onStatus` saves an order's new status,
// `explain` can add something of its own to an order, `actions` go beside the
// title and `note` sits under it. The open page is kept in the address.
export const Dashboard = ({ inbox, onStatus, explain, actions, note }) => {
  const [params, setParams] = useSearchParams()
  const view = Object.hasOwn(VIEWS, params.get('view') ?? '') ? params.get('view') : 'overview'
  const [title, View] = VIEWS[view]
  const go = (next) => {
    setParams(next === 'overview' ? {} : { view: next })
    jumpToTop()
  }

  return (
    <div className="dash">
      <div className="dash-side">
        <p className="dash-brand"><PixelFlower colours={FLOWER_COLOURS[0]} /> Shop admin</p>
        <nav aria-label="Admin">
          {Object.entries(VIEWS).map(([key, [label, , badge]]) => {
            const count = badge?.(inbox)
            return (
              <button key={key} aria-current={key === view ? 'page' : undefined} onClick={() => go(key)}>
                {label}{count > 0 && <span>{count}</span>}
              </button>
            )
          })}
        </nav>
        <Link className="text-link" to="/demo">View the shop</Link>
      </div>
      <div className="dash-main">
        <div className="dash-title">
          <h1>{title}</h1>
          <p>{actions}</p>
        </div>
        {note}
        <View inbox={inbox} onStatus={onStatus} explain={explain} go={go} />
      </div>
    </div>
  )
}
export default Dashboard
