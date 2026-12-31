import { Loader2 } from 'lucide-react'
import { isSupabaseConfigured } from './lib/supabase'
import { useSession } from './hooks/use-session'
import { AuthScreen } from './components/auth-screen'
import { Dashboard } from './components/dashboard'
import { SetupNotice } from './components/setup-notice'

export function App() {
  const { session, loading } = useSession()

  if (!isSupabaseConfigured) return <SetupNotice />

  if (loading) {
    return (
      <main className="flex min-h-dvh items-center justify-center">
        <Loader2 className="size-5 animate-spin text-muted" aria-hidden />
        <span className="sr-only">Loading</span>
      </main>
    )
  }

  if (!session) return <AuthScreen />

  return <Dashboard user={session.user} />
}
