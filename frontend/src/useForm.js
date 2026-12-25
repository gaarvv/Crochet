import { useState } from 'react';

// Shared form behaviour: read the fields, send them, and show what the server
// says back. `send` receives the fields as an object.
export default function useForm(send) {
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const onSubmit = async (event) => {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    setSending(true);
    setErrors({});
    setMessage('');
    try {
      await send(Object.fromEntries(new FormData(form)));
    } catch (error) {
      const fieldErrors = error.errors ?? {};
      setErrors(fieldErrors);
      setMessage(error.message);
      const firstBad = [...form.elements].find((element) => fieldErrors[element.name]);
      firstBad?.focus();
    } finally {
      setSending(false);
    }
  };

  return { errors, message, sending, onSubmit };
}
