import { useTranslation } from 'react-i18next'
import type { Monitor } from '../../types'

type MonitorStatsProps = {
  total: number
  upCount: number
  downCount: number
  downMonitors: Monitor[]
  averageMs: number | null
  isLoading: boolean
  onSelectMonitor: (monitorId: string) => void
}

export function MonitorStats({
  total,
  upCount,
  downCount,
  downMonitors,
  averageMs,
  isLoading,
  onSelectMonitor,
}: MonitorStatsProps) {
  const { t } = useTranslation()
  const stats = [
    { label: t('monitors.total'), value: isLoading ? '…' : total, isAlert: false },
    {
      label: t('monitors.online'),
      value: isLoading ? '…' : upCount,
      isAlert: false,
      isSuccess: true,
    },
    { label: t('monitors.offline'), value: isLoading ? '…' : downCount, isAlert: true },
    {
      label: t('monitors.averageLatency'),
      value: isLoading ? '…' : averageMs === null ? '—' : `${averageMs} ms`,
      isAlert: false,
    },
  ]

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => (
        <div key={stat.label} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
          <p className="text-sm text-zinc-400">{stat.label}</p>
          <p
            className={`mt-2 text-3xl font-semibold ${stat.isAlert ? 'text-rose-400' : stat.isSuccess ? 'text-emerald-400' : 'text-zinc-100'}`}
          >
            {stat.value}
          </p>
          {stat.isAlert && downMonitors.length > 0 && (
            <ul className="mt-2 space-y-1">
              {downMonitors.map((monitor) => (
                <li key={monitor.id}>
                  <button
                    type="button"
                    onClick={() => onSelectMonitor(monitor.id)}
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
  )
}
