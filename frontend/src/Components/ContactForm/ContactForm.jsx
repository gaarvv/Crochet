import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import './ContactForm.css'
import { api } from '../../api'
import { useShop } from '../../Context/ShopContext'
import { addToDemo } from '../../demo'
import useForm from '../../useForm'
import Field, { FormError } from '../Field/Field'

const TOPICS = ['Custom clothing', 'Kids', 'Toys', 'An order I placed', 'Something else']

export const ContactForm = ({ topic = TOPICS[0], messageLabel = 'Message', messageHint }) => {
  const { user } = useShop()
  const [done, setDone] = useState(false)
  const { errors, message, sending, onSubmit } = useForm(async (fields) => {
    await api('/messages', fields)
    addToDemo('messages', fields)
    setDone(true)
  })

  if (done) {
    return (
      <div className="contact-done" role="status">
        <h2>Message sent</h2>
        <p>This is a demo, so your message isn’t saved and nobody will reply. You can <Link className="text-link" to="/demo/admin">read it in the demo admin panel</Link>, in this browser.</p>
      </div>
    )
  }

  return (
    // The key refills name and email once we know who is signed in.
    <form className="contact-form" key={user?.id} onSubmit={onSubmit} noValidate>
      <Field label="Name" name="name" autoComplete="name" defaultValue={user?.name} error={errors.name} />
      <Field label="Email" name="email" type="email" autoComplete="email" defaultValue={user?.email} error={errors.email} />
      <Field label="What’s it about?" name="topic" as="select" defaultValue={topic}>
        {TOPICS.map((option) => <option key={option}>{option}</option>)}
      </Field>
      <Field label={messageLabel} hint={messageHint} name="message" as="textarea" error={errors.message} />
      <FormError>{message}</FormError>
      <button className="button" disabled={sending}>Send message</button>
    </form>
  )
}
export default ContactForm
