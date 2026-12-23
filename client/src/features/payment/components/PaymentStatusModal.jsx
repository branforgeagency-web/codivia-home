import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useDispatch, useSelector } from 'react-redux'
import { useBodyScrollLock } from '../../../hooks/useBodyScrollLock.js'
import { useEscapeKey } from '../../../hooks/useEscapeKey.js'
import { formatCurrency } from '../../../utils/formatCurrency.js'
import { CHECKOUT_STATUS, PAYMENT_ERROR_CODE } from '../paymentConstants.js'
import { checkoutClosed, selectCheckout } from '../paymentSlice.js'
import { useCheckout } from '../hooks/useCheckout.js'

const TOAST_DURATION_MS = 5000
const MODAL_STATUSES = [
  CHECKOUT_STATUS.VERIFYING,
  CHECKOUT_STATUS.CONFIRMING,
  CHECKOUT_STATUS.SUCCEEDED,
  CHECKOUT_STATUS.ALREADY_OWNED,
  CHECKOUT_STATUS.FAILED,
]

function Spinner() {
  return <span className="h-10 w-10 rounded-full border-4 border-accent/20 border-t-accent animate-spin" aria-hidden="true" />
}

function StatusIcon({ tone, children }) {
  const tones = {
    success: 'bg-emerald-500/15 text-emerald-600',
    info: 'bg-sky-500/15 text-sky-600',
    error: 'bg-red-500/15 text-red-600',
  }
  return (
    <span className={`flex h-14 w-14 items-center justify-center rounded-full text-2xl font-black ${tones[tone]}`} aria-hidden="true">
      {children}
    </span>
  )
}

function PrimaryButton({ children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full rounded-full bg-gradient-to-r from-accent via-accent-bright to-accent py-3 text-xs font-bold uppercase tracking-wider text-white shadow-lg shadow-accent/30 hover:scale-[1.02] transition-all cursor-pointer"
    >
      {children}
    </button>
  )
}

function SecondaryButton({ children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full rounded-full border border-charcoal/15 py-2.5 text-xs font-bold text-charcoal/70 hover:bg-charcoal/5 transition-colors cursor-pointer"
    >
      {children}
    </button>
  )
}

function ReceiptRow({ label, value }) {
  if (!value) return null
  return (
    <div className="flex justify-between gap-3">
      <span className="text-charcoal/60">{label}</span>
      <span className="font-bold text-charcoal text-right break-all">{value}</span>
    </div>
  )
}

function ModalBody({ checkout, onClose, onHide, onRetry }) {
  const { status, packageName, payment, error, notice } = checkout
  const amount = payment ? formatCurrency(payment.amount, { code: payment.currency, locale: 'en-IN' }) : null

  switch (status) {
    case CHECKOUT_STATUS.VERIFYING:
      return (
        <>
          <Spinner />
          <h3 className="mt-5 text-xl font-black text-charcoal">Verifying your payment</h3>
          <p className="mt-2 text-xs text-charcoal/70">Securely confirming with the bank. Please don&apos;t close or refresh this page.</p>
        </>
      )

    case CHECKOUT_STATUS.CONFIRMING:
      return (
        <>
          <Spinner />
          <h3 className="mt-5 text-xl font-black text-charcoal">Confirming your payment</h3>
          <p className="mt-2 text-xs text-charcoal/70">
            {notice ||
              'Your payment response was received and we are confirming it with your bank. This usually takes a few seconds. You will not be charged twice.'}
          </p>
          <div className="mt-6 w-full">
            <SecondaryButton onClick={onHide}>Hide — keep checking in the background</SecondaryButton>
          </div>
        </>
      )

    case CHECKOUT_STATUS.SUCCEEDED:
      return (
        <>
          <StatusIcon tone="success">✓</StatusIcon>
          <h3 className="mt-5 text-xl font-black text-charcoal">Payment successful</h3>
          <p className="mt-2 text-xs text-charcoal/70">
            {packageName ? <strong>{packageName}</strong> : 'Your package'} is now unlocked in your Codivia workspace.
          </p>
          <div className="my-5 w-full rounded-2xl bg-slate-50 border border-charcoal/10 p-4 space-y-2 text-xs font-mono text-left">
            <ReceiptRow label="Amount paid" value={amount} />
            <ReceiptRow label="Payment ID" value={payment?.paymentId} />
            <ReceiptRow label="Order ID" value={payment?.orderId} />
          </div>
          <PrimaryButton onClick={onClose}>Done</PrimaryButton>
        </>
      )

    case CHECKOUT_STATUS.ALREADY_OWNED:
      return (
        <>
          <StatusIcon tone="info">i</StatusIcon>
          <h3 className="mt-5 text-xl font-black text-charcoal">Already in your account</h3>
          <p className="mt-2 text-xs text-charcoal/70">{notice}</p>
          <div className="mt-6 w-full">
            <PrimaryButton onClick={onClose}>Got it</PrimaryButton>
          </div>
        </>
      )

    case CHECKOUT_STATUS.FAILED: {
      const isUnavailable = error?.code === PAYMENT_ERROR_CODE.PAYMENT_NOT_CONFIGURED
      return (
        <>
          <StatusIcon tone={isUnavailable ? 'info' : 'error'}>{isUnavailable ? 'i' : '!'}</StatusIcon>
          <h3 className="mt-5 text-xl font-black text-charcoal">
            {isUnavailable ? 'Payments temporarily unavailable' : 'Payment not completed'}
          </h3>
          <p className="mt-2 text-xs text-charcoal/70">
            {isUnavailable ? 'Online payments are not open yet. You have not been charged. Please check back soon.' : error?.message}
          </p>
          <div className="mt-6 w-full space-y-3">
            {checkout.packageId && !isUnavailable && <PrimaryButton onClick={onRetry}>Try again</PrimaryButton>}
            <SecondaryButton onClick={onClose}>Close</SecondaryButton>
          </div>
        </>
      )
    }

    default:
      return null
  }
}

function CancelledToast({ message, onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, TOAST_DURATION_MS)
    return () => clearTimeout(timer)
  }, [onClose])

  return (
    <motion.div
      role="status"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 flex items-center gap-3 rounded-full bg-charcoal px-5 py-3 text-xs font-bold text-white shadow-2xl"
    >
      <span>{message}</span>
      <button type="button" onClick={onClose} aria-label="Dismiss" className="text-white/60 hover:text-white cursor-pointer">
        ✕
      </button>
    </motion.div>
  )
}

export default function PaymentStatusModal() {
  const dispatch = useDispatch()
  const checkout = useSelector(selectCheckout)
  const { buy } = useCheckout()
  const [hiddenStatus, setHiddenStatus] = useState(null)

  const isModal = MODAL_STATUSES.includes(checkout.status) && hiddenStatus !== checkout.status
  const canDismiss = checkout.status !== CHECKOUT_STATUS.VERIFYING

  useEffect(() => {
    if (hiddenStatus && hiddenStatus !== checkout.status) setHiddenStatus(null)
  }, [checkout.status, hiddenStatus])

  const close = useCallback(() => dispatch(checkoutClosed()), [dispatch])
  // While confirming, hiding only tucks the modal away: polling continues and the result pops back up.
  const hide = () => setHiddenStatus(checkout.status)
  const handleDismiss = () => (checkout.status === CHECKOUT_STATUS.CONFIRMING ? hide() : close())
  const retry = () => {
    const { packageId, packageName } = checkout
    dispatch(checkoutClosed())
    buy({ id: packageId, name: packageName })
  }

  useBodyScrollLock(isModal)
  useEscapeKey(isModal && canDismiss, handleDismiss)

  return (
    <AnimatePresence>
      {isModal && (
        <div
          key="payment-status"
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-live="polite"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-md rounded-3xl bg-white p-6 sm:p-8 border border-charcoal/15 shadow-2xl flex flex-col items-center text-center"
          >
            {canDismiss && (
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Close"
                className="absolute top-4 right-4 h-8 w-8 rounded-full bg-charcoal/5 hover:bg-charcoal/10 flex items-center justify-center text-charcoal font-bold transition-colors cursor-pointer"
              >
                ✕
              </button>
            )}
            <ModalBody checkout={checkout} onClose={close} onHide={hide} onRetry={retry} />
            <span className="mt-5 text-[10px] font-mono text-charcoal/40">🔒 Secured by Razorpay · Verified by Codivia servers</span>
          </motion.div>
        </div>
      )}
      {checkout.status === CHECKOUT_STATUS.CANCELLED && (
        <CancelledToast key="payment-cancelled" message={checkout.notice} onClose={close} />
      )}
    </AnimatePresence>
  )
}
