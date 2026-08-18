import { amountTone, formatAmount } from '../utils/format'
import { NO_CURRENCY, type CurrencyAmount } from '../utils/statistics'
import './TotalResult.css'

interface TotalResultProps {
  totals: CurrencyAmount[]
  emptyText: string
}

/**
 * One row per currency. Amounts in different currencies are never added
 * together — this component is the single place both Home and Statistics
 * render totals, so that rule holds in both.
 */
function TotalResult({ totals, emptyText }: TotalResultProps) {
  return (
    <div className="page-panel stats-panel">
      <h2 className="stats-label">Total Result</h2>
      {totals.length === 0 ? (
        <p className="page-placeholder">{emptyText}</p>
      ) : (
        <ul className="total-list">
          {totals.map((total) => (
            <li className="total-row" key={total.key}>
              <span className={toneClass(total.amount)}>
                {formatAmount(
                  total.amount,
                  total.key === NO_CURRENCY ? null : total.key,
                  { signed: true },
                )}
              </span>
              {total.key === NO_CURRENCY && (
                <span className="stats-note">no currency set</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function toneClass(value: number): string | undefined {
  const tone = amountTone(value)
  return tone ? `result-${tone}` : undefined
}

export default TotalResult
