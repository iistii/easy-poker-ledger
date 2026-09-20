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
import { createEmptyPreferences, type UserPreferences } from '../types/preferences'
import { validateNewCustomCurrency, type CurrencyCodeResult } from '../utils/currency'
import { useAuth } from './authContext'
import { loadWithRetry, StaleLoadError } from './loadWithRetry'
import { toUserPreferences, type UserPreferencesRow } from './rows'
import { PreferencesContext } from './preferencesContext'

/**
 * Account preferences (currently: custom currencies) live in Supabase, one row
 * per user, and belong to the authenticated user like Sessions and Players.
 *
 * This module imports nothing from Sessions or Players: a Session's currency
 * stays its own stored string, so removing a custom currency here never
 * touches session data, and Statistics derives its currency filter options
 * from session data only, never from this provider.
 */
function PreferencesProvider({ children }: { children: ReactNode }) {
  const { currentUser, initializing, sessionEpoch } = useAuth()
  const userId = currentUser?.id ?? null

  const [preferences, setPreferences] = useState<UserPreferences>(
    createEmptyPreferences(),
  )
  const [fetching, setFetching] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Identifies the newest load. Any older one that finishes late is discarded,
  // so a slow response can never overwrite fresher state or a signed-out state.
  const generation = useRef(0)

  const fetchPreferences = useCallback(
    async (uid: string, signal: AbortSignal) => {
      const { data, error: loadError } = await supabase
        .from('user_preferences')
        .select('*')
        .eq('user_id', uid)
        .abortSignal(signal)
        .maybeSingle()
      if (loadError) throw loadError
      return toUserPreferences(data as UserPreferencesRow | null)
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

    // Signed out: expose empty preferences and never touch the private table.
    if (!userId) {
      setPreferences(createEmptyPreferences())
      setError(null)
      setFetching(false)
      return
    }

    setFetching(true)
    setError(null)

    try {
      const loaded = await loadWithRetry(
        (signal) => fetchPreferences(userId, signal),
        () => generation.current === current,
      )
      if (generation.current !== current) return
      setPreferences(loaded)
      setError(null)
    } catch (loadError) {
      if (generation.current !== current) return
      if (!(loadError instanceof StaleLoadError)) {
        logSupabaseError('load preferences', loadError)
        setPreferences(createEmptyPreferences())
        setError(READ_ERROR)
      }
    } finally {
      // Only the newest load owns the flag; a superseded one leaves it alone.
      if (generation.current === current) setFetching(false)
    }
  }, [userId, fetchPreferences])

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

  /**
   * Writes the full custom-currency list. The row may not exist yet for a
   * user who has never changed a preference, so this always upserts rather
   * than assuming an update will match a row.
   */
  const persist = useCallback(
    async (nextCustomCurrencies: string[]): Promise<MutationResult> => {
      if (!userId) return { ok: false, error: NOT_SIGNED_IN }

      const { error: upsertError } = await supabase
        .from('user_preferences')
        .upsert(
          {
            user_id: userId,
            custom_currencies: nextCustomCurrencies,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' },
        )

      if (upsertError) {
        logSupabaseError('save preferences', upsertError)
        return { ok: false, error: WRITE_ERROR }
      }
      return { ok: true }
    },
    [userId],
  )

  const addCustomCurrency = useCallback(
    async (rawCode: string): Promise<CurrencyCodeResult> => {
      if (!userId) return { ok: false, error: NOT_SIGNED_IN }

      const validation = validateNewCustomCurrency(
        rawCode,
        preferences.customCurrencies,
      )
      if (!validation.ok) return validation

      const next = [...preferences.customCurrencies, validation.code]
      const result = await persist(next)
      if (!result.ok) return { ok: false, error: result.error }

      // Applied only after the write succeeds, so the UI never shows a
      // currency that failed to persist.
      setPreferences((current) => ({ ...current, customCurrencies: next }))
      return { ok: true, code: validation.code }
    },
    [userId, preferences.customCurrencies, persist],
  )

  const removeCustomCurrency = useCallback(
    async (code: string): Promise<MutationResult> => {
      if (!userId) return { ok: false, error: NOT_SIGNED_IN }

      // Removing here only ever changes this list. It cannot touch sessions:
      // this module has no reference to session data at all.
      const next = preferences.customCurrencies.filter((item) => item !== code)
      const result = await persist(next)
      if (!result.ok) return result

      setPreferences((current) => ({ ...current, customCurrencies: next }))
      return { ok: true }
    },
    [userId, preferences.customCurrencies, persist],
  )

  const value = useMemo(
    () => ({
      preferences,
      loading: initializing || fetching,
      error,
      addCustomCurrency,
      removeCustomCurrency,
      refresh,
    }),
    [
      preferences,
      initializing,
      fetching,
      error,
      addCustomCurrency,
      removeCustomCurrency,
      refresh,
    ],
  )

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  )
}

export default PreferencesProvider
