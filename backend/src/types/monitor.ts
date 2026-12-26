export type MonitorStatus = 'pending' | 'up' | 'down'

export type MonitorSsl = {
  valid: boolean
  expiresAt: string | null
  daysRemaining: number | null
  error: string | null
}

export type MonitorCheckResult = {
  status: 'up' | 'down'
  checkedAt: string
  responseTimeMs: number | null
  statusCode: number | null
  error: string | null
  ssl: MonitorSsl | null
}

export type Monitor = {
  id: string
  ownerEmail: string
  name: string
  url: string
  intervalSeconds: number
  enabled: boolean
  status: MonitorStatus
  consecutiveFailures: number
  responseTimeMs: number | null
  statusCode: number | null
  checkedAt: string | null
  nextCheckAt: string
  error: string | null
  ssl: MonitorSsl | null
  alertedStatus?: 'up' | 'down'
  createdAt: string
}
