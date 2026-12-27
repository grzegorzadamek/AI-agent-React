import type { NextFunction, Request, Response } from 'express'
import { AppError } from '../utils/errors.js'
import { verifyAccessToken } from '../services/tokenService.js'
import { isEmailAllowed } from '../services/userService.js'
import { ACCESS_TOKEN_COOKIE, clearSessionCookies, getCookie } from '../utils/sessionCookies.js'

export const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
  const authorization = req.headers.authorization
  const accessToken = authorization?.startsWith('Bearer ')
    ? authorization.slice(7).trim()
    : getCookie(req.headers.cookie, ACCESS_TOKEN_COOKIE)

  if (!accessToken) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Missing or invalid bearer token'))
  }

  let payload: ReturnType<typeof verifyAccessToken>
  try {
    payload = verifyAccessToken(accessToken)
  } catch {
    return next(new AppError(401, 'UNAUTHORIZED', 'Invalid or expired session'))
  }

  try {
    if (!(await isEmailAllowed(payload.email))) {
      clearSessionCookies(res)
      return next(new AppError(401, 'UNAUTHORIZED', 'User is not authorized'))
    }

    req.user = {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
      plan: payload.plan,
      avatar: payload.avatar,
    }

    return next()
  } catch (error) {
    return next(error)
  }
}
