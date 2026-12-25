import React, { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import './Hero.css'
import { COLOURS, findProduct } from '../../Data/products'
import { gsap, prefersReducedMotion, useGSAP } from '../../motion'
import { FlowerSquare } from '../PixelFlower/PixelFlower'
import SplitText from '../ReactBits/SplitText'

const NAMES = Object.keys(COLOURS)

// The blanket, row by row: numbers are product ids, words are yarn colours.
const BLANKET = [
  ['cream', 12, 'green', 6, 'yellow', 10],
  [14, 'pink', 47, 'red', 9, 'blue'],
  ['yellow', 7, 'blue', 46, 'green', 13],
  [8, 'red', 5, 'purple', 3, 'pink'],
  ['blue', 42, 'pink', 16, 'yellow', 18],
]

const YarnSquare = ({ initial, delay }) => {
  const [colour, setColour] = useState(initial)
  const next = NAMES[(NAMES.indexOf(colour) + 1) % NAMES.length]

  return (
    <button className="hero-square" onClick={() => setColour(next)} aria-label={`Flower square in ${colour}. Remake it in ${next}.`}>
      <FlowerSquare key={colour} shades={COLOURS[colour]} animate delay={colour === initial ? delay : 0} />
    </button>
  )
}

const PhotoSquare = ({ product }) => (
  <Link className="hero-square" to={`/product/${product.id}`}>
    <img src={product.image} alt={product.name} />
  </Link>
)

export const Hero = () => {
  const heroRef = useRef(null)

  // Rows slide against each other as the cursor moves, and as you scroll.
  useGSAP(() => {
    if (prefersReducedMotion()) return undefined
    const hero = heroRef.current
    const rows = gsap.utils.toArray('.hero-row')
    const direction = (i) => (i % 2 ? -1 : 1)

    rows.forEach((row, i) => {
      gsap.to(row, {
        xPercent: direction(i) * 7,
        ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
      })
    })

    const slides = rows.map((row, i) => gsap.quickTo(row, 'x', { duration: 0.9 + i * 0.12, ease: 'power3' }))
    const onMove = (event) => {
      if (event.pointerType === 'touch') return
      const fromCentre = event.clientX / window.innerWidth - 0.5
      slides.forEach((slide, i) => slide(fromCentre * direction(i) * 90))
    }
    hero.addEventListener('pointermove', onMove)
    return () => hero.removeEventListener('pointermove', onMove)
  }, { scope: heroRef })

  return (
    <section className="hero" ref={heroRef}>
      <div className="hero-blanket">
        {BLANKET.map((row, i) => (
          <div className="hero-row" key={i}>
            {row.map((square, j) => (
              typeof square === 'number'
                ? <PhotoSquare key={square} product={findProduct(square)} />
                : <YarnSquare key={square} initial={square} delay={(i + j) * 90} />
            ))}
          </div>
        ))}
      </div>
      <div className="hero-left">
        <SplitText tag="h1" text="No machine can crochet." textAlign="left" delay={32} duration={0.9} mask rootMargin="0px" />
        <p>So every cardigan, vest and top here was made by a person with a hook, one loop at a time.</p>
        <Link className="button" to="/shop">Shop all pieces</Link>
      </div>
    </section>
  )
}
export default Hero
