import type { SessionDraft } from '../types/session'

/**
 * Every calculation returns null when its source fields are missing, so the UI
 * never shows a number derived from incomplete data.
 */

/** Parses a form input value. Empty / unparsable input becomes null. */
export function parseAmount(value: string): number | null {
  const trimmed = value.trim()
  if (trimmed === '') return null
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? parsed : null
}

/** Needs an initial buy-in. Additional buy-ins without an amount are ignored. */
export function getTotalBuyIn(session: SessionDraft): number | null {
  if (session.initialBuyIn === null) return null
  return session.additionalBuyIns.reduce(
    (total, buyIn) => total + (buyIn.amount ?? 0),
    session.initialBuyIn,
  )
}

/** Needs a cash-out and a total buy-in. */
export function getResult(session: SessionDraft): number | null {
  const totalBuyIn = getTotalBuyIn(session)
  if (session.cashOut === null || totalBuyIn === null) return null
  return session.cashOut - totalBuyIn
}

/** Needs a start and an end time. An end before the start counts as past midnight. */
export function getDurationMinutes(session: SessionDraft): number | null {
  const start = parseTime(session.startTime)
  const end = parseTime(session.endTime)
  if (start === null || end === null) return null
  return end < start ? end + 24 * 60 - start : end - start
}

/** Needs a result and a duration longer than zero. */
export function getHourlyResult(session: SessionDraft): number | null {
  const result = getResult(session)
  const minutes = getDurationMinutes(session)
  if (result === null || minutes === null || minutes === 0) return null
  return result / (minutes / 60)
}

/** `18:30` -> minutes since midnight. */
function parseTime(value: string | null): number | null {
  if (!value) return null
  const [hours, minutes] = value.split(':').map(Number)
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null
  return hours * 60 + minutes
}
