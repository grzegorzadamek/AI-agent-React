import { useTranslation } from 'react-i18next'
import { useMonitorDashboard } from '../../hooks/useMonitorDashboard'
import { useMonitorHistoryNavigation } from '../../hooks/useMonitorHistoryNavigation'
import { AddMonitorForm } from './AddMonitorForm'
import { AlertEmailSettings } from './AlertEmailSettings'
import { MonitorList } from './MonitorList'
import { MonitorStats } from './MonitorStats'

export function MonitorDashboard() {
  const { t } = useTranslation()
  const {
    name,
    setName,
    url,
    setUrl,
    intervalSeconds,
    setIntervalSeconds,
    monitorsQuery,
    monitors,
    upCount,
    downCount,
    downMonitors,
    averageMs,
    errorMessage,
    addMutation,
    deleteMutation,
    handleSubmit,
  } = useMonitorDashboard()
  const { openHistoryMonitorId, openHistory, toggleHistory } = useMonitorHistoryNavigation()

  return (
    <section className="space-y-6">
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-zinc-400">
            {t('monitors.eyebrow')}
          </p>
          <h2 className="mt-2 text-3xl font-semibold text-zinc-100">{t('monitors.title')}</h2>
          <p className="mt-2 text-sm text-zinc-400">{t('monitors.description')}</p>
        </div>
        <p className="text-sm text-zinc-400">{t('monitors.refresh')}</p>
      </header>

      <MonitorStats
        total={monitors.length}
        upCount={upCount}
        downCount={downCount}
        downMonitors={downMonitors}
        averageMs={averageMs}
        isLoading={monitorsQuery.isLoading}
        onSelectMonitor={openHistory}
      />

      <MonitorList
        monitors={monitors}
        downCount={downCount}
        isLoading={monitorsQuery.isLoading}
        isError={monitorsQuery.isError}
        isDeleting={deleteMutation.isPending}
        openHistoryMonitorId={openHistoryMonitorId}
        onToggleHistory={toggleHistory}
        onDelete={deleteMutation.mutate}
      />

      <div className="grid gap-5 md:grid-cols-2 md:items-start">
        <AddMonitorForm
          name={name}
          setName={setName}
          url={url}
          setUrl={setUrl}
          intervalSeconds={intervalSeconds}
          setIntervalSeconds={setIntervalSeconds}
          isPending={addMutation.isPending}
          isLimitReached={monitors.length >= 10}
          errorMessage={errorMessage}
          monitorsError={monitorsQuery.isError}
          onSubmit={handleSubmit}
        />
        <AlertEmailSettings />
      </div>
    </section>
  )
}
