import { useEffect, useMemo, useState } from 'react'
import type { Session } from '../types/session'
import { todayIso } from '../utils/format'
import {
  DEFAULT_FILTERS,
  deriveCurrencies,
  deriveLocations,
  deriveMonths,
  derivePlayerOptions,
  type PeriodMode,
  type StatsFilters,
} from '../utils/statistics'

interface StatsFilterDialogProps {
  filters: StatsFilters
  /** All sessions, used to derive the available options. */
  sessions: Session[]
  onApply: (filters: StatsFilters) => void
  onClose: () => void
}

const PERIODS: { mode: PeriodMode; label: string }[] = [
  { mode: 'all', label: 'All time' },
  { mode: 'thisMonth', label: 'This month' },
  { mode: 'month', label: 'Select month' },
  { mode: 'range', label: 'Custom range' },
]

function StatsFilterDialog({
  filters,
  sessions,
  onApply,
  onClose,
}: StatsFilterDialogProps) {
  const [draft, setDraft] = useState<StatsFilters>(filters)

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  // Options come from session data only. The Players notebook is not involved.
  const months = useMemo(() => deriveMonths(sessions), [sessions])
  const locations = useMemo(() => deriveLocations(sessions), [sessions])
  const currencies = useMemo(() => deriveCurrencies(sessions), [sessions])
  const players = useMemo(() => derivePlayerOptions(sessions), [sessions])

  function set<K extends keyof StatsFilters>(key: K, value: StatsFilters[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  return (
    <div
      className="dialog-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className="dialog-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Filter statistics"
      >
        <h2 className="dialog-title">Filter</h2>

        <fieldset className="form-section">
          <legend className="form-section-title">Period</legend>
          <div className="tag-options">
            {PERIODS.map((period) => {
              const selected = draft.period === period.mode
              return (
                <button
                  key={period.mode}
                  type="button"
                  className={selected ? 'tag tag-selected' : 'tag'}
                  aria-pressed={selected}
                  onClick={() => set('period', period.mode)}
                >
                  {period.label}
                </button>
              )
            })}
          </div>

          {draft.period === 'month' && (
            <div className="field">
              <label htmlFor="filter-month">Month</label>
              <select
                id="filter-month"
                value={draft.month ?? ''}
                onChange={(event) =>
                  set('month', event.target.value || null)
                }
              >
                <option value="">All time</option>
                {months.map((month) => (
                  <option key={month.value} value={month.value}>
                    {month.label}
                  </option>
                ))}
              </select>
              {months.length === 0 && (
                <p className="form-hint">No dated sessions yet.</p>
              )}
            </div>
          )}

          {draft.period === 'range' && (
            <div className="field-row">
              <div className="field">
                <label htmlFor="filter-from">From</label>
                <input
                  id="filter-from"
                  type="date"
                  max={todayIso()}
                  value={draft.from ?? ''}
                  onChange={(event) =>
                    set('from', event.target.value || null)
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="filter-to">To</label>
                <input
                  id="filter-to"
                  type="date"
                  max={todayIso()}
                  value={draft.to ?? ''}
                  onChange={(event) => set('to', event.target.value || null)}
                />
              </div>
            </div>
          )}
        </fieldset>

        <fieldset className="form-section">
          <legend className="form-section-title">Location</legend>
          <div className="field">
            <label className="visually-hidden" htmlFor="filter-location">
              Location
            </label>
            <select
              id="filter-location"
              value={draft.location ?? ''}
              onChange={(event) =>
                set('location', event.target.value || null)
              }
            >
              <option value="">All locations</option>
              {locations.map((location) => (
                <option key={location} value={location}>
                  {location}
                </option>
              ))}
            </select>
          </div>
        </fieldset>

        <fieldset className="form-section">
          <legend className="form-section-title">Currency</legend>
          <div className="field">
            <label className="visually-hidden" htmlFor="filter-currency">
              Currency
            </label>
            <select
              id="filter-currency"
              value={draft.currency ?? ''}
              onChange={(event) =>
                set('currency', event.target.value || null)
              }
            >
              <option value="">All currencies</option>
              {currencies.map((currency) => (
                <option key={currency} value={currency}>
                  {currency}
                </option>
              ))}
            </select>
          </div>
        </fieldset>

        <fieldset className="form-section">
          <legend className="form-section-title">Player</legend>
          <div className="field">
            <label className="visually-hidden" htmlFor="filter-player">
              Player
            </label>
            <select
              id="filter-player"
              value={draft.player ?? ''}
              onChange={(event) => set('player', event.target.value || null)}
            >
              <option value="">All players</option>
              {players.map((player) => (
                <option key={player.value} value={player.value}>
                  {player.label}
                </option>
              ))}
            </select>
            <p className="form-hint">
              Names come from the participants recorded on sessions.
            </p>
          </div>
        </fieldset>

        <div className="form-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onApply(draft)}
          >
            Apply
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setDraft(DEFAULT_FILTERS)}
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  )
}

export default StatsFilterDialog
