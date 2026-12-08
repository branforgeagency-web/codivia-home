import { usePaymentLifecycle } from '../hooks/usePaymentLifecycle.js'
import PaymentStatusModal from './PaymentStatusModal.jsx'
import ChartBlockPicker from './ChartBlockPicker.jsx'

// Mount once, inside both the Redux and Auth providers.
export default function PaymentLifecycle() {
  usePaymentLifecycle()
  return (
    <>
      <ChartBlockPicker />
      <PaymentStatusModal />
    </>
  )
}
