import React from 'react'
import './GrannySquare.css'

// Draws a granny square the way one is worked: from the centre outwards, in
// rounds. Round 1 has two clusters on each side, round 2 has three, and so
// on. A cluster is three stitches fanning out of one gap.
const ROUNDS = 4
const ROUND_DEPTH = 11
const CENTRE = 5
// Yarn thickness per round: thinner in the middle, where stitches crowd.
const WEIGHTS = [1.9, 2.3, 2.6, 2.8]

const point = (x, y) => `${x.toFixed(2)} ${y.toFixed(2)}`

// One entry per cluster, in the order they are worked: clockwise, round by
// round. `x` and `y` mark the cluster's outer edge.
function workRound(round) {
  const inner = CENTRE + (round - 1) * ROUND_DEPTH + 1.2
  const outer = CENTRE + round * ROUND_DEPTH - 2.4
  const perSide = round + 1
  const width = (2 * outer) / perSide
  const clusters = []

  for (let side = 0; side < 4; side++) {
    // Work out the top side, then turn it a quarter at a time.
    const turn = (x, y) => {
      for (let i = 0; i < side; i++) [x, y] = [-y, x]
      return [x, y]
    }
    for (let k = 0; k < perSide; k++) {
      const top = -outer + width * (k + 0.5)
      const base = top * (inner / outer)
      const stitches = [-1, 0, 1].map((stitch) =>
        `M${point(...turn(base + stitch * width * 0.13, -inner))}L${point(...turn(top + stitch * width * 0.31, -outer))}`)
      const edge = `M${point(...turn(top - width * 0.31, -outer))}L${point(...turn(top + width * 0.31, -outer))}`
      const [x, y] = turn(top, -outer)
      clusters.push({ round: round - 1, x, y, path: stitches.join('') + edge })
    }
  }
  return clusters
}

const WORKED = Array.from({ length: ROUNDS }, (_, i) => workRound(i + 1))
const ROUND_PATHS = WORKED.map((clusters) => clusters.map((cluster) => cluster.path).join(''))

export const CLUSTERS = WORKED.flat()

const Yarn = ({ path, round, shades }) => (
  <>
    <path d={path} stroke="#000" strokeOpacity="0.3" strokeWidth={WEIGHTS[round] + 1.1} />
    <path d={path} stroke={shades[round]} strokeWidth={WEIGHTS[round]} />
  </>
)

const Ring = ({ shades }) => <circle r="3.4" fill="none" stroke={shades[0]} strokeWidth="2.6" />

export const GrannySquare = ({ shades, animate = false, delay = 0 }) => {
  return (
    <svg className={animate ? 'granny granny-animate' : 'granny'} viewBox="-50 -50 100 100" aria-hidden="true">
      <rect x="-50" y="-50" width="100" height="100" fill={shades[3]} />
      <rect x="-50" y="-50" width="100" height="100" fill="#000" opacity="0.28" />
      {ROUND_PATHS.map((path, i) => (
        <g key={i} className="granny-round" style={{ animationDelay: `${delay + i * 130}ms` }}>
          <Yarn path={path} round={i} shades={shades} />
        </g>
      ))}
      <Ring shades={shades} />
    </svg>
  )
}

// The same square part-way through: only the first `worked` clusters exist,
// and the hook sits on the latest one.
export const UnfinishedSquare = ({ shades, worked }) => {
  const last = CLUSTERS[Math.max(0, worked - 1)]
  const done = worked >= CLUSTERS.length

  return (
    <svg className="granny granny-unfinished" viewBox="-50 -50 100 100" aria-hidden="true">
      <g className="granny-backing" style={{ opacity: done ? 1 : 0 }}>
        <rect x="-50" y="-50" width="100" height="100" fill={shades[3]} />
        <rect x="-50" y="-50" width="100" height="100" fill="#000" opacity="0.28" />
      </g>
      {CLUSTERS.map((cluster, i) => (
        <g key={i} className={i < worked ? 'cluster cluster-worked' : 'cluster'}>
          <Yarn path={cluster.path} round={cluster.round} shades={shades} />
        </g>
      ))}
      <Ring shades={shades} />
      <g className="hook" style={{ transform: `translate(${last.x}px, ${last.y}px)`, opacity: done ? 0 : 1 }}>
        <path d="M1.5 1.5L58 58" stroke="#8a5a2b" strokeWidth="4.4" />
        <path d="M1.5 1.5L24 24" stroke="#d9a866" strokeWidth="3" />
        <path d="M4.6 .4A3 3 0 1 0 .4 4.6" stroke="#d9a866" strokeWidth="2.2" />
      </g>
    </svg>
  )
}
export default GrannySquare
