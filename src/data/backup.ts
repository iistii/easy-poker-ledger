import {
  logSupabaseError,
  READ_ERROR,
  supabase,
  type MutationResult,
} from '../lib/supabase'
import type { Player, PlayerNote, PlayerTag } from '../types/player'
import { createEmptyPreferences, type UserPreferences } from '../types/preferences'
import type {
  AdditionalBuyIn,
  CurrencyCode,
  Session,
} from '../types/session'
import { sanitizeCustomCurrencies } from '../utils/currency'
import { formatTimestamp, todayIso } from '../utils/format'
import {
  toPlayer,
  toPlayerNote,
  toPlayerNoteRestore,
  toPlayerRestore,
  toSession,
  toSessionRestore,
  toUserPreferences,
  type PlayerNoteRow,
  type PlayerRow,
  type SessionRow,
  type UserPreferencesRow,
} from './rows'

/**
 * Manual JSON backup and restore.
 *
 * The exported payload is built from the app's own domain models, which is why
 * it cannot leak ownership or credentials: `Session`, `Player` and `PlayerNote`
 * have no `user_id` field, no email and no token to export. Nothing is read
 * from the auth store, the service worker or the cache.
 */

export const BACKUP_FORMAT = 'easy-poker-ledger-backup'
/**
 * Version 2 adds `data.preferences` (custom currencies). Version 1 files are
 * still accepted on import — see `MIN_BACKUP_VERSION` — and are read as if
 * `data.preferences` were `{ customCurrencies: [] }`.
 */
export const BACKUP_VERSION = 2
const MIN_BACKUP_VERSION = 1

export interface BackupFile {
  format: typeof BACKUP_FORMAT
  version: number
  exportedAt: string
  data: {
    sessions: Session[]
    players: Player[]
    playerNotes: PlayerNote[]
    preferences: UserPreferences
  }
}

const LAST_BACKUP_KEY = 'easy-poker-ledger.lastBackupAt'

/* ---------------- export ---------------- */

/**
 * Reads straight from Supabase rather than from provider state, so a backup can
 * never silently be built from a failed or stale load.
 */
export async function fetchBackupData(
  userId: string,
): Promise<{ ok: true; backup: BackupFile } | { ok: false; error: string }> {
  const [sessions, players, notes, preferencesRow] = await Promise.all([
    supabase
      .from('sessions')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: true, nullsFirst: false }),
    supabase
      .from('players')
      .select('*')
      .eq('user_id', userId)
      .order('name', { ascending: true }),
    supabase
      .from('player_notes')
      .select('*')
      .eq('user_id', userId)
      .order('sort_order', { ascending: true }),
    supabase.from('user_preferences').select('*').eq('user_id', userId).maybeSingle(),
  ])

  const failure =
    sessions.error ?? players.error ?? notes.error ?? preferencesRow.error
  if (failure) {
    logSupabaseError('read data for backup', failure)
    return { ok: false, error: READ_ERROR }
  }

  return {
    ok: true,
    backup: {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      data: {
        sessions: ((sessions.data ?? []) as SessionRow[]).map(toSession),
        players: ((players.data ?? []) as PlayerRow[]).map(toPlayer),
        playerNotes: ((notes.data ?? []) as PlayerNoteRow[]).map(toPlayerNote),
        preferences: toUserPreferences(
          preferencesRow.data as UserPreferencesRow | null,
        ),
      },
    },
  }
}

/** `easy-poker-ledger-backup-YYYY-MM-DD.json` using the local calendar date. */
export function backupFileName(): string {
  return `easy-poker-ledger-backup-${todayIso()}.json`
}

/** Triggers a browser download. Throws if the file could not be produced. */
export function downloadBackup(backup: BackupFile): void {
  const json = JSON.stringify(backup, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = backupFileName()
  document.body.appendChild(link)
  link.click()
  link.remove()
  // Revoked on a later tick: revoking immediately can cancel the download in
  // some browsers, Safari in particular.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/* ---------------- last backup (local, this device only) ---------------- */

export function readLastBackupAt(): string | null {
  try {
    return window.localStorage.getItem(LAST_BACKUP_KEY)
  } catch {
    // Storage can be unavailable (private mode); treat it as never backed up.
    return null
  }
}

export function writeLastBackupAt(iso: string): void {
  try {
    window.localStorage.setItem(LAST_BACKUP_KEY, iso)
  } catch {
    // Not being able to remember the date must not fail the export itself.
  }
}

/** Used when an account is deleted, so no stale local trace remains. */
export function clearLastBackupAt(): void {
  try {
    window.localStorage.removeItem(LAST_BACKUP_KEY)
  } catch {
    // Storage unavailable; nothing to clear.
  }
}

export function formatLastBackup(iso: string | null): string {
  if (!iso) return 'Never'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Never'
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${formatTimestamp(iso)} at ${hours}:${minutes}`
}

/* ---------------- import validation ---------------- */

export type ParseResult =
  | { ok: true; backup: BackupFile }
  | { ok: false; error: string }

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const DATE = /^\d{4}-\d{2}-\d{2}$/
// Exports always carry HH:MM, but seconds are accepted and trimmed so a file
// holding a raw Postgres `time` value still restores.
const TIME = /^\d{2}:\d{2}(:\d{2})?$/

class BackupError extends Error {}

function fail(message: string): never {
  throw new BackupError(message)
}

/**
 * Validates the whole file before any data is touched. Anything questionable is
 * rejected here, because a malformed backup discovered mid-restore would mean
 * data already deleted with nothing valid to put back.
 */
export function parseBackup(text: string): ParseResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, error: 'That file is not valid JSON.' }
  }

  try {
    if (!isRecord(raw)) fail('That file is not an Easy Poker Ledger backup.')

    if (raw.format !== BACKUP_FORMAT) {
      fail('That file is not an Easy Poker Ledger backup.')
    }
    if (typeof raw.version !== 'number' || !Number.isInteger(raw.version)) {
      fail('That backup has no valid version number.')
    }
    if (raw.version > BACKUP_VERSION) {
      fail(
        `That backup was made by a newer version of the app (format ${raw.version}). Update the app and try again.`,
      )
    }
    if (raw.version < MIN_BACKUP_VERSION) {
      fail(`Backup format version ${raw.version} is not supported.`)
    }
    if (typeof raw.exportedAt !== 'string' || raw.exportedAt === '') {
      fail('That backup is missing its export timestamp.')
    }

    const data = raw.data
    if (!isRecord(data)) fail('That backup has no data section.')
    const rawSessions = requireArray(data.sessions, 'data.sessions')
    const rawPlayers = requireArray(data.players, 'data.players')
    const rawNotes = requireArray(data.playerNotes, 'data.playerNotes')

    const sessions = rawSessions.map(readSession)
    const players = rawPlayers.map(readPlayer)
    const playerNotes = rawNotes.map(readPlayerNote)
    // Absent entirely in a version-1 backup; sanitized rather than failing the
    // import over a malformed preference, since it is not critical data.
    const preferences = readPreferences(data.preferences)

    requireUniqueIds(sessions, 'session')
    requireUniqueIds(players, 'player')
    requireUniqueIds(playerNotes, 'note')

    // Every note must belong to a player inside this same backup, otherwise the
    // restored rows would violate the player_notes -> players foreign key.
    const playerIds = new Set(players.map((player) => player.id))
    for (const [index, note] of playerNotes.entries()) {
      if (!playerIds.has(note.playerId)) {
        fail(
          `playerNotes[${index}] refers to a player that is not in this backup.`,
        )
      }
    }

    return {
      ok: true,
      backup: {
        format: BACKUP_FORMAT,
        version: raw.version,
        exportedAt: raw.exportedAt,
        data: { sessions, players, playerNotes, preferences },
      },
    }
  } catch (error) {
    if (error instanceof BackupError) return { ok: false, error: error.message }
    return { ok: false, error: 'That backup could not be read.' }
  }
}

/**
 * Missing entirely in a version-1 backup, so `undefined` reads as empty.
 * Anything present is sanitized rather than failed on: an invalid or
 * malformed custom currency list is not worth rejecting the whole backup
 * over, and never touches sessions.
 */
function readPreferences(value: unknown): UserPreferences {
  if (value === undefined) return createEmptyPreferences()
  if (!isRecord(value)) return createEmptyPreferences()
  return { customCurrencies: sanitizeCustomCurrencies(value.customCurrencies) }
}

function readSession(value: unknown, index: number): Session {
  const at = `sessions[${index}]`
  if (!isRecord(value)) fail(`${at} is not an object.`)
  return {
    id: requireUuid(value.id, `${at}.id`),
    date: requirePattern(value.date, DATE, `${at}.date`, 'YYYY-MM-DD'),
    startTime: requireTime(value.startTime, `${at}.startTime`),
    endTime: requireTime(value.endTime, `${at}.endTime`),
    location: requireNullableString(value.location, `${at}.location`),
    // Any string is accepted so a currency added in a later version restores.
    currency: requireNullableString(
      value.currency,
      `${at}.currency`,
    ) as CurrencyCode | null,
    smallBlind: requireNullableNumber(value.smallBlind, `${at}.smallBlind`),
    bigBlind: requireNullableNumber(value.bigBlind, `${at}.bigBlind`),
    initialBuyIn: requireNullableNumber(
      value.initialBuyIn,
      `${at}.initialBuyIn`,
    ),
    additionalBuyIns: readAdditionalBuyIns(value.additionalBuyIns, at),
    cashOut: requireNullableNumber(value.cashOut, `${at}.cashOut`),
    players: requireStringArray(value.players, `${at}.players`),
    notes: requireNullableString(value.notes, `${at}.notes`),
    attachments: requireStringArray(value.attachments, `${at}.attachments`),
  }
}

function readAdditionalBuyIns(
  value: unknown,
  at: string,
): AdditionalBuyIn[] {
  const entries = requireArray(value, `${at}.additionalBuyIns`)
  return entries.map((entry, index) => {
    const where = `${at}.additionalBuyIns[${index}]`
    if (!isRecord(entry)) fail(`${where} is not an object.`)
    if (typeof entry.id !== 'string' || entry.id === '') {
      fail(`${where}.id must be a non-empty string.`)
    }
    return {
      // Ids inside the JSONB array are client-generated, not database rows, so
      // any non-empty string is fine here.
      id: entry.id,
      amount: requireNullableNumber(entry.amount, `${where}.amount`),
    }
  })
}

function readPlayer(value: unknown, index: number): Player {
  const at = `players[${index}]`
  if (!isRecord(value)) fail(`${at} is not an object.`)
  return {
    id: requireUuid(value.id, `${at}.id`),
    name: requireString(value.name, `${at}.name`),
    tags: requireStringArray(value.tags, `${at}.tags`) as PlayerTag[],
    createdAt: requireString(value.createdAt, `${at}.createdAt`),
    updatedAt: requireString(value.updatedAt, `${at}.updatedAt`),
  }
}

function readPlayerNote(value: unknown, index: number): PlayerNote {
  const at = `playerNotes[${index}]`
  if (!isRecord(value)) fail(`${at} is not an object.`)
  return {
    id: requireUuid(value.id, `${at}.id`),
    playerId: requireUuid(value.playerId, `${at}.playerId`),
    text: requireString(value.text, `${at}.text`),
    attachments: requireStringArray(value.attachments, `${at}.attachments`),
    createdAt: requireString(value.createdAt, `${at}.createdAt`),
    updatedAt: requireString(value.updatedAt, `${at}.updatedAt`),
    sortOrder: requireInteger(value.sortOrder, `${at}.sortOrder`),
  }
}

function requireUniqueIds(items: { id: string }[], label: string): void {
  const seen = new Set<string>()
  for (const item of items) {
    if (seen.has(item.id)) {
      fail(`This backup contains more than one ${label} with id ${item.id}.`)
    }
    seen.add(item.id)
  }
}

/* ---------------- validation primitives ---------------- */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function requireArray(value: unknown, at: string): unknown[] {
  if (!Array.isArray(value)) fail(`${at} must be an array.`)
  return value
}

function requireUuid(value: unknown, at: string): string {
  if (typeof value === 'string' && UUID.test(value)) return value
  fail(`${at} is not a valid id.`)
}

function requireString(value: unknown, at: string): string {
  if (typeof value === 'string') return value
  fail(`${at} must be text.`)
}

function requireNullableString(value: unknown, at: string): string | null {
  if (value === null || typeof value === 'string') return value
  fail(`${at} must be text or null.`)
}

function requireNullableNumber(value: unknown, at: string): number | null {
  if (value === null) return null
  if (typeof value === 'number' && Number.isFinite(value)) return value
  fail(`${at} must be a number or null.`)
}

function requireInteger(value: unknown, at: string): number {
  if (typeof value === 'number' && Number.isInteger(value)) return value
  fail(`${at} must be a whole number.`)
}

function requireStringArray(value: unknown, at: string): string[] {
  const entries = requireArray(value, at)
  for (const [index, entry] of entries.entries()) {
    if (typeof entry !== 'string') fail(`${at}[${index}] must be text.`)
  }
  return entries as string[]
}

function requirePattern(
  value: unknown,
  pattern: RegExp,
  at: string,
  shape: string,
): string | null {
  if (value === null) return null
  if (typeof value === 'string' && pattern.test(value)) return value
  fail(`${at} must be null or ${shape}.`)
}

/** Normalized to `HH:MM`, which is what the app and its inputs use. */
function requireTime(value: unknown, at: string): string | null {
  const time = requirePattern(value, TIME, at, 'HH:MM')
  return time === null ? null : time.slice(0, 5)
}

/* ---------------- restore ---------------- */

const CLEAR_FAILED =
  'Could not clear your existing data, so nothing was restored. Some rows may already have been removed — reload the app and try importing again.'

const RESTORE_FAILED =
  'Your existing data was cleared but the backup could not be fully written. Keep the backup file and try importing it again.'

/** Chunked so a large backup does not hit request size limits. */
const CHUNK_SIZE = 250

/**
 * Replaces all of the user's data with the backup's contents.
 *
 * Deletes in foreign-key-safe order (notes, sessions, players) and inserts in
 * the reverse (players, sessions, notes). Ownership always comes from `userId`;
 * no `user_id` from the file is read.
 *
 * This is a client-side sequence, not a database transaction — see the report
 * for the failure mode that leaves behind.
 */
export async function restoreBackup(
  backup: BackupFile,
  userId: string,
): Promise<MutationResult> {
  for (const table of ['player_notes', 'sessions', 'players'] as const) {
    const { error } = await supabase
      .from(table)
      .delete()
      .eq('user_id', userId)
    if (error) {
      logSupabaseError(`clear ${table} for restore`, error)
      return { ok: false, error: CLEAR_FAILED }
    }
  }

  const steps: [string, object[]][] = [
    [
      'players',
      backup.data.players.map((player) => toPlayerRestore(player, userId)),
    ],
    [
      'sessions',
      backup.data.sessions.map((session) => toSessionRestore(session, userId)),
    ],
    [
      'player_notes',
      backup.data.playerNotes.map((note) => toPlayerNoteRestore(note, userId)),
    ],
  ]

  for (const [table, rows] of steps) {
    for (let index = 0; index < rows.length; index += CHUNK_SIZE) {
      const { error } = await supabase
        .from(table)
        .insert(rows.slice(index, index + CHUNK_SIZE))
      if (error) {
        logSupabaseError(`restore ${table}`, error)
        return { ok: false, error: RESTORE_FAILED }
      }
    }
  }

  // One row per user, so the backup's list fully replaces it via upsert
  // rather than a delete-then-insert.
  const { error: preferencesError } = await supabase
    .from('user_preferences')
    .upsert(
      {
        user_id: userId,
        custom_currencies: backup.data.preferences.customCurrencies,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' },
    )
  if (preferencesError) {
    logSupabaseError('restore preferences', preferencesError)
    return { ok: false, error: RESTORE_FAILED }
  }

  return { ok: true }
}
