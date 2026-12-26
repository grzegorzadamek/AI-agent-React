import { randomUUID } from 'node:crypto'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { env } from '../config/env.js'
import type { AuthTokens, SessionPayload } from '../types.js'
import { AppError } from '../utils/errors.js'

const ACCESS_TTL = '15m'
const REFRESH_TTL = '7d'
const accessPayloadSchema = z.object({
  sub: z.string().min(1),
  email: z.string().email(),
  role: z.string(),
  plan: z.string(),
  avatar: z.string(),
})
const refreshPayloadSchema = z.object({
  sub: z.string().min(1),
  email: z.string().email(),
  jti: z.string().uuid(),
  iat: z.number(),
  exp: z.number(),
})

const verifyToken = <T>(token: string, secret: string, schema: z.ZodType<T>): T => {
  let payload: string | jwt.JwtPayload
  try {
    payload = jwt.verify(token, secret, { algorithms: ['HS256'] })
  } catch {
    throw new AppError(401, 'UNAUTHORIZED', 'Invalid or expired session')
  }

  const parsed = schema.safeParse(payload)
  if (!parsed.success) {
    throw new AppError(401, 'UNAUTHORIZED', 'Invalid or expired session')
  }
  return parsed.data
}

export const signTokens = (payload: SessionPayload): AuthTokens => ({
  accessToken: jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: ACCESS_TTL,
  }),
  refreshToken: jwt.sign(
    {
      sub: payload.sub,
      email: payload.email,
      jti: randomUUID(),
    },
    env.JWT_REFRESH_SECRET,
    {
      expiresIn: REFRESH_TTL,
    },
  ),
})

export const verifyAccessToken = (token: string) =>
  verifyToken<SessionPayload>(token, env.JWT_ACCESS_SECRET, accessPayloadSchema)

export const verifyRefreshToken = (token: string) => verifyToken(token, env.JWT_REFRESH_SECRET, refreshPayloadSchema)
