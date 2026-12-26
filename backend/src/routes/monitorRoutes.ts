import { Router } from 'express'
import { createMonitor, deleteMonitor, listMonitors, monitorHistory } from '../controllers/monitorController.js'
import { requireAuth } from '../middleware/auth.js'
import { requireTrustedOrigin } from '../middleware/requireTrustedOrigin.js'
import { dashboardMessageLimiter } from '../middleware/rateLimiters.js'

export const monitorRoutes = Router()

monitorRoutes.get('/monitors', requireAuth, listMonitors)
monitorRoutes.post('/monitors', requireTrustedOrigin, requireAuth, dashboardMessageLimiter, createMonitor)
monitorRoutes.get('/monitors/:id/history', requireAuth, monitorHistory)
monitorRoutes.delete('/monitors/:id', requireTrustedOrigin, requireAuth, dashboardMessageLimiter, deleteMonitor)
