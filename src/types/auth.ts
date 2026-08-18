/**
 * The app's own user shape. Supabase users are mapped onto this so the UI
 * never depends on the auth provider's types directly.
 */
export interface User {
  id: string
  email: string
}

export type AuthResult = { ok: true } | { ok: false; error: string }
