import { db } from '../config/firebase.js'
import type { DashboardStats, UserProfile } from '../types.js'

const USERS_COLLECTION = 'users'
const ALLOWED_USERS_COLLECTION = 'allowedUsers'
const PROGRESS_COLLECTION = 'dashboardProgress'
const PUBLIC_DATA_COLLECTION = 'publicData'

export const isUserRepositoryAvailable = () => Boolean(db)

export const saveUserRecord = async (user: UserProfile) => {
  if (!db) return null
  const ref = db.collection(USERS_COLLECTION).doc(user.id)
  await ref.set({ ...user, updatedAt: new Date().toISOString() }, { merge: true })
  const snapshot = await ref.get()
  return snapshot.data() as UserProfile
}

export const findUserRecordByEmail = async (email: string) => {
  if (!db) return null
  const snapshot = await db.collection(USERS_COLLECTION).where('email', '==', email).limit(1).get()
  return snapshot.empty ? null : (snapshot.docs[0].data() as UserProfile)
}

export const saveAllowedEmailRecord = async (email: string) => {
  if (!db) return
  await db.collection(ALLOWED_USERS_COLLECTION).doc(email).set({
    email,
    createdAt: new Date().toISOString(),
  })
}

export const hasAllowedEmailRecord = async (email: string) => {
  if (!db) return false
  const snapshot = await db.collection(ALLOWED_USERS_COLLECTION).doc(email).get()
  return snapshot.exists
}

export const getDashboardProgressRecord = async (email: string) => {
  if (!db) return null
  const snapshot = await db.collection(PROGRESS_COLLECTION).doc(email).get()
  if (!snapshot.exists) return null
  return snapshot.data() as Pick<DashboardStats, 'completion'> & {
    message: string
  }
}

export const saveDashboardProgressRecord = async (
  email: string,
  progress: Pick<DashboardStats, 'completion'> & { message: string },
) => {
  if (!db) return
  await db
    .collection(PROGRESS_COLLECTION)
    .doc(email)
    .set(
      {
        ...progress,
        updatedAt: new Date().toISOString(),
      },
      { merge: true },
    )
}

export const saveLatestDashboardMessageRecord = async (message: string) => {
  if (!db) return
  await db.collection(PUBLIC_DATA_COLLECTION).doc('latestMessage').set(
    {
      message,
      updatedAt: new Date().toISOString(),
    },
    { merge: true },
  )
}

export const getLatestDashboardMessageRecord = async () => {
  if (!db) return null
  const snapshot = await db.collection(PUBLIC_DATA_COLLECTION).doc('latestMessage').get()
  return snapshot.exists ? ((snapshot.data()?.message as string | undefined) ?? '') : null
}
