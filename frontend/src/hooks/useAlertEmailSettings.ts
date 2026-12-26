import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchNotificationSettings, updateNotificationSettings } from '../lib/apiClient'

export function useAlertEmailSettings() {
  const queryClient = useQueryClient()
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

  return {
    alertEmail,
    handleSubmit,
    setEditedAlertEmail,
    settingsQuery,
    updateMutation,
  }
}
