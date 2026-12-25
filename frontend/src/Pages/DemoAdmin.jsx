import React from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import './Admin.css'
import Dashboard from '../Components/Dashboard/Dashboard'
import { formatPrice } from '../config'
import { resetDemo, setDemoStatus, useDemoInbox } from '../demo'
import usePageTitle from '../usePageTitle'

// The path one order takes, filled in with that order's own details.
const Explain = ({ order }) => {
  const sent = JSON.stringify(order.items.map(({ id, size, quantity }) => ({ id, size, quantity })))

  return (
    <details className="demo-explain">
      <summary>What happened behind the scenes</summary>
      <ol>
        <li>The browser checked the form, then sent the address and this, with no prices in it: <code>{sent}</code></li>
        <li>The server ran the same checks again, because a browser can be bypassed. It also made sure each piece and size exists.</li>
        <li>It looked up the prices itself, so nobody can edit a price before checking out. It made the total {formatPrice(order.total)}.</li>
        <li>It sent back the order number, {order.reference}. A real shop would also save the order. This demo doesn’t, so this copy is only in your browser.</li>
      </ol>
    </details>
  )
}

export const DemoAdmin = () => {
  usePageTitle('Demo admin panel')
  const inbox = useDemoInbox()
  const view = useSearchParams()[0].get('view') ?? 'overview'
  const tried = inbox.orders.some((order) => order.yours)

  return (
    <Dashboard
      inbox={inbox}
      onStatus={setDemoStatus}
      explain={(order) => <Explain order={order} />}
      actions={<button className="text-button" onClick={resetDemo}>Reset the demo</button>}
      note={(view === 'overview' || view === 'orders') && (
        <div className="demo-note">
          <p>
            {tried
              ? 'Your order is in here with some made-up customers. Open it under Orders to see what happened behind the scenes. Only you can see this copy.'
              : 'This is what the shop’s owner sees. The customers are made up. Place an order in the shop and it will appear here.'}
          </p>
          {!tried && <Link className="button" to="/shop">Place an order</Link>}
        </div>
      )}
    />
  )
}
export default DemoAdmin
