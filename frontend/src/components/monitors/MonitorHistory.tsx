import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { fetchMonitorHistory } from '../../lib/apiClient'
import type { MonitorCheck } from '../../types'
import { formatDate } from '../../utils/formatDate'
import { ResponseTimeChart } from './ResponseTimeChart'

type MonitorHistoryProps = {
  monitorId: string
  isOpen: boolean
  onToggle: () => void
}

export function MonitorHistory({ monitorId, isOpen, onToggle }: MonitorHistoryProps) {
  const { t } = useTranslation()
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
        aria-expanded={isOpen}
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
              <HistoryEntries checks={historyQuery.data} monitorId={monitorId} />
            </>
          ) : (
            <p className="text-xs text-zinc-400">{t('monitors.noHistory')}</p>
          )}
        </div>
      )}
    </div>
  )
}

function HistoryEntries({ checks, monitorId }: { checks: MonitorCheck[]; monitorId: string }) {
  const { t, i18n } = useTranslation()

  return (
    <div className="space-y-2 border-t border-zinc-800 pt-3">
      {checks.map((check) => (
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
  )
}
