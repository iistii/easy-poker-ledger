export const CURRENCIES = ['THB', 'USD', 'RUB'] as const

export type CurrencyCode = (typeof CURRENCIES)[number]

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
