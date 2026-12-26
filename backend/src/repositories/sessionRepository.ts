import { db } from '../config/firebase.js'

const REVOKED_SESSIONS_COLLECTION = 'revokedSessions'

export const isSessionRepositoryAvailable = () => Boolean(db)

export const saveRevokedSessionRecord = async (hash: string, expiresAt: number) => {
  if (!db) return
  await db.collection(REVOKED_SESSIONS_COLLECTION).doc(hash).set({
    expiresAt,
    revokedAt: new Date().toISOString(),
  })
}

export const consumeRefreshTokenRecord = async (hash: string, expiresAt: number) => {
  if (!db) return null
  const ref = db.collection(REVOKED_SESSIONS_COLLECTION).doc(hash)
  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref)
    const currentExpiry = snapshot.get('expiresAt')
    if (snapshot.exists && typeof currentExpiry === 'number' && currentExpiry > Date.now()) {
      return false
    }

    transaction.set(ref, {
      expiresAt,
      revokedAt: new Date().toISOString(),
    })
    return true
  })
}
