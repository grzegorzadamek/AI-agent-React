import { useTranslation } from 'react-i18next'
import type { Monitor } from '../../types'
import { formatDate } from '../../utils/formatDate'
import { MonitorHistory } from './MonitorHistory'

const statusStyles: Record<Monitor['status'], { badge: string; dot: string; accent: string }> = {
  up: {
    badge: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300',
    dot: 'bg-emerald-400 shadow-[0_0_10px_rgb(52_211_153/0.65)]',
    accent: 'bg-emerald-400',
  },
  down: {
    badge: 'border-rose-400/20 bg-rose-400/10 text-rose-300',
    dot: 'bg-rose-400 shadow-[0_0_10px_rgb(251_113_133/0.65)]',
    accent: 'bg-rose-400',
  },
  pending: {
    badge: 'border-amber-300/20 bg-amber-300/10 text-amber-200',
    dot: 'bg-amber-300 shadow-[0_0_10px_rgb(252_211_77/0.55)]',
    accent: 'bg-amber-300',
  },
}

type MonitorListProps = {
  monitors: Monitor[]
  downCount: number
  isLoading: boolean
  isError: boolean
  isDeleting: boolean
  openHistoryMonitorId: string | null
  onToggleHistory: (monitorId: string) => void
  onDelete: (monitorId: string) => void
}

export function MonitorList({
  monitors,
  downCount,
  isLoading,
  isError,
  isDeleting,
  openHistoryMonitorId,
  onToggleHistory,
  onDelete,
}: MonitorListProps) {
  const { t } = useTranslation()

  return (
    <section className="overflow-hidden rounded-[1.75rem] border border-white/[0.08] bg-gradient-to-br from-zinc-900 via-zinc-900 to-slate-950 shadow-2xl shadow-black/20">
      <header className="flex flex-col gap-4 border-b border-white/[0.07] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <div className="flex min-w-0 items-center gap-4">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-cyan-300/15 bg-cyan-300/[0.08] text-cyan-200 shadow-inner shadow-cyan-200/[0.04]">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-6 w-6">
              <circle cx="12" cy="12" r="8.75" stroke="currentColor" strokeWidth="1.5" />
              <path
                d="M3.7 12h16.6M12 3.25c2.1 2.3 3.15 5.22 3.15 8.75S14.1 18.45 12 20.75C9.9 18.45 8.85 15.53 8.85 12S9.9 5.55 12 3.25Z"
                stroke="currentColor"
                strokeWidth="1.5"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="text-lg font-semibold tracking-tight text-white sm:text-xl">
                {t('monitors.listTitle')}
              </h3>
              <span className="rounded-lg border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-xs font-medium tabular-nums text-zinc-300">
                {isLoading ? '…' : monitors.length}
              </span>
            </div>
            <p className="mt-1 text-sm text-zinc-400">{t('monitors.listDescription')}</p>
          </div>
        </div>
        {!isLoading && !isError && monitors.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/15 bg-emerald-400/[0.06] px-3 py-1.5 text-xs font-medium text-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {t('monitors.online')}: {monitors.filter((monitor) => monitor.status === 'up').length}
            </span>
            {downCount > 0 && (
              <span className="inline-flex items-center gap-2 rounded-full border border-rose-400/20 bg-rose-400/[0.07] px-3 py-1.5 text-xs font-medium text-rose-200">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                {t('monitors.downCount', { count: downCount })}
              </span>
            )}
          </div>
        )}
      </header>
      <div className="p-3 sm:p-5">
        {isLoading ? (
          <div role="status" aria-label={t('monitors.loading')} className="space-y-3 py-1">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="flex animate-pulse items-center gap-4 rounded-2xl border border-white/[0.05] bg-white/[0.02] p-5"
              >
                <span className="h-10 w-10 rounded-xl bg-white/[0.06]" />
                <span className="flex-1 space-y-2">
                  <span className="block h-3 w-1/3 rounded bg-white/[0.07]" />
                  <span className="block h-3 w-2/3 rounded bg-white/[0.05]" />
                </span>
              </div>
            ))}
          </div>
        ) : isError ? (
          <p
            role="alert"
            className="rounded-2xl border border-rose-400/20 bg-rose-400/[0.06] px-5 py-8 text-center text-sm text-rose-200"
          >
            {t('monitors.loadError')}
          </p>
        ) : monitors.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.015] px-5 py-12 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-white/[0.08] bg-white/[0.04] text-zinc-400">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-6 w-6">
                <circle cx="12" cy="12" r="8.75" stroke="currentColor" strokeWidth="1.5" />
                <path d="M3.7 12h16.6M12 3.25v17.5" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </div>
            <p className="mt-4 font-medium text-zinc-100">{t('monitors.emptyTitle')}</p>
            <p className="mx-auto mt-1.5 max-w-sm text-sm leading-6 text-zinc-400">
              {t('monitors.emptyDescription')}
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {monitors.map((monitor) => (
              <MonitorListItem
                key={monitor.id}
                monitor={monitor}
                isDeleting={isDeleting}
                isHistoryOpen={openHistoryMonitorId === monitor.id}
                onToggleHistory={() => onToggleHistory(monitor.id)}
                onDelete={() => onDelete(monitor.id)}
              />
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

function MonitorListItem({
  monitor,
  isDeleting,
  isHistoryOpen,
  onToggleHistory,
  onDelete,
}: {
  monitor: Monitor
  isDeleting: boolean
  isHistoryOpen: boolean
  onToggleHistory: () => void
  onDelete: () => void
}) {
  const { t, i18n } = useTranslation()
  const statusStyle = statusStyles[monitor.status]

  return (
    <li
      id={`monitor-${monitor.id}`}
      className="group relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 transition duration-200 hover:border-white/[0.13] hover:bg-white/[0.04] sm:flex-row sm:items-start sm:p-5"
    >
      <span
        aria-hidden="true"
        className={`absolute inset-y-4 left-0 w-0.5 rounded-full opacity-80 ${statusStyle.accent}`}
      />
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/[0.07] bg-zinc-950/70 text-zinc-300">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
          <path
            d="M4.5 7.5h15v11h-15zM4.5 10.5h15M8 5v5M16 5v5"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
          />
          <circle cx="8" cy="14" r=".75" fill="currentColor" />
          <circle cx="12" cy="14" r=".75" fill="currentColor" />
          <circle cx="16" cy="14" r=".75" fill="currentColor" />
        </svg>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <p className="max-w-full truncate font-semibold tracking-tight text-zinc-100">
            {monitor.name}
          </p>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${statusStyle.badge}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
            {monitor.status === 'pending' && monitor.consecutiveFailures > 0
              ? t('monitors.status.retrying', { count: monitor.consecutiveFailures })
              : t(`monitors.status.${monitor.status}`)}
          </span>
        </div>
        <a
          href={monitor.url}
          target="_blank"
          rel="noreferrer"
          className="mt-1.5 inline-flex max-w-full items-center gap-1.5 text-sm text-zinc-400 transition hover:text-cyan-200"
        >
          <span className="truncate">{monitor.url}</span>
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="none"
            className="h-3.5 w-3.5 shrink-0 opacity-60"
          >
            <path
              d="M6.5 3.5h6v6M12.25 3.75 7 9M12 8.5v3a1 1 0 0 1-1 1H4.5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.25"
            />
          </svg>
        </a>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-zinc-500">
          <span className="inline-flex items-center gap-1.5">
            <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5">
              <circle cx="8" cy="8" r="5.75" stroke="currentColor" strokeWidth="1.25" />
              <path
                d="M8 4.75V8l2.25 1.5"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.25"
              />
            </svg>
            {monitor.checkedAt
              ? t('monitors.checkedAt', { date: formatDate(monitor.checkedAt, i18n.language) })
              : t('monitors.awaitingCheck')}
          </span>
          {monitor.responseTimeMs !== null && (
            <span className="inline-flex items-center gap-1.5 tabular-nums text-zinc-300">
              <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5">
                <path
                  d="M2.5 8h2l1.25-3 2.5 6 1.25-3h2"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.25"
                />
              </svg>
              {monitor.responseTimeMs} ms
            </span>
          )}
          {monitor.ssl && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 ${
                monitor.ssl.valid
                  ? 'border-emerald-400/15 bg-emerald-400/[0.05] text-emerald-200'
                  : 'border-amber-300/20 bg-amber-300/[0.06] text-amber-200'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${monitor.ssl.valid ? 'bg-emerald-400' : 'bg-amber-300'}`}
              />
              {monitor.ssl.valid && monitor.ssl.daysRemaining !== null
                ? t('monitors.sslValid', { days: monitor.ssl.daysRemaining })
                : t('monitors.sslInvalid')}
            </span>
          )}
        </div>
        {monitor.error && (
          <p
            className={`mt-3 rounded-xl border px-3 py-2 text-xs leading-5 ${
              monitor.status === 'down'
                ? 'border-rose-400/15 bg-rose-400/[0.05] text-rose-200'
                : 'border-amber-300/15 bg-amber-300/[0.05] text-amber-100'
            }`}
          >
            {monitor.error}
          </p>
        )}
        {monitor.ssl && !monitor.ssl.valid && monitor.ssl.error && (
          <p className="mt-2 text-xs leading-5 text-amber-200/80">{monitor.ssl.error}</p>
        )}
        <MonitorHistory monitorId={monitor.id} isOpen={isHistoryOpen} onToggle={onToggleHistory} />
      </div>
      <button
        type="button"
        disabled={isDeleting}
        onClick={onDelete}
        className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 py-2 text-xs font-medium text-zinc-400 transition hover:border-rose-400/30 hover:bg-rose-400/[0.06] hover:text-rose-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-300 disabled:cursor-not-allowed disabled:opacity-50 sm:self-start"
      >
        <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="h-4 w-4">
          <path
            d="M3 4.5h10M6.25 4.5V3.25h3.5V4.5m2.5 0-.5 8H4.25l-.5-8M6.5 7v3.5m3-3.5v3.5"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.2"
          />
        </svg>
        {t('monitors.remove')}
      </button>
    </li>
  )
}
