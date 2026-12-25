import React from 'react'
import { Link } from 'react-router-dom'
import './ShopByColour.css'
import GrannySquare from '../GrannySquare/GrannySquare'
import { COLOURS } from '../../Data/products'

export const ShopByColour = () => {
  return (
    <section className="by-colour section">
      <h2>Pick a yarn colour</h2>
      <ul>
        {Object.entries(COLOURS).map(([name, shades]) => (
          <li key={name}>
            <Link to={`/shop?colour=${name}`}>
              <GrannySquare shades={shades} />
              <span>{name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
export default ShopByColour
