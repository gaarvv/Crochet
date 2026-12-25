import React, { useRef } from 'react'
import { Link } from 'react-router-dom'
import './Offers.css'
import { formatPrice } from '../../config'
import { findProduct } from '../../Data/products'
import { gsap, prefersReducedMotion, useGSAP } from '../../motion'

const FEATURED_ID = 49

export const Offers = () => {
  const product = findProduct(FEATURED_ID)
  const ref = useRef(null)

  // The photo is taller than its frame and drifts inside it as you scroll.
  useGSAP(() => {
    if (prefersReducedMotion()) return
    gsap.fromTo('.offers-photo img', { yPercent: 0 }, {
      yPercent: -13,
      ease: 'none',
      scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'bottom top', scrub: true },
    })
  }, { scope: ref })

  return (
    <section className="offers" ref={ref}>
      <div className="offers-photo"><img src={product.image} alt="" /></div>
      <div className="offers-text">
        <h2>{product.name}</h2>
        <p>{product.description}</p>
        <Link className="button" to={`/product/${product.id}`}>See the jumper, <span className="offers-price">{formatPrice(product.price)}</span></Link>
      </div>
    </section>
  )
}
export default Offers
