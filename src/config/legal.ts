/**
 * Single source of truth for the legal document versions a newly registering
 * user accepts. Both are recorded server-side at signup.
 *
 * Raising these values in a future release would require a renewed-acceptance
 * flow for existing accounts; no such flow exists yet.
 */
export const TERMS_VERSION = '2026-08-31'
export const PRIVACY_VERSION = '2026-09-21'

/**
 * Human-readable effective dates shown on each legal page. Kept separate
 * because the two documents can be revised on different dates — e.g. the
 * Privacy Policy's 2026-09-21 update (Vercel Web Analytics disclosure) did
 * not change the Terms of Use.
 */
export const TERMS_EFFECTIVE_DATE = 'August 31, 2026'
export const PRIVACY_EFFECTIVE_DATE = 'September 21, 2026'

export const LEGAL_OPERATOR = 'Ivan Istomin, an individual'
export const LEGAL_CONTACT_EMAIL = 'ivanistomin@hotmail.com'
