const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

/** Today as `YYYY-MM-DD` in the user's local timezone. */
export function todayIso(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

/** `2026-08-08` -> `8 Aug 2026` */
export function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number)
  if (!year || !month || !day || month < 1 || month > 12) return iso
  return `${day} ${MONTHS[month - 1]} ${year}`
}

/** An ISO timestamp -> `8 Aug 2026` in the user's local timezone. */
export function formatTimestamp(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`
}

/** `2026-08` -> `August 2026` */
export function formatMonthKey(key: string): string {
  const [year, month] = key.split('-').map(Number)
  if (!year || !month || month < 1 || month > 12) return key
  return `${MONTH_NAMES[month - 1]} ${year}`
}

/** `2026, 8` -> `August 2026` */
export function formatMonth(year: number, month: number): string {
  if (month < 1 || month > 12) return `${year}`
  return `${MONTH_NAMES[month - 1]} ${year}`
}

/** Zero is neutral: it is neither a win nor a loss. */
export function amountTone(value: number): 'positive' | 'negative' | null {
  if (value > 0) return 'positive'
  if (value < 0) return 'negative'
  return null
}

/**
 * `currency` is a plain string so that a currency added in a future version
 * still renders correctly.
 */
export function formatAmount(
  value: number,
  currency: string | null,
  options: { signed?: boolean } = {},
): string {
  const rounded = Math.round(value * 100) / 100
  const number = Math.abs(rounded).toLocaleString('en-US', {
    maximumFractionDigits: 2,
  })
  let sign = ''
  if (rounded < 0) sign = '-'
  else if (options.signed && rounded > 0) sign = '+'
  return currency ? `${sign}${number} ${currency}` : `${sign}${number}`
}

/** `255` -> `4h 15m`, `45` -> `45m`, `180` -> `3h` */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest}m`
  if (rest === 0) return `${hours}h`
  return `${hours}h ${rest}m`
}
