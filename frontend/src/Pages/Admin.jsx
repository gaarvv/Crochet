import React, { useCallback, useEffect, useState } from 'react'
import './Admin.css'
import { api } from '../api'
import Field, { FormError } from '../Components/Field/Field'
import { formatPrice } from '../config'
import useForm from '../useForm'
import usePageTitle from '../usePageTitle'
import { OrderLines } from './Checkout'

// The same list as ORDER_STATUSES in backend/src/admin.js.
const STATUSES = { new: 'New', confirmed: 'Confirmed', shipped: 'Shipped', cancelled: 'Cancelled' }

const formatTime = (iso) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })

const mailto = (email, subject) => `mailto:${email}?subject=${encodeURIComponent(subject)}`

const Login = ({ onDone }) => {
  const { message, sending, onSubmit } = useForm(async (fields) => {
    await api('/admin/login', fields)
    await onDone()
  })

  return (
    <form className="admin-login" onSubmit={onSubmit} noValidate>
      <Field label="Password" name="password" type="password" autoComplete="current-password" />
      <FormError>{message}</FormError>
      <button className="button" disabled={sending}>Log in</button>
    </form>
  )
}

const Choices = ({ label, options, value, onChange }) => (
  <div className="admin-choices" role="group" aria-label={label}>
    {options.map(([key, text, count]) => (
      <button key={key} aria-pressed={key === value} onClick={() => onChange(key)}>
        {text} <span>{count}</span>
      </button>
    ))}
  </div>
)

const Yours = () => <span className="admin-yours">from you</span>

const Order = ({ order, onStatus, explain }) => {
  const { reference, customer, items, note, total, createdAt, status, yours } = order
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const change = async (event) => {
    setSaving(true)
    setError('')
    try {
      await onStatus(reference, event.target.value)
    } catch (problem) {
      setError(problem.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <li className={`admin-order is-${status}`}>
      <header>
        <div>
          <h2>{reference}{yours && <Yours />}</h2>
          <p>{formatTime(createdAt)}</p>
        </div>
        <Field label="Status" as="select" value={status} onChange={change} disabled={saving}>
          {Object.entries(STATUSES).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
        </Field>
      </header>
      <FormError>{error}</FormError>
      <div className="admin-order-body">
        <div>
          <OrderLines items={items} />
          <p className="summary-total"><span>Total before delivery</span> <span>{formatPrice(total)}</span></p>
        </div>
        <address>
          <strong>{customer.name}</strong>
          <a href={`tel:${customer.phone.replace(/[^\d+]/g, '')}`}>{customer.phone}</a>
          <a href={mailto(customer.email, `Your crochet.designer order ${reference}`)}>{customer.email}</a>
          <span>{customer.address}, {customer.city} {customer.pincode}</span>
        </address>
      </div>
      {note && <p className="admin-note"><strong>Note:</strong> {note}</p>}
      {explain?.(order)}
    </li>
  )
}

const Orders = ({ orders, onStatus, explain }) => {
  const [filter, setFilter] = useState('all')
  const withStatus = (status) => orders.filter((order) => order.status === status)
  const shown = filter === 'all' ? orders : withStatus(filter)

  if (!orders.length) return <p className="lead">No orders saved. The site is a demo, so it checks orders without keeping them.</p>

  return (
    <>
      <Choices
        label="Filter by status"
        value={filter}
        onChange={setFilter}
        options={[
          ['all', 'All', orders.length],
          ...Object.entries(STATUSES).map(([key, text]) => [key, text, withStatus(key).length]),
        ]}
      />
      {shown.length === 0 && <p className="lead">No {STATUSES[filter].toLowerCase()} orders.</p>}
      <ul>{shown.map((order) => <Order key={order.reference} order={order} onStatus={onStatus} explain={explain} />)}</ul>
    </>
  )
}

const Messages = ({ messages }) => (
  messages.length ? (
    <ul>
      {messages.map(({ name, email, topic, message, createdAt, yours }) => (
        <li className="admin-message" key={createdAt + email}>
          <h2>{topic}{yours && <Yours />}</h2>
          <p>{name}, <a href={mailto(email, `Your message to crochet.designer: ${topic}`)}>{email}</a>, {formatTime(createdAt)}</p>
          <p className="admin-message-text">{message}</p>
        </li>
      ))}
    </ul>
  ) : <p className="lead">No messages saved. The site is a demo, so it checks messages without keeping them.</p>
)

const Subscribers = ({ subscribers }) => (
  subscribers.length ? (
    <ul className="admin-subscribers">
      {subscribers.map(({ email, createdAt, yours }) => (
        <li key={createdAt + email}><span>{email}{yours && <Yours />}</span> <span>{formatTime(createdAt)}</span></li>
      ))}
    </ul>
  ) : <p className="lead">No newsletter signups saved. The site is a demo, so it doesn’t keep email addresses.</p>
)

// Everything customers have sent. `onStatus` saves an order's new status, and
// `explain` can add something of its own to each order.
export const Inbox = ({ inbox, onStatus, explain }) => {
  const [view, setView] = useState('orders')

  return (
    <>
      <Choices
        label="Section"
        value={view}
        onChange={setView}
        options={[
          ['orders', 'Orders', inbox.orders.length],
          ['messages', 'Messages', inbox.messages.length],
          ['subscribers', 'Newsletter', inbox.subscribers.length],
        ]}
      />
      {view === 'orders' && <Orders orders={inbox.orders} onStatus={onStatus} explain={explain} />}
      {view === 'messages' && <Messages messages={inbox.messages} />}
      {view === 'subscribers' && <Subscribers subscribers={inbox.subscribers} />}
    </>
  )
}

export const Admin = () => {
  usePageTitle('Admin')
  const [inbox, setInbox] = useState(undefined) // undefined: loading, null: logged out
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setInbox(await api('/admin/inbox'))
    } catch (problem) {
      if (problem.status === 401) setInbox(null)
      else setError(problem.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const logOut = () => {
    api('/admin/logout', {}).then(() => setInbox(null), (problem) => setError(problem.message))
  }

  const onStatus = async (reference, choice) => {
    const { status } = await api(`/admin/orders/${reference}/status`, { status: choice })
    setInbox((current) => current && ({
      ...current,
      orders: current.orders.map((order) => (order.reference === reference ? { ...order, status } : order)),
    }))
  }

  return (
    <div className="page admin">
      <div className="admin-title">
        <h1>Admin</h1>
        {inbox && (
          <p>
            <button className="text-button" onClick={load} disabled={loading}>{loading ? 'Refreshing' : 'Refresh'}</button>
            <button className="text-button" onClick={logOut}>Log out</button>
          </p>
        )}
      </div>
      <FormError>{error}</FormError>
      {inbox === null && <Login onDone={load} />}
      {inbox && <Inbox inbox={inbox} onStatus={onStatus} />}
    </div>
  )
}
export default Admin
