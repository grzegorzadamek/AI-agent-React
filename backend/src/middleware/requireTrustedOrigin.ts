import type { NextFunction, Request, Response } from 'express'
import { env } from '../config/env.js'
import { AppError } from '../utils/errors.js'

const trustedOrigin = new URL(env.FRONTEND_URL).origin

export const requireTrustedOrigin = (req: Request, _res: Response, next: NextFunction) => {
  const origin = req.get('origin')
  if (origin && origin !== trustedOrigin) {
    return next(new AppError(403, 'FORBIDDEN_ORIGIN', 'Request origin is not allowed.'))
  }
  return next()
}
