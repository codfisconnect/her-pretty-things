// Production API calls must stay same-origin (/api is rewritten to the
// Render backend in vercel.json). Calling onrender.com directly makes the
// customer/admin session cookie third-party, which iOS Safari blocks —
// login appears to succeed, then every authenticated request returns 401.
const DEFAULT_PRODUCTION_API_BASE_URL = '/api'

function resolveApiBaseUrl() {
  if (
    typeof window !== 'undefined' &&
    ['localhost', '127.0.0.1'].includes(window.location.hostname)
  ) {
    // Same hostname as the page so the session cookie is same-site in dev.
    const configured = import.meta.env.VITE_API_BASE_URL?.trim()
    if (configured) return configured.replace(/\/$/, '')
    return `http://${window.location.hostname}:4000/api`
  }

  return DEFAULT_PRODUCTION_API_BASE_URL
}

export const API_BASE_URL = resolveApiBaseUrl()
const API_TIMEOUT_MS = 15000

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export interface ApiRequestOptions extends RequestInit {
  raw?: boolean
}

export async function apiRequest<T>(
  path: string,
  options?: ApiRequestOptions,
): Promise<T> {
  let response: Response
  const isFormData = options?.body instanceof FormData
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT_MS)

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      credentials: 'include',
      signal: options?.signal ?? controller.signal,
      headers: {
        ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
        ...options?.headers,
      },
    })
  } catch (error) {
    const isTimeout =
      typeof error === 'object' &&
      error !== null &&
      'name' in error &&
      error.name === 'AbortError'

    throw new ApiError(
      0,
      isTimeout
        ? 'The backend request timed out. Please try again.'
        : 'The backend is unavailable. Please check the server connection and try again.',
    )
  } finally {
    clearTimeout(timeoutId)
  }

  const body: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    const message =
      isRecord(body) && typeof body.message === 'string'
        ? body.message
        : 'The request could not be completed.'

    throw new ApiError(response.status, message)
  }

  if (!options?.raw && isRecord(body) && 'data' in body) {
    return body.data as T
  }

  return body as T
}
