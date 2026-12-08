import { motion } from 'framer-motion'
import { formatCurrency } from '../../utils/formatCurrency.js'

const themeFor = (featured) =>
  featured
    ? {
        card: 'bg-[#1E293B] text-white border-2 border-accent shadow-2xl shadow-accent/25 lg:-translate-y-2',
        badge: 'bg-accent text-white shadow-accent/30',
        title: 'text-white',
        muted: 'text-slate-300',
        subtle: 'text-slate-400',
        check: 'text-accent',
        countBox:
          'bg-gradient-to-r from-accent/25 via-accent/15 to-amber-400/20 border-accent text-white shadow-lg shadow-accent/25 ring-1 ring-accent/50',
        countLabel: 'text-white',
        button: 'bg-gradient-to-r from-accent via-accent-bright to-accent text-white hover:shadow-accent/40',
        divider: 'border-white/10',
      }
    : {
        card: 'bg-white text-charcoal border border-charcoal/15 shadow-lg hover:border-accent/50 hover:shadow-xl',
        badge: 'bg-charcoal text-white',
        title: 'text-charcoal',
        muted: 'text-charcoal/70',
        subtle: 'text-charcoal/50',
        check: 'text-emerald-600',
        countBox: 'bg-gradient-to-r from-accent/15 via-accent/5 to-amber-500/15 border-accent/35 text-charcoal shadow-sm',
        countLabel: 'text-charcoal',
        button: 'bg-charcoal hover:bg-black text-white',
        divider: 'border-charcoal/10',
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
      className={`relative flex flex-col justify-between rounded-3xl p-6 sm:p-7 transition-all duration-300 cursor-pointer ${theme.card} ${
        isSelected && !pkg.featured ? 'ring-2 ring-accent/60' : ''
      }`}
    >
      {pkg.badge && (
        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
          <span className={`whitespace-nowrap text-[10px] font-mono font-black uppercase tracking-wider px-3.5 py-1 rounded-full shadow-md ${theme.badge}`}>
            {pkg.badge}
          </span>
        </div>
      )}

      <div>
        <div className="pt-2">
          <div className="flex items-start justify-between gap-2">
            <h3 className={`text-lg sm:text-xl font-black tracking-tight ${theme.title}`}>{pkg.name}</h3>
            {pkg.discountPercent > 0 && (
              <span className="shrink-0 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-mono font-black text-emerald-500">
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
                <span className="rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-[10px] font-mono font-black uppercase tracking-wider text-accent">
                  {pkg.levelLabel}
                </span>
              )}
            </div>
          )}
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-black font-mono text-accent">{price}</span>
            {hasDiscount && (
              <span className={`text-xs font-mono line-through ${theme.subtle}`}>{formatCurrency(pkg.mrp, currency)}</span>
            )}
          </div>
          {pkg.description && <p className={`text-xs mt-2.5 leading-relaxed ${theme.muted}`}>{pkg.description}</p>}
        </div>

        <div className={`mt-5 p-3.5 sm:p-4 rounded-2xl border-2 text-center ${theme.countBox}`}>
          <div className="flex items-center justify-center gap-1.5 font-mono">
            <span className="text-base sm:text-xl font-black text-accent tracking-tight">
              {pkg.chartCount.toLocaleString(currency?.locale)}
            </span>
            <span className={`text-xs sm:text-sm font-black uppercase tracking-wider ${theme.countLabel}`}>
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
          className={`w-full flex items-center justify-center gap-2 rounded-full px-4 py-3.5 leading-tight text-xs font-bold uppercase tracking-wider transition-all shadow-md cursor-pointer hover:scale-[1.02] disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100 ${theme.button}`}
        >
          {isProcessing && <span className="h-3.5 w-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />}
          <span>{buttonLabel}</span>
        </button>
        {pkg.footnote && (
          <span className={`block text-center text-[10px] font-mono mt-2 ${theme.subtle}`}>🔒 {pkg.footnote}</span>
        )}
      </div>
    </motion.article>
  )
}
