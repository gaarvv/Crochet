import React from 'react'
import { Link, NavLink } from 'react-router-dom'
import './Navbar.css'
import { useShop } from '../../Context/ShopContext'
import { FLOWER_COLOURS } from '../../pixels'
import PixelFlower from '../PixelFlower/PixelFlower'

const LINKS = [
  ['/shop', 'Shop all'],
  ['/womens', 'Women'],
  ['/mens', 'Men'],
  ['/kids', 'Kids'],
  ['/toys', 'Toys'],
]

export const Logo = ({ className }) => (
  <Link className={`logo ${className}`} to="/demo" aria-label="crochet.designer, shop home">
    <PixelFlower colours={FLOWER_COLOURS[0]} />
    crochet.designer
  </Link>
)

export const Navbar = () => {
  const { count, user } = useShop()

  return (
    <header className="navbar">
      <Logo className="nav-logo" />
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
