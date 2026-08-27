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
import type { Session, SessionDraft } from '../types/session'
import { useAuth } from './authContext'
import { loadWithRetry, StaleLoadError } from './loadWithRetry'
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
  const { currentUser, initializing, sessionEpoch } = useAuth()
  const userId = currentUser?.id ?? null

  const [sessions, setSessions] = useState<Session[]>([])
  const [fetching, setFetching] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Identifies the newest load. Any older one that finishes late is discarded,
  // so a slow response can never overwrite fresher state or a signed-out state.
  const generation = useRef(0)

  const fetchSessions = useCallback(
    async (uid: string, signal: AbortSignal) => {
      const { data, error: loadError } = await supabase
        .from('sessions')
        .select('*')
        .eq('user_id', uid)
        .order('date', { ascending: false, nullsFirst: false })
        .abortSignal(signal)
      if (loadError) throw loadError
      return ((data ?? []) as SessionRow[]).map(toSession)
    },
    [],
  )

  /**
   * The single load path, used for the initial fetch, the token-refresh and
   * connectivity recovery triggers, and the Retry action.
   */
  const load = useCallback(async () => {
    const current = generation.current + 1
    generation.current = current

    // Signed out: expose an empty dataset and never touch the private table.
    if (!userId) {
      setSessions([])
      setError(null)
      setFetching(false)
      return
    }

    setFetching(true)
    setError(null)

    try {
      const loaded = await loadWithRetry(
        (signal) => fetchSessions(userId, signal),
        () => generation.current === current,
      )
      if (generation.current !== current) return
      setSessions(loaded)
      setError(null)
    } catch (loadError) {
      if (generation.current !== current) return
      if (!(loadError instanceof StaleLoadError)) {
        logSupabaseError('load sessions', loadError)
        setSessions([])
        setError(READ_ERROR)
      }
    } finally {
      // Only the newest load owns the flag; a superseded one leaves it alone.
      if (generation.current === current) setFetching(false)
    }
  }, [userId, fetchSessions])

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
