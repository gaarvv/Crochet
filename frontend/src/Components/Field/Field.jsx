import React, { useId } from 'react'
import './Field.css'

// A labelled input with its error message tied to it for screen readers.
// Pass as="textarea" or as="select" to change the control.
export const Field = ({ label, error, hint, as: Control = 'input', className = '', ...props }) => {
  const id = useId()
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ')

  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      {hint && <p className="field-hint" id={`${id}-hint`}>{hint}</p>}
      <Control id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy || undefined} {...props} />
      {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
    </div>
  )
}

export const FormError = ({ children }) => (
  <p className="form-error" role="alert">{children}</p>
)

export default Field
