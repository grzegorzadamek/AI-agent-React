import { useTranslation } from 'react-i18next'
import type { Monitor } from '../../types'
import { formatDate } from '../../utils/formatDate'
import { MonitorHistory } from './MonitorHistory'

const statusStyles: Record<Monitor['status'], string> = {
  up: 'bg-emerald-400/10 text-emerald-300',
  down: 'bg-rose-400/10 text-rose-300',
  pending: 'bg-amber-400/10 text-amber-200',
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
    <section className="rounded-3xl border border-zinc-800 bg-zinc-900 p-6">
      <header className="mb-5 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-zinc-100">{t('monitors.listTitle')}</h3>
        {downCount > 0 && (
          <span className="rounded-full bg-rose-400/10 px-3 py-1 text-xs text-rose-300">
            {t('monitors.downCount', { count: downCount })}
          </span>
        )}
      </header>
      {isLoading ? (
        <p className="py-10 text-center text-sm text-zinc-400">{t('monitors.loading')}</p>
      ) : isError ? (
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

  return (
    <li
      id={`monitor-${monitor.id}`}
      className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center"
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium text-zinc-100">{monitor.name}</p>
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[monitor.status]}`}
          >
            {monitor.status === 'pending' && monitor.consecutiveFailures > 0
              ? t('monitors.status.retrying', { count: monitor.consecutiveFailures })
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
            ? t('monitors.checkedAt', { date: formatDate(monitor.checkedAt, i18n.language) })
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
        <MonitorHistory monitorId={monitor.id} isOpen={isHistoryOpen} onToggle={onToggleHistory} />
      </div>
      <button
        type="button"
        disabled={isDeleting}
        onClick={onDelete}
        className="self-start rounded-xl border border-zinc-700 px-3 py-2 text-sm text-zinc-300 transition hover:border-rose-400/50 hover:text-rose-300 disabled:opacity-50 sm:self-center"
      >
        {t('monitors.remove')}
      </button>
    </li>
  )
}
