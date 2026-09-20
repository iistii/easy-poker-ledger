import type {
  Player,
  PlayerDraft,
  PlayerNote,
  PlayerNoteDraft,
  PlayerTag,
} from '../types/player'
import { createEmptyPreferences, type UserPreferences } from '../types/preferences'
import type {
  AdditionalBuyIn,
  CurrencyCode,
  Session,
  SessionDraft,
} from '../types/session'

/**
 * The only place database row shapes exist.
 *
 * Postgres uses snake_case and returns some values in shapes the app models do
 * not use directly (numeric can arrive as a string, `time` arrives as
 * `HH:MM:SS`). Everything is normalized here so the rest of the app keeps
 * working with the existing camelCase models and nothing else ever sees a row.
 */

/* ---------------- sessions ---------------- */

export interface SessionRow {
  id: string
  user_id: string
  date: string | null
  start_time: string | null
  end_time: string | null
  location: string | null
  currency: string | null
  small_blind: number | string | null
  big_blind: number | string | null
  initial_buy_in: number | string | null
  additional_buy_ins: unknown
  cash_out: number | string | null
  players: string[] | null
  notes: string | null
  attachments: string[] | null
  created_at: string | null
  updated_at: string | null
}

/** Column values for a new session. `id` is left to the database. */
export interface SessionInsert {
  user_id: string
  date: string | null
  start_time: string | null
  end_time: string | null
  location: string | null
  currency: string | null
  small_blind: number | null
  big_blind: number | null
  initial_buy_in: number | null
  additional_buy_ins: AdditionalBuyIn[]
  cash_out: number | null
  players: string[]
  notes: string | null
  attachments: string[]
}

/** Deliberately omits `user_id`: an update can never change ownership. */
export type SessionUpdate = Omit<SessionInsert, 'user_id'> & {
  updated_at: string
}

export function toSession(row: SessionRow): Session {
  return {
    id: row.id,
    date: row.date,
    startTime: toTime(row.start_time),
    endTime: toTime(row.end_time),
    location: row.location,
    // Kept as stored rather than validated against CURRENCIES, so a currency
    // added in a later version survives a read/write round trip.
    currency: row.currency as CurrencyCode | null,
    smallBlind: toNumber(row.small_blind),
    bigBlind: toNumber(row.big_blind),
    initialBuyIn: toNumber(row.initial_buy_in),
    additionalBuyIns: toAdditionalBuyIns(row.additional_buy_ins),
    cashOut: toNumber(row.cash_out),
    players: toStringArray(row.players),
    notes: row.notes,
    attachments: toStringArray(row.attachments),
  }
}

export function toSessionInsert(
  draft: SessionDraft,
  userId: string,
): SessionInsert {
  return {
    // Ownership is taken from the authenticated session, never from form input.
    user_id: userId,
    ...sessionColumns(draft),
  }
}

export function toSessionUpdate(draft: SessionDraft): SessionUpdate {
  return { ...sessionColumns(draft), updated_at: new Date().toISOString() }
}

/**
 * Only user-entered columns. totalBuyIn, result, duration and hourly stay
 * derived and are never written.
 */
function sessionColumns(draft: SessionDraft): Omit<SessionInsert, 'user_id'> {
  return {
    date: draft.date,
    start_time: draft.startTime,
    end_time: draft.endTime,
    location: draft.location,
    currency: draft.currency,
    small_blind: draft.smallBlind,
    big_blind: draft.bigBlind,
    initial_buy_in: draft.initialBuyIn,
    additional_buy_ins: draft.additionalBuyIns,
    cash_out: draft.cashOut,
    players: draft.players,
    notes: draft.notes,
    attachments: draft.attachments,
  }
}

/**
 * Restore insert keeps the backup's own id so PlayerNote -> Player references
 * stay valid. Ownership still comes from the authenticated session.
 */
export type SessionRestoreInsert = SessionInsert & { id: string }

export function toSessionRestore(
  session: Session,
  userId: string,
): SessionRestoreInsert {
  return { id: session.id, user_id: userId, ...sessionColumns(session) }
}

/* ---------------- players ---------------- */

export interface PlayerRow {
  id: string
  user_id: string
  name: string | null
  tags: string[] | null
  created_at: string | null
  updated_at: string | null
}

export interface PlayerInsert {
  user_id: string
  name: string
  tags: string[]
}

export type PlayerUpdate = Omit<PlayerInsert, 'user_id'> & {
  updated_at: string
}

export function toPlayer(row: PlayerRow): Player {
  return {
    id: row.id,
    name: row.name ?? '',
    tags: toStringArray(row.tags) as PlayerTag[],
    createdAt: row.created_at ?? '',
    updatedAt: row.updated_at ?? '',
  }
}

export function toPlayerInsert(
  draft: PlayerDraft,
  userId: string,
): PlayerInsert {
  return { user_id: userId, name: draft.name, tags: draft.tags }
}

export function toPlayerUpdate(draft: PlayerDraft): PlayerUpdate {
  return {
    name: draft.name,
    tags: draft.tags,
    updated_at: new Date().toISOString(),
  }
}

export interface PlayerRestoreInsert extends PlayerInsert {
  id: string
  created_at?: string
  updated_at?: string
}

export function toPlayerRestore(
  player: Player,
  userId: string,
): PlayerRestoreInsert {
  const row: PlayerRestoreInsert = {
    id: player.id,
    user_id: userId,
    name: player.name,
    tags: player.tags,
  }
  // Omitted rather than nulled when absent, so the column default applies.
  if (player.createdAt) row.created_at = player.createdAt
  if (player.updatedAt) row.updated_at = player.updatedAt
  return row
}

/* ---------------- player_notes ---------------- */

export interface PlayerNoteRow {
  id: string
  user_id: string
  player_id: string
  text: string | null
  attachments: string[] | null
  sort_order: number | string | null
  created_at: string | null
  updated_at: string | null
}

export interface PlayerNoteInsert {
  user_id: string
  player_id: string
  text: string
  attachments: string[]
  sort_order: number
}

export type PlayerNoteUpdate = {
  text: string
  attachments: string[]
  updated_at: string
}

export function toPlayerNote(row: PlayerNoteRow): PlayerNote {
  return {
    id: row.id,
    playerId: row.player_id,
    text: row.text ?? '',
    attachments: toStringArray(row.attachments),
    createdAt: row.created_at ?? '',
    updatedAt: row.updated_at ?? '',
    sortOrder: toNumber(row.sort_order) ?? 0,
  }
}

export function toPlayerNoteInsert(
  draft: PlayerNoteDraft,
  userId: string,
  playerId: string,
  sortOrder: number,
): PlayerNoteInsert {
  return {
    user_id: userId,
    player_id: playerId,
    text: draft.text,
    attachments: draft.attachments,
    sort_order: sortOrder,
  }
}

export function toPlayerNoteUpdate(draft: PlayerNoteDraft): PlayerNoteUpdate {
  return {
    text: draft.text,
    attachments: draft.attachments,
    updated_at: new Date().toISOString(),
  }
}

export interface PlayerNoteRestoreInsert extends PlayerNoteInsert {
  id: string
  created_at?: string
  updated_at?: string
}

export function toPlayerNoteRestore(
  note: PlayerNote,
  userId: string,
): PlayerNoteRestoreInsert {
  const row: PlayerNoteRestoreInsert = {
    id: note.id,
    user_id: userId,
    // Kept from the backup so the note stays attached to the same player.
    player_id: note.playerId,
    text: note.text,
    attachments: note.attachments,
    sort_order: note.sortOrder,
  }
  if (note.createdAt) row.created_at = note.createdAt
  if (note.updatedAt) row.updated_at = note.updatedAt
  return row
}

/* ---------------- user_preferences ---------------- */

/** One row per user. May not exist yet for a user who has set no preference. */
export interface UserPreferencesRow {
  user_id: string
  custom_currencies: string[] | null
  created_at: string | null
  updated_at: string | null
}

export function toUserPreferences(
  row: UserPreferencesRow | null,
): UserPreferences {
  if (!row) return createEmptyPreferences()
  return { customCurrencies: toStringArray(row.custom_currencies) }
}

/* ---------------- value normalization ---------------- */

/**
 * Postgres `numeric` may arrive as a JSON number or as a string depending on
 * the value and the parser. Both are accepted; anything else becomes null so a
 * bad value can never turn into NaN inside a calculation.
 */
function toNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (trimmed === '') return null
    const parsed = Number(trimmed)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

/** Postgres `time` comes back as `HH:MM:SS`; the app and its inputs use `HH:MM`. */
function toTime(value: string | null): string | null {
  if (!value) return null
  return value.slice(0, 5)
}

function toStringArray(value: string[] | null): string[] {
  return Array.isArray(value) ? value.filter((item) => typeof item === 'string') : []
}

/** `additional_buy_ins` is jsonb, so its contents are validated rather than trusted. */
function toAdditionalBuyIns(value: unknown): AdditionalBuyIn[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((entry): AdditionalBuyIn[] => {
    if (typeof entry !== 'object' || entry === null) return []
    const record = entry as Record<string, unknown>
    return [
      {
        // Ids inside the JSONB array stay client-generated; they are not rows.
        id: typeof record.id === 'string' ? record.id : crypto.randomUUID(),
        amount: toNumber(record.amount),
      },
    ]
  })
}
