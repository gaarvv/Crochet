import React, { useState } from 'react'
import { formatPrice } from '../../config'

const DAYS = 14
const dayKey = (date) => date.toDateString()
const shortDay = (date) => date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

// Order value for each of the last 14 days, cancelled orders left out.
export function dailySales(orders) {
  const days = Array.from({ length: DAYS }, (_, i) => {
    const date = new Date()
    date.setHours(12, 0, 0, 0)
    date.setDate(date.getDate() - (DAYS - 1 - i))
    return { key: dayKey(date), label: shortDay(date), value: 0, count: 0 }
  })
  const byKey = new Map(days.map((day) => [day.key, day]))
  for (const { createdAt, status, total } of orders) {
    const day = byKey.get(dayKey(new Date(createdAt)))
    if (!day || status === 'cancelled') continue
    day.value += total
    day.count += 1
  }
  return days
}

const orderCount = (count) => `${count} ${count === 1 ? 'order' : 'orders'}`

export const SalesChart = ({ days }) => {
  const [shown, setShown] = useState(null)
  const step = Math.max(1000, Math.ceil(Math.max(...days.map((day) => day.value)) / 3 / 1000) * 1000)
  const top = step * 3
  const day = shown === null ? null : days[shown]

  return (
    <figure className="sales">
      <figcaption>
        <h2>Order value by day</h2>
        <p>{day ? `${day.label}: ${formatPrice(day.value)}, ${orderCount(day.count)}` : 'Last 14 days, without cancelled orders'}</p>
      </figcaption>
      <div className="sales-plot" aria-hidden="true" onPointerLeave={() => setShown(null)}>
        {[3, 2, 1, 0].map((n) => (
          <span className="sales-line" key={n} style={{ bottom: `${(n / 3) * 100}%` }}><b>{formatPrice(step * n)}</b></span>
        ))}
        <div className="sales-bars">
          {days.map(({ key, value }, i) => (
            <div
              key={key}
              className={i === shown ? 'is-shown' : undefined}
              onPointerEnter={() => setShown(i)}
              onPointerDown={() => setShown(i)}
            >
              {value > 0 && <i style={{ height: `${(value / top) * 100}%` }} />}
            </div>
          ))}
        </div>
      </div>
      <p className="sales-ends" aria-hidden="true"><span>{days[0].label}</span><span>Today</span></p>
      <table className="visually-hidden">
        <caption>Order value by day</caption>
        <thead><tr><th>Day</th><th>Value</th><th>Orders</th></tr></thead>
        <tbody>{days.map(({ key, label, value, count }) => <tr key={key}><td>{label}</td><td>{formatPrice(value)}</td><td>{count}</td></tr>)}</tbody>
      </table>
    </figure>
  )
}
export default SalesChart
