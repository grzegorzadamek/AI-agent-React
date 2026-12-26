import { env } from '../config/env.js'
import type { UserProfile } from '../types.js'
import { AppError } from '../utils/errors.js'
import {
  findUserRecordByEmail,
  getDashboardProgressRecord,
  getLatestDashboardMessageRecord,
  hasAllowedEmailRecord,
  isUserRepositoryAvailable,
  saveAllowedEmailRecord,
  saveDashboardProgressRecord,
  saveLatestDashboardMessageRecord,
  saveUserRecord,
} from '../repositories/userRepository.js'
const memoryUsers = new Map<string, UserProfile>()
const configuredAllowedEmails = new Set<string>(
  (env.ALLOWED_EMAILS ?? '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean),
)
const localAllowedEmails = new Set<string>()

const memoryDashboardProgress = new Map<string, { message: string; completion: number }>()
let latestDashboardMessage = ''

const upsertMemoryUser = (user: UserProfile) => {
  const memoryUser: UserProfile = {
    ...user,
  }

  memoryUsers.set(user.id, memoryUser)

  return memoryUsers.get(user.id) as UserProfile
}

const findUserInMemory = (email: string) => {
  for (const user of memoryUsers.values()) {
    if (user.email === email) {
      return user
    }
  }

  return null
}

export const upsertUser = async (user: UserProfile) => {
  if (!isUserRepositoryAvailable()) {
    return upsertMemoryUser(user)
  }

  try {
    return (await saveUserRecord(user)) ?? upsertMemoryUser(user)
  } catch (error) {
    if (env.NODE_ENV === 'production') {
      throw new AppError(503, 'USER_STORAGE_UNAVAILABLE', 'User data could not be saved.')
    }
    console.warn('[userService] Firestore write failed, falling back to in-memory user storage.', error)
    return upsertMemoryUser(user)
  }
}

export const getUserByEmail = async (email: string) => {
  if (!isUserRepositoryAvailable()) {
    return findUserInMemory(email)
  }

  try {
    return await findUserRecordByEmail(email)
  } catch (error) {
    if (env.NODE_ENV === 'production') {
      throw new AppError(503, 'USER_STORAGE_UNAVAILABLE', 'User data could not be verified.')
    }
    console.warn('[userService] Firestore read failed, falling back to in-memory user storage.', error)
    return findUserInMemory(email)
  }
}

export const addAllowedEmail = async (email: string) => {
  const normalizedEmail = email.trim().toLowerCase()

  if (!isUserRepositoryAvailable()) {
    localAllowedEmails.add(normalizedEmail)
    return normalizedEmail
  }

  await saveAllowedEmailRecord(normalizedEmail)

  return normalizedEmail
}

export const isEmailAllowed = async (email: string) => {
  const normalizedEmail = email.trim().toLowerCase()

  if (configuredAllowedEmails.has(normalizedEmail)) {
    return true
  }

  if (!isUserRepositoryAvailable()) {
    return localAllowedEmails.has(normalizedEmail)
  }

  try {
    const allowed = await hasAllowedEmailRecord(normalizedEmail)
    console.info('[userService] Allowlist lookup completed', {
      projectId: env.FIREBASE_PROJECT_ID,
      allowed,
    })
    return allowed
  } catch (error) {
    console.warn('[userService] Allowed email lookup failed.', error)
    throw new AppError(503, 'ALLOWLIST_STORAGE_UNAVAILABLE', 'User access could not be verified.')
  }
}

export const getDashboardStatsForUser = async (email: string) => {
  const normalized = email.trim().toLowerCase()

  // try to read persisted progress from Firestore if available
  if (isUserRepositoryAvailable()) {
    try {
      const data = await getDashboardProgressRecord(normalized)
      if (data) {
        memoryDashboardProgress.set(normalized, {
          message: data.message,
          completion: data.completion,
        })
      }
    } catch (error) {
      console.warn('[userService] Failed to read dashboard progress from Firestore, using memory.', error)
    }
  }

  return {
    projects: 12,
    tasks: 34,
    notifications: 7,
    completion: memoryDashboardProgress.get(normalized)?.completion ?? 84,
  }
}

export const saveDashboardMessageForUser = async (email: string, message: string) => {
  const normalized = email.trim().toLowerCase()

  // try to extract a percentage number from the message
  const match = message.match(/(\d{1,3})/)?.[1]
  let completion = 84
  if (match) {
    const parsed = Number(match)
    if (!Number.isNaN(parsed)) {
      completion = Math.max(0, Math.min(100, parsed))
    }
  } else {
    completion = Math.max(0, Math.min(100, Math.floor((message.trim().length / 200) * 100)))
  }

  memoryDashboardProgress.set(normalized, { message, completion })
  latestDashboardMessage = message

  if (isUserRepositoryAvailable()) {
    try {
      await saveDashboardProgressRecord(normalized, { message, completion })
      await saveLatestDashboardMessageRecord(message)
    } catch (error) {
      console.warn('[userService] Failed to persist dashboard progress to Firestore, using memory only.', error)
    }
  }

  return { message, completion }
}

export const getLatestDashboardMessage = async () => {
  if (isUserRepositoryAvailable()) {
    try {
      latestDashboardMessage = (await getLatestDashboardMessageRecord()) ?? latestDashboardMessage
    } catch (error) {
      console.warn('[userService] Failed to read public dashboard message, using memory.', error)
    }
  }

  return latestDashboardMessage
}
