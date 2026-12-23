import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useDispatch, useSelector } from 'react-redux'
import { paymentService } from '../../../api/services/paymentService.js'
import { useBodyScrollLock } from '../../../hooks/useBodyScrollLock.js'
import { useEscapeKey } from '../../../hooks/useEscapeKey.js'
import { formatCurrency } from '../../../utils/formatCurrency.js'
import { blockPickerClosed, selectBlockPicker } from '../paymentSlice.js'
import { useCheckout } from '../hooks/useCheckout.js'

const BLOCK_STATUS = Object.freeze({ AVAILABLE: 'available', OWNED: 'owned', PENDING: 'pending' })

const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''

function useBlocks(packageId) {
  const [state, setState] = useState({ data: null, error: null, isLoading: false })

  const load = useCallback(
    (signal) => {
      if (!packageId) return
      setState({ data: null, error: null, isLoading: true })
      paymentService
        .getPackageBlocks(packageId, { signal })
        .then((data) => setState({ data, error: null, isLoading: false }))
        .catch((error) => {
          if (error?.name === 'AbortError') return
          setState({ data: null, error, isLoading: false })
        })
    },
    [packageId]
  )

  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal)
    return () => controller.abort()
  }, [load])

  return { ...state, reload: () => load() }
}

function BlockOption({ block, isSelected, onSelect }) {
  const isAvailable = block.status === BLOCK_STATUS.AVAILABLE
  const note =
    block.status === BLOCK_STATUS.OWNED
      ? block.expiresAt
        ? `Unlocked · until ${formatDate(block.expiresAt)}`
        : 'Unlocked'
      : block.status === BLOCK_STATUS.PENDING
        ? 'Payment being confirmed'
        : null

  return (
    <button
      type="button"
      role="radio"
      aria-checked={isSelected}
      disabled={!isAvailable}
      onClick={() => onSelect(block)}
      className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left transition-colors cursor-pointer disabled:cursor-not-allowed ${
        isSelected
          ? 'border-accent bg-accent/10'
          : isAvailable
            ? 'border-bone/10 hover:border-bone/35'
            : 'border-bone/5 bg-bone/[0.02] opacity-60'
      }`}
    >
      <span>
        <span className="block text-sm font-semibold text-bone">
          Charts {block.start}–{block.end}
        </span>
        <span className="block text-[10px] font-mono uppercase tracking-wider text-bone/40">Pack {block.block}</span>
      </span>
      {note ? (
        <span className="text-right text-[10px] font-mono uppercase tracking-wider text-emerald-300">{note}</span>
      ) : (
        <span
          className={`h-4 w-4 shrink-0 rounded-full border-2 ${isSelected ? 'border-accent bg-accent' : 'border-bone/30'}`}
          aria-hidden="true"
        />
      )}
    </button>
  )
}

function PickerBody({ packageId, packageName, onClose }) {
  const { buyBlock } = useCheckout()
  const { data, error, isLoading, reload } = useBlocks(packageId)
  const [selectedStart, setSelectedStart] = useState(null)

  const blocks = data?.blocks || []
  const firstAvailable = blocks.find((block) => block.status === BLOCK_STATUS.AVAILABLE)

  // Preselect the first range the student does not have yet.
  useEffect(() => {
    setSelectedStart(firstAvailable ? firstAvailable.start : null)
  }, [firstAvailable?.start]) // eslint-disable-line react-hooks/exhaustive-deps

  const selected = blocks.find((block) => block.start === selectedStart)
  const pkg = data?.package

  if (isLoading) {
    return (
      <div className="flex flex-col items-center py-10">
        <span className="h-10 w-10 rounded-full border-4 border-accent/20 border-t-accent animate-spin" aria-hidden="true" />
        <p className="mt-4 text-sm text-bone/55">Checking available charts…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="py-6 text-center">
        <p className="text-base font-semibold text-bone">Couldn't load chart ranges</p>
        <p className="mt-1 text-sm text-bone/55">{error.message}</p>
        <button
          type="button"
          onClick={reload}
          className="mt-5 rounded-full bg-bone px-5 py-2.5 text-sm font-semibold text-charcoal transition-colors hover:bg-accent cursor-pointer"
        >
          Try again
        </button>
      </div>
    )
  }

  if (!blocks.length) {
    return (
      <div className="py-6 text-center">
        <p className="text-base font-semibold text-bone">Charts coming soon</p>
        <p className="mt-1 text-sm text-bone/55">
          This pack needs {pkg?.chartCount} charts, and {data?.totalCharts ?? 0} are ready right now. Please check back soon.
        </p>
      </div>
    )
  }

  return (
    <>
      <p className="text-sm text-bone/55">
        {data.totalCharts} {pkg.levelLabel} charts ready · choose which {pkg.chartCount} to unlock
        {pkg.accessDays ? ` for ${pkg.accessDays} days` : ''}.
      </p>

      <div role="radiogroup" aria-label="Chart range" data-lenis-prevent className="mt-5 max-h-72 space-y-2 overflow-y-auto pr-1">
        {blocks.map((block) => (
          <BlockOption
            key={block.start}
            block={block}
            isSelected={block.start === selectedStart}
            onSelect={(choice) => setSelectedStart(choice.start)}
          />
        ))}
      </div>

      {!firstAvailable && (
        <p className="mt-4 text-center text-sm text-emerald-300">You have unlocked every pack available right now.</p>
      )}

      <button
        type="button"
        disabled={!selected}
        onClick={() => {
          buyBlock({ id: packageId, name: packageName }, selected.start)
          onClose()
        }}
        className="mt-6 w-full rounded-full bg-accent px-4 py-4 text-sm font-semibold text-charcoal transition-colors hover:bg-bone disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
      >
        {selected
          ? `Unlock charts ${selected.start}–${selected.end} • ${formatCurrency(pkg.price, data.currency)}`
          : 'Choose a range'}
      </button>
    </>
  )
}

export default function ChartBlockPicker() {
  const dispatch = useDispatch()
  const picker = useSelector(selectBlockPicker)
  const isOpen = Boolean(picker)
  const close = useCallback(() => dispatch(blockPickerClosed()), [dispatch])

  useBodyScrollLock(isOpen)
  useEscapeKey(isOpen, close)

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          key="chart-block-picker"
          className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="chart-block-picker-title"
          onClick={close}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            onClick={(event) => event.stopPropagation()}
            className="relative w-full max-w-md rounded-[28px] border border-bone/10 bg-[#121110] p-7 text-bone shadow-[0_60px_120px_-30px_rgba(0,0,0,0.9)] sm:p-9"
          >
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="absolute top-5 right-5 h-9 w-9 rounded-full border border-bone/15 flex items-center justify-center text-bone/70 transition hover:border-bone hover:text-bone cursor-pointer"
            >
              ✕
            </button>
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-accent">Choose your charts</p>
            <h2 id="chart-block-picker-title" className="mt-3 pr-10 text-2xl font-semibold tracking-tight text-bone">
              {picker.packageName || 'Choose your charts'}
            </h2>
            <div className="mt-3">
              <PickerBody packageId={picker.packageId} packageName={picker.packageName} onClose={close} />
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
