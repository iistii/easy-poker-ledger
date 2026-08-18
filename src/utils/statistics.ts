import { CURRENCIES, type Session } from '../types/session'
import { formatDate, formatMonthKey, todayIso } from './format'
import { getDurationMinutes, getResult } from './sessionCalculations'

/**
 * Everything here is derived from Session data only, on demand.
 *
 * Two rules hold throughout this module:
 *
 * 1. Currency amounts are NEVER combined. Every total, hourly rate and chart
 *    series is bucketed by the session's own currency and stays that way.
 * 2. Player names come only from `Session.players[]`. The Players notebook
 *    (PlayersProvider) is not imported here and plays no part in statistics.
 *
 * Currency is treated as an opaque string rather than the current three-code
 * union, so sessions carrying a currency added in a later version still bucket
 * and filter correctly without changes here.
 */

/** Bucket for sessions that have amounts but no currency selected. */
export const NO_CURRENCY = '__no_currency__'

export interface CurrencyAmount {
  key: string
  label: string
  amount: number
}

export interface SessionStats {
  /** Every matching session, however incomplete. */
  sessionCount: number
  /** Sum of durations that could be calculated. null when none could. */
  totalMinutes: number | null
  /** One entry per currency that has at least one calculable result. */
  totalsByCurrency: CurrencyAmount[]
  /** sum(result) / sum(hours) per currency, over sessions that have both. */
  hourlyByCurrency: CurrencyAmount[]
}

export function currencyLabel(key: string): string {
  return key === NO_CURRENCY ? 'No currency' : key
}

function currencyKeyOf(session: Session): string {
  return session.currency ?? NO_CURRENCY
}

export function computeStats(sessions: Session[]): SessionStats {
  const totals = new Map<string, number>()
  /** Per currency: sums over sessions that have BOTH a result and a duration. */
  const eligible = new Map<string, { result: number; minutes: number }>()
  let totalMinutes: number | null = null

  for (const session of sessions) {
    const key = currencyKeyOf(session)
    const result = getResult(session)
    const minutes = getDurationMinutes(session)

    if (result !== null) {
      totals.set(key, (totals.get(key) ?? 0) + result)
    }

    if (minutes !== null) {
      totalMinutes = (totalMinutes ?? 0) + minutes
    }

    // Hourly is a ratio of summed totals, never an average of per-session
    // rates, so a session only contributes when it has both halves.
    if (result !== null && minutes !== null) {
      const sums = eligible.get(key) ?? { result: 0, minutes: 0 }
      eligible.set(key, {
        result: sums.result + result,
        minutes: sums.minutes + minutes,
      })
    }
  }

  const hourlyByCurrency: CurrencyAmount[] = []
  for (const [key, sums] of eligible) {
    // Guards against a zero-length total producing Infinity or NaN.
    if (sums.minutes <= 0) continue
    hourlyByCurrency.push({
      key,
      label: currencyLabel(key),
      amount: sums.result / (sums.minutes / 60),
    })
  }

  return {
    sessionCount: sessions.length,
    totalMinutes,
    totalsByCurrency: toSortedAmounts(totals),
    hourlyByCurrency: hourlyByCurrency.sort(byCurrencyLabel),
  }
}

/* ---------------- Monthly grouping ---------------- */

export interface MonthGroup {
  /** `2026-08` */
  key: string
  year: number
  month: number
  label: string
  sessions: Session[]
  stats: SessionStats
}

const MONTH_KEY = /^(\d{4})-(\d{2})$/

/** Undated sessions belong to no month and are left out entirely. */
export function groupByMonth(sessions: Session[]): MonthGroup[] {
  const groups = new Map<string, Session[]>()

  for (const session of sessions) {
    const key = monthKeyOf(session)
    if (!key) continue
    const group = groups.get(key)
    if (group) group.push(session)
    else groups.set(key, [session])
  }

  return [...groups.entries()]
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([key, groupSessions]) => {
      const [, year, month] = MONTH_KEY.exec(key) as RegExpExecArray
      return {
        key,
        year: Number(year),
        month: Number(month),
        label: formatMonthKey(key),
        sessions: groupSessions,
        stats: computeStats(groupSessions),
      }
    })
}

function monthKeyOf(session: Session): string | null {
  if (!session.date) return null
  const key = session.date.slice(0, 7)
  return MONTH_KEY.test(key) ? key : null
}

/* ---------------- Cumulative chart data ---------------- */

export interface CumulativePoint {
  label: string
  value: number
}

export interface CumulativeSeries {
  key: string
  label: string
  points: CumulativePoint[]
}

/**
 * One series per currency, so lines are never summed across currencies.
 * A session needs both a date and a calculable result to produce a point.
 */
export function buildCumulativeSeries(sessions: Session[]): CumulativeSeries[] {
  const byCurrency = new Map<
    string,
    { date: string; startTime: string; result: number }[]
  >()

  for (const session of sessions) {
    const date = session.date
    if (!date) continue
    const result = getResult(session)
    if (result === null) continue

    const entry = {
      date,
      startTime: session.startTime ?? '',
      result,
    }
    const key = currencyKeyOf(session)
    const list = byCurrency.get(key)
    if (list) list.push(entry)
    else byCurrency.set(key, [entry])
  }

  return [...byCurrency.entries()]
    .map(([key, entries]) => {
      const ordered = [...entries].sort((a, b) => {
        if (a.date !== b.date) return a.date < b.date ? -1 : 1
        if (a.startTime !== b.startTime) return a.startTime < b.startTime ? -1 : 1
        return 0
      })

      let running = 0
      const points = ordered.map((entry) => {
        running += entry.result
        return { label: formatDate(entry.date), value: running }
      })

      return { key, label: currencyLabel(key), points }
    })
    .sort(byCurrencyLabel)
}

/* ---------------- Filters ---------------- */

export type PeriodMode = 'all' | 'thisMonth' | 'month' | 'range'

export interface StatsFilters {
  period: PeriodMode
  /** `2026-08`, used when period is `month`. */
  month: string | null
  /** Inclusive `YYYY-MM-DD` bounds, used when period is `range`. */
  from: string | null
  to: string | null
  /** Exact stored location value. null means all locations. */
  location: string | null
  /** Currency code. null means all currencies. */
  currency: string | null
  /** Normalized player name. null means all players. */
  player: string | null
}

export const DEFAULT_FILTERS: StatsFilters = {
  period: 'all',
  month: null,
  from: null,
  to: null,
  location: null,
  currency: null,
  player: null,
}

/** Trimmed and lowercased, so `Max`, ` max ` and `MAX` are one player. */
export function normalizePlayer(name: string): string {
  return name.trim().toLowerCase()
}

export function isDefaultFilters(filters: StatsFilters): boolean {
  return (
    filters.period === 'all' &&
    filters.location === null &&
    filters.currency === null &&
    filters.player === null
  )
}

/** All active filters combine with AND. */
export function filterSessions(
  sessions: Session[],
  filters: StatsFilters,
): Session[] {
  const monthKey =
    filters.period === 'thisMonth' ? todayIso().slice(0, 7) : filters.month

  return sessions.filter((session) => {
    if (filters.period === 'thisMonth' || filters.period === 'month') {
      // An unselected month puts no restriction in place.
      if (monthKey && monthKeyOf(session) !== monthKey) return false
    }

    if (filters.period === 'range') {
      if (filters.from && (!session.date || session.date < filters.from)) {
        return false
      }
      if (filters.to && (!session.date || session.date > filters.to)) {
        return false
      }
    }

    if (filters.location && session.location?.trim() !== filters.location) {
      return false
    }

    if (filters.currency && session.currency !== filters.currency) {
      return false
    }

    if (
      filters.player &&
      !session.players.some(
        (name) => normalizePlayer(name) === filters.player,
      )
    ) {
      return false
    }

    return true
  })
}

/** Sessions belonging to one calendar month, ignoring all other filters. */
export function sessionsInMonth(
  sessions: Session[],
  year: number,
  month: number,
): Session[] {
  const key = `${year}-${String(month).padStart(2, '0')}`
  return sessions.filter((session) => monthKeyOf(session) === key)
}

/* ---------------- Filter option derivation ---------------- */

export interface Option {
  value: string
  label: string
}

/** Unique non-empty session locations. There is no location database. */
export function deriveLocations(sessions: Session[]): string[] {
  const locations = new Set<string>()
  for (const session of sessions) {
    const location = session.location?.trim()
    if (location) locations.add(location)
  }
  return [...locations].sort((a, b) => a.localeCompare(b))
}

/**
 * Currencies actually present in sessions, combined with the currently
 * supported list, so future currencies appear without touching this code.
 */
export function deriveCurrencies(sessions: Session[]): string[] {
  const currencies = new Set<string>(CURRENCIES)
  for (const session of sessions) {
    if (session.currency) currencies.add(session.currency)
  }
  return [...currencies].sort((a, b) => a.localeCompare(b))
}

/**
 * Player options come only from `Session.players[]`. Matching is normalized,
 * but the label keeps the first trimmed spelling encountered, and the stored
 * session strings are never modified.
 */
export function derivePlayerOptions(sessions: Session[]): Option[] {
  const byKey = new Map<string, string>()
  for (const session of sessions) {
    for (const name of session.players) {
      const trimmed = name.trim()
      if (!trimmed) continue
      const key = normalizePlayer(trimmed)
      if (!byKey.has(key)) byKey.set(key, trimmed)
    }
  }
  return [...byKey.entries()]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label))
}

/** Months that exist in session data, newest first. */
export function deriveMonths(sessions: Session[]): Option[] {
  const keys = new Set<string>()
  for (const session of sessions) {
    const key = monthKeyOf(session)
    if (key) keys.add(key)
  }
  return [...keys]
    .sort((a, b) => (a < b ? 1 : -1))
    .map((value) => ({ value, label: formatMonthKey(value) }))
}

/** Heading text for the active period. */
export function describePeriod(filters: StatsFilters): string {
  switch (filters.period) {
    case 'thisMonth':
      return formatMonthKey(todayIso().slice(0, 7))
    case 'month':
      return filters.month ? formatMonthKey(filters.month) : 'All time'
    case 'range': {
      const from = filters.from ? formatDate(filters.from) : null
      const to = filters.to ? formatDate(filters.to) : null
      if (from && to) return `${from} – ${to}`
      if (from) return `From ${from}`
      if (to) return `Until ${to}`
      return 'All time'
    }
    default:
      return 'All time'
  }
}

/* ---------------- Sorting helpers ---------------- */

function toSortedAmounts(totals: Map<string, number>): CurrencyAmount[] {
  return [...totals.entries()]
    .map(([key, amount]) => ({ key, label: currencyLabel(key), amount }))
    .sort(byCurrencyLabel)
}

/** Alphabetical, with the no-currency bucket last. */
function byCurrencyLabel(
  a: { key: string; label: string },
  b: { key: string; label: string },
): number {
  if (a.key === NO_CURRENCY) return 1
  if (b.key === NO_CURRENCY) return -1
  return a.label.localeCompare(b.label)
}
