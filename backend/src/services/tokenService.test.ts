import { describe, expect, it } from 'vitest'
import jwt from 'jsonwebtoken'
import { signTokens, verifyAccessToken, verifyRefreshToken } from './tokenService.js'
import { env } from '../config/env.js'

describe('tokenService', () => {
  const payload = {
    sub: 'google-user-1',
    email: 'user@example.com',
    role: 'Product Designer',
    plan: 'Pro',
    avatar: 'U',
  }

  it('signs and verifies access and refresh tokens', () => {
    const tokens = signTokens(payload)
    const accessToken = verifyAccessToken(tokens.accessToken)
    const refreshToken = verifyRefreshToken(tokens.refreshToken)

    expect(accessToken).toMatchObject(payload)
    expect(refreshToken).toMatchObject({
      sub: payload.sub,
      email: payload.email,
    })
    expect(refreshToken.jti).toEqual(expect.any(String))
    expect(refreshToken.exp).toEqual(expect.any(Number))
  })

  it('rejects access tokens signed with a different algorithm', () => {
    const token = jwt.sign(payload, env.JWT_ACCESS_SECRET, {
      algorithm: 'HS512',
      expiresIn: '15m',
    })

    expect(() => verifyAccessToken(token)).toThrow('Invalid or expired session')
  })

  it('rejects tokens with malformed claims', () => {
    const token = jwt.sign({ sub: payload.sub }, env.JWT_ACCESS_SECRET, {
      algorithm: 'HS256',
      expiresIn: '15m',
    })

    expect(() => verifyAccessToken(token)).toThrow('Invalid or expired session')
  })
})
