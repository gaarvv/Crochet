import React, { useEffect, useId, useRef, useState } from 'react'
import './Select.css'

// A dropdown in the shop's own style, since browsers draw the native list
// themselves. Options are [value, label] pairs. It follows the ARIA select-only
// combobox pattern: arrows, Home, End, Enter, Escape and typing all work.
export const Select = ({ id, name, options, value, defaultValue, onChange, disabled, className = '', ...aria }) => {
  const ownId = useId()
  const listId = `${id ?? ownId}-list`
  const [picked, setPicked] = useState(defaultValue ?? options[0][0])
  const current = value ?? picked
  const index = Math.max(0, options.findIndex(([key]) => key === current))
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(index)
  const [above, setAbove] = useState(false)
  const root = useRef(null)
  const button = useRef(null)
  const list = useRef(null)
  const typed = useRef({ text: '', at: 0 })

  useEffect(() => {
    if (!open) return undefined
    // Safari doesn't focus a tapped button, so blur alone can't close the list.
    const onPointerDown = (event) => { if (!root.current.contains(event.target)) setOpen(false) }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  useEffect(() => {
    if (!open) return
    const box = list.current
    const option = box.children[active]
    if (option.offsetTop < box.scrollTop) box.scrollTop = option.offsetTop
    else if (option.offsetTop + option.offsetHeight > box.scrollTop + box.clientHeight) {
      box.scrollTop = option.offsetTop + option.offsetHeight - box.clientHeight
    }
  }, [open, active])

  const show = (at = index) => {
    const { top, bottom } = button.current.getBoundingClientRect()
    const height = Math.min(options.length * 46, 300) + 12
    const below = window.innerHeight - bottom
    setAbove(below < height && top > below)
    setActive(at)
    setOpen(true)
    button.current.focus()
  }

  const choose = (at) => {
    const [key] = options[at]
    setOpen(false)
    setPicked(key)
    if (key !== current) onChange?.(key)
  }

  const findTyped = (letter) => {
    const now = Date.now()
    const text = (now - typed.current.at < 700 ? typed.current.text : '') + letter.toLowerCase()
    typed.current = { text, at: now }
    return options.findIndex(([, label]) => String(label).toLowerCase().startsWith(text))
  }

  const onKeyDown = (event) => {
    const { key } = event
    const last = options.length - 1
    const moves = { ArrowDown: Math.min(active + 1, last), ArrowUp: Math.max(active - 1, 0), Home: 0, End: last }
    if (event.ctrlKey || event.metaKey || event.altKey) return

    if (key in moves) {
      event.preventDefault()
      if (open) setActive(moves[key])
      else show(key === 'Home' ? 0 : key === 'End' ? last : index)
    } else if (key === 'Enter' || key === ' ') {
      event.preventDefault()
      if (open) choose(active)
      else show()
    } else if (key === 'Escape' && open) {
      event.preventDefault()
      setOpen(false)
    } else if (key === 'Tab' && open) {
      choose(active)
    } else if (key.length === 1) {
      const at = findTyped(key)
      if (at >= 0) show(at)
    }
  }

  return (
    <div className={`select ${className}`} ref={root}>
      {name && <input type="hidden" name={name} value={current} />}
      <button
        type="button"
        id={id}
        ref={button}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
        {...aria}
      >
        <span>{options[index][1]}</span>
        {/* Keeps the button as wide as its longest option. */}
        {options.map(([key, label]) => <i key={key} data-label={label} aria-hidden="true" />)}
      </button>
      <ul
        id={listId}
        ref={list}
        role="listbox"
        className={above ? 'is-above' : undefined}
        hidden={!open}
        data-lenis-prevent
        onMouseDown={(event) => event.preventDefault()}
      >
        {options.map(([key, label], i) => (
          // The keyboard is handled on the button, which keeps the focus.
          // eslint-disable-next-line jsx-a11y/click-events-have-key-events
          <li
            key={key}
            id={`${listId}-${i}`}
            role="option"
            aria-selected={i === index}
            className={i === active ? 'is-active' : undefined}
            onPointerMove={() => setActive(i)}
            onClick={() => choose(i)}
          >
            {label}
          </li>
        ))}
      </ul>
    </div>
  )
}
export default Select
