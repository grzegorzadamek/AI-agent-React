import { useCallback, useState } from 'react'

export function useMonitorHistoryNavigation() {
  const [openHistoryMonitorId, setOpenHistoryMonitorId] = useState<string | null>(null)

  const openHistory = useCallback((monitorId: string) => {
    setOpenHistoryMonitorId(monitorId)
    requestAnimationFrame(() => {
      document.getElementById(`monitor-${monitorId}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
    })
  }, [])

  const toggleHistory = useCallback((monitorId: string) => {
    setOpenHistoryMonitorId((current) => (current === monitorId ? null : monitorId))
  }, [])

  return { openHistoryMonitorId, openHistory, toggleHistory }
}
