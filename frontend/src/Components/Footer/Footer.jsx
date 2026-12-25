import React from 'react'
import { Link } from 'react-router-dom'
import './Footer.css'
import footer_logo from '../Assets/footer_logo.png'
import instagram_logo from '../Assets/instagram_logo.png'
import pinterest_logo from '../Assets/pinterest_logo.png'
import whatsapp_logo from '../Assets/whatsapp_logo.png'
import { SOCIAL_LINKS } from '../../config'
import { useShop } from '../../Context/ShopContext'

const SOCIAL = [
  ['Instagram', SOCIAL_LINKS.instagram, instagram_logo],
  ['WhatsApp', SOCIAL_LINKS.whatsapp, whatsapp_logo],
  ['Pinterest', SOCIAL_LINKS.pinterest, pinterest_logo],
].filter(([, url]) => url)

export const Footer = () => {
  const { user } = useShop()

  return (
    <footer className="footer">
      <div className="footer-columns">
        <Link className="footer-logo" to="/"><img src={footer_logo} alt="crochet.designer, home" /></Link>
        <nav aria-label="Shop">
          <ul>
            <li><Link to="/shop">Shop all</Link></li>
            <li><Link to="/womens">Women</Link></li>
            <li><Link to="/mens">Men</Link></li>
            <li><Link to="/kids">Kids</Link></li>
            <li><Link to="/toys">Toys</Link></li>
          </ul>
        </nav>
        <nav aria-label="Help">
          <ul>
            <li><Link to="/contact">Contact and custom orders</Link></li>
            <li><Link to={user ? '/account' : '/login'}>Your account</Link></li>
            <li><Link to="/cart">Cart</Link></li>
          </ul>
        </nav>
        {SOCIAL.length > 0 && (
          <ul className="footer-social">
            {SOCIAL.map(([name, url, icon]) => (
              <li key={name}><a href={url}><img src={icon} alt={name} /></a></li>
            ))}
          </ul>
        )}
      </div>
      <p className="footer-copyright">© {new Date().getFullYear()} crochet.designer</p>
    </footer>
  )
}
export default Footer
