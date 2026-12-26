import type {
  DashboardStats,
  Monitor,
  MonitorCheck,
  NotificationSettings,
  UserProfile,
} from '../types'

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api').replace(
  /\/$/,
  '',
)

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

const buildHeaders = () => {
  const headers = new Headers({
    'Content-Type': 'application/json',
  })

  return headers
}

const requestInit = (): RequestInit => ({
  cache: 'no-store',
  credentials: 'include',
  headers: buildHeaders(),
})

type AuthRequestOptions = {
  refreshOnUnauthorized?: boolean
}

let refreshPromise: Promise<void> | null = null

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const parseJson = async (response: Response): Promise<unknown> => {
  const text = await response.text()
  try {
    return text ? JSON.parse(text) : null
  } catch {
    throw new ApiError('Invalid JSON response', response.status)
  }
}

const getApiErrorMessage = (payload: unknown) => {
  if (!isRecord(payload) || !isRecord(payload.error)) return null
  return typeof payload.error.message === 'string' ? payload.error.message : null
}

const parseApiPayload = <T>(payload: unknown): T => {
  if (!isRecord(payload) || payload.success !== true || !('data' in payload)) {
    throw new ApiError('Invalid API response', 502)
  }

  return payload.data as T
}

const requestJson = async <T>(
  url: string,
  init: RequestInit,
  options: AuthRequestOptions & { authenticated?: boolean } = {},
): Promise<T> => {
  const response =
    options.authenticated === false
      ? await fetch(url, init)
      : await requestWithAuth(url, init, options)
  const payload = await parseJson(response)
  if (!response.ok) {
    throw new ApiError(
      getApiErrorMessage(payload) ?? `API error: ${response.status}`,
      response.status,
    )
  }
  return parseApiPayload<T>(payload)
}

const requestWithoutResponseBody = async (
  url: string,
  init: RequestInit,
  options: AuthRequestOptions = {},
) => {
  const response = await requestWithAuth(url, init, options)
  if (response.ok) return
  const payload = await parseJson(response)
  throw new ApiError(
    getApiErrorMessage(payload) ?? `API error: ${response.status}`,
    response.status,
  )
}

export const fetchDashboardStats = () =>
  requestJson<DashboardStats>(`${apiBaseUrl}/dashboard`, requestInit())

export const fetchMonitors = async (): Promise<Monitor[]> => {
  return requestJson<Monitor[]>(`${apiBaseUrl}/monitors`, requestInit())
}

export const fetchMonitorHistory = (id: string): Promise<MonitorCheck[]> =>
  requestJson<MonitorCheck[]>(
    `${apiBaseUrl}/monitors/${encodeURIComponent(id)}/history`,
    requestInit(),
  )

export const fetchNotificationSettings = () =>
  requestJson<NotificationSettings>(`${apiBaseUrl}/notification-settings`, requestInit())

export const updateNotificationSettings = (alertEmail: string) =>
  requestJson<NotificationSettings>(`${apiBaseUrl}/notification-settings`, {
    ...requestInit(),
    method: 'PUT',
    body: JSON.stringify({ alertEmail }),
  })

export const addMonitor = async (input: {
  name: string
  url: string
  intervalSeconds: number
}): Promise<Monitor> => {
  return requestJson<Monitor>(`${apiBaseUrl}/monitors`, {
    ...requestInit(),
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export const deleteMonitor = (id: string) =>
  requestWithoutResponseBody(`${apiBaseUrl}/monitors/${encodeURIComponent(id)}`, {
    ...requestInit(),
    method: 'DELETE',
  })

export const fetchCurrentUser = () =>
  requestJson<UserProfile>(`${apiBaseUrl}/me`, requestInit(), {
    refreshOnUnauthorized: false,
  })

export const fetchPublicDashboardMessage = async (): Promise<string> => {
  const payload = await requestJson<{ message: string }>(
    `${apiBaseUrl}/public/message`,
    requestInit(),
    { authenticated: false },
  )
  return payload.message
}

export const submitDashboardMessageToApi = (message: string) =>
  requestJson<{ ok: boolean; message: string; progress?: number }>(
    `${apiBaseUrl}/dashboard/message`,
    {
      ...requestInit(),
      method: 'POST',
      body: JSON.stringify({ message }),
    },
  )

export const refreshAccessToken = async () => {
  await requestJson<{ expiresIn: number }>(
    `${apiBaseUrl}/auth/refresh`,
    {
      ...requestInit(),
      method: 'POST',
    },
    { authenticated: false },
  )
}

const refreshOnce = async () => {
  if (!refreshPromise) {
    refreshPromise = refreshAccessToken().finally(() => {
      refreshPromise = null
    })
  }

  return refreshPromise
}

const requestWithAuth = async (
  url: string,
  init: RequestInit,
  options: AuthRequestOptions = {},
): Promise<Response> => {
  const response = await fetch(url, init)
  if (response.status !== 401 || options.refreshOnUnauthorized === false) {
    return response
  }

  await refreshOnce()
  return fetch(url, init)
}

export const logoutFromApi = () =>
  requestWithoutResponseBody(
    `${apiBaseUrl}/auth/logout`,
    {
      ...requestInit(),
      method: 'POST',
    },
    { refreshOnUnauthorized: false },
  )
