import type { NextFunction, Request, Response } from 'express'
import { HttpError } from './errorHandler.js'

// Small in-memory fixed-window rate limiter for auth endpoints.
// Single Render instance assumption: counters reset on restart and are not
// shared across instances. That is still a large improvement over no limit;
// move to a shared store if the API is ever scaled horizontally.

interface Bucket {
  count: number
  resetAt: number
}

const buckets = new Map<string, Bucket>()

// Periodically drop expired buckets so the map cannot grow unbounded.
const sweep = setInterval(() => {
  const now = Date.now()
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key)
  }
}, 60_000)
sweep.unref?.()

export function rateLimit(options: {
  name: string
  max: number
  windowMs: number
  message?: string
}) {
  return (request: Request, _response: Response, next: NextFunction): void => {
    const ip = request.ip || request.socket?.remoteAddress || 'unknown'
    const key = `${options.name}:${ip}`
    const now = Date.now()

    let bucket = buckets.get(key)
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + options.windowMs }
      buckets.set(key, bucket)
    }
    bucket.count += 1

    if (bucket.count > options.max) {
      next(
        new HttpError(
          429,
          options.message ||
            'Too many attempts. Please wait a few minutes and try again.',
        ),
      )
      return
    }
    next()
  }
}
