import { randomUUID } from 'node:crypto'
import { checkMonitorUrl, resolvePublicAddresses } from './monitorChecker.js'
import { getAlertEmail } from './notificationSettingsService.js'
import { AppError } from '../utils/errors.js'
import type { Monitor } from '../types/monitor.js'
import {
  claimDueMonitor,
  createMonitorRecord,
  deleteMonitorRecord,
  getDueMonitorIds,
  getMonitorHistoryRecords,
  listMonitorRecords,
  saveAlertedStatus,
  saveMonitorCheck,
} from '../repositories/monitorRepository.js'
import { sendAlert } from './alertDeliveryService.js'

export type { Monitor } from '../types/monitor.js'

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
  const existing = await listMonitorRecords(normalizedEmail)
  if (existing.length >= 10) {
    throw new AppError(409, 'MONITOR_LIMIT_REACHED', 'Możesz dodać maksymalnie 10 monitorów.')
  }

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
  await createMonitorRecord(monitor)
  return monitor
}

export const listMonitors = listMonitorRecords
export const removeMonitor = deleteMonitorRecord
export const getMonitorHistory = getMonitorHistoryRecords

export const processDueMonitors = async () => {
  const now = new Date().toISOString()
  const dueMonitorIds = await getDueMonitorIds(now)
  const processingErrors: unknown[] = []

  const processMonitor = async (monitorId: string) => {
    const claimed = await claimDueMonitor(monitorId, now)
    if (!claimed) return

    try {
      let result = await checkMonitorUrl(claimed.url)
      for (let attempt = 1; result.status === 'down' && attempt < 3; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 2000))
        result = await checkMonitorUrl(claimed.url)
      }
      const consecutiveFailures = result.status === 'down' ? claimed.consecutiveFailures + 1 : 0
      const nextStatus = result.status === 'up' ? 'up' : consecutiveFailures >= 3 ? 'down' : claimed.status
      const updated = {
        status: nextStatus,
        consecutiveFailures,
        responseTimeMs: result.responseTimeMs,
        statusCode: result.statusCode,
        checkedAt: result.checkedAt,
        error: result.error,
        ssl: result.ssl,
      }
      const saved = await saveMonitorCheck(claimed.id, updated, result)
      if (!saved) return

      if (nextStatus === 'down' && claimed.alertedStatus !== 'down') {
        const alertEmail = await getAlertEmail(claimed.ownerEmail)
        await sendAlert(
          alertEmail,
          `Awaria: ${claimed.name}`,
          `${claimed.name} (${claimed.url}) nie odpowiada. ${result.error ?? ''}`,
        )
        await saveAlertedStatus(claimed.id, 'down')
      } else if (result.status === 'up' && claimed.alertedStatus === 'down') {
        const alertEmail = await getAlertEmail(claimed.ownerEmail)
        await sendAlert(
          alertEmail,
          `Przywrócono: ${claimed.name}`,
          `${claimed.name} (${claimed.url}) ponownie odpowiada.`,
        )
        await saveAlertedStatus(claimed.id, 'up')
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
      processingErrors.push(error)
    }
  }

  for (let index = 0; index < dueMonitorIds.length; index += 10) {
    await Promise.all(dueMonitorIds.slice(index, index + 10).map(processMonitor))
  }

  if (processingErrors.length > 0) {
    throw new AggregateError(
      processingErrors,
      `Failed to process ${processingErrors.length} monitor check(s).`,
    )
  }
}
