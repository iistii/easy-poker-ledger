import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { AuthError, User as SupabaseUser } from '@supabase/supabase-js'
import { PRIVACY_VERSION, TERMS_VERSION } from '../config/legal'
import { logSupabaseError, supabase } from '../lib/supabase'
import type { AuthResult, User } from '../types/auth'
import { AuthContext } from './authContext'

/**
 * Authentication is owned entirely by Supabase.
 *
 * No credentials are held here: passwords exist only as form input inside
 * AuthDialog and are handed straight to Supabase. Session storage, refresh and
 * expiry are the Supabase client's responsibility, which is why a session now
 * survives a page reload.
 */
/** Backstop so auth initialization can never leave the app on "Loading…". */
const AUTH_INIT_TIMEOUT_MS = 15_000

function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [initializing, setInitializing] = useState(true)
  // Bumped when Supabase issues a new token. Data providers watch this so a
  // refreshed session can rescue a load that failed on a stale one, even though
  // the user id never changed.
  const [sessionEpoch, setSessionEpoch] = useState(0)

  useEffect(() => {
    let active = true

    // Both getSession() and the INITIAL_SESSION event wait on the client's
    // internal initialization, which itself awaits a token refresh when the
    // stored session has expired. If that network call stalls on a cold start,
    // neither would ever resolve, so give up waiting and let the UI settle.
    const initTimer = window.setTimeout(() => {
      if (active) setInitializing(false)
    }, AUTH_INIT_TIMEOUT_MS)

    // Restore a session persisted by the Supabase client before the UI decides
    // which of the logged-in / logged-out states to show.
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return
        setCurrentUser(toUser(data.session?.user))
      })
      .catch(() => {
        // An unreachable auth server just means nobody is signed in yet.
      })
      .finally(() => {
        if (active) setInitializing(false)
      })

    // Keeps the app in step with sign-in, sign-out and token refresh, including
    // changes made in another tab.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return
      setCurrentUser(toUser(session?.user))
      setInitializing(false)
      if (event === 'TOKEN_REFRESHED') {
        setSessionEpoch((current) => current + 1)
      }
    })

    return () => {
      active = false
      window.clearTimeout(initTimer)
      subscription.unsubscribe()
    }
  }, [])

  const value = useMemo(
    () => ({
      currentUser,
      initializing,
      sessionEpoch,

      register: async (email: string, password: string): Promise<AuthResult> => {
        try {
          const { data, error } = await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: {
              // Carries the accepted legal versions into auth.users metadata,
              // where a server-side trigger copies them into the append-only
              // public.legal_acceptances table. AuthDialog blocks signup until
              // the acknowledgement is ticked. No timestamp is sent: the
              // trigger stamps accepted_at with the database clock.
              data: {
                terms_version: TERMS_VERSION,
                privacy_version: PRIVACY_VERSION,
              },
            },
          })
          if (error) return { ok: false, error: describeAuthError(error) }

          // Email confirmation is disabled on this project, so sign-up returns
          // a session. If that ever changes, say so rather than silently
          // leaving the user signed out.
          if (!data.session) {
            return {
              ok: false,
              error: 'Account created. Please log in to continue.',
            }
          }
          return { ok: true }
        } catch {
          return { ok: false, error: NETWORK_ERROR }
        }
      },

      login: async (email: string, password: string): Promise<AuthResult> => {
        try {
          const { error } = await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          })
          if (error) return { ok: false, error: describeAuthError(error) }
          return { ok: true }
        } catch {
          return { ok: false, error: NETWORK_ERROR }
        }
      },

      logout: async () => {
        try {
          await supabase.auth.signOut()
        } catch {
          // Already signed out locally; the listener below clears the user.
        }
        setCurrentUser(null)
      },

      requestPasswordReset: async (email: string): Promise<AuthResult> => {
        try {
          const { error } = await supabase.auth.resetPasswordForEmail(
            email.trim(),
            {
              // Built from the live origin so the same code works on
              // localhost, Vercel previews and production.
              redirectTo: `${window.location.origin}/reset-password`,
            },
          )
          if (error) return { ok: false, error: describeAuthError(error) }
          return { ok: true }
        } catch {
          return { ok: false, error: NETWORK_ERROR }
        }
      },

      /**
       * Permanently deletes the signed-in account via the delete-account Edge
       * Function. The user id is derived server-side from the verified access
       * token, never sent from here, and no service-role credential exists in
       * this app.
       */
      deleteAccount: async (): Promise<AuthResult> => {
        try {
          const { data } = await supabase.auth.getSession()
          if (!data.session) {
            return {
              ok: false,
              error: 'Your session has expired. Log in again and retry.',
            }
          }

          // invoke() attaches the current session's Authorization header.
          const { error } = await supabase.functions.invoke('delete-account', {
            method: 'POST',
          })
          if (error) {
            logSupabaseError('delete account', error)
            return {
              ok: false,
              error: 'Could not delete your account. Please try again.',
            }
          }

          // The auth user no longer exists, so signOut may fail; either way the
          // local session must be discarded.
          try {
            await supabase.auth.signOut()
          } catch {
            // Already invalid server-side.
          }
          setCurrentUser(null)
          return { ok: true }
        } catch (error) {
          logSupabaseError('delete account', error)
          return { ok: false, error: NETWORK_ERROR }
        }
      },

      updatePassword: async (password: string): Promise<AuthResult> => {
        try {
          // Applies to whatever session is currently established, which on the
          // reset page is the recovery session Supabase created from the link.
          const { error } = await supabase.auth.updateUser({ password })
          if (error) return { ok: false, error: describeAuthError(error) }
          return { ok: true }
        } catch {
          return { ok: false, error: NETWORK_ERROR }
        }
      },
    }),
    [currentUser, initializing, sessionEpoch],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

function toUser(user: SupabaseUser | null | undefined): User | null {
  if (!user) return null
  return { id: user.id, email: user.email ?? '' }
}

const NETWORK_ERROR =
  'Could not reach the server. Check your connection and try again.'

/**
 * Turns a Supabase error into one short user-facing sentence. Raw errors are
 * never shown, so no internal detail leaks into the UI.
 */
function describeAuthError(error: AuthError): string {
  switch (error.code) {
    case 'invalid_credentials':
      return 'Incorrect email or password.'
    case 'user_already_exists':
    case 'email_exists':
      return 'That email is already registered.'
    case 'email_address_invalid':
    case 'validation_failed':
      return 'Enter a valid email address.'
    case 'weak_password':
      // Supabase says exactly what is wrong, e.g. the minimum length.
      return error.message || 'Choose a stronger password.'
    case 'same_password':
      return 'That is already your current password. Choose a different one.'
    case 'reauthentication_needed':
    case 'session_not_found':
      return 'Your reset link is no longer valid. Request a new one.'
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'Too many attempts. Wait a moment and try again.'
    case 'signup_disabled':
      return 'New accounts are not being accepted right now.'
    case 'email_not_confirmed':
      return 'Confirm your email address before logging in.'
  }

  if (error.name === 'AuthRetryableFetchError' || error.status === 0) {
    return NETWORK_ERROR
  }

  // Older Supabase releases report some of these by message only.
  const message = error.message?.toLowerCase() ?? ''
  if (message.includes('invalid login credentials')) {
    return 'Incorrect email or password.'
  }
  if (message.includes('already registered')) {
    return 'That email is already registered.'
  }
  if (message.includes('password')) return error.message
  if (message.includes('email')) return 'Enter a valid email address.'

  return 'Something went wrong. Please try again.'
}

export default AuthProvider
