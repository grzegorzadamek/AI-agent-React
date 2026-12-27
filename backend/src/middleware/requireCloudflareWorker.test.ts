import { describe, expect, it } from 'vitest'
import { isValidCloudflareWorkerToken } from './requireCloudflareWorker.js'

describe('Cloudflare worker authentication', () => {
  const secret = 'a-valid-worker-secret-with-at-least-32-characters'

  it('accepts the configured secret', () => {
    expect(isValidCloudflareWorkerToken(secret, secret)).toBe(true)
  })

  it('rejects a different secret', () => {
    expect(isValidCloudflareWorkerToken(secret, 'a-different-worker-secret')).toBe(false)
  })
})
