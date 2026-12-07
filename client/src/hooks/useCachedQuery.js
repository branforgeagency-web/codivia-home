import { useCallback, useEffect, useRef, useState } from 'react'

export const QUERY_STATUS = Object.freeze({
  IDLE: 'idle',
  LOADING: 'loading',
  SUCCESS: 'success',
  ERROR: 'error',
})

const cache = new Map()

const runQuery = (key, fetcher, force) => {
  if (!force && cache.has(key)) return cache.get(key)
  const promise = fetcher().catch((error) => {
    cache.delete(key)
    throw error
  })
  cache.set(key, promise)
  return promise
}

export const invalidateQuery = (keyPrefix) => {
  ;[...cache.keys()].filter((key) => key.startsWith(keyPrefix)).forEach((key) => cache.delete(key))
}

export function useCachedQuery(key, fetcher, { enabled = true } = {}) {
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher

  const [state, setState] = useState({ status: enabled ? QUERY_STATUS.LOADING : QUERY_STATUS.IDLE, data: null, error: null })
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    if (!enabled) {
      setState({ status: QUERY_STATUS.IDLE, data: null, error: null })
      return undefined
    }

    let active = true
    setState((current) => ({ ...current, status: QUERY_STATUS.LOADING, error: null }))

    runQuery(key, () => fetcherRef.current(), reloadCount > 0)
      .then((data) => active && setState({ status: QUERY_STATUS.SUCCESS, data, error: null }))
      .catch((error) => active && setState((current) => ({ ...current, status: QUERY_STATUS.ERROR, error })))

    return () => {
      active = false
    }
  }, [key, enabled, reloadCount])

  const reload = useCallback(() => setReloadCount((count) => count + 1), [])

  return {
    ...state,
    isLoading: state.status === QUERY_STATUS.LOADING,
    isError: state.status === QUERY_STATUS.ERROR,
    isSuccess: state.status === QUERY_STATUS.SUCCESS,
    reload,
  }
}
