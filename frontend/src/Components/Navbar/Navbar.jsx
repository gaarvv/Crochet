import React from 'react'
import { Link, NavLink } from 'react-router-dom'
import './Navbar.css'
import logo from '../Assets/footer_logo.png'
import { useShop } from '../../Context/ShopContext'

const LINKS = [
  ['/shop', 'Shop all'],
  ['/womens', 'Women'],
  ['/mens', 'Men'],
  ['/kids', 'Kids'],
  ['/toys', 'Toys'],
]

export const Navbar = () => {
  const { count, user } = useShop()

  return (
    <header className="navbar">
      <Link className="nav-logo" to="/">
        <img src={logo} alt="crochet.designer, home" />
      </Link>
      <nav className="nav-menu" aria-label="Main">
        <ul>
          {LINKS.map(([to, label]) => (
            <li key={to}><NavLink to={to}>{label}</NavLink></li>
          ))}
        </ul>
      </nav>
      <div className="nav-login-cart">
        {user ? <NavLink to="/account">Account</NavLink> : <NavLink to="/login">Log in</NavLink>}
        <NavLink to="/cart" aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}>
          Cart<span className="nav-cart-count">{count}</span>
        </NavLink>
      </div>
    </header>
  )
}
export default Navbar
