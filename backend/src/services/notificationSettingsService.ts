import { db } from '../config/firebase.js'
import { AppError } from '../utils/errors.js'

const COLLECTION = 'notificationSettings'

const getDb = () => {
  if (!db) {
    throw new AppError(503, 'NOTIFICATION_STORAGE_UNAVAILABLE', 'Firestore jest wymagany do ustawień alertów.')
  }
  return db
}

export const getAlertEmail = async (loginEmail: string) => {
  const normalizedLoginEmail = loginEmail.trim().toLowerCase()
  const settings = await getDb().collection(COLLECTION).doc(normalizedLoginEmail).get()
  const configuredEmail = settings.get('alertEmail')
  return typeof configuredEmail === 'string' ? configuredEmail : normalizedLoginEmail
}

export const saveAlertEmail = async (loginEmail: string, alertEmail: string) => {
  const normalizedLoginEmail = loginEmail.trim().toLowerCase()
  const normalizedAlertEmail = alertEmail.trim().toLowerCase()
  await getDb()
    .collection(COLLECTION)
    .doc(normalizedLoginEmail)
    .set(
      {
        alertEmail: normalizedAlertEmail,
        updatedAt: new Date().toISOString(),
      },
      { merge: true },
    )
  return normalizedAlertEmail
}
