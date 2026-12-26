/** Empty in production, where Caddy serves the site and the API from one address. */
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? ''

/** Fired when the server rejects a stored token; AuthContext listens for it. */
export const SESSION_EXPIRED_EVENT = 'auth:session-expired'

/** Carries the HTTP status so callers can tell a 404 from an outage. */
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function apiFetch(path: string, options: RequestInit = {}) {
  const token = localStorage.getItem('token')
  const headers = new Headers(options.headers)
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(`${BASE_URL}${path}`, { ...options, headers })

  // Not for the login call, where 401 just means a wrong password. Fires even
  // when no token was sent, which happens after logging out in another tab.
  if (response.status === 401 && path !== '/api/auth/login') {
    localStorage.removeItem('token')
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
  }

  if (!response.ok) {
    // Our own messages come back as plain text ("Another category already uses
    // that title."). Anything else is framework output nobody should read.
    const isText = response.headers.get('Content-Type')?.startsWith('text/plain')
    const detail = isText ? (await response.text()).trim() : ''
    throw new ApiError(
      response.status,
      detail && detail.length < 200 ? detail : `Request failed: ${response.status}`,
    )
  }

  if (response.status === 204) {
    return undefined
  }

  return response.json()
}
