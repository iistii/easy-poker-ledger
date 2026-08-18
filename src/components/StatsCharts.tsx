import { amountTone, formatAmount } from '../utils/format'
import {
  NO_CURRENCY,
  type CumulativeSeries,
} from '../utils/statistics'
import CumulativeChart from './CumulativeChart'
import './StatsCharts.css'

/**
 * One compact chart per currency. Separate charts rather than one multi-line
 * chart keeps each currency on its own Y scale and guarantees that values from
 * different currencies are never plotted against each other.
 */
function StatsCharts({ series }: { series: CumulativeSeries[] }) {
  if (series.length === 0) {
    return (
      <div className="page-panel">
        <p className="page-placeholder">
          No session has both a date and a calculable result, so there is
          nothing to chart yet.
        </p>
      </div>
    )
  }

  return (
    <div className="chart-cards">
      {series.map((item) => {
        const final = item.points[item.points.length - 1].value
        const tone = amountTone(final)
        const currency = item.key === NO_CURRENCY ? null : item.key
        return (
          <div className="page-panel chart-card" key={item.key}>
            <div className="chart-card-header">
              <span className="stats-label">{item.label}</span>
              <span className={tone ? `result-${tone}` : undefined}>
                {formatAmount(final, currency, { signed: true })}
              </span>
            </div>
            <CumulativeChart points={item.points} currency={currency} />
            <p className="chart-card-meta">
              {item.points.length}{' '}
              {item.points.length === 1 ? 'session' : 'sessions'} plotted
            </p>
          </div>
        )
      })}
    </div>
  )
}

export default StatsCharts
