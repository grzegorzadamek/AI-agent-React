import { useState, type Dispatch, type FormEventHandler, type SetStateAction } from 'react'
import { useTranslation } from 'react-i18next'
import { CollapsiblePanel } from './CollapsiblePanel'

type AddMonitorFormProps = {
  name: string
  setName: Dispatch<SetStateAction<string>>
  url: string
  setUrl: Dispatch<SetStateAction<string>>
  intervalSeconds: number
  setIntervalSeconds: Dispatch<SetStateAction<number>>
  isPending: boolean
  isLimitReached: boolean
  errorMessage: string | null
  monitorsError: boolean
  onSubmit: FormEventHandler<HTMLFormElement>
}

export function AddMonitorForm({
  name,
  setName,
  url,
  setUrl,
  intervalSeconds,
  setIntervalSeconds,
  isPending,
  isLimitReached,
  errorMessage,
  monitorsError,
  onSubmit,
}: AddMonitorFormProps) {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(true)

  return (
    <form onSubmit={onSubmit}>
      <CollapsiblePanel
        id="add-monitor-content"
        title={t('monitors.addTitle')}
        isOpen={isOpen}
        onToggle={() => setIsOpen((open) => !open)}
      >
        <p className="text-sm text-zinc-400">{t('monitors.limit')}</p>
        <label className="block text-sm text-zinc-300">
          {t('monitors.name')}
          <input
            required
            maxLength={80}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={t('monitors.namePlaceholder')}
            className="mt-2 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-zinc-100 outline-none transition focus:border-zinc-500"
          />
        </label>
        <label className="block text-sm text-zinc-300">
          {t('monitors.url')}
          <input
            required
            type="url"
            maxLength={2048}
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://example.com"
            className="mt-2 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-zinc-100 outline-none transition focus:border-zinc-500"
          />
        </label>
        <label className="block text-sm text-zinc-300">
          {t('monitors.interval')}
          <select
            value={intervalSeconds}
            onChange={(event) => setIntervalSeconds(Number(event.target.value))}
            className="mt-2 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-zinc-100 outline-none focus:border-zinc-500"
          >
            <option value={60}>{t('monitors.oneMinute')}</option>
            <option value={300}>{t('monitors.fiveMinutes')}</option>
            <option value={900}>{t('monitors.fifteenMinutes')}</option>
          </select>
        </label>
        {errorMessage && (
          <p role="alert" className="text-sm text-rose-300">
            {errorMessage}
          </p>
        )}
        {monitorsError && (
          <p role="alert" className="text-sm text-rose-300">
            {t('monitors.loadError')}
          </p>
        )}
        <button
          type="submit"
          disabled={isPending || isLimitReached}
          className="w-full rounded-xl bg-zinc-200 px-4 py-3 font-semibold text-zinc-950 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? t('monitors.adding') : t('monitors.add')}
        </button>
      </CollapsiblePanel>
    </form>
  )
}
