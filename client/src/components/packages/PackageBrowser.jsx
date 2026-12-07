import { useEffect, useState } from 'react'
import DepartmentFilter from './DepartmentFilter.jsx'
import PackageGrid from './PackageGrid.jsx'

export default function PackageBrowser({ initialDeptId = null, onBuy, processingPackageId, disabled, className = '' }) {
  const [selectedDeptId, setSelectedDeptId] = useState(initialDeptId)

  useEffect(() => {
    setSelectedDeptId(initialDeptId)
  }, [initialDeptId])

  return (
    <div className={className}>
      <DepartmentFilter selectedDeptId={selectedDeptId} onSelect={setSelectedDeptId} disabled={disabled} />
      <PackageGrid
        className="mt-10"
        deptId={selectedDeptId}
        onBuy={onBuy}
        onShowAll={selectedDeptId ? () => setSelectedDeptId(null) : undefined}
        processingPackageId={processingPackageId}
        disabled={disabled}
      />
    </div>
  )
}
