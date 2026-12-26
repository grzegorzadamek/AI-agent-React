import type { NextFunction, Request, Response } from 'express'
import { z } from 'zod'
import {
  createMonitor as createMonitorRecord,
  getMonitorHistory,
  listMonitors as getMonitors,
  removeMonitor,
} from '../services/monitorService.js'
import { AppError } from '../utils/errors.js'

const createMonitorSchema = z.object({
  name: z.string().trim().min(1).max(80),
  url: z.string().trim().url().max(2048),
  intervalSeconds: z.union([z.literal(60), z.literal(300), z.literal(900)]).default(60),
})

export const listMonitors = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.email) throw new AppError(401, 'UNAUTHORIZED', 'User not authenticated')
    const monitors = await getMonitors(req.user.email)
    return res.json({ success: true, data: monitors })
  } catch (error) {
    return next(error)
  }
}

export const createMonitor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.email) throw new AppError(401, 'UNAUTHORIZED', 'User not authenticated')
    const parsed = createMonitorSchema.safeParse(req.body)
    if (!parsed.success) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'Podaj nazwę, poprawny adres URL i częstotliwość 1, 5 lub 15 minut.',
      )
    }

    const monitor = await createMonitorRecord(req.user.email, parsed.data)
    return res.status(201).json({ success: true, data: monitor })
  } catch (error) {
    if (error instanceof AppError) return next(error)
    if (error instanceof Error && error.message.includes('maksymalnie 10')) {
      return next(new AppError(409, 'MONITOR_LIMIT_REACHED', error.message))
    }
    return next(error)
  }
}

export const monitorHistory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.email) throw new AppError(401, 'UNAUTHORIZED', 'User not authenticated')
    const id = z.string().uuid().safeParse(req.params.id)
    if (!id.success) throw new AppError(400, 'VALIDATION_ERROR', 'Niepoprawny identyfikator monitora.')
    const history = await getMonitorHistory(req.user.email, id.data)
    if (!history) throw new AppError(404, 'MONITOR_NOT_FOUND', 'Monitor nie został znaleziony.')
    return res.json({ success: true, data: history })
  } catch (error) {
    return next(error)
  }
}

export const deleteMonitor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.email) throw new AppError(401, 'UNAUTHORIZED', 'User not authenticated')
    const id = z.string().uuid().safeParse(req.params.id)
    if (!id.success) throw new AppError(400, 'VALIDATION_ERROR', 'Niepoprawny identyfikator monitora.')
    const removed = await removeMonitor(req.user.email, id.data)
    if (!removed) throw new AppError(404, 'MONITOR_NOT_FOUND', 'Monitor nie został znaleziony.')
    return res.status(204).send()
  } catch (error) {
    return next(error)
  }
}
