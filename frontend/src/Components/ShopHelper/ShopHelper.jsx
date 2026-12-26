import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import './ShopHelper.css'
import { formatPrice } from '../../config'
import { useShop } from '../../Context/ShopContext'
import { FLOWER_COLOURS } from '../../pixels'
import PixelFlower from '../PixelFlower/PixelFlower'
import { QUICK_QUESTIONS, answer } from './answers'

const WELCOME = {
  text: 'Hi! I can find you a piece, or explain how ordering, sizes and custom work go.',
  choices: QUICK_QUESTIONS,
}

const Reply = ({ reply, onAsk, onFollow, isLast }) => (
  <div className="helper-reply">
    <p>{reply.text}</p>
    {reply.products?.map(({ id, name, price, image }) => (
      <Link className="helper-product" key={id} to={`/product/${id}`} onClick={onFollow}>
        <img src={image} alt="" />
        <span>{name}<b>{formatPrice(price)}</b></span>
      </Link>
    ))}
    {reply.links?.map(([label, to]) => <Link className="text-link helper-link" key={to} to={to} onClick={onFollow}>{label}</Link>)}
    {isLast && reply.choices && (
      <div className="helper-choices">
        {reply.choices.map((choice) => <button key={choice} onClick={() => onAsk(choice)}>{choice}</button>)}
      </div>
    )}
  </div>
)

// The chat in the corner of the shop. Everything is answered in the browser,
// so nothing a visitor types is sent anywhere.
export const ShopHelper = () => {
  const { lines, user } = useShop()
  const [open, setOpen] = useState(false)
  const [chat, setChat] = useState([{ reply: WELCOME }])
  const [draft, setDraft] = useState('')
  const toggle = useRef(null)
  const panel = useRef(null)
  const input = useRef(null)
  const log = useRef(null)

  useEffect(() => {
    if (!open) return
    // On a phone, focusing the box would bring up the keyboard over the chat.
    const hasKeyboard = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    ;(hasKeyboard ? input : panel).current.focus({ preventScroll: true })
  }, [open])

  // Shows the latest question at the top, with its answer under it.
  useEffect(() => {
    if (open && chat.length > 1) log.current.scrollTop = log.current.lastElementChild.offsetTop - 14
  }, [open, chat])

  const close = () => {
    setOpen(false)
    toggle.current.focus({ preventScroll: true })
  }

  const ask = (question) => {
    const count = lines.reduce((sum, line) => sum + line.quantity, 0)
    setChat((current) => [...current, { question, reply: answer(question, { count, user }) }])
  }

  const onSubmit = (event) => {
    event.preventDefault()
    const question = draft.trim()
    if (!question) return
    ask(question)
    setDraft('')
  }

  // On a small screen the chat covers the page, so get out of the way.
  const onFollow = () => {
    if (window.innerWidth <= 700) setOpen(false)
  }

  return (
    <div className="helper" onKeyDown={(event) => event.key === 'Escape' && open && close()}>
      <section className="helper-panel" id="shop-helper" ref={panel} role="dialog" aria-label="Shop helper" tabIndex={-1} hidden={!open}>
        <div className="helper-head">
          <PixelFlower colours={FLOWER_COLOURS[0]} />
          <div>
            <h2>Shop helper</h2>
            <p>Automatic answers, nothing saved</p>
          </div>
          <button onClick={close} aria-label="Close the shop helper">
            <svg viewBox="0 0 7 7" shapeRendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M0 0h1v1H0zM6 0h1v1H6zM1 1h1v1H1zM5 1h1v1H5zM2 2h1v1H2zM4 2h1v1H4zM3 3h1v1H3zM2 4h1v1H2zM4 4h1v1H4zM1 5h1v1H1zM5 5h1v1H5zM0 6h1v1H0zM6 6h1v1H6z" /></svg>
          </button>
        </div>
        <div className="helper-log" ref={log} role="log" aria-label="Chat" data-lenis-prevent>
          {chat.map(({ question, reply }, i) => (
            <div key={i}>
              {question && <p className="helper-question"><span className="visually-hidden">You asked: </span>{question}</p>}
              <Reply reply={reply} onAsk={ask} onFollow={onFollow} isLast={i === chat.length - 1} />
            </div>
          ))}
        </div>
        <form onSubmit={onSubmit}>
          <input ref={input} value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={200} placeholder="Ask about the shop" aria-label="Your question" autoComplete="off" />
          <button>Ask</button>
        </form>
      </section>
      <button className="helper-toggle" ref={toggle} aria-expanded={open} aria-controls="shop-helper" onClick={() => (open ? close() : setOpen(true))}>
        <PixelFlower colours={FLOWER_COLOURS[0]} />
        {open ? 'Close' : 'Need help?'}
      </button>
    </div>
  )
}
export default ShopHelper
