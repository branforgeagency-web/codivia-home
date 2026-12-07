export const wait = (ms, signal) =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'))
      return
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    const onAbort = () => {
      clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })

export const backoffDelay = (attempt, { baseDelayMs, maxDelayMs }) => {
  const exponential = Math.min(maxDelayMs, baseDelayMs * 2 ** attempt)
  const jitter = exponential * 0.2 * Math.random()
  return Math.round(exponential + jitter)
}

// Retries an idempotent async operation with exponential backoff and jitter.
export async function retryWithBackoff(operation, { retries, baseDelayMs, maxDelayMs, shouldRetry, signal } = {}) {
  let attempt = 0
  for (;;) {
    try {
      return await operation(attempt)
    } catch (error) {
      if (attempt >= retries || !shouldRetry?.(error)) throw error
      await wait(backoffDelay(attempt, { baseDelayMs, maxDelayMs }), signal)
      attempt += 1
    }
  }
}
