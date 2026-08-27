import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import LoadError from '../components/LoadError'
import { useSessions } from '../data/sessionsContext'
import type { Session } from '../types/session'
import { formatAmount, formatDate, formatDuration } from '../utils/format'
import {
  getDurationMinutes,
  getHourlyResult,
  getResult,
  getTotalBuyIn,
} from '../utils/sessionCalculations'
import './Sessions.css'

interface Row {
  label: string
  value: string
  tone?: 'positive' | 'negative'
}

function SessionDetailsPage() {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const {
    getSession,
    deleteSession,
    loading,
    error: loadError,
    refresh,
  } = useSessions()
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const session = sessionId ? getSession(sessionId) : undefined

  if (loading) {
    return (
      <section>
        <h1 className="page-title">Session</h1>
        <div className="page-panel">
          <p className="page-placeholder">Loading…</p>
        </div>
      </section>
    )
  }

  // A failed load must not be reported as a missing session.
  if (loadError) {
    return (
      <section>
        <h1 className="page-title">Session</h1>
        <LoadError message={loadError} onRetry={() => void refresh()} />
      </section>
    )
  }

  if (!session) {
    return (
      <section>
        <h1 className="page-title">Session not found</h1>
        <div className="page-panel">
          <p className="page-placeholder">This session does not exist.</p>
        </div>
        <div className="detail-actions">
          <Link className="btn btn-secondary" to="/sessions">
            Back
          </Link>
        </div>
      </section>
    )
  }

  const currentSession = session
  const rows = buildRows(currentSession)

  async function handleDelete() {
    if (!window.confirm('Delete this session?')) return
    setDeleting(true)
    setDeleteError(null)
    const result = await deleteSession(currentSession.id)
    setDeleting(false)

    if (result.ok) navigate('/sessions')
    else setDeleteError(result.error)
  }

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">
          {session.date ? formatDate(session.date) : 'Session'}
        </h1>
      </div>

      <div className="detail-actions">
        <Link className="btn btn-secondary" to="/sessions">
          Back
        </Link>
        <Link className="btn btn-primary" to={`/sessions/${session.id}/edit`}>
          Edit
        </Link>
      </div>

      {rows.length === 0 ? (
        <div className="page-panel">
          <p className="page-placeholder">This session has no details yet.</p>
        </div>
      ) : (
        <dl className="detail-list">
          {rows.map((row) => (
            <div className="detail-row" key={row.label}>
              <dt>{row.label}</dt>
              <dd className={row.tone ? `result-${row.tone}` : undefined}>
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {deleteError && <p className="form-error page-error">{deleteError}</p>}

      <div className="detail-danger-zone">
        <button
          type="button"
          className="btn btn-danger"
          onClick={handleDelete}
          disabled={deleting}
        >
          {deleting ? 'Deleting…' : 'Delete session'}
        </button>
      </div>
    </section>
  )
}

/** Only rows with a real value are produced — missing fields are skipped. */
function buildRows(session: Session): Row[] {
  const rows: Row[] = []
  const currency = session.currency
  const add = (label: string, value: string | null, tone?: Row['tone']) => {
    if (value !== null) rows.push({ label, value, tone })
  }

  add('Date', session.date && formatDate(session.date))
  add('Start time', session.startTime)
  add('End time', session.endTime)
  add('Location', session.location)
  add('Currency', currency)
  add('Stakes', formatStakes(session))
  add(
    'Initial buy-in',
    session.initialBuyIn === null
      ? null
      : formatAmount(session.initialBuyIn, currency),
  )

  const additional = session.additionalBuyIns
    .map((buyIn) => buyIn.amount)
    .filter((amount): amount is number => amount !== null)
  if (additional.length > 0) {
    add(
      'Additional buy-ins',
      `${additional.map((amount) => formatAmount(amount, null)).join(' + ')}${
        currency ? ` ${currency}` : ''
      }`,
    )
  }

  const totalBuyIn = getTotalBuyIn(session)
  add('Total buy-in', totalBuyIn === null ? null : formatAmount(totalBuyIn, currency))
  add(
    'Cash-out',
    session.cashOut === null ? null : formatAmount(session.cashOut, currency),
  )

  const result = getResult(session)
  if (result !== null) {
    add(
      'Result',
      formatAmount(result, currency, { signed: true }),
      result >= 0 ? 'positive' : 'negative',
    )
  }

  const durationMinutes = getDurationMinutes(session)
  add(
    'Duration',
    durationMinutes === null ? null : formatDuration(durationMinutes),
  )

  const hourly = getHourlyResult(session)
  if (hourly !== null) {
    add(
      'Hourly result',
      `${formatAmount(hourly, currency, { signed: true })} / h`,
      hourly >= 0 ? 'positive' : 'negative',
    )
  }

  add('Players', session.players.length > 0 ? session.players.join(', ') : null)
  add('Notes', session.notes)
  add(
    'Attachments',
    session.attachments.length > 0 ? session.attachments.join(', ') : null,
  )

  return rows
}

function formatStakes(session: Session): string | null {
  const { smallBlind, bigBlind, currency } = session
  const suffix = currency ? ` ${currency}` : ''
  if (smallBlind !== null && bigBlind !== null) {
    return `${formatAmount(smallBlind, null)} / ${formatAmount(bigBlind, null)}${suffix}`
  }
  if (smallBlind !== null) return `SB ${formatAmount(smallBlind, null)}${suffix}`
  if (bigBlind !== null) return `BB ${formatAmount(bigBlind, null)}${suffix}`
  return null
}

export default SessionDetailsPage
