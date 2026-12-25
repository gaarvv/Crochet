import React from 'react'
import { Link } from 'react-router-dom'
import './Cart.css'
import usePageTitle from '../usePageTitle'

export const NotFound = () => {
  usePageTitle('Page not found')

  return (
    <div className="page cart-empty">
      <h1>This page doesn’t exist</h1>
      <p className="lead">The link may be old, or the piece may have been taken down.</p>
      <Link className="button" to="/shop">Shop all pieces</Link>
    </div>
  )
}
export default NotFound
