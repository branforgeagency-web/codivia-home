import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useDispatch, useSelector } from 'react-redux'
import { paymentService } from '../../../api/services/paymentService.js'
import { useBodyScrollLock } from '../../../hooks/useBodyScrollLock.js'
import { useEscapeKey } from '../../../hooks/useEscapeKey.js'
import { formatCurrency } from '../../../utils/formatCurrency.js'
import { purchaseDialogClosed, selectPurchaseDialog } from '../paymentSlice.js'
import { useCheckout } from '../hooks/useCheckout.js'

const Spinner = ({ className }) => (
  <span className={`rounded-full border-accent/20 border-t-accent animate-spin ${className}`} aria-hidden="true" />
)

function Row({ label, value, strong = false }) {
  return (
    <div className={`flex justify-between gap-4 ${strong ? 'border-t border-bone/10 pt-3 text-base font-semibold' : ''}`}>
      <dt className={strong ? '' : 'text-bone/50'}>{label}</dt>
      <dd className={`text-right ${strong ? 'text-accent' : 'font-medium'}`}>{value}</dd>
    </div>
  )
}

// Price summary with an optional coupon. Every price shown comes from the server's quote.
function DialogBody({ pkg }) {
  const { pay } = useCheckout()
  const [quote, setQuote] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [code, setCode] = useState('')
  const [couponError, setCouponError] = useState(null)
  const [isApplying, setIsApplying] = useState(false)

  const load = useCallback(() => {
    setLoadError(null)
    return paymentService.getQuote(pkg.id).then(setQuote).catch(setLoadError)
  }, [pkg.id])

  useEffect(() => {
    load()
  }, [load])

  const applyCoupon = async (couponCode) => {
    if (isApplying) return
    setIsApplying(true)
    setCouponError(null)
    try {
      setQuote(await paymentService.getQuote(pkg.id, couponCode))
      if (!couponCode) setCode('')
    } catch (error) {
      setCouponError(error.message)
    } finally {
      setIsApplying(false)
    }
  }

  if (loadError) {
    return (
      <div className="py-6 text-center" role="alert">
        <p className="text-base font-semibold text-bone">Couldn't load this pack</p>
        <p className="mt-1 text-sm text-bone/55">{loadError.message}</p>
        <button
          type="button"
          onClick={load}
          className="mt-5 rounded-full bg-bone px-5 py-2.5 text-sm font-semibold text-charcoal transition-colors hover:bg-accent cursor-pointer"
        >
          Try again
        </button>
      </div>
    )
  }

  if (!quote) {
    return (
      <div className="flex flex-col items-center py-10" role="status">
        <Spinner className="h-10 w-10 border-4" />
        <p className="mt-4 text-sm text-bone/55">Loading price…</p>
      </div>
    )
  }

  const currency = { code: quote.currency, locale: 'en-IN' }
  const money = (value) => formatCurrency(value, currency)

  return (
    <>
      <p className="text-sm text-bone/60">
        After payment, sign in to Codivia and choose any {quote.chartCount} charts, from any department, system, disease and difficulty.
        {quote.accessDays > 0 && ' When your access ends, those charts are locked and any you have not chosen are lost.'}
      </p>

      <dl className="my-6 space-y-3 rounded-2xl border border-bone/10 bg-bone/[0.03] p-5 text-sm">
        <Row label="Charts" value={quote.chartCount.toLocaleString(currency.locale)} />
        {quote.accessDays > 0 && <Row label="Access" value={`${quote.accessDays} days from payment`} />}
        <Row label="Price" value={money(quote.price)} />
        {quote.discount > 0 && <Row label={`Coupon ${quote.couponCode}`} value={`− ${money(quote.discount)}`} />}
        <Row label="Total today" value={money(quote.amount)} strong />
      </dl>

      {quote.couponCode ? (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-300">
          <span>{quote.couponCode} applied</span>
          <button type="button" disabled={isApplying} onClick={() => applyCoupon('')} className="font-semibold hover:text-bone cursor-pointer disabled:opacity-50">
            Remove
          </button>
        </div>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (code.trim()) applyCoupon(code.trim())
          }}
        >
          <label htmlFor="coupon-code" className="mb-2 block text-xs text-bone/50">
            Coupon code (optional)
          </label>
          <div className="flex gap-2">
            <input
              id="coupon-code"
              value={code}
              maxLength={30}
              autoComplete="off"
              onChange={(event) => {
                setCode(event.target.value.toUpperCase())
                setCouponError(null)
              }}
              aria-invalid={Boolean(couponError)}
              className="min-w-0 flex-1 rounded-full border border-bone/15 bg-bone/[0.03] px-4 py-3 text-sm text-bone outline-none focus:border-accent"
            />
            <button
              type="submit"
              disabled={isApplying || !code.trim()}
              className="flex items-center gap-2 rounded-full border border-bone/25 px-5 text-sm font-semibold transition-colors hover:bg-bone hover:text-charcoal disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isApplying && <Spinner className="h-3.5 w-3.5 border-2" />}
              Apply
            </button>
          </div>
        </form>
      )}
      {couponError && (
        <p role="alert" className="mt-2 text-xs text-red-400">
          {couponError}
        </p>
      )}

      <button
        type="button"
        disabled={isApplying}
        onClick={() => pay(pkg, quote.couponCode)}
        className="mt-6 w-full rounded-full bg-accent px-4 py-4 text-sm font-semibold text-charcoal transition-colors hover:bg-bone disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
      >
        Pay {money(quote.amount)}
      </button>
    </>
  )
}

export default function PurchaseDialog() {
  const dispatch = useDispatch()
  const pkg = useSelector(selectPurchaseDialog)
  const isOpen = Boolean(pkg)
  const close = useCallback(() => dispatch(purchaseDialogClosed()), [dispatch])

  useBodyScrollLock(isOpen)
  useEscapeKey(isOpen, close)

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          key="purchase-dialog"
          className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="purchase-dialog-title"
          onClick={close}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            onClick={(event) => event.stopPropagation()}
            data-lenis-prevent
            className="relative max-h-full w-full max-w-md overflow-y-auto rounded-[28px] border border-bone/10 bg-[#121110] p-7 text-bone shadow-[0_60px_120px_-30px_rgba(0,0,0,0.9)] sm:p-9"
          >
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="absolute top-5 right-5 h-9 w-9 rounded-full border border-bone/15 flex items-center justify-center text-bone/70 transition hover:border-bone hover:text-bone cursor-pointer"
            >
              ✕
            </button>
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-accent">Secure checkout</p>
            <h2 id="purchase-dialog-title" className="mt-3 mb-3 pr-10 text-2xl font-semibold tracking-tight text-bone">
              {pkg.name}
            </h2>
            <DialogBody key={pkg.id} pkg={pkg} />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
