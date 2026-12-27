import { createHash, timingSafeEqual } from 'node:crypto'
import type { RequestHandler } from 'express'
import { env } from '../config/env.js'
import { AppError } from '../utils/errors.js'

export const isValidCloudflareWorkerToken = (expected: string, provided: string) => {
  const expectedDigest = createHash('sha256').update(expected).digest()
  const providedDigest = createHash('sha256').update(provided).digest()
  return timingSafeEqual(expectedDigest, providedDigest)
}

export const requireCloudflareWorker: RequestHandler = (req, _res, next) => {
  if (!env.UPTIME_WORKER_SECRET) {
    return next(
      new AppError(
        503,
        'WORKER_AUTH_NOT_CONFIGURED',
        'Scheduled worker authentication is not configured.',
      ),
    )
  }

  const token = req.get('authorization')?.match(/^Bearer\s+(\S+)$/i)?.[1]
  if (!token || !isValidCloudflareWorkerToken(env.UPTIME_WORKER_SECRET, token)) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Missing or invalid worker token.'))
  }

  return next()
}
