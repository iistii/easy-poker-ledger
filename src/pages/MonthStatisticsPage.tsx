import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import LoadError from '../components/LoadError'
import SessionCard from '../components/SessionCard'
import StatsCharts from '../components/StatsCharts'
import StatsSummary from '../components/StatsSummary'
import { useSessions } from '../data/sessionsContext'
import type { Session } from '../types/session'
import { formatMonth } from '../utils/format'
import {
  buildCumulativeSeries,
  computeStats,
  sessionsInMonth,
} from '../utils/statistics'
import './Statistics.css'

/**
 * A plain, unfiltered breakdown of one calendar month. It uses exactly the same
 * calculation helpers as the main Statistics page.
 */
function MonthStatisticsPage() {
  const { year, month } = useParams()
  const { sessions, loading, error, refresh } = useSessions()

  const parsedYear = Number(year)
  const parsedMonth = Number(month)
  const valid =
    Number.isInteger(parsedYear) &&
    parsedYear > 1900 &&
    parsedYear < 3000 &&
    Number.isInteger(parsedMonth) &&
    parsedMonth >= 1 &&
    parsedMonth <= 12

  const matching = useMemo(
    () => (valid ? sessionsInMonth(sessions, parsedYear, parsedMonth) : []),
    [valid, sessions, parsedYear, parsedMonth],
  )
  const stats = useMemo(() => computeStats(matching), [matching])
  const series = useMemo(() => buildCumulativeSeries(matching), [matching])
  const ordered = useMemo(
    () => [...matching].sort(byDateDescending),
    [matching],
  )

  if (!valid) {
    return (
      <section>
        <h1 className="page-title">Month not found</h1>
        <div className="page-panel">
          <p className="page-placeholder">That is not a valid month.</p>
        </div>
        <div className="detail-actions stats-back">
          <Link className="btn btn-secondary" to="/statistics">
            Back
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">{formatMonth(parsedYear, parsedMonth)}</h1>
      </div>

      <div className="detail-actions">
        <Link className="btn btn-secondary" to="/statistics">
          Back
        </Link>
      </div>

      {loading ? (
        <div className="page-panel">
          <p className="page-placeholder">Loading…</p>
        </div>
      ) : error ? (
        <LoadError message={error} onRetry={() => void refresh()} />
      ) : matching.length === 0 ? (
        <div className="page-panel">
          <p className="page-placeholder">No sessions in this month.</p>
        </div>
      ) : (
        <>
          <StatsSummary stats={stats} />
          <StatsCharts series={series} />

          <h2 className="section-title stats-heading">Sessions</h2>
          <ul className="card-list">
            {ordered.map((session) => (
              <li key={session.id}>
                <SessionCard session={session} />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

/** Newest first. Every session here has a date, since the month required one. */
function byDateDescending(a: Session, b: Session): number {
  if (a.date === b.date) return 0
  if (!a.date) return 1
  if (!b.date) return -1
  return a.date < b.date ? 1 : -1
}

export default MonthStatisticsPage
