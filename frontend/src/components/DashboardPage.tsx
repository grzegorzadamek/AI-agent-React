import type { UserProfile } from '../types'
import { MonitorDashboard } from './MonitorDashboard'
import { UserProfileCard } from './UserProfileCard'

type DashboardPageProps = {
  user: UserProfile
  onLogout: () => void
}

export function DashboardPage({ user, onLogout }: DashboardPageProps) {
  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-8 text-zinc-100 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <UserProfileCard user={user} onLogout={onLogout} />
        <MonitorDashboard />
      </div>
    </main>
  )
}
