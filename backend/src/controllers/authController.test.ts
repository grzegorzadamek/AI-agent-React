import express from 'express'
import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const userService = vi.hoisted(() => ({
  getUserByEmail: vi.fn(),
  isEmailAllowed: vi.fn(),
  upsertUser: vi.fn(),
  saveDashboardMessageForUser: vi.fn(),
  getDashboardStatsForUser: vi.fn(),
  getLatestDashboardMessage: vi.fn(),
}))
const sessionService = vi.hoisted(() => ({
  consumeRefreshToken: vi.fn(),
  revokeRefreshToken: vi.fn(),
}))

vi.mock('../services/userService.js', () => userService)
vi.mock('../services/sessionService.js', () => sessionService)

import { isEmailAllowed } from '../services/userService.js'
import { revokeRefreshToken } from '../services/sessionService.js'
import { refresh } from './authController.js'
import { signTokens } from '../services/tokenService.js'
import { sendError } from '../utils/errors.js'

const app = express()
app.post('/refresh', refresh)
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) =>
  sendError(res, error),
)

const refreshToken = () =>
  signTokens({
    sub: 'google-user-1',
    email: 'user@example.com',
    role: 'Product Designer',
    plan: 'Pro',
    avatar: 'U',
  }).refreshToken

describe('refresh allowlist enforcement', () => {
  beforeEach(() => {
    vi.mocked(isEmailAllowed).mockResolvedValue(true)
    vi.mocked(revokeRefreshToken).mockResolvedValue(undefined)
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('rejects and revokes refresh tokens for accounts removed from the allowlist', async () => {
    vi.mocked(isEmailAllowed).mockResolvedValue(false)
    const token = refreshToken()

    const response = await request(app).post('/refresh').set('Cookie', `ai_refresh_token=${token}`)

    expect(response.status).toBe(401)
    expect(revokeRefreshToken).toHaveBeenCalledWith(token, expect.any(Number))
    expect(response.headers['set-cookie']).toEqual(
      expect.arrayContaining([
        expect.stringContaining('ai_access_token=; Max-Age=0'),
        expect.stringContaining('ai_refresh_token=; Max-Age=0'),
      ]),
    )
  })
})
