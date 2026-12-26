import { describe, expect, it } from 'vitest'
import type { Monitor } from '../types'
import { summarizeMonitors } from './monitorStats'

const createMonitor = (
  id: string,
  status: Monitor['status'],
  responseTimeMs: number | null,
): Monitor => ({
  id,
  name: id,
  url: `https://${id}.example.com`,
  intervalSeconds: 300,
  status,
  consecutiveFailures: 0,
  responseTimeMs,
  checkedAt: null,
  error: null,
  ssl: null,
})

describe('summarizeMonitors', () => {
  it('counts statuses and averages only measured response times', () => {
    const monitors = [
      createMonitor('up', 'up', 120),
      createMonitor('down', 'down', 201),
      createMonitor('pending', 'pending', null),
    ]

    expect(summarizeMonitors(monitors)).toEqual({
      upCount: 1,
      downMonitors: [monitors[1]],
      averageMs: 161,
    })
  })

  it('returns no average when no response times have been measured', () => {
    expect(summarizeMonitors([createMonitor('pending', 'pending', null)])).toEqual({
      upCount: 0,
      downMonitors: [],
      averageMs: null,
    })
  })
})
