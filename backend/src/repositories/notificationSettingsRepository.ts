import { db } from '../config/firebase.js'

const COLLECTION = 'notificationSettings'

export const isNotificationSettingsRepositoryAvailable = () => Boolean(db)

export const getAlertEmailRecord = async (loginEmail: string) => {
  if (!db) return null
  const snapshot = await db.collection(COLLECTION).doc(loginEmail).get()
  const configuredEmail = snapshot.get('alertEmail')
  return typeof configuredEmail === 'string' ? configuredEmail : null
}

export const saveAlertEmailRecord = async (loginEmail: string, alertEmail: string) => {
  if (!db) return
  await db.collection(COLLECTION).doc(loginEmail).set(
    {
      alertEmail,
      updatedAt: new Date().toISOString(),
    },
    { merge: true },
  )
}
