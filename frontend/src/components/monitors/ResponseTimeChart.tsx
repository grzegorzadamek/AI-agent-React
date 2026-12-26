import { useTranslation } from 'react-i18next'
import type { MonitorCheck } from '../../types'
import { formatDate } from '../../utils/formatDate'

export function ResponseTimeChart({ checks }: { checks: MonitorCheck[] }) {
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
