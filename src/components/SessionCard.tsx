import { Link } from 'react-router-dom'
import type { Session } from '../types/session'
import { formatAmount, formatDate, formatDuration } from '../utils/format'
import { getDurationMinutes, getResult } from '../utils/sessionCalculations'
import '../pages/Sessions.css'

/** Shows only the fields that exist. Missing fields are omitted entirely. */
function SessionCard({ session }: { session: Session }) {
  const result = getResult(session)
  const durationMinutes = getDurationMinutes(session)

  return (
    <Link className="session-card" to={`/sessions/${session.id}`}>
      {session.date && (
        <span className="session-card-date">{formatDate(session.date)}</span>
      )}
      {session.location && (
        <span className="session-card-location">{session.location}</span>
      )}
      {result !== null && (
        <span className={result >= 0 ? 'result-positive' : 'result-negative'}>
          {formatAmount(result, session.currency, { signed: true })}
        </span>
      )}
      {durationMinutes !== null && (
        <span className="session-card-meta">
          {formatDuration(durationMinutes)}
        </span>
      )}
      {session.players.length > 0 && (
        <span className="session-card-meta">{session.players.join(', ')}</span>
      )}
    </Link>
  )
}

export default SessionCard
