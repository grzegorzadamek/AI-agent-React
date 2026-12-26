import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

type AccessDeniedPageProps = {
  email?: string
  reason?: 'forbidden' | 'session-expired'
}

export function AccessDeniedPage({ email, reason = 'forbidden' }: AccessDeniedPageProps) {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const isExpired = reason === 'session-expired'
  const title = isExpired ? t('accessDenied.expiredTitle') : t('accessDenied.forbiddenTitle')
  const description = isExpired
    ? t('accessDenied.expiredDescription')
    : email
      ? t('accessDenied.emailDescription', { email })
      : t('accessDenied.forbiddenDescription')
  const accentStyles = isExpired
    ? 'border-amber-400/20 bg-amber-500/10 text-amber-300'
    : 'border-rose-400/20 bg-rose-500/10 text-rose-300'

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 py-10 text-zinc-100">
      <section className="w-full max-w-2xl rounded-3xl border border-zinc-800 bg-zinc-900 p-8 shadow-xl shadow-black/20">
        <div className="flex items-center gap-4">
          <div
            aria-hidden="true"
            className={`flex h-12 w-12 items-center justify-center rounded-2xl border text-lg font-semibold ${accentStyles}`}
          >
            !
          </div>
          <div>
            <p
              className={`text-sm font-semibold uppercase tracking-[0.2em] ${isExpired ? 'text-amber-300' : 'text-rose-300'}`}
            >
              {t('accessDenied.label')}
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-zinc-100">{title}</h1>
          </div>
        </div>

        <p className="mt-6 text-sm leading-7 text-zinc-400">{description}</p>

        <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 text-sm text-zinc-400">
          <p className="font-medium text-zinc-200">{t('accessDenied.accessCheckTitle')}</p>
          <p className="mt-2 leading-6">
            {isExpired
              ? t('accessDenied.expiredAccessDescription')
              : t('accessDenied.forbiddenAccessDescription')}
          </p>
        </div>
        <div className="mt-6 flex">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="rounded-xl bg-zinc-200 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-white"
          >
            {t('accessDenied.backToLogin')}
          </button>
        </div>
      </section>
    </main>
  )
}
