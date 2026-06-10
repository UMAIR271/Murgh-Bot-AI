const DEFAULT_TIMEOUT_MS = 8000

export class FetchTimeoutError extends Error {
  constructor(ms: number) {
    super(`Request timed out after ${ms}ms`)
    this.name = "FetchTimeoutError"
  }
}

/** Prevent Supabase/network calls from leaving the UI stuck on "Loading…". */
export function withQueryTimeout<T>(
  promise: PromiseLike<T>,
  ms = DEFAULT_TIMEOUT_MS,
): Promise<T> {
  return Promise.race([
    Promise.resolve(promise),
    new Promise<T>((_, reject) => {
      setTimeout(() => reject(new FetchTimeoutError(ms)), ms)
    }),
  ])
}
