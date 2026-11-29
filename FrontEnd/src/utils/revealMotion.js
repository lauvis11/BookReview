import { useEffect, useState } from 'react'

/**
 * Tokens de movimiento compartidos con Home (BookShelfReveal, GenresSection, AI strip)
 * basados en la filosofía de Emil Kowalski:
 * - Solo compositor GPU: `opacity` + `transform: translate3d(...)` (cero blur animado en scroll).
 */
export const REVEAL_EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)'
export const REVEAL_EASE_EXPO = 'cubic-bezier(0.16, 1, 0.3, 1)'

export function useMountReveal(ready = true) {
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    if (!ready) return undefined
    let frame1 = 0
    let frame2 = 0
    frame1 = requestAnimationFrame(() => {
      frame2 = requestAnimationFrame(() => {
        setRevealed(true)
      })
    })
    return () => {
      cancelAnimationFrame(frame1)
      cancelAnimationFrame(frame2)
    }
  }, [ready])

  return ready && revealed
}

export function getRevealStyle(
  visible,
  {
    delay = 0,
    duration = 480,
    distance = 14,
    scaleFrom = 1,
    ease = REVEAL_EASE_OUT,
  } = {}
) {
  const hiddenTransform =
    scaleFrom !== 1
      ? `translate3d(0, ${distance}px, 0) scale(${scaleFrom})`
      : `translate3d(0, ${distance}px, 0)`

  const visibleTransform =
    scaleFrom !== 1 ? 'translate3d(0, 0, 0) scale(1)' : 'translate3d(0, 0, 0)'

  return {
    opacity: visible ? 1 : 0,
    transform: visible ? visibleTransform : hiddenTransform,
    transitionProperty: 'opacity, transform',
    transitionDuration: `${duration}ms`,
    transitionTimingFunction: ease,
    transitionDelay: visible ? `${delay}ms` : '0ms',
  }
}
