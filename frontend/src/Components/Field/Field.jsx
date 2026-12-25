import React, { useId } from 'react'
import './Field.css'
import Select from '../Select/Select'

// A labelled input with its error message tied to it for screen readers. Pass
// as="textarea" to change the control, or `options` for a dropdown. `clean`
// drops characters that can't belong in the field as they're typed.
export const Field = ({ label, error, hint, as = 'input', options, clean, className = '', ...props }) => {
  const id = useId()
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ')
  const Control = options ? Select : as

  const onInput = clean && (({ target }) => {
    const cleaned = clean(target.value)
    if (cleaned !== target.value) target.value = cleaned
  })

  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      {hint && <p className="field-hint" id={`${id}-hint`}>{hint}</p>}
      <Control
        id={id}
        options={options}
        onInput={onInput}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        {...props}
      />
      {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
    </div>
  )
}

export const FormError = ({ children }) => (
  <p className="form-error" role="alert">{children}</p>
)

export default Field
