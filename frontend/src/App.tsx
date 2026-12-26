import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AccessDeniedPage } from './components/AccessDeniedPage'
import { CallbackPage } from './components/CallbackPage'
import { DashboardPage } from './components/DashboardPage'
import { LoginPage } from './components/LoginPage'
import { ProtectedRoute } from './components/ProtectedRoute'
import { useAuth } from './hooks/useAuth'

function App() {
  const {
    authUser,
    callbackStatus,
    sessionNotice,
    accessDeniedEmail,
    loginMutation,
    handleGoogleLogin,
    handleLogout,
    isDashboardAccessible,
    isSessionReady,
  } = useAuth()
  const location = useLocation()
  const emailFromQuery = new URLSearchParams(location.search).get('email') ?? undefined

  return (
    <Routes>
      <Route
        path="/"
        element={
          <LoginPage
            onLogin={handleGoogleLogin}
            isLoading={loginMutation.isPending}
            sessionNotice={sessionNotice}
          />
        }
      />
      <Route path="/auth/callback" element={<CallbackPage status={callbackStatus} />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute
            condition={isDashboardAccessible}
            loading={!isSessionReady ? <CallbackPage status="processing" /> : undefined}
            fallback={
              <AccessDeniedPage email={authUser?.email ?? accessDeniedEmail ?? undefined} />
            }
          >
            <DashboardPage
              user={authUser!}
              onLogout={handleLogout}
            />
          </ProtectedRoute>
        }
      />
      <Route
        path="/access-denied"
        element={
          <AccessDeniedPage
            email={authUser?.email ?? accessDeniedEmail ?? emailFromQuery}
            reason={sessionNotice ? 'session-expired' : 'forbidden'}
          />
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
