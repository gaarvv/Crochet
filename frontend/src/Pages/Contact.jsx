import React from 'react'
import './ShopCategory.css'
import ContactForm from '../Components/ContactForm/ContactForm'
import usePageTitle from '../usePageTitle'

export const Contact = () => {
  usePageTitle('Contact and custom orders')

  return (
    <div className="request page">
      <div>
        <h1>Ask for something made for you</h1>
        <p className="lead">
          Another colour, a different fit, or an idea of your own. Tell us what you’d like and we’ll
          reply with whether we can make it and what it would cost. Questions about an order go here too.
        </p>
      </div>
      <ContactForm messageHint="For custom clothing, include your measurements and the colours you want." />
    </div>
  )
}
export default Contact
