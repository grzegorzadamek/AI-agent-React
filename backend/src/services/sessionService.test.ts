import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const sessionRepository = vi.hoisted(() => ({
  available: vi.fn(),
  saveRevocation: vi.fn(),
  consumeToken: vi.fn(),
}))

vi.mock('../repositories/sessionRepository.js', () => ({
  isSessionRepositoryAvailable: sessionRepository.available,
  saveRevokedSessionRecord: sessionRepository.saveRevocation,
  consumeRefreshTokenRecord: sessionRepository.consumeToken,
}))

import { consumeRefreshToken, revokeRefreshToken } from './sessionService.js'

describe('sessionService persistence', () => {
  beforeEach(() => {
    sessionRepository.available.mockReturnValue(true)
    sessionRepository.saveRevocation.mockResolvedValue(undefined)
    sessionRepository.consumeToken.mockResolvedValue(true)
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('fails closed when revocation cannot be persisted', async () => {
    sessionRepository.saveRevocation.mockRejectedValue(new Error('Firestore unavailable'))

    await expect(revokeRefreshToken('write-failure-token', Date.now() + 60_000)).rejects.toMatchObject({
      statusCode: 503,
      code: 'SESSION_STORAGE_UNAVAILABLE',
    })
  })

  it('fails closed when refresh-token rotation cannot be persisted', async () => {
    sessionRepository.consumeToken.mockRejectedValue(new Error('Firestore unavailable'))

    await expect(consumeRefreshToken('rotation-failure-token', Date.now() + 60_000)).rejects.toMatchObject({
      statusCode: 503,
      code: 'SESSION_STORAGE_UNAVAILABLE',
    })
  })

  it('allows a refresh token to be consumed only once in the process', async () => {
    const token = 'single-use-token'
    const expiry = Date.now() + 60_000

    await expect(consumeRefreshToken(token, expiry)).resolves.toBe(true)
    await expect(consumeRefreshToken(token, expiry)).resolves.toBe(false)
    expect(sessionRepository.consumeToken).toHaveBeenCalledTimes(1)
  })
})
