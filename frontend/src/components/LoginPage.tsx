import { useTranslation } from 'react-i18next'

type LoginPageProps = {
  onLogin: () => void
  isLoading: boolean
  sessionNotice?: string | null
}

export function LoginPage({ onLogin, isLoading, sessionNotice }: LoginPageProps) {
  const { t } = useTranslation()

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 py-10 text-zinc-100">
      <section className="w-full max-w-5xl overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900 shadow-xl shadow-black/20">
        <div className="grid lg:grid-cols-[1.05fr_0.95fr]">
          <div className="flex flex-col justify-between border-b border-zinc-800 p-8 sm:p-10 lg:border-b-0 lg:border-r lg:p-12">
            <div>
              <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-sm font-medium text-zinc-300">
                <span className="h-2 w-2 rounded-full bg-cyan-400" aria-hidden="true" />
                {t('login.workspaceBadge')}
              </div>
              <h1 className="max-w-xl text-4xl font-semibold leading-tight tracking-tight text-zinc-100 sm:text-5xl">
                {t('login.title')}
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-zinc-400 sm:text-lg">
                {t('login.description')}
              </p>
            </div>

            <div className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-950 p-5 text-sm">
              <p className="font-semibold text-zinc-100">{t('login.securityTitle')}</p>
              <p className="mt-2 leading-6 text-zinc-400">{t('login.securityDescription')}</p>
            </div>
          </div>

          <div className="flex flex-col justify-center bg-zinc-950/50 px-8 py-10 sm:px-10 lg:px-12">
            <div className="mb-8">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-zinc-400">
                {t('login.welcomeBack')}
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-100">
                {t('login.heading')}
              </h2>
              <p className="mt-3 text-sm leading-6 text-zinc-400">{t('login.instructions')}</p>
            </div>

            <button
              type="button"
              onClick={onLogin}
              disabled={isLoading}
              className="flex items-center justify-center gap-3 rounded-xl border border-zinc-700 bg-zinc-200 px-4 py-3.5 text-sm font-semibold text-zinc-950 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-sm font-bold text-zinc-100">
                G
              </span>
              {isLoading ? t('login.loginInProgress') : t('login.loginButton')}
            </button>

            {sessionNotice ? (
              <p
                role="status"
                className="mt-6 rounded-xl border border-amber-400/20 bg-amber-500/10 p-3 text-sm text-amber-200"
              >
                {sessionNotice}
              </p>
            ) : null}
          </div>
        </div>
      </section>
    </main>
  )
}
