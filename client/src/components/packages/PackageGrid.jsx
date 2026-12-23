import { useEffect, useState } from 'react'
import { usePackages } from '../../hooks/usePackages.js'
import { useCheckout } from '../../features/payment/index.js'
import PackageCard from './PackageCard.jsx'
import PackageCardSkeleton from './PackageCardSkeleton.jsx'

const GRID_CLASSES = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 items-stretch'
const SKELETON_COUNT = 4

function StatusPanel({ icon, title, message, action }) {
  return (
    <div className="mx-auto max-w-md rounded-[28px] border border-bone/10 bg-[#121110]/85 p-8 text-center">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10 text-xl">{icon}</span>
      <h3 className="mt-4 text-lg font-semibold text-bone">{title}</h3>
      <p className="mt-1 text-sm text-bone/60">{message}</p>
      {action}
    </div>
  )
}

export default function PackageGrid({
  deptId,
  chartLabel,
  onBuy,
  onShowAll,
  className = '',
}) {
  const { activePackageId, isBusy, paymentsEnabled } = useCheckout()
  const { packages, currency, department, isLoading, isError, isEmpty, error, reload } = usePackages({ deptId })
  const [selectedId, setSelectedId] = useState(null)

  useEffect(() => {
    if (!packages.length) return
    setSelectedId((current) =>
      packages.some((pkg) => pkg.id === current) ? current : (packages.find((pkg) => pkg.featured) || packages[0]).id
    )
  }, [packages])

  if (isLoading) {
    return (
      <div className={`${GRID_CLASSES} ${className}`} aria-busy="true" aria-label="Loading packages">
        {Array.from({ length: SKELETON_COUNT }, (_, index) => (
          <PackageCardSkeleton key={index} />
        ))}
      </div>
    )
  }

  if (isError) {
    return (
      <div className={className} role="alert">
        <StatusPanel
          icon="⚠️"
          title="Couldn't load packages"
          message={error?.message || 'Something went wrong while loading packages.'}
          action={
            <button
              type="button"
              onClick={reload}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-bone px-5 py-2.5 text-sm font-semibold text-charcoal hover:bg-accent transition-colors cursor-pointer"
            >
              Try again
            </button>
          }
        />
      </div>
    )
  }

  if (isEmpty) {
    return (
      <div className={className}>
        <StatusPanel
          icon={department?.icon || '📦'}
          title={department ? `No ${department.name} packages yet` : 'No packages available yet'}
          message="New chart packs are on the way. Please check back soon."
          action={
            onShowAll && (
              <button
                type="button"
                onClick={onShowAll}
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-bone px-5 py-2.5 text-sm font-semibold text-charcoal hover:bg-accent transition-colors cursor-pointer"
              >
                View all packages
              </button>
            )
          }
        />
      </div>
    )
  }

  return (
    <div className={`${GRID_CLASSES} ${className}`}>
      {packages.map((pkg) => (
        <PackageCard
          key={pkg.id}
          pkg={pkg}
          currency={currency}
          chartLabel={chartLabel}
          isSelected={selectedId === pkg.id}
          isProcessing={activePackageId === pkg.id}
          isUnavailable={paymentsEnabled === false}
          disabled={isBusy || paymentsEnabled === false}
          onSelect={(selected) => setSelectedId(selected.id)}
          onBuy={onBuy}
        />
      ))}
    </div>
  )
}
