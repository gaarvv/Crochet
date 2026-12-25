import React, { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import './OneSquare.css'
import { COLOURS, findProduct } from '../../Data/products'
import { ScrollTrigger, prefersReducedMotion, useGSAP } from '../../motion'
import { FlowerSquare, STITCHES, UnfinishedSquare } from '../PixelFlower/PixelFlower'

const STEPS = [
  ['It starts in one corner', 'A crochet chart is a grid. Every square on it is one stitch.'],
  ['Each row is one stitch longer', 'The work runs corner to corner, turning at the end of every row.'],
  ['Change yarn when the chart does', 'Pink for a petal, yellow for the middle, green for a leaf.'],
  ['Then the rows shrink again', 'One stitch fewer each time, down to the opposite corner.'],
  ['Join enough and you have a cardigan', ''],
]
const FINAL_STEP = STEPS.length - 1

// The first part of the scroll works the square, the rest pulls the view back.
const WORK_UNTIL = 0.62
const PULL_BACK_FROM = 0.68
const PULL_BACK_UNTIL = 0.94

const SIZE = 9
const MIDDLE = (SIZE * SIZE - 1) / 2
const PHOTOS = [6, 14, 47, 5, 13, 8, 46, 12, 42, 10, 11, 7, 45, 18, 3]
const YARNS = ['pink', 'blue', 'yellow', 'green', 'red', 'cream', 'purple']

// A checkerboard: photos on odd cells, flower squares on even ones.
const WALL = Array.from({ length: SIZE * SIZE }, (_, i) => (
  i % 2
    ? { photo: findProduct(PHOTOS[((i - 1) / 2) % PHOTOS.length]) }
    : { yarn: YARNS[(i / 2) % YARNS.length] }
))

const ease = (t) => t * t * (3 - 2 * t)

export const OneSquare = () => {
  const sectionRef = useRef(null)
  const stageRef = useRef(null)
  const wallRef = useRef(null)
  const squareRef = useRef(null)
  const [worked, setWorked] = useState(0)

  useGSAP(() => {
    const show = (progress) => {
      const work = Math.min(progress / WORK_UNTIL, 1)
      setWorked(Math.round(work * STITCHES.length))

      const raw = (progress - PULL_BACK_FROM) / (PULL_BACK_UNTIL - PULL_BACK_FROM)
      const pull = ease(Math.min(Math.max(raw, 0), 1))
      const { clientWidth: width, clientHeight: height } = stageRef.current
      const cell = squareRef.current.offsetWidth
      const wide = width > 820
      const big = wide ? Math.min(height * 0.62, width * 0.4) : Math.min(width * 0.74, height * 0.44)
      const scale = Math.pow(big / cell, 1 - pull)
      const x = wide ? width * 0.2 * (1 - pull) : 0
      const y = wide ? 0 : height * 0.14 * (1 - pull)
      const transform = `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${scale})`
      squareRef.current.style.transform = transform
      wallRef.current.style.transform = transform
      wallRef.current.style.opacity = Math.min(pull * 6, 1)
      wallRef.current.style.visibility = pull > 0 ? 'visible' : 'hidden'
    }

    if (prefersReducedMotion()) {
      show(1)
      return
    }
    ScrollTrigger.create({
      trigger: sectionRef.current,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => show(self.progress),
      onRefresh: (self) => show(self.progress),
    })
  }, { scope: sectionRef })

  const finished = worked >= STITCHES.length
  const step = finished ? FINAL_STEP : Math.floor((worked / STITCHES.length) * FINAL_STEP)

  return (
    <section className="one-square" ref={sectionRef} aria-label="How a crochet flower square is made">
      <ol className="visually-hidden">
        {STEPS.map(([title, text]) => <li key={title}>{title}. {text}</li>)}
      </ol>
      <div className="one-square-stage" ref={stageRef}>
        <div className="one-square-wall" ref={wallRef}>
          {WALL.map(({ photo, yarn }, i) => {
            if (i === MIDDLE) return <span key={i} />
            return photo
              ? <Link key={i} to={`/product/${photo.id}`} tabIndex={-1} aria-hidden="true"><img src={photo.image} alt="" loading="lazy" /></Link>
              : <FlowerSquare key={i} shades={COLOURS[yarn]} />
          })}
        </div>
        <div className="one-square-middle" ref={squareRef}>
          <UnfinishedSquare shades={COLOURS.pink} worked={worked} />
        </div>
        <div className={finished ? 'one-square-text one-square-text-final' : 'one-square-text'} key={step} aria-hidden="true">
          <h2>{STEPS[step][0]}</h2>
          {STEPS[step][1] && <p>{STEPS[step][1]}</p>}
        </div>
      </div>
    </section>
  )
}
export default OneSquare
