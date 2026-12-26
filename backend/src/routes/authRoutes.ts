import { Router } from 'express'
import {
  dashboard,
  dashboardMessage,
  googleCallback,
  googleLogin,
  logout,
  me,
  publicDashboardMessage,
  refresh,
} from '../controllers/authController.js'
import { requireAuth } from '../middleware/auth.js'
import { requireTrustedOrigin } from '../middleware/requireTrustedOrigin.js'
import {
  authLimiter,
  dashboardMessageLimiter,
  publicMessageLimiter,
  refreshLimiter,
} from '../middleware/rateLimiters.js'

export const authRoutes = Router()

authRoutes.get('/auth/google/login', authLimiter, googleLogin)
authRoutes.get('/auth/google/callback', authLimiter, googleCallback)
authRoutes.post('/auth/refresh', requireTrustedOrigin, refreshLimiter, refresh)
authRoutes.get('/public/message', publicMessageLimiter, publicDashboardMessage)
authRoutes.post('/auth/logout', requireTrustedOrigin, authLimiter, logout)
authRoutes.get('/me', requireAuth, me)
authRoutes.get('/dashboard', requireAuth, dashboard)
authRoutes.post('/dashboard/message', requireTrustedOrigin, requireAuth, dashboardMessageLimiter, dashboardMessage)
