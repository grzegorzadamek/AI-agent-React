import { AppError } from '../utils/errors.js'
import {
  getAlertEmailRecord,
  isNotificationSettingsRepositoryAvailable,
  saveAlertEmailRecord,
} from '../repositories/notificationSettingsRepository.js'

const requireRepository = () => {
  if (!isNotificationSettingsRepositoryAvailable()) {
    throw new AppError(503, 'NOTIFICATION_STORAGE_UNAVAILABLE', 'Firestore jest wymagany do ustawień alertów.')
  }
}

export const getAlertEmail = async (loginEmail: string) => {
  const normalizedLoginEmail = loginEmail.trim().toLowerCase()
  requireRepository()
  return (await getAlertEmailRecord(normalizedLoginEmail)) ?? normalizedLoginEmail
}

export const saveAlertEmail = async (loginEmail: string, alertEmail: string) => {
  const normalizedLoginEmail = loginEmail.trim().toLowerCase()
  const normalizedAlertEmail = alertEmail.trim().toLowerCase()
  requireRepository()
  await saveAlertEmailRecord(normalizedLoginEmail, normalizedAlertEmail)
  return normalizedAlertEmail
}
