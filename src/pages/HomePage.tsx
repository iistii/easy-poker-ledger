import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import AuthDialog, { type AuthMode } from '../components/AuthDialog'
import LoadError from '../components/LoadError'
import TotalResult from '../components/TotalResult'
import { useAuth } from '../data/authContext'
import { useSessions } from '../data/sessionsContext'
import { computeStats } from '../utils/statistics'
import './Home.css'

function HomePage() {
  const { currentUser, initializing } = useAuth()
  const [dialog, setDialog] = useState<AuthMode | null>(null)

  // Wait for the stored Supabase session before choosing a state, otherwise a
  // signed-in user sees the logged-out screen for a moment on every load.
  if (initializing) {
    return (
      <section className="home-hero">
        <p className="page-placeholder">Loading…</p>
      </section>
    )
  }

  return (
    <>
      {currentUser ? <SignedInHome /> : <SignedOutHome onOpen={setDialog} />}

      {dialog && (
        <AuthDialog mode={dialog} onClose={() => setDialog(null)} />
      )}
    </>
  )
}

/** Minimal by design: no statistics and no quick actions before signing in. */
function SignedOutHome({ onOpen }: { onOpen: (mode: AuthMode) => void }) {
  return (
    <section className="home-hero">
      <h1 className="home-title">Poker Tracker</h1>
      <p className="home-subtitle">Track your offline poker sessions.</p>

      <div className="stacked-actions">
        <button
          type="button"
          className="btn btn-primary btn-large"
          onClick={() => onOpen('register')}
        >
          Create account
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-large"
          onClick={() => onOpen('login')}
        >
          Log in
        </button>
      </div>
    </section>
  )
}

function SignedInHome() {
  const { sessions, loading, error, refresh } = useSessions()

  // Same derivation Statistics uses, over every session.
  const stats = useMemo(() => computeStats(sessions), [sessions])

  return (
    <section>
      <h1 className="page-title">Poker Tracker</h1>

      {/* A failed load must not read as "no results yet". */}
      {error && !loading ? (
        <LoadError message={error} onRetry={() => void refresh()} />
      ) : (
        <TotalResult
          totals={loading ? [] : stats.totalsByCurrency}
          emptyText={loading ? 'Loading…' : 'No results yet'}
        />
      )}

      <div className="stacked-actions home-quick-actions">
        <Link className="btn btn-primary btn-large" to="/sessions/new">
          + Add Session
        </Link>
        <Link className="btn btn-secondary btn-large" to="/players/new">
          + Add Player
        </Link>
      </div>
    </section>
  )
}

export default HomePage
