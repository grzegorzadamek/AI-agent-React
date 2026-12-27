import { Router, type RequestHandler } from 'express'
import { requireCloudflareWorker } from '../middleware/requireCloudflareWorker.js'
import { requireGitHubActionsWorker } from '../middleware/requireGitHubActionsWorker.js'
import { processDueMonitors } from '../services/monitorService.js'

export const workerRoutes = Router()

const runMonitorChecks: RequestHandler = async (_req, res, next) => {
  try {
    await processDueMonitors()
    return res.json({ success: true })
  } catch (error) {
    return next(error)
  }
}

workerRoutes.post('/internal/monitor-check', requireGitHubActionsWorker, runMonitorChecks)
workerRoutes.post(
  '/internal/cloudflare-monitor-check',
  requireCloudflareWorker,
  runMonitorChecks,
)
