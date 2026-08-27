import { DB_TIMEOUT_MS } from '../lib/supabase'

/** Total attempts for one initial load, including the first try. */
export const MAX_ATTEMPTS = 3

/** Short backoff between attempts; index 0 is the wait after attempt 1. */
const BACKOFF_MS = [500, 1500]

/** Thrown when a newer load has superseded this one. */
export class StaleLoadError extends Error {}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}

/**
 * Runs one attempt under a hard deadline.
 *
 * The signal is passed to PostgREST so the request itself is aborted, and the
 * deadline promise rejects independently. That second half matters: a Supabase
 * data request first awaits `auth.getSession()` for its token, so a stall
 * during session/token resolution would otherwise never settle and no abort
 * signal would help.
 */
async function withDeadline<T>(
  attempt: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  const controller = new AbortController()
  let timer: number | undefined

  const deadline = new Promise<never>((_, reject) => {
    timer = window.setTimeout(() => {
      controller.abort()
      reject(new Error(`Request exceeded ${DB_TIMEOUT_MS}ms`))
    }, DB_TIMEOUT_MS)
  })

  try {
    return await Promise.race([attempt(controller.signal), deadline])
  } finally {
    if (timer !== undefined) window.clearTimeout(timer)
  }
}

/**
 * Retries a load a small number of times with short backoff, then gives up so
 * the caller can show a recoverable error instead of loading forever.
 *
 * `isCurrent` is checked between attempts so a superseded load (user changed,
 * signed out, or a newer reload started) stops early and never writes state.
 */
export async function loadWithRetry<T>(
  attempt: (signal: AbortSignal) => Promise<T>,
  isCurrent: () => boolean,
): Promise<T> {
  let lastError: unknown

  for (let index = 0; index < MAX_ATTEMPTS; index += 1) {
    if (!isCurrent()) throw new StaleLoadError()

    try {
      return await withDeadline(attempt)
    } catch (error) {
      lastError = error
    }

    const backoff = BACKOFF_MS[index]
    if (backoff !== undefined) await delay(backoff)
  }

  throw lastError
}
