import type { Request, Response } from 'express'
import { HttpError } from '../middleware/errorHandler.js'
import { getCustomerId, hasOrderAccess } from '../middleware/customerAuth.js'
import { cancelOrder, createOrder, getOrder, listUserOrders, readCreateOrderInput } from '../services/orderService.js'

function readParam(request: Request, name: string): string {
  const value = request.params[name]
  if (typeof value !== 'string' || value.length === 0) throw new HttpError(400, `${name} is required.`)
  return value
}

export async function newOrder(request: Request, response: Response) {
  const input = readCreateOrderInput(request.body)
  // A signed-in customer's orders belong to their session identity.
  // Any userId in the request body is ignored; guests stay guest orders.
  input.userId = getCustomerId(request) ?? undefined
  const order = await createOrder(input)
  response.status(201).json({ success: true, data: order })
}

async function requireOrderAccess(request: Request, orderId: string) {
  const order = await getOrder(orderId)
  if (!hasOrderAccess(request, order)) {
    // Same response as a missing order so ids cannot be probed.
    throw new HttpError(404, 'Order not found.')
  }
  return order
}

export async function readOrder(request: Request, response: Response) {
  const order = await requireOrderAccess(request, readParam(request, 'orderId'))
  response.json({ success: true, data: order })
}

export async function readUserOrders(request: Request, response: Response) {
  // Identity comes from the session cookie; the legacy :userId path
  // parameter is accepted for compatibility but never trusted.
  const userId = getCustomerId(request)
  if (!userId) throw new HttpError(401, 'Please sign in to continue.')
  const orders = await listUserOrders(userId)
  response.json({ success: true, data: orders })
}

export async function cancelExistingOrder(request: Request, response: Response) {
  const orderId = readParam(request, 'orderId')
  await requireOrderAccess(request, orderId)
  const order = await cancelOrder(orderId)
  response.json({ success: true, data: order })
}
