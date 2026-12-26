import { describe, expect, it } from 'vitest'
import request from 'supertest'
import { app } from './app.js'

describe('monitor API cache headers', () => {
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
    const response = await request(app)
      .put('/api/notification-settings')
      .send({ alertEmail: 'alerts@example.com' })

    expect(response.status).toBe(401)
  })
})
