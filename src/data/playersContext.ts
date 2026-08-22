import { createContext, useContext } from 'react'
import type { MutationResult } from '../lib/supabase'
import type {
  Player,
  PlayerDraft,
  PlayerNote,
  PlayerNoteDraft,
} from '../types/player'

export interface PlayersContextValue {
  players: Player[]
  /** Every note for the current user, across all players. */
  notes: PlayerNote[]
  /** True while auth is initializing or players and notes are being fetched. */
  loading: boolean
  /** Set when the last load failed. */
  error: string | null
  /** Re-reads players and notes from Supabase. */
  refresh: () => Promise<void>
  getPlayer: (id: string) => Player | undefined
  addPlayer: (draft: PlayerDraft) => Promise<MutationResult>
  updatePlayer: (id: string, draft: PlayerDraft) => Promise<MutationResult>
  /** Deletes the profile; the database cascade removes its notes. */
  deletePlayer: (id: string) => Promise<MutationResult>
  /** Notes for one player, ordered by sortOrder. */
  getNotes: (playerId: string) => PlayerNote[]
  countNotes: (playerId: string) => number
  addNote: (
    playerId: string,
    draft: PlayerNoteDraft,
  ) => Promise<MutationResult>
  updateNote: (
    noteId: string,
    draft: PlayerNoteDraft,
  ) => Promise<MutationResult>
  deleteNote: (noteId: string) => Promise<MutationResult>
  moveNote: (
    noteId: string,
    direction: 'up' | 'down',
  ) => Promise<MutationResult>
}

export const PlayersContext = createContext<PlayersContextValue | null>(null)

export function usePlayers(): PlayersContextValue {
  const context = useContext(PlayersContext)
  if (!context) {
    throw new Error('usePlayers must be used inside a PlayersProvider')
  }
  return context
}
