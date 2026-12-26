import { processDueMonitors } from './services/monitorService.js'

const POLL_INTERVAL_MS = 15_000
let stopping = false
let currentRun: Promise<void> | null = null

const run = async () => {
  if (stopping || currentRun) return currentRun
  currentRun = processDueMonitors()
    .catch((error) => {
      console.error('[monitor-worker] Poll failed.', error)
    })
    .finally(() => {
      currentRun = null
    })
  return currentRun
}

console.info(`[monitor-worker] Started; polling every ${POLL_INTERVAL_MS / 1000}s.`)
void run()
const interval = setInterval(() => void run(), POLL_INTERVAL_MS)

const shutdown = async () => {
  if (stopping) return
  stopping = true
  clearInterval(interval)
  await currentRun
  console.info('[monitor-worker] Stopped gracefully.')
  process.exit(0)
}

process.once('SIGTERM', () => void shutdown())
process.once('SIGINT', () => void shutdown())
