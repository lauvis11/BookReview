import { useEffect, useRef, useState } from 'react'
import { REVEAL_EASE_OUT, getRevealStyle } from '../../utils/revealMotion'

export default function ScrollReveal({
  as = 'div',
  children,
  className = '',
  delay = 0,
  duration = 480,
  distance = 14,
  scaleFrom = 1,
  ease = REVEAL_EASE_OUT,
  threshold = 0.14,
  rootMargin = '0px 0px -32px 0px',
  style,
  ...rest
}) {
  const containerRef = useRef(null)
  const [isVisible, setIsVisible] = useState(() => typeof IntersectionObserver === 'undefined')

  useEffect(() => {
    if (isVisible) return undefined
    const node = containerRef.current
    if (!node || typeof IntersectionObserver === 'undefined') return undefined

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
          observer.disconnect()
        }
      },
      { threshold, rootMargin }
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [isVisible, threshold, rootMargin])

  const Tag = as

  return (
    <Tag
      ref={containerRef}
      onFocusCapture={!isVisible ? () => setIsVisible(true) : undefined}
      className={className}
      style={{
        ...getRevealStyle(isVisible, { delay, duration, distance, scaleFrom, ease }),
        ...style,
      }}
      {...rest}
    >
      {typeof children === 'function' ? children(isVisible) : children}
    </Tag>
  )
}
