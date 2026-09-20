import { CURRENCIES } from '../types/session'

/**
 * Validation and derivation for the currency picker.
 *
 * Session currency stays an opaque string (see `types/session.ts`); this
 * module only governs what a user may add as a *custom* currency and how the
 * built-in and custom lists combine for the picker. Statistics never imports
 * this file — currency filtering there derives from session data only.
 */

const CODE_PATTERN = /^[A-Za-z]{3}$/

export function normalizeCurrencyCode(code: string): string {
  return code.trim().toUpperCase()
}

export function isValidCurrencyCodeFormat(code: string): boolean {
  return CODE_PATTERN.test(code)
}

export function isBuiltinCurrency(code: string): boolean {
  return (CURRENCIES as readonly string[]).includes(code)
}

export type CurrencyCodeResult =
  | { ok: true; code: string }
  | { ok: false; error: string }

/**
 * Validates a user-entered custom currency code: trims, uppercases, checks
 * shape, and rejects a duplicate of a built-in or an already-added custom
 * currency (case-insensitively).
 */
export function validateNewCustomCurrency(
  rawInput: string,
  existingCustom: string[],
): CurrencyCodeResult {
  const trimmed = rawInput.trim()
  if (trimmed === '') {
    return { ok: false, error: 'Enter a currency code.' }
  }

  const code = normalizeCurrencyCode(trimmed)
  if (!isValidCurrencyCodeFormat(code)) {
    return {
      ok: false,
      error: 'Currency code must be exactly 3 letters, e.g. ARS.',
    }
  }

  if (isBuiltinCurrency(code)) {
    return { ok: false, error: `${code} is already a built-in currency.` }
  }

  if (existingCustom.some((existing) => existing.toUpperCase() === code)) {
    return { ok: false, error: `${code} has already been added.` }
  }

  return { ok: true, code }
}

/**
 * Sanitizes a possibly-untrusted list of custom currency codes (from a
 * backup file): non-strings, malformed codes, built-in duplicates and
 * repeated entries are all dropped rather than failing the whole import.
 */
export function sanitizeCustomCurrencies(value: unknown): string[] {
  if (!Array.isArray(value)) return []

  const result: string[] = []
  const seen = new Set<string>()
  for (const entry of value) {
    if (typeof entry !== 'string') continue
    const code = normalizeCurrencyCode(entry)
    if (!isValidCurrencyCodeFormat(code)) continue
    if (isBuiltinCurrency(code)) continue
    if (seen.has(code)) continue
    seen.add(code)
    result.push(code)
  }
  return result
}

/**
 * Options for a currency picker: built-ins in their defined order, then the
 * user's custom currencies alphabetically, plus (if given) one historical
 * value that must stay selectable even though it is in neither list.
 */
export function currencyPickerOptions(
  customCurrencies: string[],
  historical?: string | null,
): string[] {
  const options = [...CURRENCIES, ...[...customCurrencies].sort()]
  if (historical && !options.includes(historical)) {
    options.push(historical)
  }
  return options
}
