const SESSION_HINT_KEY = 'codivia_has_session'
const LEGACY_KEYS = ['codivia_jwt_token', 'codivia_user_profile']
const EXPIRY_SKEW_MS = 30000

let accessToken = null
let accessTokenExpiresAt = 0
const clearListeners = new Set()

const safeStorage = {
  get: (key) => {
    try {
      return window.localStorage.getItem(key)
    } catch {
      return null
    }
  },
  set: (key, value) => {
    try {
      window.localStorage.setItem(key, value)
    } catch {
      return
    }
  },
  remove: (key) => {
    try {
      window.localStorage.removeItem(key)
    } catch {
      return
    }
  },
}

export const tokenStore = {
  getAccessToken: () => accessToken,

  isAccessTokenExpiring: () => Boolean(accessToken) && Date.now() >= accessTokenExpiresAt - EXPIRY_SKEW_MS,

  hasSessionHint: () => safeStorage.get(SESSION_HINT_KEY) === '1',

  setSession: ({ access }) => {
    accessToken = access.token
    accessTokenExpiresAt = Date.parse(access.expiresAt) || 0
    safeStorage.set(SESSION_HINT_KEY, '1')
  },

  clear: ({ notify = true } = {}) => {
    const hadSession = Boolean(accessToken) || tokenStore.hasSessionHint()
    accessToken = null
    accessTokenExpiresAt = 0
    safeStorage.remove(SESSION_HINT_KEY)
    if (notify && hadSession) clearListeners.forEach((listener) => listener())
  },

  onClear: (listener) => {
    clearListeners.add(listener)
    return () => clearListeners.delete(listener)
  },

  removeLegacyStorage: () => LEGACY_KEYS.forEach(safeStorage.remove),
}
