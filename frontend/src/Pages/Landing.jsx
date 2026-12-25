import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import './Landing.css'
import PixelFlower from '../Components/PixelFlower/PixelFlower'
import products, { findProduct } from '../Data/products'
import { FLOWER_COLOURS } from '../pixels'
import usePageTitle from '../usePageTitle'

// Where each flower stands (percent across), its head, colour and stem.
const GARDEN = [
  [1, 'tulip', 2, 10], [7, 'bud', 3, 7], [11, 'daisy', 1, 13], [19, 'bud', 0, 9], [24, 'blossom', 3, 11],
  [32, 'tulip', 0, 15], [40, 'bud', 2, 9], [45, 'daisy', 0, 18], [54, 'tulip', 4, 12], [59, 'blossom', 2, 30],
  [66, 'bud', 3, 19], [70, 'daisy', 1, 56], [76, 'tulip', 0, 25], [81, 'blossom', 0, 44], [88, 'bud', 4, 34], [92, 'daisy', 3, 66],
].map(([x, head, colour, stem]) => ({ x, head, colour, stem }))

const HEAD_NAMES = ['blossom', 'daisy', 'tulip', 'bud']
const MOST_PLANTED = 60
const pick = (list) => list[Math.floor(Math.random() * list.length)]

const newFlower = (x, stem) => ({ x, stem, head: pick(HEAD_NAMES), colour: Math.floor(Math.random() * FLOWER_COLOURS.length) })

// Click the sky to plant a flower that tall, or use the button.
const Garden = ({ children }) => {
  const [planted, setPlanted] = useState([])
  const plant = (flower) => setPlanted((current) => [...current, { ...flower, key: Date.now() + Math.random() }].slice(-MOST_PLANTED))

  const onClick = (event) => {
    if (event.target.closest('a, button, h1, p')) return
    const box = event.currentTarget.getBoundingClientRect()
    // The bed is seven stitches deep, whatever the screen size.
    const stitch = event.currentTarget.querySelector('.garden-bed').offsetHeight / 7
    const height = Math.round((box.bottom - event.clientY) / stitch)
    plant(newFlower(((event.clientX - box.left) / box.width) * 100, Math.min(Math.max(height - 10, 4), 90)))
  }

  return (
    <section className="garden" onClick={onClick}>
      <div className="garden-bed" aria-hidden="true">
        {GARDEN.map(({ x, head, colour, stem }, i) => (
          <div className="garden-flower" key={x} style={{ left: `${x}%`, animationDelay: `${150 + i * 70}ms` }}>
            <PixelFlower head={head} colours={FLOWER_COLOURS[colour]} stem={stem} />
          </div>
        ))}
        {planted.map(({ key, x, head, colour, stem }) => (
          <div className="garden-flower is-planted" key={key} style={{ left: `${x}%` }}>
            <PixelFlower head={head} colours={FLOWER_COLOURS[colour]} stem={stem} />
          </div>
        ))}
      </div>
      {children}
      <button className="garden-plant" onClick={() => plant(newFlower(4 + Math.random() * 90, 6 + Math.floor(Math.random() * 22)))}>
        Plant a flower
      </button>
    </section>
  )
}

const STEPS = [
  ['A customer checks out', 'The browser sends which pieces, sizes and quantities they chose. It doesn’t send prices.'],
  ['The server checks everything', 'It confirms each piece exists, looks up the real prices and works out the total itself.'],
  ['The customer gets an order number', 'A real shop would save the order here. This demo sends the number back and keeps nothing from the order.'],
  ['The owner sees it', 'The order shows up in the admin panel, ready to confirm, ship or cancel.'],
]

const PHOTOS = [31, 14, 46].map(findProduct)

export const Landing = () => {
  usePageTitle('A crochet shop you can try')

  return (
    <div className="landing">
      <Garden>
        <div className="landing-intro">
          <h1>crochet designer</h1>
          <p>A working online shop for handmade crochet clothes. Buy something as a customer, then see your order arrive as the shop’s owner.</p>
          <Link className="button landing-try" to="/demo">Try demo</Link>
        </div>
      </Garden>

      <section className="landing-sides" aria-label="Two ways to try it">
        <div className="landing-side">
          <div className="landing-photos">
            {PHOTOS.map((product) => <img key={product.id} src={product.image} alt={product.name} loading="lazy" />)}
          </div>
          <h2>Shop as a customer</h2>
          <p>Browse {products.length} pieces, filter by yarn colour, choose a size and place an order. There’s no payment, and nothing is shipped.</p>
          <Link className="button" to="/demo">Open the shop</Link>
        </div>
        <div className="landing-side landing-side-owner">
          <div className="landing-ticket" aria-hidden="true">
            <p><strong>1 × {PHOTOS[0].name}</strong></p>
            <p>For Rosie, in Pune</p>
            <ul><li>New</li><li>Confirmed</li><li>Shipped</li></ul>
          </div>
          <h2>Run it as the owner</h2>
          <p>Open the admin panel to read orders, messages and newsletter signups, and move each order from new to shipped.</p>
          <Link className="button" to="/demo/admin">Open the admin panel</Link>
        </div>
      </section>

      <section className="landing-steps">
        <h2>What happens when someone orders</h2>
        <ol>
          {STEPS.map(([title, text], i) => (
            <li key={title}>
              <PixelFlower head="daisy" colours={FLOWER_COLOURS[i]} />
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <footer className="landing-foot">
        <h2>How it’s built</h2>
        <p>
          React on the front, with GSAP for the scroll animation. Node and Express behind it, with accounts, hashed
          passwords, rate limits and automated tests. It runs on Vercel and stores accounts and messages in Vercel Blob.
        </p>
        <Link className="button button-plain" to="/demo">Try demo</Link>
      </footer>
    </div>
  )
}
export default Landing
