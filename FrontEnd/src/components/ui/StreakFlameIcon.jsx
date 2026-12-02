import { motion as Motion } from 'motion/react'

export default function StreakFlameIcon({
  isActive = false,
  igniteKey = 0,
  size = 34,
  className = '',
}) {
  const shouldIgnite = isActive && igniteKey > 0

  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      aria-hidden="true"
    >
      {/* Destello único de encendido (no infinito) cuando se activa la racha */}
      {shouldIgnite && (
        <Motion.span
          key={`halo-${igniteKey}`}
          initial={{ scale: 0.55, opacity: 0.5 }}
          animate={{ scale: 1.48, opacity: 0 }}
          transition={{ duration: 0.58, ease: [0.16, 1, 0.3, 1] }}
          style={{ borderRadius: '9999px' }}
          className="pointer-events-none absolute inset-0 bg-[#fb923c]/40"
        />
      )}

      <Motion.svg
        key={isActive ? `flame-on-${igniteKey}` : 'flame-off'}
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`relative z-10 overflow-visible ${
          isActive ? '' : 'text-[#879b95] dark:text-[#63636e]'
        }`}
      >
        {/* Llama exterior naranja (pivotada en la base 50% 100%) */}
        <Motion.path
          d="M12 2.5C12.3 5.7 10.1 7.6 9.3 9.7C8.9 10.7 9 11.8 9.6 12.6C8.7 12.1 8.1 11.1 7.9 9.9C6.2 11.4 5.2 13.5 5.2 15.8C5.2 19.6 8.2 22 12 22C15.8 22 18.8 19.6 18.8 15.7C18.8 12.6 16.9 9.9 15.2 7.8C13.9 6.2 12.8 4.6 12 2.5Z"
          fill={isActive ? '#f97316' : 'none'}
          stroke={isActive ? '#ea580c' : 'currentColor'}
          strokeWidth={isActive ? 1.15 : 1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }}
          initial={shouldIgnite ? { scaleX: 0.78, scaleY: 0.65, rotate: 0 } : false}
          animate={
            shouldIgnite
              ? {
                  scaleX: [0.78, 0.92, 1.06, 0.97, 1.02, 1],
                  scaleY: [0.65, 1.18, 0.94, 1.07, 0.98, 1],
                  rotate: [0, -7, 6, -3.5, 1.5, 0],
                }
              : { scaleX: 1, scaleY: 1, rotate: 0 }
          }
          transition={
            shouldIgnite
              ? {
                  duration: 0.85,
                  ease: 'easeInOut',
                  times: [0, 0.22, 0.45, 0.68, 0.85, 1],
                }
              : { duration: 0.2 }
          }
        />

        {/* Núcleo interior amarillo vibrante (sigue a la llama exterior con leve desfase físico) */}
        <Motion.path
          d="M12.2 12.2C12.4 14 11.2 15.1 10.8 16.3C10.5 17.2 10.8 18.2 11.5 18.8C11.9 19.1 12.5 19.2 13 19C14.1 18.6 14.8 17.5 14.8 16.2C14.8 14.6 13.7 13.3 12.2 12.2Z"
          fill={isActive ? '#facc15' : 'none'}
          stroke={isActive ? '#fde047' : 'none'}
          strokeWidth={0.5}
          style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }}
          initial={shouldIgnite ? { scale: 0.25, opacity: 0, rotate: 0 } : false}
          animate={
            isActive
              ? shouldIgnite
                ? {
                    scale: [0.25, 1.24, 0.92, 1.08, 1],
                    opacity: [0, 1, 0.9, 1, 1],
                    rotate: [0, 6, -5, 2.5, 0],
                  }
                : { scale: 1, opacity: 1, rotate: 0 }
              : { scale: 0.85, opacity: 0, rotate: 0 }
          }
          transition={
            shouldIgnite
              ? {
                  duration: 0.78,
                  delay: 0.06,
                  ease: 'easeOut',
                  times: [0, 0.28, 0.54, 0.78, 1],
                }
              : { duration: 0.18 }
          }
        />
      </Motion.svg>
    </span>
  )
}
