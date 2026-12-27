import express from 'express'
import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const userService = vi.hoisted(() => ({
  isEmailAllowed: vi.fn(),
}))

vi.mock('../services/userService.js', () => userService)

import { isEmailAllowed } from '../services/userService.js'
import { signTokens } from '../services/tokenService.js'
import { requireAuth } from './auth.js'
import { sendError } from '../utils/errors.js'

const app = express()
app.get('/protected', requireAuth, (req, res) => res.json({ user: req.user }))
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) =>
  sendError(res, error),
)

const token = () =>
  signTokens({
    sub: 'google-user-1',
    email: 'user@example.com',
    role: 'Product Designer',
    plan: 'Pro',
    avatar: 'U',
  }).accessToken

describe('requireAuth allowlist enforcement', () => {
  beforeEach(() => {
    vi.mocked(isEmailAllowed).mockResolvedValue(true)
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('continues for a currently allowed account', async () => {
    const response = await request(app).get('/protected').set('Authorization', `Bearer ${token()}`)

    expect(response.status).toBe(200)
    expect(response.body.user.email).toBe('user@example.com')
    expect(isEmailAllowed).toHaveBeenCalledWith('user@example.com')
  })

  it('rejects a formerly allowed account and clears session cookies', async () => {
    vi.mocked(isEmailAllowed).mockResolvedValue(false)

    const response = await request(app).get('/protected').set('Authorization', `Bearer ${token()}`)

    expect(response.status).toBe(401)
    expect(response.headers['set-cookie']).toEqual(
      expect.arrayContaining([
        expect.stringContaining('ai_access_token=; Max-Age=0'),
        expect.stringContaining('ai_refresh_token=; Max-Age=0'),
      ]),
    )
  })

  it('fails closed when the allowlist cannot be checked', async () => {
    vi.mocked(isEmailAllowed).mockRejectedValue(new Error('allowlist unavailable'))

    const response = await request(app).get('/protected').set('Authorization', `Bearer ${token()}`)

    expect(response.status).toBe(500)
  })
})
