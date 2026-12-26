export type AuthStep = 'idle' | 'redirecting' | 'authenticating' | 'success'
export type CallbackStatus = 'processing' | 'error'
export type AccessDeniedReason = 'forbidden' | 'session-expired'

export type UserProfile = {
  id: string
  name: string
  email: string
  role: string
  plan: string
  avatar: string
}

export type DashboardStats = {
  projects: number
  tasks: number
  notifications: number
  completion: number
}

export type Monitor = {
  id: string
  name: string
  url: string
  intervalSeconds: number
  status: 'pending' | 'up' | 'down'
  consecutiveFailures: number
  responseTimeMs: number | null
  checkedAt: string | null
  error: string | null
  ssl: {
    valid: boolean
    expiresAt: string | null
    daysRemaining: number | null
    error: string | null
  } | null
}

export type MonitorCheck = {
  status: 'up' | 'down'
  checkedAt: string
  responseTimeMs: number | null
  statusCode: number | null
  error: string | null
  ssl: Monitor['ssl']
}

export type NotificationSettings = {
  loginEmail: string
  alertEmail: string
  emailDeliveryConfigured: boolean
}

export type SubmitStatus = {
  type: 'idle' | 'success' | 'error'
  text: string
}
