import React, { useState } from 'react'
import { Navigate } from 'react-router-dom'
import './LoginSignup.css'
import { api } from '../api'
import Field, { FormError } from '../Components/Field/Field'
import { FlowerSquare } from '../Components/PixelFlower/PixelFlower'
import { useShop } from '../Context/ShopContext'
import { COLOURS } from '../Data/products'
import { clean, validateLogin, validateSignup } from '../shared/validate'
import useForm from '../useForm'
import usePageTitle from '../usePageTitle'

const WALL = ['green', 'pink', 'blue', 'yellow', 'purple', 'red', 'cream', 'blue', 'green']

const AccountForm = ({ isSignup }) => {
  const { setUser } = useShop()
  const { errors, message, sending, form } = useForm(async (fields) => {
    const { user } = await api(isSignup ? '/signup' : '/login', fields)
    setUser(user)
  }, isSignup ? validateSignup : validateLogin)

  return (
    <form className="login-form" {...form}>
      {isSignup && <Field label="Name" name="name" autoComplete="name" maxLength={80} clean={clean.name} error={errors.name} />}
      <Field label="Email" name="email" type="email" autoComplete="email" error={errors.email} />
      <Field
        label="Password"
        hint={isSignup ? 'At least 8 characters.' : undefined}
        name="password"
        type="password"
        autoComplete={isSignup ? 'new-password' : 'current-password'}
        error={errors.password}
      />
      <FormError>{message}</FormError>
      <button className="button" disabled={sending}>{isSignup ? 'Create account' : 'Log in'}</button>
    </form>
  )
}

export const LoginSignup = () => {
  const { user } = useShop()
  const [isSignup, setIsSignup] = useState(false)
  const title = isSignup ? 'Create account' : 'Log in'
  usePageTitle(title)

  if (user) return <Navigate to="/account" replace />

  return (
    <div className="login">
      <div className="login-panel">
        <h1>{title}</h1>
        <p className="lead">This is a demo, so please don’t use your real details or a password you use elsewhere. You can also check out without an account.</p>
        <AccountForm key={title} isSignup={isSignup} />
        <p>
          {isSignup ? 'Already have an account? ' : 'New here? '}
          <button className="text-button" onClick={() => setIsSignup(!isSignup)}>
            {isSignup ? 'Log in' : 'Create account'}
          </button>
        </p>
      </div>
      <div className="login-wall">
        {WALL.map((name, i) => <FlowerSquare key={i} shades={COLOURS[name]} />)}
      </div>
    </div>
  )
}
export default LoginSignup
