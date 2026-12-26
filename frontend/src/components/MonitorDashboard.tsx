import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import {
  addMonitor,
  deleteMonitor,
  fetchMonitorHistory,
  fetchMonitors,
  fetchNotificationSettings,
  updateNotificationSettings,
} from '../lib/apiClient'
import type { Monitor, MonitorCheck } from '../types'

const formatDate = (date: string | null, locale: string) =>
  date
    ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(
        new Date(date),
      )
    : '—'

const statusStyles: Record<Monitor['status'], string> = {
  up: 'bg-emerald-400/10 text-emerald-300',
  down: 'bg-rose-400/10 text-rose-300',
  pending: 'bg-amber-400/10 text-amber-200',
}

function CollapseChevron({ isOpen }: { isOpen: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      className={`h-5 w-5 shrink-0 text-zinc-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
    >
      <path
        d="m5 7.5 5 5 5-5"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
      />
    </svg>
  )
}

function ResponseTimeChart({ checks }: { checks: MonitorCheck[] }) {
  const { t, i18n } = useTranslation()
  const orderedChecks = [...checks].sort(
    (left, right) => Date.parse(left.checkedAt) - Date.parse(right.checkedAt),
  )
  const measured = orderedChecks.filter((check) => check.responseTimeMs !== null)
  if (!measured.length) {
    return <p className="text-xs text-zinc-400">{t('monitors.noResponseData')}</p>
  }

  const width = 600
  const height = 180
  const left = 48
  const right = 588
  const top = 18
  const bottom = 132
  const maxTime = Date.parse(orderedChecks.at(-1)!.checkedAt)
  const minTime = Date.parse(orderedChecks[0].checkedAt)
  const maxLatency = Math.max(...measured.map((check) => check.responseTimeMs ?? 0), 1)
  const chartMax = Math.max(Math.ceil(maxLatency / 50) * 50, 50)
  const timeRange = maxTime - minTime
  const points = orderedChecks.map((check, index) => {
    const timePosition =
      timeRange > 0
        ? (Date.parse(check.checkedAt) - minTime) / timeRange
        : orderedChecks.length > 1
          ? index / (orderedChecks.length - 1)
          : 0.5
    const latency = check.responseTimeMs
    return {
      check,
      x: left + timePosition * (right - left),
      y: latency === null ? null : bottom - (latency / chartMax) * (bottom - top),
    }
  })

  const segments: (typeof points)[] = []
  for (const point of points) {
    if (point.y === null) {
      if (segments.at(-1)?.length) segments.push([])
      continue
    }
    if (!segments.length) segments.push([])
    segments.at(-1)!.push(point)
  }

  return (
    <div>
      <p className="mb-2 text-xs font-medium text-zinc-300">{t('monitors.responseTimeChart')}</p>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={t('monitors.responseTimeChart')}
        className="h-44 w-full overflow-visible"
      >
        {[0, 0.5, 1].map((fraction) => {
          const y = bottom - fraction * (bottom - top)
          return (
            <g key={fraction}>
              <line
                x1={left}
                x2={right}
                y1={y}
                y2={y}
                stroke="rgb(82 82 91)"
                strokeDasharray="3 5"
              />
              <text x={left - 8} y={y + 4} textAnchor="end" className="fill-zinc-500 text-[10px]">
                {Math.round(chartMax * fraction)} ms
              </text>
            </g>
          )
        })}
        {segments
          .filter((segment) => segment.length > 1)
          .map((segment) => (
            <polyline
              key={segment[0].check.checkedAt}
              points={segment.map(({ x, y }) => `${x},${y}`).join(' ')}
              fill="none"
              stroke="rgb(34 211 238)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        {points.map(({ check, x, y }) =>
          y === null ? null : (
            <circle
              key={check.checkedAt}
              cx={x}
              cy={y}
              r="4"
              fill={check.status === 'up' ? 'rgb(52 211 153)' : 'rgb(251 113 133)'}
              stroke="rgb(24 24 27)"
              strokeWidth="2"
            >
              <title>
                {`${check.responseTimeMs} ms · ${t(`monitors.status.${check.status}`)} · ${formatDate(check.checkedAt, i18n.language)}`}
              </title>
            </circle>
          ),
        )}
      </svg>
    </div>
  )
}

function MonitorHistory({
  monitorId,
  isOpen,
  onToggle,
}: {
  monitorId: string
  isOpen: boolean
  onToggle: () => void
}) {
  const { t, i18n } = useTranslation()
  const historyQuery = useQuery({
    queryKey: ['monitor-history', monitorId],
    queryFn: () => fetchMonitorHistory(monitorId),
    enabled: isOpen,
    retry: false,
  })

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={onToggle}
        className="text-xs font-medium text-cyan-300 hover:text-cyan-200"
      >
        {isOpen ? t('monitors.hideHistory') : t('monitors.showHistory')}
      </button>
      {isOpen && (
        <div className="mt-2 space-y-2 rounded-xl bg-zinc-950 p-3">
          {historyQuery.isLoading ? (
            <p className="text-xs text-zinc-400">{t('monitors.historyLoading')}</p>
          ) : historyQuery.isError ? (
            <p role="alert" className="text-xs text-rose-300">
              {t('monitors.historyError')}
            </p>
          ) : historyQuery.data?.length ? (
            <>
              <ResponseTimeChart checks={historyQuery.data} />
              <div className="space-y-2 border-t border-zinc-800 pt-3">
                {historyQuery.data.map((check) => (
                  <div
                    key={`${monitorId}-${check.checkedAt}`}
                    className="flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <span className={check.status === 'up' ? 'text-emerald-300' : 'text-rose-300'}>
                      {t(`monitors.status.${check.status}`)}
                      {check.statusCode ? ` · HTTP ${check.statusCode}` : ''}
                    </span>
                    <span className="text-zinc-500">
                      {formatDate(check.checkedAt, i18n.language)}
                      {check.responseTimeMs !== null ? ` · ${check.responseTimeMs} ms` : ''}
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-xs text-zinc-400">{t('monitors.noHistory')}</p>
          )}
        </div>
      )}
    </div>
  )
}

function AlertEmailSettings() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [isOpen, setIsOpen] = useState(false)
  const [editedAlertEmail, setEditedAlertEmail] = useState<string | null>(null)
  const settingsQuery = useQuery({
    queryKey: ['notification-settings'],
    queryFn: fetchNotificationSettings,
    retry: false,
  })
  const updateMutation = useMutation({
    mutationFn: updateNotificationSettings,
    onSuccess: (settings) => {
      setEditedAlertEmail(settings.alertEmail)
      queryClient.setQueryData(['notification-settings'], settings)
    },
  })
  const alertEmail = editedAlertEmail ?? settingsQuery.data?.alertEmail ?? ''

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    updateMutation.mutate(alertEmail)
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-3xl border border-zinc-800 bg-zinc-900 p-6">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="alert-email-content"
        onClick={() => setIsOpen((open) => !open)}
        className="flex w-full items-center justify-between gap-4 text-left"
      >
        <span>
          <span role="heading" aria-level={3} className="block text-lg font-semibold text-zinc-100">
            {t('monitors.alertEmailTitle')}
          </span>
          <span className="mt-1 block text-sm text-zinc-400">
            {t('monitors.alertEmailDescription')}
          </span>
        </span>
        <CollapseChevron isOpen={isOpen} />
      </button>
      <fieldset
        id="alert-email-content"
        hidden={!isOpen}
        disabled={!isOpen}
        className="mt-4 space-y-4 border-0 p-0"
      >
        <legend className="sr-only">{t('monitors.alertEmailTitle')}</legend>
        {settingsQuery.isError ? (
          <p role="alert" className="text-sm text-rose-300">
            {t('monitors.alertSettingsLoadError')}
          </p>
        ) : (
          <>
            {settingsQuery.data && (
              <p className="text-xs text-zinc-500">
                {t('monitors.alertEmailDefault', { email: settingsQuery.data.loginEmail })}
              </p>
            )}
            <label className="block text-sm text-zinc-300">
              {t('monitors.alertEmailLabel')}
              <input
                required
                type="email"
                maxLength={254}
                value={alertEmail}
                disabled={!isOpen || settingsQuery.isLoading}
                onChange={(event) => setEditedAlertEmail(event.target.value)}
                placeholder={settingsQuery.data?.loginEmail ?? ''}
                className="mt-2 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-zinc-100 outline-none transition focus:border-zinc-500 disabled:opacity-50"
              />
            </label>
            {settingsQuery.data && !settingsQuery.data.emailDeliveryConfigured && (
              <p role="status" className="text-sm text-amber-200">
                {t('monitors.emailDeliveryNotConfigured')}
              </p>
            )}
            {updateMutation.error instanceof Error && (
              <p role="alert" className="text-sm text-rose-300">
                {updateMutation.error.message}
              </p>
            )}
            {updateMutation.isSuccess && (
              <p role="status" className="text-sm text-emerald-300">
                {t('monitors.alertEmailSaved')}
              </p>
            )}
            <button
              type="submit"
              disabled={
                !isOpen || settingsQuery.isLoading || updateMutation.isPending || !alertEmail.trim()
              }
              className="rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {updateMutation.isPending
                ? t('monitors.savingAlertEmail')
                : t('monitors.saveAlertEmail')}
            </button>
          </>
        )}
      </fieldset>
    </form>
  )
}

export function MonitorDashboard() {
  const { t, i18n } = useTranslation()
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [intervalSeconds, setIntervalSeconds] = useState(60)
  const [isAddFormOpen, setIsAddFormOpen] = useState(true)
  const [openHistoryMonitorId, setOpenHistoryMonitorId] = useState<string | null>(null)

  const monitorsQuery = useQuery({
    queryKey: ['monitors'],
    queryFn: fetchMonitors,
    refetchInterval: 15_000,
    retry: false,
  })

  const addMutation = useMutation({
    mutationFn: addMonitor,
    onSuccess: async () => {
      setName('')
      setUrl('')
      await queryClient.invalidateQueries({ queryKey: ['monitors'] })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteMonitor,
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: ['monitors'] }),
  })

  const monitors = monitorsQuery.data ?? []
  const upCount = monitors.filter((monitor) => monitor.status === 'up').length
  const downCount = monitors.filter((monitor) => monitor.status === 'down').length
  const downMonitors = monitors.filter((monitor) => monitor.status === 'down')
  const measured = monitors.filter((monitor) => monitor.responseTimeMs !== null)
  const averageMs = measured.length
    ? Math.round(
        measured.reduce((sum, monitor) => sum + (monitor.responseTimeMs ?? 0), 0) / measured.length,
      )
    : null
  const errorMessage =
    addMutation.error instanceof Error
      ? addMutation.error.message
      : deleteMutation.error instanceof Error
        ? deleteMutation.error.message
        : null

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    addMutation.mutate({ name, url, intervalSeconds })
  }

  const openMonitorHistory = (monitorId: string) => {
    setOpenHistoryMonitorId(monitorId)
    requestAnimationFrame(() => {
      document.getElementById(`monitor-${monitorId}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
    })
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-zinc-400">
            {t('monitors.eyebrow')}
          </p>
          <h2 className="mt-2 text-3xl font-semibold text-zinc-100">{t('monitors.title')}</h2>
          <p className="mt-2 text-sm text-zinc-400">{t('monitors.description')}</p>
        </div>
        <p className="text-sm text-zinc-400">{t('monitors.refresh')}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: t('monitors.total'),
            value: monitorsQuery.isLoading ? '…' : monitors.length,
            isAlert: false,
          },
          {
            label: t('monitors.online'),
            value: monitorsQuery.isLoading ? '…' : upCount,
            isAlert: false,
          },
          {
            label: t('monitors.offline'),
            value: monitorsQuery.isLoading ? '…' : downCount,
            isAlert: true,
          },
          {
            label: t('monitors.averageLatency'),
            value: monitorsQuery.isLoading ? '…' : averageMs === null ? '—' : `${averageMs} ms`,
            isAlert: false,
          },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
            <p className="text-sm text-zinc-400">{stat.label}</p>
            <p
              className={`mt-2 text-3xl font-semibold ${stat.isAlert ? 'text-rose-400' : 'text-zinc-100'}`}
            >
              {stat.value}
            </p>
            {stat.isAlert && downMonitors.length > 0 && (
              <ul className="mt-2 space-y-1">
                {downMonitors.map((monitor) => (
                  <li key={monitor.id}>
                    <button
                      type="button"
                      onClick={() => openMonitorHistory(monitor.id)}
                      className="text-left text-sm text-rose-300 underline decoration-rose-300/40 underline-offset-2 hover:text-rose-200"
                    >
                      {monitor.name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>

      <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-6">
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-zinc-100">{t('monitors.listTitle')}</h3>
          {downCount > 0 && (
            <span className="rounded-full bg-rose-400/10 px-3 py-1 text-xs text-rose-300">
              {t('monitors.downCount', { count: downCount })}
            </span>
          )}
        </div>
        {monitorsQuery.isLoading ? (
          <p className="py-10 text-center text-sm text-zinc-400">{t('monitors.loading')}</p>
        ) : monitorsQuery.isError ? (
          <p role="alert" className="py-10 text-center text-sm text-rose-300">
            {t('monitors.loadError')}
          </p>
        ) : monitors.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-700 px-5 py-10 text-center">
            <p className="font-medium text-zinc-200">{t('monitors.emptyTitle')}</p>
            <p className="mt-2 text-sm text-zinc-400">{t('monitors.emptyDescription')}</p>
          </div>
        ) : (
          <ul className="divide-y divide-zinc-800">
            {monitors.map((monitor) => (
              <li
                id={`monitor-${monitor.id}`}
                key={monitor.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-zinc-100">{monitor.name}</p>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[monitor.status]}`}
                    >
                      {monitor.status === 'pending' && monitor.consecutiveFailures > 0
                        ? t('monitors.status.retrying', {
                            count: monitor.consecutiveFailures,
                          })
                        : t(`monitors.status.${monitor.status}`)}
                    </span>
                  </div>
                  <a
                    href={monitor.url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 block truncate text-sm text-cyan-300 hover:text-cyan-200"
                  >
                    {monitor.url}
                  </a>
                  <p className="mt-2 text-xs text-zinc-500">
                    {monitor.checkedAt
                      ? t('monitors.checkedAt', {
                          date: formatDate(monitor.checkedAt, i18n.language),
                        })
                      : t('monitors.awaitingCheck')}
                    {monitor.responseTimeMs !== null && ` · ${monitor.responseTimeMs} ms`}
                  </p>
                  {monitor.error && (
                    <p
                      className={`mt-1 text-xs ${monitor.status === 'down' ? 'text-rose-300' : 'text-amber-200'}`}
                    >
                      {monitor.error}
                    </p>
                  )}
                  {monitor.ssl && (
                    <p
                      className={`mt-1 text-xs ${monitor.ssl.valid ? 'text-emerald-300' : 'text-amber-200'}`}
                    >
                      {monitor.ssl.valid && monitor.ssl.daysRemaining !== null
                        ? t('monitors.sslValid', { days: monitor.ssl.daysRemaining })
                        : t('monitors.sslInvalid')}
                    </p>
                  )}
                  {monitor.ssl && !monitor.ssl.valid && monitor.ssl.error && (
                    <p className="mt-1 text-xs text-amber-200">{monitor.ssl.error}</p>
                  )}
                  <MonitorHistory
                    monitorId={monitor.id}
                    isOpen={openHistoryMonitorId === monitor.id}
                    onToggle={() =>
                      setOpenHistoryMonitorId((current) =>
                        current === monitor.id ? null : monitor.id,
                      )
                    }
                  />
                </div>
                <button
                  type="button"
                  disabled={deleteMutation.isPending}
                  onClick={() => deleteMutation.mutate(monitor.id)}
                  className="self-start rounded-xl border border-zinc-700 px-3 py-2 text-sm text-zinc-300 transition hover:border-rose-400/50 hover:text-rose-300 disabled:opacity-50 sm:self-center"
                >
                  {t('monitors.remove')}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid gap-5 md:grid-cols-2 md:items-start">
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-zinc-800 bg-zinc-900 p-6"
        >
          <button
            type="button"
            aria-expanded={isAddFormOpen}
            aria-controls="add-monitor-content"
            onClick={() => setIsAddFormOpen((open) => !open)}
            className="flex w-full items-center justify-between gap-4 text-left"
          >
            <span role="heading" aria-level={3} className="text-lg font-semibold text-zinc-100">
              {t('monitors.addTitle')}
            </span>
            <CollapseChevron isOpen={isAddFormOpen} />
          </button>
          <fieldset
            id="add-monitor-content"
            hidden={!isAddFormOpen}
            disabled={!isAddFormOpen}
            className="mt-4 space-y-4 border-0 p-0"
          >
            <legend className="sr-only">{t('monitors.addTitle')}</legend>
            <p className="mt-1 text-sm text-zinc-400">{t('monitors.limit')}</p>
            <label className="block text-sm text-zinc-300">
              {t('monitors.name')}
              <input
                required
                maxLength={80}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={t('monitors.namePlaceholder')}
                className="mt-2 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-zinc-100 outline-none transition focus:border-zinc-500"
              />
            </label>
            <label className="block text-sm text-zinc-300">
              {t('monitors.url')}
              <input
                required
                type="url"
                maxLength={2048}
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                placeholder="https://example.com"
                className="mt-2 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-zinc-100 outline-none transition focus:border-zinc-500"
              />
            </label>
            <label className="block text-sm text-zinc-300">
              {t('monitors.interval')}
              <select
                value={intervalSeconds}
                onChange={(event) => setIntervalSeconds(Number(event.target.value))}
                className="mt-2 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-zinc-100 outline-none focus:border-zinc-500"
              >
                <option value={60}>{t('monitors.oneMinute')}</option>
                <option value={300}>{t('monitors.fiveMinutes')}</option>
                <option value={900}>{t('monitors.fifteenMinutes')}</option>
              </select>
            </label>
            {errorMessage && (
              <p role="alert" className="text-sm text-rose-300">
                {errorMessage}
              </p>
            )}
            {monitorsQuery.isError && (
              <p role="alert" className="text-sm text-rose-300">
                {t('monitors.loadError')}
              </p>
            )}
            <button
              type="submit"
              disabled={addMutation.isPending || monitors.length >= 10}
              className="w-full rounded-xl bg-zinc-200 px-4 py-3 font-semibold text-zinc-950 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {addMutation.isPending ? t('monitors.adding') : t('monitors.add')}
            </button>
          </fieldset>
        </form>
        <AlertEmailSettings />
      </div>
    </section>
  )
}
