import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  logSupabaseError,
  NOT_SIGNED_IN,
  READ_ERROR,
  supabase,
  WRITE_ERROR,
  type MutationResult,
} from '../lib/supabase'
import type {
  Player,
  PlayerDraft,
  PlayerNote,
  PlayerNoteDraft,
} from '../types/player'
import { useAuth } from './authContext'
import { loadWithRetry, StaleLoadError } from './loadWithRetry'
import {
  toPlayer,
  toPlayerInsert,
  toPlayerNote,
  toPlayerNoteInsert,
  toPlayerNoteUpdate,
  toPlayerUpdate,
  type PlayerNoteRow,
  type PlayerRow,
} from './rows'
import { PlayersContext } from './playersContext'

/**
 * Players and their notes live in Supabase and belong to the authenticated
 * user. This module still imports nothing from the sessions side, so no player
 * change can reach session data — `Session.players[]` remains free text with no
 * link to `players.id`.
 */
function PlayersProvider({ children }: { children: ReactNode }) {
  const { currentUser, initializing, sessionEpoch } = useAuth()
  const userId = currentUser?.id ?? null

  const [players, setPlayers] = useState<Player[]>([])
  const [notes, setNotes] = useState<PlayerNote[]>([])
  const [fetching, setFetching] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Identifies the newest load. Any older one that finishes late is discarded,
  // so a slow response can never overwrite fresher state or a signed-out state.
  const generation = useRef(0)

  const fetchAll = useCallback(async (uid: string, signal: AbortSignal) => {
    const [playersResponse, notesResponse] = await Promise.all([
      supabase
        .from('players')
        .select('*')
        .eq('user_id', uid)
        .order('name', { ascending: true })
        .abortSignal(signal),
      supabase
        .from('player_notes')
        .select('*')
        .eq('user_id', uid)
        .order('sort_order', { ascending: true })
        .abortSignal(signal),
    ])
    const failure = playersResponse.error ?? notesResponse.error
    if (failure) throw failure
    return {
      players: ((playersResponse.data ?? []) as PlayerRow[]).map(toPlayer),
      notes: ((notesResponse.data ?? []) as PlayerNoteRow[]).map(toPlayerNote),
    }
  }, [])

  /**
   * The single load path, used for the initial fetch, the token-refresh and
   * connectivity recovery triggers, and the Retry action.
   */
  const load = useCallback(async () => {
    const current = generation.current + 1
    generation.current = current

    // Signed out: expose empty datasets and never touch the private tables.
    if (!userId) {
      setPlayers([])
      setNotes([])
      setError(null)
      setFetching(false)
      return
    }

    setFetching(true)
    setError(null)

    try {
      const loaded = await loadWithRetry(
        (signal) => fetchAll(userId, signal),
        () => generation.current === current,
      )
      if (generation.current !== current) return
      setPlayers(loaded.players)
      setNotes(loaded.notes)
      setError(null)
    } catch (loadError) {
      if (generation.current !== current) return
      if (!(loadError instanceof StaleLoadError)) {
        logSupabaseError('load players and notes', loadError)
        setPlayers([])
        setNotes([])
        setError(READ_ERROR)
      }
    } finally {
      // Only the newest load owns the flag; a superseded one leaves it alone.
      if (generation.current === current) setFetching(false)
    }
  }, [userId, fetchAll])

  // Reloads when the user changes and when a token refresh produces a new
  // session, which is what lets a stale-token failure recover on its own.
  useEffect(() => {
    void load()
  }, [load, sessionEpoch])

  // Only while the last load failed: retry when connectivity returns or the app
  // comes back to the foreground. Healthy state attaches no listeners, so
  // nothing refetches on every visibility change.
  useEffect(() => {
    if (!userId || error === null) return

    const retry = () => {
      void load()
    }
    const onVisibility = () => {
      if (document.visibilityState === 'visible') retry()
    }

    window.addEventListener('online', retry)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('online', retry)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [userId, error, load])

  /** Re-reads from Supabase, e.g. after a restore, or from a Retry action. */
  const refresh = load

  const addPlayer = useCallback(
    async (draft: PlayerDraft): Promise<MutationResult> => {
      if (!userId) return { ok: false, error: NOT_SIGNED_IN }

      const { data, error: insertError } = await supabase
        .from('players')
        .insert(toPlayerInsert(draft, userId))
        .select()
        .single()

      if (insertError || !data) {
        logSupabaseError('create player', insertError)
        return { ok: false, error: WRITE_ERROR }
      }

      const player = toPlayer(data as PlayerRow)
      setPlayers((current) => [...current, player])
      return { ok: true }
    },
    [userId],
  )

  const updatePlayer = useCallback(
    async (id: string, draft: PlayerDraft): Promise<MutationResult> => {
      if (!userId) return { ok: false, error: NOT_SIGNED_IN }

      const { data, error: updateError } = await supabase
        .from('players')
        .update(toPlayerUpdate(draft))
        .eq('id', id)
        .eq('user_id', userId)
        .select()
        .single()

      if (updateError || !data) {
        logSupabaseError('update player', updateError)
        return { ok: false, error: WRITE_ERROR }
      }

      const player = toPlayer(data as PlayerRow)
      setPlayers((current) =>
        current.map((item) => (item.id === id ? player : item)),
      )
      return { ok: true }
    },
    [userId],
  )

  const deletePlayer = useCallback(
    async (id: string): Promise<MutationResult> => {
      if (!userId) return { ok: false, error: NOT_SIGNED_IN }

      const { error: deleteError } = await supabase
        .from('players')
        .delete()
        .eq('id', id)
        .eq('user_id', userId)

      if (deleteError) {
        logSupabaseError('delete player', deleteError)
        return { ok: false, error: WRITE_ERROR }
      }

      // player_notes.player_id cascades on delete, so the rows are already
      // gone; mirror that locally. Sessions are untouched.
      setPlayers((current) => current.filter((item) => item.id !== id))
      setNotes((current) => current.filter((note) => note.playerId !== id))
      return { ok: true }
    },
    [userId],
  )

  const addNote = useCallback(
    async (
      playerId: string,
      draft: PlayerNoteDraft,
    ): Promise<MutationResult> => {
      if (!userId) return { ok: false, error: NOT_SIGNED_IN }

      const highest = notes
        .filter((note) => note.playerId === playerId)
        .reduce((max, note) => Math.max(max, note.sortOrder), -1)

      const { data, error: insertError } = await supabase
        .from('player_notes')
        .insert(toPlayerNoteInsert(draft, userId, playerId, highest + 1))
        .select()
        .single()

      if (insertError || !data) {
        logSupabaseError('create note', insertError)
        return { ok: false, error: WRITE_ERROR }
      }

      setNotes((current) => [...current, toPlayerNote(data as PlayerNoteRow)])
      return { ok: true }
    },
    [userId, notes],
  )

  const updateNote = useCallback(
    async (
      noteId: string,
      draft: PlayerNoteDraft,
    ): Promise<MutationResult> => {
      if (!userId) return { ok: false, error: NOT_SIGNED_IN }

      const { data, error: updateError } = await supabase
        .from('player_notes')
        .update(toPlayerNoteUpdate(draft))
        .eq('id', noteId)
        .eq('user_id', userId)
        .select()
        .single()

      if (updateError || !data) {
        logSupabaseError('update note', updateError)
        return { ok: false, error: WRITE_ERROR }
      }

      const note = toPlayerNote(data as PlayerNoteRow)
      setNotes((current) =>
        current.map((item) => (item.id === noteId ? note : item)),
      )
      return { ok: true }
    },
    [userId],
  )

  const deleteNote = useCallback(
    async (noteId: string): Promise<MutationResult> => {
      if (!userId) return { ok: false, error: NOT_SIGNED_IN }

      const { error: deleteError } = await supabase
        .from('player_notes')
        .delete()
        .eq('id', noteId)
        .eq('user_id', userId)

      if (deleteError) {
        logSupabaseError('delete note', deleteError)
        return { ok: false, error: WRITE_ERROR }
      }

      setNotes((current) => current.filter((item) => item.id !== noteId))
      return { ok: true }
    },
    [userId],
  )

  /**
   * Swaps a note with its neighbour and renumbers sortOrder from 0. Only the
   * rows whose position actually changed are written, which for a swap is two.
   */
  const moveNote = useCallback(
    async (
      noteId: string,
      direction: 'up' | 'down',
    ): Promise<MutationResult> => {
      if (!userId) return { ok: false, error: NOT_SIGNED_IN }

      const target = notes.find((note) => note.id === noteId)
      if (!target) return { ok: false, error: WRITE_ERROR }

      const siblings = notes
        .filter((note) => note.playerId === target.playerId)
        .sort((a, b) => a.sortOrder - b.sortOrder)

      const from = siblings.findIndex((note) => note.id === noteId)
      const to = direction === 'up' ? from - 1 : from + 1
      // Already at the end of the list: nothing to do, and not an error.
      if (to < 0 || to >= siblings.length) return { ok: true }

      const reordered = [...siblings]
      reordered[from] = siblings[to]
      reordered[to] = siblings[from]

      const updatedAt = new Date().toISOString()
      const changes = reordered
        .map((note, index) => ({ note, sortOrder: index }))
        .filter((change) => change.note.sortOrder !== change.sortOrder)

      const responses = await Promise.all(
        changes.map((change) =>
          supabase
            .from('player_notes')
            .update({ sort_order: change.sortOrder, updated_at: updatedAt })
            .eq('id', change.note.id)
            .eq('user_id', userId),
        ),
      )

      const failed = responses.find((response) => response.error)
      if (failed) {
        logSupabaseError('reorder notes', failed.error)
        return { ok: false, error: WRITE_ERROR }
      }

      const orderById = new Map(
        changes.map((change) => [change.note.id, change.sortOrder]),
      )
      setNotes((current) =>
        current.map((note) => {
          const sortOrder = orderById.get(note.id)
          return sortOrder === undefined
            ? note
            : { ...note, sortOrder, updatedAt }
        }),
      )
      return { ok: true }
    },
    [userId, notes],
  )

  const value = useMemo(
    () => ({
      players,
      notes,
      loading: initializing || fetching,
      error,
      refresh,
      getPlayer: (id: string) => players.find((player) => player.id === id),
      getNotes: (playerId: string) =>
        notes
          .filter((note) => note.playerId === playerId)
          .sort((a, b) => a.sortOrder - b.sortOrder),
      countNotes: (playerId: string) =>
        notes.filter((note) => note.playerId === playerId).length,
      addPlayer,
      updatePlayer,
      deletePlayer,
      addNote,
      updateNote,
      deleteNote,
      moveNote,
    }),
    [
      players,
      notes,
      initializing,
      fetching,
      error,
      refresh,
      addPlayer,
      updatePlayer,
      deletePlayer,
      addNote,
      updateNote,
      deleteNote,
      moveNote,
    ],
  )

  return (
    <PlayersContext.Provider value={value}>{children}</PlayersContext.Provider>
  )
}

export default PlayersProvider
