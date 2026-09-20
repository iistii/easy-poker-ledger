import { createContext, useContext } from 'react'
import type { MutationResult } from '../lib/supabase'
import type { UserPreferences } from '../types/preferences'
import type { CurrencyCodeResult } from '../utils/currency'

export interface PreferencesContextValue {
  preferences: UserPreferences
  /** True while auth is initializing or preferences are being fetched. */
  loading: boolean
  /** Set when the last load failed. */
  error: string | null
  /** Validates, persists, and (on success) applies a new custom currency. */
  addCustomCurrency: (rawCode: string) => Promise<CurrencyCodeResult>
  removeCustomCurrency: (code: string) => Promise<MutationResult>
  /** Re-reads preferences from Supabase. */
  refresh: () => Promise<void>
}

export const PreferencesContext =
  createContext<PreferencesContextValue | null>(null)

export function usePreferences(): PreferencesContextValue {
  const context = useContext(PreferencesContext)
  if (!context) {
    throw new Error('usePreferences must be used inside a PreferencesProvider')
  }
  return context
}
