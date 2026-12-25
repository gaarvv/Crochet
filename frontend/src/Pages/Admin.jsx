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

const Order = ({ order, onStatus }) => {
  const { reference, customer, items, note, total, createdAt, status } = order
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const change = async (event) => {
    setSaving(true)
    setError('')
    try {
      const saved = await api(`/admin/orders/${reference}/status`, { status: event.target.value })
      onStatus(reference, saved.status)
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
          <h2>{reference}</h2>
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
    </li>
  )
}

const Orders = ({ orders, onStatus }) => {
  const [filter, setFilter] = useState('all')
  const withStatus = (status) => orders.filter((order) => order.status === status)
  const shown = filter === 'all' ? orders : withStatus(filter)

  if (!orders.length) return <p className="lead">No orders yet. New ones appear here as soon as they’re placed.</p>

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
      <ul>{shown.map((order) => <Order key={order.reference} order={order} onStatus={onStatus} />)}</ul>
    </>
  )
}

const Messages = ({ messages }) => (
  messages.length ? (
    <ul>
      {messages.map(({ name, email, topic, message, createdAt }) => (
        <li className="admin-message" key={createdAt + email}>
          <h2>{topic}</h2>
          <p>{name}, <a href={mailto(email, `Your message to crochet.designer: ${topic}`)}>{email}</a>, {formatTime(createdAt)}</p>
          <p className="admin-message-text">{message}</p>
        </li>
      ))}
    </ul>
  ) : <p className="lead">No messages yet. They come from the contact page.</p>
)

const Subscribers = ({ subscribers }) => (
  subscribers.length ? (
    <ul className="admin-subscribers">
      {subscribers.map(({ email, createdAt }) => (
        <li key={email}><span>{email}</span> <span>{formatTime(createdAt)}</span></li>
      ))}
    </ul>
  ) : <p className="lead">No newsletter signups yet.</p>
)

export const Admin = () => {
  usePageTitle('Admin')
  const [inbox, setInbox] = useState(undefined) // undefined: loading, null: logged out
  const [view, setView] = useState('orders')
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

  const onStatus = (reference, status) => setInbox((current) => current && ({
    ...current,
    orders: current.orders.map((order) => (order.reference === reference ? { ...order, status } : order)),
  }))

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
      {inbox && (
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
          {view === 'orders' && <Orders orders={inbox.orders} onStatus={onStatus} />}
          {view === 'messages' && <Messages messages={inbox.messages} />}
          {view === 'subscribers' && <Subscribers subscribers={inbox.subscribers} />}
        </>
      )}
    </div>
  )
}
export default Admin
