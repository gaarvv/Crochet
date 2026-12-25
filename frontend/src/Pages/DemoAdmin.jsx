import React from 'react'
import { Link } from 'react-router-dom'
import './Admin.css'
import { resetDemo, setDemoStatus, useDemoInbox } from '../demo'
import usePageTitle from '../usePageTitle'
import { Inbox } from './Admin'

// The path one order takes, filled in with that order's own details.
const Explain = ({ order }) => {
  const sent = JSON.stringify(order.items.map(({ id, size, quantity }) => ({ id, size, quantity })))

  return (
    <details className="admin-explain">
      <summary>What happened behind the scenes</summary>
      <ol>
        <li>The browser sent only this, with no prices in it: <code>{sent}</code></li>
        <li>The server checked the address details, and that each piece and size exists.</li>
        <li>It looked up the prices itself, so nobody can edit a price before checking out. It made the total ₹{order.total.toLocaleString('en-IN')}.</li>
        <li>It sent back the order number, {order.reference}. A real shop would also save the order. This demo doesn’t, so this copy is only in your browser.</li>
      </ol>
    </details>
  )
}

export const DemoAdmin = () => {
  usePageTitle('Demo admin panel')
  const inbox = useDemoInbox()
  const tried = inbox.orders.some((order) => order.yours)

  return (
    <div className="page admin">
      <div className="admin-title">
        <h1>Admin panel</h1>
        <p><button className="text-button" onClick={resetDemo}>Reset the demo</button></p>
      </div>
      <div className="admin-demo-note">
        <p>
          This is the shop owner’s side. {tried
            ? 'Your order is at the top. Change its status, or open what happened behind the scenes.'
            : 'These customers are made up. Place an order in the shop and it will appear here.'}
        </p>
        {!tried && <Link className="button" to="/shop">Place an order</Link>}
      </div>
      <Inbox inbox={inbox} onStatus={setDemoStatus} explain={(order) => <Explain order={order} />} />
      <p className="admin-demo-real">
        You only ever see your own activity here, because this panel is saved in your browser. The shop’s real
        admin panel reads the server and needs a password.
      </p>
    </div>
  )
}
export default DemoAdmin
