import { amountTone, formatAmount, formatDuration } from '../utils/format'
import { NO_CURRENCY, type SessionStats } from '../utils/statistics'
import TotalResult from './TotalResult'
import './StatsSummary.css'

/**
 * Total result and summary metrics. Every currency is listed on its own row —
 * amounts from different currencies are never added together.
 */
function StatsSummary({ stats }: { stats: SessionStats }) {
  return (
    <>
      <TotalResult
        totals={stats.totalsByCurrency}
        emptyText="No session has enough data to calculate a result."
      />

      <dl className="page-panel stats-panel metric-list">
        <div className="metric-row">
          <dt>Sessions</dt>
          <dd>{stats.sessionCount}</dd>
        </div>

        {stats.totalMinutes !== null && (
          <div className="metric-row">
            <dt>Time played</dt>
            <dd>{formatDuration(stats.totalMinutes)}</dd>
          </div>
        )}

        {stats.hourlyByCurrency.map((hourly, index) => (
          <div className="metric-row" key={hourly.key}>
            <dt>{index === 0 ? 'Hourly' : ''}</dt>
            <dd className={toneClass(hourly.amount)}>
              {formatAmount(
                hourly.amount,
                hourly.key === NO_CURRENCY ? null : hourly.key,
                { signed: true },
              )}{' '}
              / h
            </dd>
          </div>
        ))}
      </dl>
    </>
  )
}

function toneClass(value: number): string | undefined {
  const tone = amountTone(value)
  return tone ? `result-${tone}` : undefined
}

export default StatsSummary
