import React, { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import './Account.css'
import { api } from '../api'
import { FormError } from '../Components/Field/Field'
import { formatPrice } from '../config'
import { useShop } from '../Context/ShopContext'
import usePageTitle from '../usePageTitle'
import { OrderLines } from './Checkout'

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })

export const Account = () => {
  usePageTitle('Account')
  const { user, setUser } = useShop()
  const [orders, setOrders] = useState(null)
  const [error, setError] = useState('')
  const userId = user?.id

  useEffect(() => {
    if (!userId) return
    api('/orders').then((data) => setOrders(data.orders), (problem) => setError(problem.message))
  }, [userId])

  const logOut = () => {
    api('/logout', {}).then(() => setUser(null), (problem) => setError(problem.message))
  }

  if (user === null) return <Navigate to="/login" replace />
  if (user === undefined) return <div className="page" />

  return (
    <div className="page account">
      <h1>Your orders</h1>
      <p className="account-user">
        Logged in as {user.name} ({user.email}). <button className="text-button" onClick={logOut}>Log out</button>
      </p>
      <FormError>{error}</FormError>

      {orders?.length === 0 && (
        <>
          <p className="lead">A real shop would list your past orders here. This demo doesn’t save orders, so yours are only in the demo admin panel, in this browser.</p>
          <Link className="button" to="/demo/admin">Open the demo admin panel</Link>
        </>
      )}
      {orders?.map((order) => (
        <section className="account-order" key={order.reference}>
          <h2>{order.reference}</h2>
          <p>Placed {formatDate(order.createdAt)}</p>
          <OrderLines items={order.items} />
          <p className="summary-total"><span>Total before delivery</span> <span>{formatPrice(order.total)}</span></p>
        </section>
      ))}
    </div>
  )
}
export default Account
