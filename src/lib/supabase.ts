import { createClient } from '@supabase/supabase-js'

/**
 * The single browser Supabase client.
 *
 * Only the publishable (anon) key belongs here. Everything in a `VITE_`
 * variable is inlined into the client bundle and is therefore public, so a
 * service_role key or database password must never be used in this app.
 */
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!supabaseUrl || !supabasePublishableKey) {
  // Thrown at import time so a misconfigured environment fails loudly and
  // immediately rather than surfacing as a confusing auth error later.
  throw new Error(
    'Missing Supabase configuration. Copy .env.example to .env.local and set ' +
      'VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY, then restart the dev server.',
  )
}

export const supabase = createClient(supabaseUrl, supabasePublishableKey)

/** Short, safe message for any failed read. */
export const READ_ERROR = 'Could not load your data. Please try again.'

/** Short, safe message for any failed write. */
export const WRITE_ERROR = 'Could not save your change. Please try again.'

export const NOT_SIGNED_IN = 'You need to be signed in to do that.'

export type MutationResult = { ok: true } | { ok: false; error: string }

/**
 * Technical detail goes to the console in development only. The UI shows one of
 * the short messages above, so no internal detail reaches the user.
 */
export function logSupabaseError(action: string, error: unknown): void {
  if (import.meta.env.DEV) {
    console.error(`[supabase] ${action} failed:`, error)
  }
}
