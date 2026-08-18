import { createContext, useContext } from 'react'
import type { AuthResult, User } from '../types/auth'

export interface AuthContextValue {
  currentUser: User | null
  /** True until the stored Supabase session has been checked on startup. */
  initializing: boolean
  /** Supabase email/password sign-up. Signs the new user straight in. */
  register: (email: string, password: string) => Promise<AuthResult>
  /** Supabase email/password sign-in. */
  login: (email: string, password: string) => Promise<AuthResult>
  /** Supabase sign-out. Sessions, players and notes are untouched. */
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider')
  }
  return context
}
