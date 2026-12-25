import React, { useState } from 'react'
import './NewsLetter.css'
import { api } from '../../api'
import useForm from '../../useForm'
import Field, { FormError } from '../Field/Field'

export const NewsLetter = () => {
  const [done, setDone] = useState(false)
  const { errors, message, sending, onSubmit } = useForm(async (fields) => {
    await api('/subscribers', fields)
    setDone(true)
  })

  return (
    <section className="newsletter">
      <div>
        <h2>Hear when something new is finished</h2>
        <p>New pieces and offers, by email.</p>
      </div>
      {done ? (
        <p className="newsletter-done" role="status">You’re subscribed.</p>
      ) : (
        <form onSubmit={onSubmit} noValidate>
          <Field label="Email" name="email" type="email" autoComplete="email" error={errors.email} />
          <button className="button" disabled={sending}>Subscribe</button>
          <FormError>{errors.email ? '' : message}</FormError>
        </form>
      )}
    </section>
  )
}
export default NewsLetter
