import { useEffect } from 'react'
import { lockSmoothScroll, unlockSmoothScroll } from '../home/scroll.js'

export function useBodyScrollLock(isLocked) {
  useEffect(() => {
    if (!isLocked) return undefined

    const { overflow, paddingRight } = document.body.style
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth

    document.body.style.overflow = 'hidden'
    if (scrollbarWidth > 0) document.body.style.paddingRight = `${scrollbarWidth}px`
    lockSmoothScroll()

    return () => {
      document.body.style.overflow = overflow
      document.body.style.paddingRight = paddingRight
      unlockSmoothScroll()
    }
  }, [isLocked])
}
