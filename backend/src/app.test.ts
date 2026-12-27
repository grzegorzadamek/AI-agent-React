import { describe, expect, it } from 'vitest'
import request from 'supertest'
import { app } from './app.js'

describe('monitor API cache headers', () => {
  it('requires a valid GitHub Actions identity to run internal checks', async () => {
    const response = await request(app).post('/api/internal/monitor-check')

    expect(response.status).toBe(401)
  })

  it('does not authorize Cloudflare worker checks without a configured secret', async () => {
    const response = await request(app).post('/api/internal/cloudflare-monitor-check')

    expect(response.status).toBe(503)
    expect(response.body.error.code).toBe('WORKER_AUTH_NOT_CONFIGURED')
  })

  it('does not cache authenticated monitor responses', async () => {
    const response = await request(app).get('/api/monitors')

    expect(response.status).toBe(401)
    expect(response.headers['cache-control']).toBe('no-store')
    expect(response.headers.etag).toBeUndefined()
  })
})

describe('notification settings API', () => {
  it('requires authentication to read alert email settings', async () => {
    const response = await request(app).get('/api/notification-settings')

    expect(response.status).toBe(401)
  })

  it('requires authentication to update alert email settings', async () => {
    const response = await request(app).put('/api/notification-settings').send({ alertEmail: 'alerts@example.com' })

    expect(response.status).toBe(401)
  })
})

describe('state-changing request origin', () => {
  it('rejects requests from an untrusted browser origin', async () => {
    const response = await request(app).post('/api/auth/logout').set('Origin', 'https://attacker.example')

    expect(response.status).toBe(403)
    expect(response.body.error.code).toBe('FORBIDDEN_ORIGIN')
  })

  it('allows logout requests without an Origin header', async () => {
    const response = await request(app).post('/api/auth/logout')

    expect(response.status).toBe(204)
  })
})
