import type { NextFunction, Request, Response } from 'express'
import { z } from 'zod'
import { env } from '../config/env.js'
import { getAlertEmail, saveAlertEmail } from '../services/notificationSettingsService.js'
import { AppError } from '../utils/errors.js'

const alertEmailSchema = z.object({
  alertEmail: z.string().trim().email().max(254),
})

export const getNotificationSettings = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.user?.email) throw new AppError(401, 'UNAUTHORIZED', 'User not authenticated')
    const alertEmail = await getAlertEmail(req.user.email)
    return res.json({
      success: true,
      data: {
        alertEmail,
        emailDeliveryConfigured: Boolean(env.RESEND_API_KEY && env.ALERT_FROM_EMAIL),
      },
    })
  } catch (error) {
    return next(error)
  }
}

export const updateNotificationSettings = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.user?.email) throw new AppError(401, 'UNAUTHORIZED', 'User not authenticated')
    const parsed = alertEmailSchema.safeParse(req.body)
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Podaj poprawny adres e-mail do alertów.')
    }

    const alertEmail = await saveAlertEmail(req.user.email, parsed.data.alertEmail)
    return res.json({
      success: true,
      data: {
        alertEmail,
        emailDeliveryConfigured: Boolean(env.RESEND_API_KEY && env.ALERT_FROM_EMAIL),
      },
    })
  } catch (error) {
    return next(error)
  }
}
