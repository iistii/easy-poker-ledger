import { Link } from 'react-router-dom'
import LoadError from '../components/LoadError'
import SessionCard from '../components/SessionCard'
import { useSessions } from '../data/sessionsContext'
import type { Session } from '../types/session'
import './Sessions.css'

function SessionsPage() {
  const { sessions, loading, error, refresh } = useSessions()
  const sorted = [...sessions].sort(byDateDescending)

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">Sessions</h1>
        <Link className="btn btn-primary" to="/sessions/new">
          + Add Session
        </Link>
      </div>

      {loading ? (
        <div className="page-panel">
          <p className="page-placeholder">Loading…</p>
        </div>
      ) : error ? (
        <LoadError message={error} onRetry={() => void refresh()} />
      ) : sorted.length === 0 ? (
        <div className="page-panel">
          <p className="page-placeholder">No sessions yet.</p>
        </div>
      ) : (
        <ul className="card-list">
          {sorted.map((session) => (
            <li key={session.id}>
              <SessionCard session={session} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** Newest first; sessions without a date go last. */
function byDateDescending(a: Session, b: Session): number {
  if (a.date === b.date) return 0
  if (!a.date) return 1
  if (!b.date) return -1
  return a.date < b.date ? 1 : -1
}

export default SessionsPage
