import { useCallback, useEffect, useRef, useState } from 'react'

export function useAsyncAction(action) {
  const actionRef = useRef(action)
  const inFlightRef = useRef(false)
  const mountedRef = useRef(true)
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState(null)

  actionRef.current = action

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const run = useCallback(async (...args) => {
    if (inFlightRef.current) return { ok: false, skipped: true }

    inFlightRef.current = true
    setIsPending(true)
    setError(null)

    try {
      const data = await actionRef.current(...args)
      return { ok: true, data }
    } catch (caught) {
      if (mountedRef.current) setError(caught)
      return { ok: false, error: caught }
    } finally {
      inFlightRef.current = false
      if (mountedRef.current) setIsPending(false)
    }
  }, [])

  const reset = useCallback(() => setError(null), [])

  return { run, isPending, error, reset }
}
