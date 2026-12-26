import { Router } from 'express'
import { getNotificationSettings, updateNotificationSettings } from '../controllers/notificationController.js'
import { requireAuth } from '../middleware/auth.js'
import { requireTrustedOrigin } from '../middleware/requireTrustedOrigin.js'
import { dashboardMessageLimiter } from '../middleware/rateLimiters.js'

export const notificationRoutes = Router()

notificationRoutes.get('/notification-settings', requireAuth, getNotificationSettings)
notificationRoutes.put(
  '/notification-settings',
  requireTrustedOrigin,
  requireAuth,
  dashboardMessageLimiter,
  updateNotificationSettings,
)
