import { configureStore } from '@reduxjs/toolkit'
import paymentReducer from '../features/payment/paymentSlice.js'

export const store = configureStore({
  reducer: {
    payment: paymentReducer,
  },
  devTools: import.meta.env.DEV,
})
