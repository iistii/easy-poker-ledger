/**
 * Single source of truth for the legal document versions a newly registering
 * user accepts. Both are recorded server-side at signup.
 *
 * Raising these values in a future release would require a renewed-acceptance
 * flow for existing accounts; no such flow exists yet.
 */
export const TERMS_VERSION = '2026-08-31'
export const PRIVACY_VERSION = '2026-08-31'

/** Human-readable effective date shown on both legal pages. */
export const LEGAL_EFFECTIVE_DATE = 'August 31, 2026'

export const LEGAL_OPERATOR = 'Ivan Istomin, an individual'
export const LEGAL_CONTACT_EMAIL = 'ivanistomin@hotmail.com'
