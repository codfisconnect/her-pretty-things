import crypto from 'node:crypto'
import type { NextFunction, Request, Response } from 'express'
import { HttpError } from './errorHandler.js'

// Customer session: signed, httpOnly cookie (mirrors the admin session pattern,
// but a separate cookie and secret so admin/customer sessions never mix).
//
// Secret resolution, in order:
//   1. CUSTOMER_SESSION_SECRET (set this on Render before deploying)
//   2. Derived from ADMIN_SESSION_SECRET with a domain-separation prefix, so
//      existing deployments keep working until the dedicated secret is set.
//   3. A fixed dev-only value when NODE_ENV is not production.
// In production with neither secret configured, session creation fails loudly
// instead of silently using a guessable secret.

const COOKIE_NAME = 'hpt_customer_session'
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7 // 7 days
const ORDER_ACCESS_TTL_SECONDS = 60 * 60 * 24 * 30 // 30 days

function sessionSecret(): string {
  const dedicated = process.env.CUSTOMER_SESSION_SECRET?.trim()
  if (dedicated) return dedicated

  const adminSecret = process.env.ADMIN_SESSION_SECRET?.trim()
  if (adminSecret) {
    return crypto
      .createHmac('sha256', adminSecret)
      .update('her-pretty-things:customer-session:v1')
      .digest('hex')
  }

  if (process.env.NODE_ENV !== 'production') {
    return 'her-pretty-things-dev-only-customer-secret'
  }

  throw new HttpError(
    500,
    'Customer login is not configured. Please contact the store.',
  )
}

function sign(value: string): string {
  return crypto
    .createHmac('sha256', sessionSecret())
    .update(value)
    .digest('base64url')
}

function encodePayload(payload: Record<string, unknown>): string {
  return Buffer.from(JSON.stringify(payload)).toString('base64url')
}

function decodePayload(value: string): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'))
    return typeof parsed === 'object' && parsed !== null ? parsed : null
  } catch {
    return null
  }
}

function verifySignedToken(token: string | undefined): Record<string, unknown> | null {
  if (!token) return null
  const separator = token.lastIndexOf('.')
  if (separator < 1) return null
  const payload = token.slice(0, separator)
  const signature = token.slice(separator + 1)
  let expected: string
  try {
    expected = sign(payload)
  } catch {
    return null
  }
  if (
    signature.length !== expected.length ||
    !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
  ) {
    return null
  }
  const decoded = decodePayload(payload)
  if (!decoded) return null
  if (typeof decoded.exp !== 'number' || decoded.exp <= Date.now()) return null
  return decoded
}

export function parseCookies(header: string | undefined): Map<string, string> {
  const entries: Array<[string, string]> = []
  for (const part of (header ?? '').split(';')) {
    const separator = part.indexOf('=')
    if (separator > 0) {
      entries.push([part.slice(0, separator).trim(), part.slice(separator + 1).trim()])
    }
  }
  return new Map<string, string>(entries)
}

function cookiePolicy(request?: Request): string {
  const isHttps = request
    ? request.secure || request.headers['x-forwarded-proto'] === 'https'
    : false
  const isProduction = process.env.NODE_ENV === 'production' || isHttps
  // Frontend (vercel.app) and API (onrender.com) are cross-site, so the
  // production cookie must be SameSite=None; Secure to be sent at all.
  return isProduction ? '; SameSite=None; Secure' : '; SameSite=Lax'
}

export function createCustomerSession(
  response: Response,
  userId: string,
  request?: Request,
): void {
  const payload = encodePayload({
    sub: userId,
    purpose: 'customer-session',
    iat: Date.now(),
    exp: Date.now() + SESSION_TTL_SECONDS * 1000,
  })
  const token = `${payload}.${sign(payload)}`
  response.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${token}; Max-Age=${SESSION_TTL_SECONDS}; Path=/; HttpOnly${cookiePolicy(request)}`,
  )
}

export function clearCustomerSession(response: Response, request?: Request): void {
  response.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=; Max-Age=0; Path=/; HttpOnly${cookiePolicy(request)}`,
  )
}

/** Returns the logged-in customer id from the session cookie, or null. */
export function getCustomerId(request: Request): string | null {
  const token = parseCookies(request.headers.cookie).get(COOKIE_NAME)
  const payload = verifySignedToken(token)
  if (!payload || payload.purpose !== 'customer-session') return null
  return typeof payload.sub === 'string' && payload.sub ? payload.sub : null
}

export function requireCustomer(
  request: Request,
  _response: Response,
  next: NextFunction,
): void {
  if (!getCustomerId(request)) {
    next(new HttpError(401, 'Please sign in to continue.'))
    return
  }
  next()
}

// ---------------------------------------------------------------------------
// Guest order access tokens
//
// Guest checkout stays available. When an order is created, the API returns a
// signed, expiring order-access token to the browser that created it. Reading
// that order, retrying payment, or cancelling requires either the owning
// customer's session or this token (sent as the x-order-access-token header).
// Knowing/guessing an order id alone is no longer enough.
// ---------------------------------------------------------------------------

export function createOrderAccessToken(orderId: string): string {
  const payload = encodePayload({
    orderId,
    purpose: 'order-access',
    iat: Date.now(),
    exp: Date.now() + ORDER_ACCESS_TTL_SECONDS * 1000,
  })
  return `${payload}.${sign(payload)}`
}

export function hasOrderAccess(
  request: Request,
  order: { id: string; userId?: string | null },
): boolean {
  const customerId = getCustomerId(request)
  if (customerId && order.userId && customerId === order.userId) return true

  const header = request.headers['x-order-access-token']
  const token = Array.isArray(header) ? header[0] : header
  const payload = verifySignedToken(token)
  return Boolean(
    payload && payload.purpose === 'order-access' && payload.orderId === order.id,
  )
}

export { COOKIE_NAME as CUSTOMER_COOKIE_NAME }
