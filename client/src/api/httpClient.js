import { API_BASE_URL, REQUEST_TIMEOUT_MS } from '../config/env.js'
import { ApiError } from './ApiError.js'
import { ENDPOINTS, PUBLIC_AUTH_ENDPOINTS } from './endpoints.js'
import { tokenStore } from './tokenStore.js'

const REFRESH_LOCK_NAME = 'codivia-auth-refresh'
const RETRYABLE_AUTH_CODES = new Set(['ACCESS_TOKEN_EXPIRED', 'ACCESS_TOKEN_INVALID', 'ACCESS_TOKEN_MISSING', 'PASSWORD_CHANGED'])

let refreshInFlight = null

const parseJson = async (response) => {
  const text = await response.text()
  if (!text) return {}
  try {
    return JSON.parse(text)
  } catch {
    return { message: text }
  }
}

const toApiError = (response, body) =>
  new ApiError(body.message || `Request failed with status ${response.status}`, {
    status: response.status,
    code: body.errorCode || (typeof body.code === 'string' ? body.code : undefined),
    errors: body.details || body.errors || [],
  })

const withCrossTabLock = (task) =>
  typeof navigator !== 'undefined' && navigator.locks?.request
    ? navigator.locks.request(REFRESH_LOCK_NAME, task)
    : task()

const send = async (path, { method = 'GET', body, headers = {}, withAuth = true, signal } = {}) => {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  const abortFromCaller = () => controller.abort()
  signal?.addEventListener('abort', abortFromCaller)

  const token = withAuth ? tokenStore.getAccessToken() : null

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      credentials: 'include',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
    return { response, body: await parseJson(response) }
  } catch (error) {
    if (error.name === 'AbortError') {
      if (signal?.aborted) throw error
      throw ApiError.timeout()
    }
    throw ApiError.network()
  } finally {
    clearTimeout(timeoutId)
    signal?.removeEventListener('abort', abortFromCaller)
  }
}

export const refreshAccessToken = () => {
  if (!refreshInFlight) {
    refreshInFlight = withCrossTabLock(async () => {
      const { response, body } = await send(ENDPOINTS.AUTH.REFRESH, { method: 'POST', withAuth: false })
      if (!response.ok) throw toApiError(response, body)
      tokenStore.setSession(body.tokens)
      return body
    })
      .catch((error) => {
        if (error.status === 401) tokenStore.clear()
        throw error
      })
      .finally(() => {
        refreshInFlight = null
      })
  }
  return refreshInFlight
}

const shouldAttemptRefresh = (path, response, body, alreadyRetried) =>
  !alreadyRetried &&
  response.status === 401 &&
  !PUBLIC_AUTH_ENDPOINTS.has(path) &&
  RETRYABLE_AUTH_CODES.has(body.code) &&
  tokenStore.hasSessionHint()

export const request = async (path, options = {}) => {
  const isProtected = options.withAuth !== false && !PUBLIC_AUTH_ENDPOINTS.has(path)

  if (isProtected && tokenStore.isAccessTokenExpiring()) {
    await refreshAccessToken().catch(() => null)
  }

  let result = await send(path, options)

  if (isProtected && shouldAttemptRefresh(path, result.response, result.body, options.retried)) {
    await refreshAccessToken()
    result = await send(path, { ...options, retried: true })
  }

  if (!result.response.ok) throw toApiError(result.response, result.body)
  return result.body
}

export const http = {
  get: (path, options) => request(path, { ...options, method: 'GET' }),
  post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
  put: (path, body, options) => request(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
  delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
}
