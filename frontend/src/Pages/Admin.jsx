import React, { useCallback, useEffect, useState } from 'react'
import './Admin.css'
import { api } from '../api'
import Dashboard from '../Components/Dashboard/Dashboard'
import Field, { FormError } from '../Components/Field/Field'
import useForm from '../useForm'
import usePageTitle from '../usePageTitle'

const needsPassword = ({ password }) => ({ errors: password ? {} : { password: 'Enter the password.' } })

const Login = ({ onDone }) => {
  const { errors, message, sending, form } = useForm(async (fields) => {
    await api('/admin/login', fields)
    await onDone()
  }, needsPassword)

  return (
    <div className="page admin-login">
      <h1>Shop admin</h1>
      <form {...form}>
        <Field label="Password" name="password" type="password" autoComplete="current-password" error={errors.password} />
        <FormError>{errors.password ? '' : message}</FormError>
        <button className="button" disabled={sending}>Log in</button>
      </form>
    </div>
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

  if (inbox === null) return <Login onDone={load} />
  if (!inbox) return <div className="page"><FormError>{error}</FormError></div>

  return (
    <Dashboard
      inbox={inbox}
      onStatus={onStatus}
      note={<FormError>{error}</FormError>}
      actions={(
        <>
          <button className="text-button" onClick={load} disabled={loading}>{loading ? 'Refreshing' : 'Refresh'}</button>
          <button className="text-button" onClick={logOut}>Log out</button>
        </>
      )}
    />
  )
}
export default Admin
