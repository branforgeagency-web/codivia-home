import { PAYMENT_TIMING } from '../paymentConstants.js'

const STORAGE_KEY = 'codivia_pending_checkout'

// Holds only non-sensitive identifiers so an interrupted checkout (refresh, crash, lost connection)
// can be reconciled with the server later. The server remains the only source of truth.
const read = () => {
  try {
    const record = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null')
    return record && typeof record.orderId === 'string' ? record : null
  } catch {
    return null
  }
}

export const pendingCheckoutStorage = {
  save: ({ userId, orderId, packageId, packageName }) => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ userId, orderId, packageId, packageName, savedAt: Date.now() })
      )
    } catch {
      // Storage can be unavailable (private mode, quota); recovery then relies on server reconciliation.
    }
  },

  loadFor: (userId) => {
    const record = read()
    if (!record) return null
    const isStale = Date.now() - (record.savedAt || 0) > PAYMENT_TIMING.PENDING_RECORD_MAX_AGE_MS
    if (isStale) {
      pendingCheckoutStorage.clear()
      return null
    }
    return record.userId === userId ? record : null
  },

  clear: (orderId) => {
    try {
      if (orderId && read()?.orderId !== orderId) return
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Nothing to clean up if storage is unavailable.
    }
  },
}
