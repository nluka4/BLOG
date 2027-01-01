export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

// Calls the API and returns the "data" part of the answer, or throws with its message.
export async function api<T = null>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown): Promise<T> {
  const isFile = body instanceof FormData
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body && !isFile ? { 'Content-Type': 'application/json' } : undefined,
      body: isFile ? body : body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.")
  }
  if (response.status === 204) return null as T
  const json = await response.json().catch(() => null)
  // The admin session ran out: AdminLayout listens for this and asks to sign in again.
  if (response.status === 401 && path.startsWith('/admin')) window.dispatchEvent(new Event('signed-out'))
  if (!response.ok || !json) throw new ApiError(response.status, json?.message ?? 'The server did not answer properly')
  return json.data
}
