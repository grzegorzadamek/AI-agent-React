import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, fetchMonitors } from './apiClient'

describe('apiClient response handling', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('returns data from a successful API envelope', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ success: true, data: [] }), { status: 200 }),
        ),
    )

    await expect(fetchMonitors()).resolves.toEqual([])
  })

  it('surfaces the API error message and status', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            success: false,
            error: { code: 'RATE_LIMITED', message: 'Too many requests' },
          }),
          { status: 429 },
        ),
      ),
    )

    await expect(fetchMonitors()).rejects.toMatchObject({
      name: 'ApiError',
      message: 'Too many requests',
      status: 429,
    } satisfies Partial<ApiError>)
  })

  it('rejects a malformed success response instead of returning placeholder data', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 200 })))

    await expect(fetchMonitors()).rejects.toMatchObject({
      name: 'ApiError',
      message: 'Invalid API response',
      status: 502,
    })
  })
})
