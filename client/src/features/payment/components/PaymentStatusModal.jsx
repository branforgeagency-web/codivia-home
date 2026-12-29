import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useDispatch, useSelector } from 'react-redux'
import { useBodyScrollLock } from '../../../hooks/useBodyScrollLock.js'
import { useEscapeKey } from '../../../hooks/useEscapeKey.js'
import { formatCurrency } from '../../../utils/formatCurrency.js'
import { CHECKOUT_STATUS, PAYMENT_ERROR_CODE } from '../paymentConstants.js'
import { checkoutClosed, selectAppUrl, selectCheckout } from '../paymentSlice.js'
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
    success: 'bg-emerald-400/15 text-emerald-300',
    info: 'bg-sky-400/15 text-sky-300',
    error: 'bg-red-400/15 text-red-300',
  }
  return (
    <span className={`flex h-16 w-16 items-center justify-center rounded-full text-2xl font-semibold ${tones[tone]}`} aria-hidden="true">
      {children}
    </span>
  )
}

function PrimaryButton({ children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full rounded-full bg-accent py-4 text-sm font-semibold text-charcoal transition-colors hover:bg-bone cursor-pointer"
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
      className="w-full rounded-full border border-bone/15 py-3 text-sm text-bone/70 transition hover:border-bone/40 hover:text-bone cursor-pointer"
    >
      {children}
    </button>
  )
}

function ReceiptRow({ label, value }) {
  if (!value) return null
  return (
    <div className="flex justify-between gap-3">
      <span className="text-bone/45">{label}</span>
      <span className="text-right text-bone break-all">{value}</span>
    </div>
  )
}

function ModalBody({ checkout, appUrl, onClose, onHide, onRetry }) {
  const { status, packageName, payment, error, notice } = checkout
  const amount = payment ? formatCurrency(payment.amount, { code: payment.currency, locale: 'en-IN' }) : null

  switch (status) {
    case CHECKOUT_STATUS.VERIFYING:
      return (
        <>
          <Spinner />
          <h3 className="mt-6 text-2xl font-semibold tracking-tight text-bone">Verifying your payment</h3>
          <p className="mt-2 text-sm text-bone/60">Securely confirming with the bank. Please don&apos;t close or refresh this page.</p>
        </>
      )

    case CHECKOUT_STATUS.CONFIRMING:
      return (
        <>
          <Spinner />
          <h3 className="mt-6 text-2xl font-semibold tracking-tight text-bone">Confirming your payment</h3>
          <p className="mt-2 text-sm text-bone/60">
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
          <h3 className="mt-6 text-2xl font-semibold tracking-tight text-bone">Payment successful</h3>
          <p className="mt-2 text-sm text-bone/60">
            {packageName ? <strong>{packageName}</strong> : 'Your package'} is ready. Sign in to Codivia with this same account and
            choose {payment?.chartCount ? `your ${payment.chartCount} charts` : 'your charts'}, from any department, system, disease and difficulty.
          </p>
          <div className="my-6 w-full rounded-2xl border border-bone/10 bg-bone/[0.03] p-5 space-y-2.5 text-xs font-mono text-left">
            <ReceiptRow label="Amount paid" value={amount} />
            <ReceiptRow label="Coupon" value={payment?.couponCode} />
            <ReceiptRow label="Payment ID" value={payment?.paymentId} />
            <ReceiptRow label="Order ID" value={payment?.orderId} />
          </div>
          <div className="w-full space-y-3">
            {appUrl && (
              <a
                href={appUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full rounded-full bg-accent py-4 text-sm font-semibold text-charcoal transition-colors hover:bg-bone"
              >
                Choose my charts in Codivia
              </a>
            )}
            {appUrl ? <SecondaryButton onClick={onClose}>Close</SecondaryButton> : <PrimaryButton onClick={onClose}>Done</PrimaryButton>}
          </div>
        </>
      )

    case CHECKOUT_STATUS.ALREADY_OWNED:
      return (
        <>
          <StatusIcon tone="info">i</StatusIcon>
          <h3 className="mt-6 text-2xl font-semibold tracking-tight text-bone">Already in your account</h3>
          <p className="mt-2 text-sm text-bone/60">{notice}</p>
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
          <h3 className="mt-6 text-2xl font-semibold tracking-tight text-bone">
            {isUnavailable ? 'Payments temporarily unavailable' : 'Payment not completed'}
          </h3>
          <p className="mt-2 text-sm text-bone/60">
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
      className="fixed bottom-6 left-1/2 z-[95] -translate-x-1/2 flex items-center gap-3 rounded-full border border-bone/15 bg-[#121110] px-5 py-3 text-sm text-bone shadow-2xl"
    >
      <span>{message}</span>
      <button type="button" onClick={onClose} aria-label="Dismiss" className="text-bone/50 hover:text-bone cursor-pointer">
        ✕
      </button>
    </motion.div>
  )
}

export default function PaymentStatusModal() {
  const dispatch = useDispatch()
  const checkout = useSelector(selectCheckout)
  const appUrl = useSelector(selectAppUrl)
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
          className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-live="polite"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-md rounded-[28px] border border-bone/10 bg-[#121110] p-7 text-bone shadow-[0_60px_120px_-30px_rgba(0,0,0,0.9)] sm:p-9 flex flex-col items-center text-center"
          >
            {canDismiss && (
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Close"
                className="absolute top-5 right-5 h-9 w-9 rounded-full border border-bone/15 flex items-center justify-center text-bone/70 transition hover:border-bone hover:text-bone cursor-pointer"
              >
                ✕
              </button>
            )}
            <ModalBody checkout={checkout} appUrl={appUrl} onClose={close} onHide={hide} onRetry={retry} />
            <span className="mt-6 text-[11px] text-bone/35">Secured by Razorpay · verified by Codivia servers</span>
          </motion.div>
        </div>
      )}
      {checkout.status === CHECKOUT_STATUS.CANCELLED && (
        <CancelledToast key="payment-cancelled" message={checkout.notice} onClose={close} />
      )}
    </AnimatePresence>
  )
}
