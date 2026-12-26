import React from 'react'
import { useSearchParams } from 'react-router-dom'
import './ShopCategory.css'
import ContactForm from '../Components/ContactForm/ContactForm'
import { TOPICS } from '../shared/validate'
import usePageTitle from '../usePageTitle'

export const Contact = () => {
  usePageTitle('Contact and custom orders')
  const topic = useSearchParams()[0].get('topic')

  return (
    <div className="request page">
      <div>
        <h1>Ask for something made for you</h1>
        <p className="lead">
          Another colour, a different fit, or an idea of your own. Tell us what you’d like and we’ll
          reply with whether we can make it and what it would cost. Questions about an order go here too.
        </p>
      </div>
      <ContactForm key={topic} topic={TOPICS.includes(topic) ? topic : undefined} messageHint="For clothing, include the measurements and colours you want. For a toy, say which animal and how big." />
    </div>
  )
}
export default Contact
