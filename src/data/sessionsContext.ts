import { createContext, useContext } from 'react'
import type { MutationResult } from '../lib/supabase'
import type { Session, SessionDraft } from '../types/session'

export interface SessionsContextValue {
  sessions: Session[]
  /** True while auth is initializing or sessions are being fetched. */
  loading: boolean
  /** Set when the last load failed. */
  error: string | null
  getSession: (id: string) => Session | undefined
  addSession: (draft: SessionDraft) => Promise<MutationResult>
  updateSession: (id: string, draft: SessionDraft) => Promise<MutationResult>
  deleteSession: (id: string) => Promise<MutationResult>
  /** Re-reads sessions from Supabase. */
  refresh: () => Promise<void>
}

export const SessionsContext = createContext<SessionsContextValue | null>(null)

export function useSessions(): SessionsContextValue {
  const context = useContext(SessionsContext)
  if (!context) {
    throw new Error('useSessions must be used inside a SessionsProvider')
  }
  return context
}
