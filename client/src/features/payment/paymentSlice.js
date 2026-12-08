import { createSelector, createSlice } from '@reduxjs/toolkit'
import { BUSY_CHECKOUT_STATUSES, CHECKOUT_STATUS } from './paymentConstants.js'

const LOAD_STATUS = Object.freeze({ IDLE: 'idle', LOADING: 'loading', SUCCEEDED: 'succeeded', FAILED: 'failed' })

const initialCheckout = {
  status: CHECKOUT_STATUS.IDLE,
  packageId: null,
  packageName: null,
  orderId: null,
  payment: null,
  error: null,
  notice: null,
}

const initialState = {
  enabled: null,
  blockPicker: null,
  checkout: initialCheckout,
  purchases: { items: [], status: LOAD_STATUS.IDLE, error: null },
}

const paymentSlice = createSlice({
  name: 'payment',
  initialState,
  reducers: {
    paymentConfigLoaded(state, { payload }) {
      state.enabled = payload.enabled
    },

    blockPickerOpened(state, { payload }) {
      state.blockPicker = { packageId: payload.id, packageName: payload.name }
    },
    blockPickerClosed(state) {
      state.blockPicker = null
    },

    checkoutPreparing(state, { payload }) {
      state.checkout = {
        ...initialCheckout,
        status: CHECKOUT_STATUS.PREPARING,
        packageId: payload.packageId,
        packageName: payload.packageName,
      }
    },
    checkoutOrderReady(state, { payload }) {
      state.checkout.status = CHECKOUT_STATUS.AWAITING_PAYMENT
      state.checkout.orderId = payload.orderId
      state.checkout.payment = payload.payment
    },
    checkoutVerifying(state) {
      state.checkout.status = CHECKOUT_STATUS.VERIFYING
      state.checkout.error = null
    },
    checkoutConfirming(state, { payload = {} }) {
      state.checkout.status = CHECKOUT_STATUS.CONFIRMING
      state.checkout.orderId = payload.orderId ?? state.checkout.orderId
      state.checkout.packageId = payload.packageId ?? state.checkout.packageId
      state.checkout.packageName = payload.packageName ?? state.checkout.packageName
      state.checkout.payment = payload.payment ?? state.checkout.payment
      state.checkout.notice = payload.notice ?? null
      state.checkout.error = null
    },
    checkoutSucceeded(state, { payload }) {
      state.checkout.status = CHECKOUT_STATUS.SUCCEEDED
      state.checkout.payment = payload.payment
      state.checkout.orderId = payload.payment?.orderId ?? state.checkout.orderId
      state.checkout.packageName = payload.payment?.packageName || state.checkout.packageName
      state.checkout.error = null
      state.checkout.notice = null
    },
    checkoutAlreadyOwned(state, { payload }) {
      state.checkout.status = CHECKOUT_STATUS.ALREADY_OWNED
      state.checkout.notice = payload.message
    },
    checkoutCancelled(state, { payload = {} }) {
      state.checkout.status = CHECKOUT_STATUS.CANCELLED
      state.checkout.notice = payload.message ?? null
    },
    checkoutFailed(state, { payload }) {
      state.checkout.status = CHECKOUT_STATUS.FAILED
      state.checkout.error = { message: payload.message, code: payload.code ?? null }
      state.checkout.notice = null
    },
    checkoutClosed(state) {
      state.checkout = initialCheckout
    },

    purchasesLoading(state) {
      state.purchases.status = LOAD_STATUS.LOADING
      state.purchases.error = null
    },
    purchasesLoaded(state, { payload }) {
      state.purchases = { items: payload, status: LOAD_STATUS.SUCCEEDED, error: null }
    },
    purchasesFailed(state, { payload }) {
      state.purchases.status = LOAD_STATUS.FAILED
      state.purchases.error = payload
    },

    paymentReset() {
      return initialState
    },
  },
})

export const {
  paymentConfigLoaded,
  blockPickerOpened,
  blockPickerClosed,
  checkoutPreparing,
  checkoutOrderReady,
  checkoutVerifying,
  checkoutConfirming,
  checkoutSucceeded,
  checkoutAlreadyOwned,
  checkoutCancelled,
  checkoutFailed,
  checkoutClosed,
  purchasesLoading,
  purchasesLoaded,
  purchasesFailed,
  paymentReset,
} = paymentSlice.actions

export default paymentSlice.reducer

/* ---------------------------------------------------------------- selectors */

const selectPaymentState = (state) => state.payment

export const selectCheckout = (state) => selectPaymentState(state).checkout
export const selectCheckoutStatus = (state) => selectCheckout(state).status
export const selectIsCheckoutBusy = (state) => BUSY_CHECKOUT_STATUSES.includes(selectCheckoutStatus(state))
export const selectActiveCheckoutPackageId = (state) =>
  selectIsCheckoutBusy(state) ? selectCheckout(state).packageId : null
export const selectBlockPicker = (state) => selectPaymentState(state).blockPicker
export const selectPaymentsEnabled = (state) => selectPaymentState(state).enabled
export const selectPurchases = (state) => selectPaymentState(state).purchases.items

export const selectOwnedPackageIds = createSelector(
  [selectPurchases],
  (purchases) => new Set(purchases.filter((purchase) => purchase.isActive).map((purchase) => purchase.packageId))
)
