import { useMemo, useState, type FormEvent, type KeyboardEvent } from 'react'
import AddCurrencyDialog from './AddCurrencyDialog'
import { usePreferences } from '../data/preferencesContext'
import { useSessions } from '../data/sessionsContext'
import type { Session, SessionDraft } from '../types/session'
import { currencyPickerOptions } from '../utils/currency'
import { formatAmount, formatDuration, todayIso } from '../utils/format'
import {
  getDurationMinutes,
  getHourlyResult,
  getResult,
  getTotalBuyIn,
  parseAmount,
} from '../utils/sessionCalculations'
import './SessionForm.css'

interface SessionFormProps {
  session?: Session
  submitLabel: string
  onSubmit: (draft: SessionDraft) => void
  onCancel: () => void
  /** Disables the actions while the save is in flight. */
  submitting?: boolean
}

/** Amounts are kept as strings while editing and parsed on the way out. */
interface FormState {
  date: string
  startTime: string
  endTime: string
  location: string
  currency: string
  smallBlind: string
  bigBlind: string
  initialBuyIn: string
  additionalBuyIns: { id: string; amount: string }[]
  cashOut: string
  players: string[]
  notes: string
}

function SessionForm({
  session,
  submitLabel,
  onSubmit,
  onCancel,
  submitting = false,
}: SessionFormProps) {
  const { sessions } = useSessions()
  const { preferences, addCustomCurrency } = usePreferences()
  const [form, setForm] = useState<FormState>(() => toFormState(session))
  const [playerInput, setPlayerInput] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [addingCurrency, setAddingCurrency] = useState(false)

  const today = todayIso()
  const draft = useMemo(() => toDraft(form, session), [form, session])

  const knownLocations = useMemo(
    () => unique(sessions.map((item) => item.location)),
    [sessions],
  )
  const knownPlayers = useMemo(
    () => unique(sessions.flatMap((item) => item.players)),
    [sessions],
  )
  // Built-ins, then the user's custom currencies, plus the session's own
  // currency if it is neither (e.g. a custom currency removed since).
  const currencyOptions = useMemo(
    () => currencyPickerOptions(preferences.customCurrencies, session?.currency),
    [preferences.customCurrencies, session?.currency],
  )

  const totalBuyIn = getTotalBuyIn(draft)
  const result = getResult(draft)
  const durationMinutes = getDurationMinutes(draft)
  const hourly = getHourlyResult(draft)

  function setField(field: keyof FormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function addBuyIn() {
    setForm((current) => ({
      ...current,
      additionalBuyIns: [
        ...current.additionalBuyIns,
        { id: crypto.randomUUID(), amount: '' },
      ],
    }))
  }

  function setBuyInAmount(id: string, amount: string) {
    setForm((current) => ({
      ...current,
      additionalBuyIns: current.additionalBuyIns.map((buyIn) =>
        buyIn.id === id ? { ...buyIn, amount } : buyIn,
      ),
    }))
  }

  function removeBuyIn(id: string) {
    setForm((current) => ({
      ...current,
      additionalBuyIns: current.additionalBuyIns.filter(
        (buyIn) => buyIn.id !== id,
      ),
    }))
  }

  function addPlayer() {
    const name = playerInput.trim()
    if (name === '' || form.players.includes(name)) {
      setPlayerInput('')
      return
    }
    setForm((current) => ({ ...current, players: [...current.players, name] }))
    setPlayerInput('')
  }

  function removePlayer(name: string) {
    setForm((current) => ({
      ...current,
      players: current.players.filter((player) => player !== name),
    }))
  }

  function handlePlayerKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter') return
    event.preventDefault()
    addPlayer()
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (submitting) return
    if (form.date !== '' && form.date > today) {
      setError('A session cannot be dated in the future.')
      return
    }
    setError(null)
    onSubmit(draft)
  }

  const currency = draft.currency
  const unusedPlayers = knownPlayers.filter(
    (name) => !form.players.includes(name),
  )

  return (
    <>
    <form className="session-form" onSubmit={handleSubmit} noValidate>
      <fieldset className="form-section">
        <legend className="form-section-title">When</legend>
        <div className="field">
          <label htmlFor="date">Date</label>
          <input
            id="date"
            type="date"
            max={today}
            value={form.date}
            onChange={(event) => setField('date', event.target.value)}
          />
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="startTime">Start time</label>
            <input
              id="startTime"
              type="time"
              value={form.startTime}
              onChange={(event) => setField('startTime', event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="endTime">End time</label>
            <input
              id="endTime"
              type="time"
              value={form.endTime}
              onChange={(event) => setField('endTime', event.target.value)}
            />
          </div>
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">Where</legend>
        <div className="field">
          <label htmlFor="location">Location</label>
          <input
            id="location"
            type="text"
            list="known-locations"
            placeholder="Pick a previous one or type a new one"
            value={form.location}
            onChange={(event) => setField('location', event.target.value)}
          />
          <datalist id="known-locations">
            {knownLocations.map((location) => (
              <option key={location} value={location} />
            ))}
          </datalist>
        </div>
        <div className="field">
          <label htmlFor="currency">Currency</label>
          <select
            id="currency"
            value={form.currency}
            onChange={(event) => setField('currency', event.target.value)}
          >
            <option value="">—</option>
            {currencyOptions.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setAddingCurrency(true)}
          >
            + Add currency
          </button>
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="smallBlind">Small blind</label>
            <input
              id="smallBlind"
              type="number"
              inputMode="decimal"
              step="any"
              value={form.smallBlind}
              onChange={(event) => setField('smallBlind', event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="bigBlind">Big blind</label>
            <input
              id="bigBlind"
              type="number"
              inputMode="decimal"
              step="any"
              value={form.bigBlind}
              onChange={(event) => setField('bigBlind', event.target.value)}
            />
          </div>
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">Money</legend>
        <div className="field">
          <label htmlFor="initialBuyIn">Initial buy-in</label>
          <input
            id="initialBuyIn"
            type="number"
            inputMode="decimal"
            step="any"
            value={form.initialBuyIn}
            onChange={(event) => setField('initialBuyIn', event.target.value)}
          />
        </div>

        <div className="field">
          <span className="field-label">Additional buy-ins</span>
          {form.additionalBuyIns.map((buyIn, index) => (
            <div className="buy-in-row" key={buyIn.id}>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                aria-label={`Additional buy-in ${index + 1}`}
                value={buyIn.amount}
                onChange={(event) =>
                  setBuyInAmount(buyIn.id, event.target.value)
                }
              />
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => removeBuyIn(buyIn.id)}
              >
                Remove
              </button>
            </div>
          ))}
          <button type="button" className="btn btn-ghost" onClick={addBuyIn}>
            + Add buy-in
          </button>
        </div>

        <div className="field">
          <label htmlFor="cashOut">Cash-out</label>
          <input
            id="cashOut"
            type="number"
            inputMode="decimal"
            step="any"
            value={form.cashOut}
            onChange={(event) => setField('cashOut', event.target.value)}
          />
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">Calculated</legend>
        {totalBuyIn === null &&
        result === null &&
        durationMinutes === null &&
        hourly === null ? (
          <p className="form-hint">
            Totals appear once the fields they need are filled in.
          </p>
        ) : (
          <dl className="calc-list">
            {totalBuyIn !== null && (
              <CalcRow
                label="Total buy-in"
                value={formatAmount(totalBuyIn, currency)}
              />
            )}
            {result !== null && (
              <CalcRow
                label="Result"
                value={formatAmount(result, currency, { signed: true })}
                tone={result >= 0 ? 'positive' : 'negative'}
              />
            )}
            {durationMinutes !== null && (
              <CalcRow
                label="Duration"
                value={formatDuration(durationMinutes)}
              />
            )}
            {hourly !== null && (
              <CalcRow
                label="Hourly"
                value={`${formatAmount(hourly, currency, { signed: true })} / h`}
                tone={hourly >= 0 ? 'positive' : 'negative'}
              />
            )}
          </dl>
        )}
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">Players</legend>
        {form.players.length > 0 && (
          <ul className="chip-list">
            {form.players.map((name) => (
              <li className="chip" key={name}>
                {name}
                <button
                  type="button"
                  className="chip-remove"
                  aria-label={`Remove ${name}`}
                  onClick={() => removePlayer(name)}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="field">
          <label htmlFor="player">Add player</label>
          <div className="buy-in-row">
            <input
              id="player"
              type="text"
              list="known-players"
              placeholder="Player name"
              value={playerInput}
              onChange={(event) => setPlayerInput(event.target.value)}
              onKeyDown={handlePlayerKeyDown}
            />
            <button type="button" className="btn btn-ghost" onClick={addPlayer}>
              Add
            </button>
          </div>
          <datalist id="known-players">
            {unusedPlayers.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">Notes</legend>
        <div className="field">
          <label className="visually-hidden" htmlFor="notes">
            Notes
          </label>
          <textarea
            id="notes"
            rows={4}
            value={form.notes}
            onChange={(event) => setField('notes', event.target.value)}
          />
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">Attachments</legend>
        <button type="button" className="btn btn-ghost" disabled>
          + Add photo
        </button>
        <p className="form-hint">
          Photos and screenshots will be supported later. Nothing is stored yet.
        </p>
      </fieldset>

      {error && <p className="form-error">{error}</p>}

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onCancel}
          disabled={submitting}
        >
          Cancel
        </button>
      </div>
    </form>

    {addingCurrency && (
      <AddCurrencyDialog
        onAdd={addCustomCurrency}
        onAdded={(code) => {
          setField('currency', code)
          setAddingCurrency(false)
        }}
        onCancel={() => setAddingCurrency(false)}
      />
    )}
    </>
  )
}

function CalcRow({
  label,
  value,
  tone,
}: {
  label: string
  value: string
  tone?: 'positive' | 'negative'
}) {
  return (
    <div className="calc-row">
      <dt>{label}</dt>
      <dd className={tone ? `result-${tone}` : undefined}>{value}</dd>
    </div>
  )
}

function toFormState(session?: Session): FormState {
  return {
    date: session?.date ?? '',
    startTime: session?.startTime ?? '',
    endTime: session?.endTime ?? '',
    location: session?.location ?? '',
    currency: session?.currency ?? '',
    smallBlind: numberToInput(session?.smallBlind),
    bigBlind: numberToInput(session?.bigBlind),
    initialBuyIn: numberToInput(session?.initialBuyIn),
    additionalBuyIns:
      session?.additionalBuyIns.map((buyIn) => ({
        id: buyIn.id,
        amount: numberToInput(buyIn.amount),
      })) ?? [],
    cashOut: numberToInput(session?.cashOut),
    players: session?.players ?? [],
    notes: session?.notes ?? '',
  }
}

function toDraft(form: FormState, session?: Session): SessionDraft {
  return {
    date: emptyToNull(form.date),
    startTime: emptyToNull(form.startTime),
    endTime: emptyToNull(form.endTime),
    location: emptyToNull(form.location.trim()),
    currency: emptyToNull(form.currency),
    smallBlind: parseAmount(form.smallBlind),
    bigBlind: parseAmount(form.bigBlind),
    initialBuyIn: parseAmount(form.initialBuyIn),
    additionalBuyIns: form.additionalBuyIns.map((buyIn) => ({
      id: buyIn.id,
      amount: parseAmount(buyIn.amount),
    })),
    cashOut: parseAmount(form.cashOut),
    players: form.players,
    notes: emptyToNull(form.notes.trim()),
    attachments: session?.attachments ?? [],
  }
}

function numberToInput(value: number | null | undefined): string {
  return value === null || value === undefined ? '' : String(value)
}

function emptyToNull(value: string): string | null {
  return value === '' ? null : value
}

function unique(values: (string | null)[]): string[] {
  return [...new Set(values.filter((value): value is string => !!value))].sort()
}

export default SessionForm
