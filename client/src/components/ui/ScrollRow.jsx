import React, { useCallback, useEffect, useRef, useState } from 'react'
import { FaArrowLeft, FaArrowRight } from 'react-icons/fa'

// One line of buttons that scrolls sideways. Arrows appear only when the items do not fit (not on phones: swipe), and the item at
// `active` is kept in view. Other props (role, aria-label) go to the scrolling row.
export default function ScrollRow({ active = 0, className = '', children, ...rest }) {
  const rowRef = useRef(null)
  const [room, setRoom] = useState({ left: false, right: false })

  const measure = useCallback(() => {
    const row = rowRef.current
    if (!row) return
    const left = row.scrollLeft > 2
    const right = row.scrollLeft + row.clientWidth < row.scrollWidth - 2
    setRoom((r) => (r.left === left && r.right === right ? r : { left, right }))
  }, [])

  useEffect(() => {
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(rowRef.current)
    return () => observer.disconnect()
  }, [measure, children])

  useEffect(() => {
    const row = rowRef.current
    const item = row.children[active]
    if (!item) return
    // only the row moves, never the page
    const offset = item.getBoundingClientRect().left - row.getBoundingClientRect().left
    row.scrollBy({ left: offset - (row.clientWidth - item.offsetWidth) / 2, behavior: 'smooth' })
  }, [active])

  const move = (direction) => rowRef.current.scrollBy({ left: direction * rowRef.current.clientWidth * 0.7, behavior: 'smooth' })

  const arrow = (direction, enabled, label, Icon) => (
    <button
      type="button"
      aria-label={label}
      disabled={!enabled}
      onClick={() => move(direction)}
      className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-bone/20 text-bone transition-colors hover:border-accent hover:bg-accent hover:text-charcoal disabled:pointer-events-none disabled:opacity-30"
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
    </button>
  )

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div ref={rowRef} onScroll={measure} className="no-scrollbar flex min-w-0 flex-1 gap-2 overflow-x-auto" {...rest}>
        {children}
      </div>
      {(room.left || room.right) && (
        <div className="hidden shrink-0 gap-2 sm:flex">
          {arrow(-1, room.left, 'Scroll left', FaArrowLeft)}
          {arrow(1, room.right, 'Scroll right', FaArrowRight)}
        </div>
      )}
    </div>
  )
}
