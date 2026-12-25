import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import './NewsLetter.css'
import { api } from '../../api'
import { addToDemo } from '../../demo'
import { validateEmail } from '../../shared/validate'
import useForm from '../../useForm'
import Field, { FormError } from '../Field/Field'

export const NewsLetter = () => {
  const [done, setDone] = useState(false)
  const { errors, message, sending, form } = useForm(async (fields) => {
    await api('/subscribers', fields)
    addToDemo('subscribers', fields)
    setDone(true)
  }, validateEmail)

  return (
    <section className="newsletter">
      <div>
        <h2>Hear when something new is finished</h2>
        <p>New pieces and offers, by email.</p>
      </div>
      {done ? (
        <p className="newsletter-done" role="status">That worked, but this is a demo, so your email isn’t saved and nothing will be sent. <Link className="text-link" to="/demo/admin">See it in the demo admin panel</Link></p>
      ) : (
        <form {...form}>
          <Field label="Email" name="email" type="email" autoComplete="email" error={errors.email} />
          <button className="button" disabled={sending}>Subscribe</button>
          <FormError>{errors.email ? '' : message}</FormError>
        </form>
      )}
    </section>
  )
}
export default NewsLetter
