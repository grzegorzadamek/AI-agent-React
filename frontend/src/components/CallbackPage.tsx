import { useTranslation } from 'react-i18next'

type CallbackPageProps = {
  status: 'processing' | 'error'
}

export function CallbackPage({ status }: CallbackPageProps) {
  const { t } = useTranslation()
  const isProcessing = status === 'processing'
  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 py-10 text-zinc-100">
      <section
        aria-live="polite"
        className="w-full max-w-xl rounded-3xl border border-zinc-800 bg-zinc-900 p-8 shadow-xl shadow-black/20"
      >
        <div className="flex items-center gap-4">
          <div
            aria-hidden="true"
            className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${
              isProcessing
                ? 'border-cyan-400/20 bg-cyan-500/10'
                : 'border-rose-400/20 bg-rose-500/10'
            }`}
          >
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                isProcessing ? 'animate-pulse bg-cyan-300' : 'bg-rose-300'
              }`}
            />
          </div>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-zinc-400">
              {t('callback.label')}
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-zinc-100">
              {isProcessing ? t('callback.processingTitle') : t('callback.errorTitle')}
            </h1>
          </div>
        </div>

        <p className="mt-6 text-sm leading-6 text-zinc-400">
          {isProcessing ? t('callback.processingDescription') : t('callback.errorDescription')}
        </p>

        <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-zinc-800">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isProcessing ? 'w-full bg-cyan-400' : 'w-1/2 bg-rose-400'
            }`}
          />
        </div>
      </section>
    </main>
  )
}
