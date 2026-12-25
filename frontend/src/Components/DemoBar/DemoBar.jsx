import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import './DemoBar.css'

// Sits above every demo page and switches between the two sides of the shop.
export const DemoBar = () => {
  const { pathname } = useLocation()
  const owner = pathname === '/demo/admin'

  return (
    <section className="demo-bar" aria-label="About this demo">
      <p>This is a demo. Nothing is sold or shipped. <Link to="/">About it</Link></p>
      <nav aria-label="Demo view">
        <Link to="/demo" aria-current={owner ? undefined : 'true'}>Customer</Link>
        <Link to="/demo/admin" aria-current={owner ? 'true' : undefined}>Shop owner</Link>
      </nav>
    </section>
  )
}
export default DemoBar
