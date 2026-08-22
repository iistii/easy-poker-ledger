import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  logSupabaseError,
  NOT_SIGNED_IN,
  READ_ERROR,
  supabase,
  WRITE_ERROR,
  type MutationResult,
} from '../lib/supabase'
import type { Session, SessionDraft } from '../types/session'
import { useAuth } from './authContext'
import {
  toSession,
  toSessionInsert,
  toSessionUpdate,
  type SessionRow,
} from './rows'
import { SessionsContext } from './sessionsContext'

/**
 * Sessions live in Supabase and belong to the authenticated user.
 *
 * Row-level security is the real boundary — every query also filters on
 * `user_id` so the intent is explicit in the code as well. Nothing is queried
 * while signed out, and signing out only clears React state.
 */
function SessionsProvider({ children }: { children: ReactNode }) {
  const { currentUser, initializing } = useAuth()
  const userId = currentUser?.id ?? null

  const [sessions, setSessions] = useState<Session[]>([])
  const [fetching, setFetching] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchSessions = useCallback(async (uid: string) => {
    const { data, error: loadError } = await supabase
      .from('sessions')
      .select('*')
      .eq('user_id', uid)
      .order('date', { ascending: false, nullsFirst: false })
    if (loadError) throw loadError
    return ((data ?? []) as SessionRow[]).map(toSession)
  }, [])

  useEffect(() => {
    // Signed out: expose an empty dataset and never touch the private table.
    if (!userId) {
      setSessions([])
      setError(null)
      setFetching(false)
      return
    }

    let active = true
    setFetching(true)
    setError(null)

    void fetchSessions(userId)
      .then((loaded) => {
        if (!active) return
        setSessions(loaded)
        setError(null)
      })
      .catch((loadError: unknown) => {
        if (!active) return
        logSupabaseError('load sessions', loadError)
        setSessions([])
        setError(READ_ERROR)
      })
      .finally(() => {
        if (active) setFetching(false)
      })

    // Prevents a response for the previous user landing in the new user's state.
    return () => {
      active = false
    }
  }, [userId, fetchSessions])

  /** Re-reads from Supabase, e.g. after a backup restore replaced everything. */
  const refresh = useCallback(async () => {
    if (!userId) return
    setFetching(true)
    try {
      setSessions(await fetchSessions(userId))
      setError(null)
    } catch (loadError) {
      logSupabaseError('reload sessions', loadError)
      setError(READ_ERROR)
    } finally {
      setFetching(false)
    }
  }, [userId, fetchSessions])

  const addSession = useCallback(
    async (draft: SessionDraft): Promise<MutationResult> => {
      if (!userId) return { ok: false, error: NOT_SIGNED_IN }

      const { data, error: insertError } = await supabase
        .from('sessions')
        .insert(toSessionInsert(draft, userId))
        .select()
        .single()

      if (insertError || !data) {
        logSupabaseError('create session', insertError)
        return { ok: false, error: WRITE_ERROR }
      }

      const session = toSession(data as SessionRow)
      setSessions((current) => [session, ...current])
      return { ok: true }
    },
    [userId],
  )

  const updateSession = useCallback(
    async (id: string, draft: SessionDraft): Promise<MutationResult> => {
      if (!userId) return { ok: false, error: NOT_SIGNED_IN }

      const { data, error: updateError } = await supabase
        .from('sessions')
        .update(toSessionUpdate(draft))
        .eq('id', id)
        .eq('user_id', userId)
        .select()
        .single()

      if (updateError || !data) {
        logSupabaseError('update session', updateError)
        return { ok: false, error: WRITE_ERROR }
      }

      const session = toSession(data as SessionRow)
      setSessions((current) =>
        current.map((item) => (item.id === id ? session : item)),
      )
      return { ok: true }
    },
    [userId],
  )

  const deleteSession = useCallback(
    async (id: string): Promise<MutationResult> => {
      if (!userId) return { ok: false, error: NOT_SIGNED_IN }

      const { error: deleteError } = await supabase
        .from('sessions')
        .delete()
        .eq('id', id)
        .eq('user_id', userId)

      if (deleteError) {
        logSupabaseError('delete session', deleteError)
        return { ok: false, error: WRITE_ERROR }
      }

      setSessions((current) => current.filter((item) => item.id !== id))
      return { ok: true }
    },
    [userId],
  )

  const value = useMemo(
    () => ({
      sessions,
      loading: initializing || fetching,
      error,
      getSession: (id: string) => sessions.find((session) => session.id === id),
      addSession,
      updateSession,
      deleteSession,
      refresh,
    }),
    [
      sessions,
      initializing,
      fetching,
      error,
      addSession,
      updateSession,
      deleteSession,
      refresh,
    ],
  )

  return (
    <SessionsContext.Provider value={value}>
      {children}
    </SessionsContext.Provider>
  )
}

export default SessionsProvider
