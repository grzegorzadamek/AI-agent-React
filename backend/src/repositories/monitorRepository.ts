import { db } from '../config/firebase.js'
import type { Monitor, MonitorCheckResult } from '../types/monitor.js'
import { AppError } from '../utils/errors.js'

const COLLECTION = 'monitors'
const MIN_CHECK_INTERVAL_SECONDS = 300

const getDb = () => {
  if (!db) {
    throw new AppError(503, 'MONITOR_STORAGE_UNAVAILABLE', 'Firestore jest wymagany do korzystania z monitorów.')
  }
  return db
}

export const createMonitorRecord = async (monitor: Monitor) => {
  await getDb().collection(COLLECTION).doc(monitor.id).create(monitor)
}

export const listMonitorRecords = async (ownerEmail: string) => {
  const snapshot = await getDb().collection(COLLECTION).where('ownerEmail', '==', ownerEmail.toLowerCase()).get()
  return snapshot.docs
    .map((document) => document.data() as Monitor)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
}

export const deleteMonitorRecord = async (ownerEmail: string, id: string) => {
  const firestore = getDb()
  const ref = firestore.collection(COLLECTION).doc(id)
  const snapshot = await ref.get()
  if (!snapshot.exists || snapshot.get('ownerEmail') !== ownerEmail.toLowerCase()) return false
  await firestore.recursiveDelete(ref)
  return true
}

export const getMonitorHistoryRecords = async (ownerEmail: string, id: string) => {
  const ref = getDb().collection(COLLECTION).doc(id)
  const monitor = await ref.get()
  if (!monitor.exists || monitor.get('ownerEmail') !== ownerEmail.toLowerCase()) return null
  const history = await ref.collection('history').orderBy('checkedAt', 'desc').limit(20).get()
  return history.docs.map((entry) => entry.data())
}

export const getDueMonitorIds = async (now: string) => {
  const due = await getDb().collection(COLLECTION).where('nextCheckAt', '<=', now).limit(100).get()
  return due.docs.map((document) => document.id)
}

export const claimDueMonitor = async (id: string, now: string) => {
  const firestore = getDb()
  const ref = firestore.collection(COLLECTION).doc(id)
  return firestore.runTransaction(async (transaction) => {
    const current = await transaction.get(ref)
    const monitor = current.data() as Monitor | undefined
    if (!monitor?.enabled || monitor.nextCheckAt > now) return null
    transaction.update(ref, {
      nextCheckAt: new Date(
        Date.now() + Math.max(monitor.intervalSeconds, MIN_CHECK_INTERVAL_SECONDS) * 1000,
      ).toISOString(),
    })
    return monitor
  })
}

export const saveMonitorCheck = async (
  id: string,
  update: Pick<
    Monitor,
    'status' | 'consecutiveFailures' | 'responseTimeMs' | 'statusCode' | 'checkedAt' | 'error' | 'ssl'
  >,
  result: MonitorCheckResult,
) => {
  const ref = getDb().collection(COLLECTION).doc(id)
  return getDb().runTransaction(async (transaction) => {
    const current = await transaction.get(ref)
    if (!current.exists) return false
    transaction.update(ref, update)
    transaction.set(ref.collection('history').doc(), result)
    return true
  })
}

export const saveAlertedStatus = async (id: string, status: 'up' | 'down') => {
  const ref = getDb().collection(COLLECTION).doc(id)
  return getDb().runTransaction(async (transaction) => {
    const current = await transaction.get(ref)
    if (!current.exists) return false
    transaction.update(ref, { alertedStatus: status })
    return true
  })
}
