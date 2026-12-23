import { motion } from 'framer-motion'
import { formatCurrency } from '../../utils/formatCurrency.js'

// Dark cards to match the site; the featured pack gets the orange edge and glow.
const themeFor = (featured) =>
  featured
    ? {
        card: 'bg-[#1A1411] text-bone border border-accent/70 shadow-[0_30px_80px_-30px_rgba(242,103,34,0.55)] lg:-translate-y-2',
        badge: 'bg-accent text-charcoal',
        title: 'text-bone',
        muted: 'text-bone/65',
        subtle: 'text-bone/45',
        check: 'text-accent',
        countBox: 'bg-accent/10 border-accent/40 text-bone',
        countLabel: 'text-bone',
        button: 'bg-accent text-charcoal hover:bg-bone',
        divider: 'border-bone/10',
      }
    : {
        card: 'bg-[#121110]/85 text-bone border border-bone/10 hover:border-bone/25 backdrop-blur',
        badge: 'bg-bone text-charcoal',
        title: 'text-bone',
        muted: 'text-bone/60',
        subtle: 'text-bone/40',
        check: 'text-emerald-400',
        countBox: 'bg-bone/[0.04] border-bone/10 text-bone',
        countLabel: 'text-bone',
        button: 'border border-bone/25 text-bone hover:bg-bone hover:text-charcoal',
        divider: 'border-bone/10',
      }

export default function PackageCard({
  pkg,
  currency,
  isSelected = false,
  isProcessing = false,
  isOwned = false,
  isUnavailable = false,
  disabled = false,
  chartLabel,
  onSelect,
  onBuy,
}) {
  const theme = themeFor(pkg.featured)
  const price = formatCurrency(pkg.price, currency)
  const hasDiscount = pkg.mrp !== null && pkg.mrp > pkg.price
  // Packs are sold in full blocks of chartCount; none means there are not enough charts uploaded yet.
  const hasCharts = (pkg.blockCount ?? 1) > 0
  const buttonLabel = isOwned
    ? 'Purchased ✓'
    : isProcessing
      ? 'Processing…'
      : isUnavailable
        ? 'Payments opening soon'
        : !hasCharts
          ? 'Charts coming soon'
          : `${pkg.ctaLabel || 'Buy pack'} • ${price}`

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      onClick={() => onSelect?.(pkg)}
      aria-current={isSelected || undefined}
      className={`relative flex flex-col justify-between rounded-[28px] p-6 sm:p-7 transition-all duration-300 cursor-pointer ${theme.card} ${
        isSelected && !pkg.featured ? 'border-bone/40' : ''
      }`}
    >
      {pkg.badge && (
        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
          <span className={`whitespace-nowrap text-[10px] font-mono uppercase tracking-[0.2em] px-3.5 py-1 rounded-full ${theme.badge}`}>
            {pkg.badge}
          </span>
        </div>
      )}

      <div>
        <div className="pt-2">
          <div className="flex items-start justify-between gap-2">
            <h3 className={`text-xl sm:text-2xl font-semibold tracking-tight ${theme.title}`}>{pkg.name}</h3>
            {pkg.discountPercent > 0 && (
              <span className="shrink-0 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-mono text-emerald-300">
                {pkg.discountPercent}% OFF
              </span>
            )}
          </div>
          {(pkg.department?.name || pkg.levelLabel) && (
            <div className="mt-1 flex flex-wrap items-center gap-2">
              {pkg.department?.name && (
                <span className={`text-[10px] font-mono font-bold uppercase tracking-widest ${theme.subtle}`}>
                  {pkg.department.icon ? `${pkg.department.icon} ` : ''}{pkg.department.name}
                </span>
              )}
              {pkg.levelLabel && (
                <span className="rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider text-accent">
                  {pkg.levelLabel}
                </span>
              )}
            </div>
          )}
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-4xl sm:text-5xl font-semibold tracking-tight text-bone">{price}</span>
            {hasDiscount && (
              <span className={`text-xs font-mono line-through ${theme.subtle}`}>{formatCurrency(pkg.mrp, currency)}</span>
            )}
          </div>
          {pkg.description && <p className={`text-xs mt-2.5 leading-relaxed ${theme.muted}`}>{pkg.description}</p>}
        </div>

        <div className={`mt-5 p-3.5 sm:p-4 rounded-2xl border text-center ${theme.countBox}`}>
          <div className="flex items-center justify-center gap-1.5 font-mono">
            <span className="text-base sm:text-xl font-semibold text-accent tracking-tight">
              {pkg.chartCount.toLocaleString(currency?.locale)}
            </span>
            <span className={`text-xs sm:text-sm uppercase tracking-wider ${theme.countLabel}`}>
              {chartLabel || 'Practice Charts'}
            </span>
          </div>
          {(pkg.highlightNote || pkg.accessDays) && (
            <span className={`block text-[10px] font-mono font-bold mt-0.5 uppercase tracking-widest ${theme.muted}`}>
              {[pkg.highlightNote, pkg.accessDays ? `${pkg.accessDays}-day access` : null].filter(Boolean).join(' · ')}
            </span>
          )}
          {pkg.availableCharts !== undefined && (
            <span className={`block text-[10px] font-mono font-bold mt-1 uppercase tracking-widest ${theme.subtle}`}>
              {hasCharts
                ? `${pkg.availableCharts.toLocaleString(currency?.locale)} charts ready · ${pkg.blockCount} ${pkg.blockCount === 1 ? 'pack' : 'packs'}`
                : 'More charts coming soon'}
            </span>
          )}
        </div>

        {pkg.features.length > 0 && (
          <ul className="mt-5 space-y-2.5 text-xs">
            {pkg.features.map((feature) => (
              <li key={feature} className="flex items-start gap-2">
                <span className={`text-sm leading-none font-bold ${theme.check}`}>✓</span>
                <span className={theme.muted}>{feature}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className={`mt-8 pt-4 border-t ${theme.divider}`}>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            onBuy?.(pkg, currency)
          }}
          disabled={disabled || isProcessing || isOwned || !hasCharts}
          aria-busy={isProcessing}
          className={`w-full flex items-center justify-center gap-2 rounded-full px-4 py-3.5 leading-tight text-sm font-semibold transition-colors duration-300 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${theme.button}`}
        >
          {isProcessing && <span className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />}
          <span>{buttonLabel}</span>
        </button>
        {pkg.footnote && (
          <span className={`block text-center text-[10px] font-mono mt-2 ${theme.subtle}`}>🔒 {pkg.footnote}</span>
        )}
      </div>
    </motion.article>
  )
}
