import React, { useState } from 'react'

// The department's uploaded image, or its icon with "No image found" when there is none.
export default function DepartmentImage({ dept, className = '' }) {
  const [failed, setFailed] = useState(false)

  if (!dept.imageUrl || failed) {
    return (
      <div className={`${className} flex flex-col items-center justify-center gap-1 text-center text-charcoal/45`}>
        {dept.icon && <span className="text-3xl leading-none">{dept.icon}</span>}
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider">No image found</span>
      </div>
    )
  }

  return (
    <img
      src={dept.imageUrl}
      alt={dept.name}
      className={className}
      loading="lazy"
      draggable="false"
      onError={() => setFailed(true)}
    />
  )
}
