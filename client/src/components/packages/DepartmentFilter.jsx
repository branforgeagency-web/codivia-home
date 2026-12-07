import { usePackageDepartments } from '../../hooks/usePackageDepartments.js'

const CHIP_BASE =
  'shrink-0 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-60'
const CHIP_ACTIVE = 'bg-charcoal border-charcoal text-white shadow-md'
const CHIP_IDLE = 'bg-white border-charcoal/15 text-charcoal/80 hover:border-accent/50 hover:text-charcoal'

function Chip({ isActive, onClick, children, disabled }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={isActive}
      onClick={onClick}
      disabled={disabled}
      className={`${CHIP_BASE} ${isActive ? CHIP_ACTIVE : CHIP_IDLE}`}
    >
      {children}
    </button>
  )
}

export default function DepartmentFilter({ selectedDeptId, onSelect, disabled = false }) {
  const { departments, isLoading, isError, reload } = usePackageDepartments()

  if (isLoading) {
    return (
      <div className="flex gap-2 overflow-hidden" aria-busy="true" aria-label="Loading departments">
        {Array.from({ length: 5 }, (_, index) => (
          <span key={index} className="h-9 w-32 shrink-0 rounded-full bg-charcoal/10 animate-pulse" />
        ))}
      </div>
    )
  }

  if (isError) {
    return (
      <p className="text-xs text-charcoal/60">
        Couldn't load departments.{' '}
        <button type="button" onClick={reload} className="font-bold text-accent hover:underline cursor-pointer">
          Retry
        </button>
      </p>
    )
  }

  return (
    <div role="tablist" aria-label="Filter packages by department" className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
      <Chip isActive={!selectedDeptId} onClick={() => onSelect(null)} disabled={disabled}>
        <span>All departments</span>
      </Chip>
      {departments.map((department) => (
        <Chip
          key={department.id}
          isActive={selectedDeptId === department.id}
          onClick={() => onSelect(department.id)}
          disabled={disabled}
        >
          <span>{department.name}</span>
        </Chip>
      ))}
    </div>
  )
}
