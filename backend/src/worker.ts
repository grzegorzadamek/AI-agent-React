import { processDueMonitors } from './services/monitorService.js'

const POLL_INTERVAL_MS = 15_000
let running = false

const run = async () => {
  if (running) return
  running = true
  try {
    await processDueMonitors()
  } catch (error) {
    console.error('[monitor-worker] Poll failed.', error)
  } finally {
    running = false
  }
}

console.info(`[monitor-worker] Started; polling every ${POLL_INTERVAL_MS / 1000}s.`)
void run()
setInterval(() => void run(), POLL_INTERVAL_MS)
