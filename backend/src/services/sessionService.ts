import { createHash } from 'node:crypto'
import { AppError } from '../utils/errors.js'
import {
  consumeRefreshTokenRecord,
  isSessionRepositoryAvailable,
  saveRevokedSessionRecord,
} from '../repositories/sessionRepository.js'

const revokedInMemory = new Map<string, number>()

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

const removeExpiredEntries = () => {
  const now = Date.now()
  for (const [hash, expiresAt] of revokedInMemory) {
    if (expiresAt <= now) {
      revokedInMemory.delete(hash)
    }
  }
}

export const revokeRefreshToken = async (token: string, expiresAt: number) => {
  const hash = hashToken(token)
  revokedInMemory.set(hash, expiresAt)

  if (isSessionRepositoryAvailable()) {
    try {
      await saveRevokedSessionRecord(hash, expiresAt)
    } catch {
      throw new AppError(503, 'SESSION_STORAGE_UNAVAILABLE', 'Session revocation could not be persisted.')
    }
  }
}

export const consumeRefreshToken = async (token: string, expiresAt: number) => {
  removeExpiredEntries()
  const hash = hashToken(token)
  const inMemoryExpiry = revokedInMemory.get(hash)

  if (inMemoryExpiry && inMemoryExpiry > Date.now()) {
    return false
  }

  if (!isSessionRepositoryAvailable()) {
    revokedInMemory.set(hash, expiresAt)
    return true
  }

  try {
    const consumed = await consumeRefreshTokenRecord(hash, expiresAt)
    if (consumed) revokedInMemory.set(hash, expiresAt)
    return consumed
  } catch {
    throw new AppError(503, 'SESSION_STORAGE_UNAVAILABLE', 'Refresh token could not be safely rotated.')
  }
}
