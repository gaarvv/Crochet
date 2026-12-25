import { useState } from 'react';

const read = (form) => Object.fromEntries(new FormData(form));

// Shared form behaviour. `validate` runs the shared rules in the browser, and
// `send` delivers the fields and may throw the server's own errors. Spread
// `form` onto the <form>.
export default function useForm(send, validate = () => ({ errors: {} })) {
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const fail = (form, fieldErrors, text) => {
    setErrors(fieldErrors);
    setMessage(text);
    [...form.elements].find((element) => fieldErrors[element.name])?.focus();
  };

  const recheck = (form, name) => {
    const problem = validate(read(form)).errors[name];
    setErrors(({ [name]: old, ...others }) => (problem ? { ...others, [name]: problem } : others));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    const fields = read(form);
    const found = validate(fields).errors;
    if (Object.keys(found).length) return fail(form, found, 'Check the highlighted fields.');

    setSending(true);
    setErrors({});
    setMessage('');
    try {
      await send(fields);
    } catch (error) {
      fail(form, error.errors ?? {}, error.message);
    } finally {
      setSending(false);
    }
  };

  // Leaving a filled field checks it. Fixing it clears the message at once.
  const onBlur = ({ target, currentTarget }) => {
    if (target.name && target.value) recheck(currentTarget, target.name);
  };
  const onInput = ({ target, currentTarget }) => {
    if (errors[target.name]) recheck(currentTarget, target.name);
  };

  return { errors, message, sending, form: { onSubmit, onBlur, onInput, noValidate: true } };
}
