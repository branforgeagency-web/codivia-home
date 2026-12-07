import { useEffect, useRef } from 'react'

export function useEscapeKey(isActive, onEscape) {
  const handlerRef = useRef(onEscape)
  handlerRef.current = onEscape

  useEffect(() => {
    if (!isActive) return undefined

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') handlerRef.current?.()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isActive])
}
