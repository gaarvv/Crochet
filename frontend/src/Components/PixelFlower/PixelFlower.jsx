import React from 'react'
import './PixelFlower.css'
import { HEADS, LEAF, SQUARE, toPaths } from '../../pixels'

const Paths = ({ paths, colours }) => (
  Object.entries(paths).map(([letter, d]) => <path key={letter} d={d} fill={colours[letter]} />)
)

// A single flower. Give it a stem and it stands `stem` stitches tall below
// the head, with a pair of leaves half way.
export const PixelFlower = ({ head = 'blossom', colours, stem = 0, className = '' }) => {
  const rows = HEADS[head]
  const width = rows[0].length
  const middle = (width - 1) / 2
  const leaf = rows.length + Math.floor(stem / 2)

  return (
    <svg
      className={`pixel-flower ${className}`}
      viewBox={`0 0 ${width} ${rows.length + stem}`}
      style={{ '--wide': width, '--tall': rows.length + stem }}
      aria-hidden="true"
    >
      {stem > 0 && (
        <path fill={LEAF} d={`M${middle} ${rows.length}h1v${stem}h-1zM${middle - 3} ${leaf}h2v1h1v1h-2v-1h-1zM${middle + 4} ${leaf - 1}h-2v1h-1v1h2v-1h1z`} />
      )}
      <Paths paths={toPaths(rows)} colours={colours} />
    </svg>
  )
}

const SIZE = SQUARE.length
const SQUARE_PATHS = toPaths(SQUARE)
const GRID = Array.from({ length: SIZE - 1 }, (_, i) => `M${i + 1} 0v${SIZE}M0 ${i + 1}h${SIZE}`).join('')

// Yarn shades run from the centre of the flower outwards to the background.
const fromShades = ([C, P, D, B]) => ({ C, P, D, B, L: LEAF })

export const FlowerSquare = ({ shades, animate = false, delay = 0 }) => (
  <svg
    className={animate ? 'flower-square flower-square-animate' : 'flower-square'}
    style={{ animationDelay: `${delay}ms` }}
    viewBox={`0 0 ${SIZE} ${SIZE}`}
    aria-hidden="true"
  >
    <Paths paths={SQUARE_PATHS} colours={fromShades(shades)} />
    <path className="flower-square-grid" d={GRID} />
  </svg>
)

// The same square's stitches in the order they are worked: corner to corner,
// one diagonal row at a time, turning at the end of each.
export const STITCHES = Array.from({ length: SIZE * SIZE }, (_, i) => ({ x: i % SIZE, y: Math.floor(i / SIZE) }))
  .map(({ x, y }) => ({ x, y, letter: SQUARE[y][x], row: x + SIZE - 1 - y }))
  .sort((a, b) => a.row - b.row || (a.row % 2 ? a.x - b.x : b.x - a.x))

// The square part-way through, with the hook on the latest stitch.
export const UnfinishedSquare = ({ shades, worked }) => {
  const colours = fromShades(shades)
  const last = STITCHES[Math.max(0, worked - 1)]

  return (
    <svg className="flower-square flower-square-unfinished" viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
      <rect className="flower-square-paper" width={SIZE} height={SIZE} />
      {STITCHES.slice(0, worked).map(({ x, y, letter }) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={colours[letter]} />
      ))}
      <path className="flower-square-grid" d={GRID} />
      {worked < STITCHES.length && (
        <g transform={`translate(${last.x} ${last.y})`}>
          <path fill="#a3246a" d="M0 0h2v1h-1v1h1v-1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v1h-2z" />
        </g>
      )}
    </svg>
  )
}

export default PixelFlower
