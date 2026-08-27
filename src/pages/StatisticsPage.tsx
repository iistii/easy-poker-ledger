import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import LoadError from '../components/LoadError'
import StatsCharts from '../components/StatsCharts'
import StatsFilterDialog from '../components/StatsFilterDialog'
import StatsSummary from '../components/StatsSummary'
import { useSessions } from '../data/sessionsContext'
import { amountTone, formatAmount, formatDuration } from '../utils/format'
import {
  buildCumulativeSeries,
  computeStats,
  DEFAULT_FILTERS,
  derivePlayerOptions,
  describePeriod,
  filterSessions,
  groupByMonth,
  isDefaultFilters,
  NO_CURRENCY,
  type MonthGroup,
  type StatsFilters,
} from '../utils/statistics'
import './Statistics.css'

function StatisticsPage() {
  // Statistics read from the sessions store only.
  const { sessions, loading, error: loadError, refresh } = useSessions()
  const [filters, setFilters] = useState<StatsFilters>(DEFAULT_FILTERS)
  const [filterOpen, setFilterOpen] = useState(false)

  const closeFilter = useCallback(() => setFilterOpen(false), [])

  const matching = useMemo(
    () => filterSessions(sessions, filters),
    [sessions, filters],
  )
  const stats = useMemo(() => computeStats(matching), [matching])
  const series = useMemo(() => buildCumulativeSeries(matching), [matching])
  const months = useMemo(() => groupByMonth(matching), [matching])

  // The player filter stores a normalized key, so look up its display spelling.
  const playerLabel = useMemo(() => {
    if (!filters.player) return null
    const match = derivePlayerOptions(sessions).find(
      (option) => option.value === filters.player,
    )
    return match?.label ?? filters.player
  }, [sessions, filters.player])

  const chips = describeActiveFilters(filters, playerLabel)

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">Statistics</h1>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => setFilterOpen(true)}
        >
          Filter
        </button>
      </div>

      {chips.length > 0 && (
        <div className="filter-summary">
          <div className="tag-options">
            {chips.map((chip) => (
              <span className="tag" key={chip}>
                {chip}
              </span>
            ))}
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-small"
            onClick={() => setFilters(DEFAULT_FILTERS)}
          >
            Reset
          </button>
        </div>
      )}

      <h2 className="section-title stats-heading">{describePeriod(filters)}</h2>

      {loading ? (
        <div className="page-panel">
          <p className="page-placeholder">Loading…</p>
        </div>
      ) : loadError ? (
        <LoadError message={loadError} onRetry={() => void refresh()} />
      ) : sessions.length === 0 ? (
        <div className="page-panel">
          <p className="page-placeholder">
            No sessions yet. Statistics appear once sessions are recorded.
          </p>
        </div>
      ) : matching.length === 0 ? (
        <div className="page-panel">
          <p className="page-placeholder">No sessions match these filters.</p>
        </div>
      ) : (
        <>
          <StatsSummary stats={stats} />
          <StatsCharts series={series} />

          <h2 className="section-title stats-heading">Months</h2>
          {months.length === 0 ? (
            <div className="page-panel">
              <p className="page-placeholder">
                None of the matching sessions has a date, so they cannot be
                grouped into months.
              </p>
            </div>
          ) : (
            <ul className="card-list">
              {months.map((month) => (
                <li key={month.key}>
                  <MonthCard month={month} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {filterOpen && (
        <StatsFilterDialog
          filters={filters}
          sessions={sessions}
          onApply={(next) => {
            setFilters(next)
            closeFilter()
          }}
          onClose={closeFilter}
        />
      )}
    </section>
  )
}

function MonthCard({ month }: { month: MonthGroup }) {
  const { stats } = month
  const count = stats.sessionCount

  return (
    <Link
      className="month-card"
      to={`/statistics/month/${month.year}/${month.month}`}
    >
      <span className="month-card-title">{month.label}</span>

      {stats.totalsByCurrency.map((total) => {
        const tone = amountTone(total.amount)
        return (
          <span
            className={tone ? `result-${tone}` : 'month-card-neutral'}
            key={total.key}
          >
            {formatAmount(
              total.amount,
              total.key === NO_CURRENCY ? null : total.key,
              { signed: true },
            )}
          </span>
        )
      })}

      <span className="month-card-meta">
        {count} {count === 1 ? 'session' : 'sessions'}
        {stats.totalMinutes !== null &&
          ` · ${formatDuration(stats.totalMinutes)}`}
      </span>
    </Link>
  )
}

/** Compact description of everything currently narrowing the data. */
function describeActiveFilters(
  filters: StatsFilters,
  playerLabel: string | null,
): string[] {
  if (isDefaultFilters(filters)) return []
  const chips: string[] = []
  const period = describePeriod(filters)
  // A period mode with no dates chosen restricts nothing, so it earns no chip.
  if (filters.period !== 'all' && period !== 'All time') chips.push(period)
  if (filters.location) chips.push(filters.location)
  if (filters.currency) chips.push(filters.currency)
  if (playerLabel) chips.push(playerLabel)
  return chips
}

export default StatisticsPage
