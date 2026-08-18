/**
 * Players are an independent personal notebook about opponents.
 *
 * They are deliberately NOT connected to Sessions. A session stores participant
 * names as plain strings in `Session.players[]`; those strings are historical
 * data owned by the session. Nothing here references a session, and nothing in
 * the sessions module references a Player id. Renaming or deleting a Player
 * must never change a session.
 */

export const PLAYER_TAGS = [
  'Tight',
  'Loose',
  'Aggressive',
  'Passive',
  'Calling Station',
  'Bluffy',
  'Tricky',
  'Straightforward',
  'Recreational',
  'Strong',
  'Weak',
] as const

export type PlayerTag = (typeof PLAYER_TAGS)[number]

export interface Player {
  id: string
  /** One free-text identifier. Never split into first/last name. May be empty. */
  name: string
  tags: PlayerTag[]
  createdAt: string
  updatedAt: string
}

/** A note is an observation about a Player. It is never linked to a session. */
export interface PlayerNote {
  id: string
  playerId: string
  text: string
  /** Display-only for now: attachment storage is not implemented. */
  attachments: string[]
  createdAt: string
  updatedAt: string
  sortOrder: number
}

/** What the player form produces. No field is mandatory. */
export interface PlayerDraft {
  name: string
  tags: PlayerTag[]
}

/** What the note dialog produces. No field is mandatory. */
export interface PlayerNoteDraft {
  text: string
  attachments: string[]
}
