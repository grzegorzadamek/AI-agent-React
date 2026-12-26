import type { Monitor } from '../types'

type MonitorSummary = {
  upCount: number
  downMonitors: Monitor[]
  averageMs: number | null
}

export function summarizeMonitors(monitors: readonly Monitor[]): MonitorSummary {
  let upCount = 0
  let responseTimeTotal = 0
  let measuredCount = 0
  const downMonitors: Monitor[] = []

  for (const monitor of monitors) {
    if (monitor.status === 'up') upCount += 1
    if (monitor.status === 'down') downMonitors.push(monitor)

    if (monitor.responseTimeMs !== null) {
      responseTimeTotal += monitor.responseTimeMs
      measuredCount += 1
    }
  }

  return {
    upCount,
    downMonitors,
    averageMs: measuredCount ? Math.round(responseTimeTotal / measuredCount) : null,
  }
}
