import { createContext, useContext } from 'react'
import type { AuthResult, User } from '../types/auth'

export interface AuthContextValue {
  currentUser: User | null
  /** True until the stored Supabase session has been checked on startup. */
  initializing: boolean
  /**
   * Increments on every Supabase token refresh. Data providers reload when it
   * changes, so a refreshed session recovers a load that failed on a stale one.
   */
  sessionEpoch: number
  /** Supabase email/password sign-up. Signs the new user straight in. */
  register: (email: string, password: string) => Promise<AuthResult>
  /** Supabase email/password sign-in. */
  login: (email: string, password: string) => Promise<AuthResult>
  /** Supabase sign-out. Sessions, players and notes are untouched. */
  logout: () => Promise<void>
  /** Sends a Supabase recovery email pointing back at /reset-password. */
  requestPasswordReset: (email: string) => Promise<AuthResult>
  /** Sets a new password for the currently established (recovery) session. */
  updatePassword: (password: string) => Promise<AuthResult>
  /**
   * Permanently deletes the signed-in account and, by database cascade, all of
   * its data. Irreversible.
   */
  deleteAccount: () => Promise<AuthResult>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider')
  }
  return context
}
