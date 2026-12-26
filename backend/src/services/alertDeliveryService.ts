import { env } from '../config/env.js'

export const sendAlert = async (email: string, subject: string, message: string) => {
  const apiKey = env.RESEND_API_KEY
  const from = env.ALERT_FROM_EMAIL
  if (!apiKey || !from) {
    throw new Error('Email alerts are not configured. Set RESEND_API_KEY and ALERT_FROM_EMAIL.')
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from, to: email, subject, text: message }),
    signal: AbortSignal.timeout(8000),
  })
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null)
    const details =
      body && typeof body === 'object' && 'message' in body && typeof body.message === 'string'
        ? body.message
        : body && typeof body === 'object' && 'error' in body && typeof body.error === 'string'
          ? body.error
          : null
    throw new Error(`Resend returned HTTP ${response.status}${details ? `: ${details.slice(0, 500)}` : '.'}`)
  }
}
