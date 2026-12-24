import type { Request, Response } from 'express'
import {
  registerCustomer,
  loginCustomer,
  getCustomerProfile,
  updateCustomerProfile,
  requestPasswordReset,
  resetPassword,
} from '../services/authService.js'
import {
  clearCustomerSession,
  createCustomerSession,
  getCustomerId,
} from '../middleware/customerAuth.js'
import { HttpError } from '../middleware/errorHandler.js'

function requireSessionUserId(request: Request): string {
  const userId = getCustomerId(request)
  if (!userId) throw new HttpError(401, 'Please sign in to continue.')
  return userId
}

export async function register(request: Request, response: Response) {
  const result = await registerCustomer(request.body ?? {})
  createCustomerSession(response, result.id, request)
  response.status(201).json({ success: true, data: result })
}

export async function login(request: Request, response: Response) {
  const result = await loginCustomer(request.body ?? {})
  createCustomerSession(response, result.id, request)
  response.json({ success: true, data: result })
}

export async function logout(request: Request, response: Response) {
  clearCustomerSession(response, request)
  response.json({ success: true, message: 'Signed out.' })
}

export async function session(request: Request, response: Response) {
  const userId = getCustomerId(request)
  if (!userId) {
    response.json({ success: true, data: { authenticated: false, user: null } })
    return
  }
  const profile = await getCustomerProfile(userId).catch(() => null)
  response.json({
    success: true,
    data: { authenticated: Boolean(profile), user: profile },
  })
}

// Profile identity comes from the session cookie only. Any userId supplied
// by the client is ignored, so one customer cannot read/edit another's.
export async function getProfile(request: Request, response: Response) {
  const profile = await getCustomerProfile(requireSessionUserId(request))
  response.json({ success: true, data: profile })
}

export async function updateProfile(request: Request, response: Response) {
  const updated = await updateCustomerProfile(requireSessionUserId(request), {
    name: request.body?.name,
    phone: request.body?.phone,
  })
  response.json({ success: true, data: updated })
}

export async function forgotPassword(request: Request, response: Response) {
  const email = String(request.body?.email || '')
  const result = await requestPasswordReset(email)
  response.json(result)
}

export async function resetPasswordController(request: Request, response: Response) {
  const token = String(request.body?.token || '')
  const password = String(request.body?.password || '')
  const result = await resetPassword(token, password)
  response.json(result)
}
