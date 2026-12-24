import type { Request, Response } from 'express'
import { getWishlist, toggleWishlist, mergeGuestWishlist } from '../services/wishlistService.js'
import { getCustomerId } from '../middleware/customerAuth.js'
import { HttpError } from '../middleware/errorHandler.js'

export async function fetchWishlist(request: Request, response: Response) {
  const userId = getCustomerId(request) ?? undefined
  const sessionId = typeof request.query.sessionId === 'string' ? request.query.sessionId : undefined

  const items = await getWishlist({ userId, sessionId })
  response.json({ success: true, data: items })
}

export async function handleToggle(request: Request, response: Response) {
  const { productId, sessionId } = request.body
  const userId = getCustomerId(request) ?? undefined
  const result = await toggleWishlist({ productId, userId, sessionId })
  response.json({ success: true, data: result })
}

export async function handleMerge(request: Request, response: Response) {
  const { productIds } = request.body
  const userId = getCustomerId(request)
  if (!userId) throw new HttpError(401, 'Please sign in to continue.')
  const result = await mergeGuestWishlist({ userId, productIds })
  response.json({ success: true, data: result })
}
