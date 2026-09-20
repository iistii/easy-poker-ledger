/** Short list of common built-in currencies, in display order. Not deletable. */
export const CURRENCIES = [
  'USD',
  'EUR',
  'GBP',
  'CNY',
  'THB',
  'RUB',
  'BRL',
  'MXN',
  'CAD',
  'AUD',
] as const

/**
 * A plain string rather than a union of the built-ins: users can add custom
 * currency codes (see `utils/currency.ts` and `data/PreferencesProvider.tsx`),
 * and a session's stored currency must keep working even after a currency is
 * removed from preferences, or came from an older/newer build's default list.
 */
export type CurrencyCode = string

export interface AdditionalBuyIn {
  id: string
  amount: number | null
}

/** A session without an id — what the form produces. Every field is optional. */
export interface SessionDraft {
  date: string | null
  startTime: string | null
  endTime: string | null
  location: string | null
  currency: CurrencyCode | null
  smallBlind: number | null
  bigBlind: number | null
  initialBuyIn: number | null
  additionalBuyIns: AdditionalBuyIn[]
  cashOut: number | null
  players: string[]
  notes: string | null
  /** Display-only for now: attachment storage is not implemented. */
  attachments: string[]
}

export interface Session extends SessionDraft {
  id: string
}

export function createEmptyDraft(): SessionDraft {
  return {
    date: null,
    startTime: null,
    endTime: null,
    location: null,
    currency: null,
    smallBlind: null,
    bigBlind: null,
    initialBuyIn: null,
    additionalBuyIns: [],
    cashOut: null,
    players: [],
    notes: null,
    attachments: [],
  }
}
