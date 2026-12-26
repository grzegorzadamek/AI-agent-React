import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAlertEmailSettings } from '../../hooks/useAlertEmailSettings'
import { CollapsiblePanel } from './CollapsiblePanel'

export function AlertEmailSettings() {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const { alertEmail, handleSubmit, setEditedAlertEmail, settingsQuery, updateMutation } =
    useAlertEmailSettings()

  return (
    <form onSubmit={handleSubmit}>
      <CollapsiblePanel
        id="alert-email-content"
        title={t('monitors.alertEmailTitle')}
        description={t('monitors.alertEmailDescription')}
        isOpen={isOpen}
        onToggle={() => setIsOpen((open) => !open)}
      >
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
      </CollapsiblePanel>
    </form>
  )
}
