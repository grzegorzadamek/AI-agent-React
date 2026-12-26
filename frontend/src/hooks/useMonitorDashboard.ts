import { useMemo, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { addMonitor, deleteMonitor, fetchMonitors } from '../lib/apiClient'
import { summarizeMonitors } from '../utils/monitorStats'

export function useMonitorDashboard() {
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [intervalSeconds, setIntervalSeconds] = useState(300)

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
  const { upCount, downMonitors, averageMs } = useMemo(
    () => summarizeMonitors(monitorsQuery.data ?? []),
    [monitorsQuery.data],
  )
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

  return {
    name,
    setName,
    url,
    setUrl,
    intervalSeconds,
    setIntervalSeconds,
    monitorsQuery,
    monitors,
    upCount,
    downCount: downMonitors.length,
    downMonitors,
    averageMs,
    errorMessage,
    addMutation,
    deleteMutation,
    handleSubmit,
  }
}
