import type { UserProfile } from '../types'
import { useTranslation } from 'react-i18next'

type UserProfileCardProps = {
  user: UserProfile
  onLogout: () => void
}

export function UserProfileCard({ user, onLogout }: UserProfileCardProps) {
  const { t } = useTranslation()
  return (
    <header className="flex flex-col justify-between gap-4 rounded-3xl border border-zinc-800 bg-zinc-900 p-6 sm:flex-row sm:items-center">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-zinc-400">
          {t('profile.dashboard')}
        </p>
        <h1 className="mt-2 text-3xl font-semibold">
          {t('profile.greeting', { name: user.name })}
        </h1>
        <p className="mt-2 text-sm text-zinc-400">{user.email}</p>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-800 font-semibold text-zinc-100">
          {user.avatar}
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-200 transition hover:bg-zinc-700"
        >
          {t('profile.logout')}
        </button>
      </div>
    </header>
  )
}
