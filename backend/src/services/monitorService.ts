import { randomUUID } from 'node:crypto'
import { db } from '../config/firebase.js'
import { env } from '../config/env.js'
import { checkMonitorUrl, resolvePublicAddresses } from './monitorChecker.js'
import { getAlertEmail } from './notificationSettingsService.js'
import { AppError } from '../utils/errors.js'

export type Monitor = {
  id: string
  ownerEmail: string
  name: string
  url: string
  intervalSeconds: number
  enabled: boolean
  status: 'pending' | 'up' | 'down'
  consecutiveFailures: number
  responseTimeMs: number | null
  statusCode: number | null
  checkedAt: string | null
  nextCheckAt: string
  error: string | null
  ssl: {
    valid: boolean
    expiresAt: string | null
    daysRemaining: number | null
    error: string | null
  } | null
  alertedStatus?: 'up' | 'down'
  createdAt: string
}

const COLLECTION = 'monitors'

const getDb = () => {
  if (!db) {
    throw new AppError(503, 'MONITOR_STORAGE_UNAVAILABLE', 'Firestore jest wymagany do korzystania z monitorów.')
  }
  return db
}

export const createMonitor = async (
  ownerEmail: string,
  input: { name: string; url: string; intervalSeconds: number },
) => {
  const normalizedEmail = ownerEmail.toLowerCase()
  try {
    await resolvePublicAddresses(input.url)
  } catch (error) {
    throw new AppError(
      400,
      'INVALID_MONITOR_URL',
      error instanceof Error ? error.message : 'Nie udało się zweryfikować adresu URL.',
    )
  }
  const firestore = getDb()
  const existing = await firestore
    .collection(COLLECTION)
    .where('ownerEmail', '==', normalizedEmail)
    .get()
  if (existing.size >= 10) throw new Error('Możesz dodać maksymalnie 10 monitorów.')

  const now = new Date().toISOString()
  const monitor: Monitor = {
    id: randomUUID(),
    ownerEmail: normalizedEmail,
    name: input.name.trim(),
    url: input.url,
    intervalSeconds: input.intervalSeconds,
    enabled: true,
    status: 'pending',
    consecutiveFailures: 0,
    responseTimeMs: null,
    statusCode: null,
    checkedAt: null,
    nextCheckAt: now,
    error: null,
    ssl: null,
    createdAt: now,
  }
  await firestore.collection(COLLECTION).doc(monitor.id).create(monitor)
  return monitor
}

export const listMonitors = async (ownerEmail: string) => {
  const snapshot = await getDb()
    .collection(COLLECTION)
    .where('ownerEmail', '==', ownerEmail.toLowerCase())
    .get()
  return snapshot.docs
    .map((document) => document.data() as Monitor)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
}

export const removeMonitor = async (ownerEmail: string, id: string) => {
  const firestore = getDb()
  const ref = firestore.collection(COLLECTION).doc(id)
  const snapshot = await ref.get()
  if (!snapshot.exists || snapshot.get('ownerEmail') !== ownerEmail.toLowerCase()) return false
  await firestore.recursiveDelete(ref)
  return true
}

export const getMonitorHistory = async (ownerEmail: string, id: string) => {
  const ref = getDb().collection(COLLECTION).doc(id)
  const monitor = await ref.get()
  if (!monitor.exists || monitor.get('ownerEmail') !== ownerEmail.toLowerCase()) return null
  const history = await ref.collection('history').orderBy('checkedAt', 'desc').limit(20).get()
  return history.docs.map((entry) => entry.data())
}

const sendAlert = async (email: string, subject: string, message: string) => {
  const apiKey = env.RESEND_API_KEY
  const from = env.ALERT_FROM_EMAIL
  if (!apiKey || !from) {
    throw new Error('Email alerts are not configured. Set RESEND_API_KEY and ALERT_FROM_EMAIL.')
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from, to: email, subject, text: message }),
    signal: AbortSignal.timeout(8000),
  })
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null)
    const details =
      body && typeof body === 'object' && 'message' in body && typeof body.message === 'string'
        ? body.message
        : body && typeof body === 'object' && 'error' in body && typeof body.error === 'string'
          ? body.error
          : null
    throw new Error(
      `Resend returned HTTP ${response.status}${details ? `: ${details.slice(0, 500)}` : '.'}`,
    )
  }
}

export const processDueMonitors = async () => {
  const firestore = getDb()
  const now = new Date().toISOString()
  const due = await firestore
    .collection(COLLECTION)
    .where('nextCheckAt', '<=', now)
    .limit(100)
    .get()

  const processDocument = async (document: FirebaseFirestore.QueryDocumentSnapshot) => {
    const ref = document.ref
    const claimed = await firestore.runTransaction(async (transaction) => {
      const current = await transaction.get(ref)
      const monitor = current.data() as Monitor | undefined
      if (!monitor?.enabled || monitor.nextCheckAt > now) return null
      transaction.update(ref, {
        nextCheckAt: new Date(Date.now() + monitor.intervalSeconds * 1000).toISOString(),
      })
      return monitor
    })
    if (!claimed) return

    try {
      let result = await checkMonitorUrl(claimed.url)
      for (let attempt = 1; result.status === 'down' && attempt < 3; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 2000))
        result = await checkMonitorUrl(claimed.url)
      }
      const consecutiveFailures = result.status === 'down' ? claimed.consecutiveFailures + 1 : 0
      const nextStatus =
        result.status === 'up' ? 'up' : consecutiveFailures >= 3 ? 'down' : claimed.status
      const updated = {
        status: nextStatus,
        consecutiveFailures,
        responseTimeMs: result.responseTimeMs,
        statusCode: result.statusCode,
        checkedAt: result.checkedAt,
        error: result.error,
        ssl: result.ssl,
      }
      const saved = await firestore.runTransaction(async (transaction) => {
        const current = await transaction.get(ref)
        if (!current.exists) return false
        transaction.update(ref, updated)
        transaction.set(ref.collection('history').doc(), result)
        return true
      })
      if (!saved) return

      if (nextStatus === 'down' && claimed.alertedStatus !== 'down') {
        const alertEmail = await getAlertEmail(claimed.ownerEmail)
        await sendAlert(
          alertEmail,
          `Awaria: ${claimed.name}`,
          `${claimed.name} (${claimed.url}) nie odpowiada. ${result.error ?? ''}`,
        )
        await ref.update({ alertedStatus: 'down' })
      } else if (result.status === 'up' && claimed.alertedStatus === 'down') {
        const alertEmail = await getAlertEmail(claimed.ownerEmail)
        await sendAlert(
          alertEmail,
          `Przywrócono: ${claimed.name}`,
          `${claimed.name} (${claimed.url}) ponownie odpowiada.`,
        )
        await ref.update({ alertedStatus: 'up' })
      }
      if (
        result.ssl &&
        ((!result.ssl.valid && claimed.ssl?.valid !== false) ||
          (result.ssl.valid &&
            result.ssl.daysRemaining !== null &&
            result.ssl.daysRemaining <= 14 &&
            (claimed.ssl?.daysRemaining === null ||
              claimed.ssl?.daysRemaining === undefined ||
              claimed.ssl.daysRemaining > 14)))
      ) {
        const detail = result.ssl.valid
          ? `Certyfikat SSL wygaśnie za ${result.ssl.daysRemaining} dni.`
          : `Certyfikat SSL dla ${claimed.name} jest nieważny.`
        const alertEmail = await getAlertEmail(claimed.ownerEmail)
        await sendAlert(alertEmail, `Uwaga SSL: ${claimed.name}`, detail)
      }
    } catch (error) {
      console.error('[monitor] Failed to process monitor check.', {
        monitorId: claimed.id,
        error,
      })
    }
  }

  for (let index = 0; index < due.docs.length; index += 10) {
    await Promise.all(due.docs.slice(index, index + 10).map(processDocument))
  }
}
