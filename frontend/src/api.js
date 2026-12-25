// Every call to the backend goes through here. It resolves to the JSON body,
// or throws an ApiError carrying a message and any per-field errors.
export class ApiError extends Error {
  constructor(message, status = 0, errors = {}) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export async function api(path, body) {
  let res;
  try {
    res = await fetch('/api' + path, body === undefined ? undefined : {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Can’t reach the shop. Check your connection and try again.');
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    const errors = data?.errors ?? {};
    const fallback = Object.keys(errors).length
      ? 'Check the highlighted fields.'
      : 'Something broke on our side. Try again in a minute.';
    throw new ApiError(data?.message ?? fallback, res.status, errors);
  }
  return data;
}
