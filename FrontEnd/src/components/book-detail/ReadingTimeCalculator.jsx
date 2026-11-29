import { useState } from 'react'
import { AnimatePresence, motion as Motion } from 'motion/react'
import {
  blur,
  scale,
  spring,
  transition as motionTransition,
  useShouldReduceMotion,
  useTempoTransition,
} from '@animate-ui/react/utils/motion'
import { Calendar, Clock, RotateCcw } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import {
  DEFAULT_DAILY_MINUTES,
  DEFAULT_TOTAL_PAGES_FALLBACK,
  computeBookProgressFromState,
  saveReaderPreferences,
  useReadingTracker,
} from '../../utils/readingTrackerStore'

// Ritmo fijo de lectura: 1 minuto 20 segundos por página (80 segundos)
const SECONDS_PER_PAGE = 80
const QUICK_MINUTE_PRESETS = [15, 30, 45, 60]

function formatEstimatedFinishDate(baseTimestamp, daysNeeded) {
  const finishDate = new Date(baseTimestamp)
  finishDate.setDate(finishDate.getDate() + daysNeeded)
  return new Intl.DateTimeFormat('es-AR', {
    day: 'numeric',
    month: 'long',
  }).format(finishDate)
}

export default function ReadingTimeCalculator({ book }) {
  const { user } = useAuth()
  const { trackerState, preferences } = useReadingTracker(user?.id)
  const reduce = useShouldReduceMotion()

  const pressSpring = useTempoTransition(spring.press)
  const revealTransition = useTempoTransition(motionTransition.reveal)
  const swapTransition = useTempoTransition(motionTransition.swap)

  const initialMinutes = Math.min(
    360,
    Math.max(5, Number(preferences?.dailyMinutes) || DEFAULT_DAILY_MINUTES)
  )

  const [minutesInput, setMinutesInput] = useState(String(initialMinutes))
  const [submittedMinutes, setSubmittedMinutes] = useState(null)
  const [scope, setScope] = useState('remaining')
  const [baseTimestamp] = useState(() => {
    const today = new Date()
    today.setHours(12, 0, 0, 0)
    return today.getTime()
  })

  const rawBookPages = Number(book?.pages)
  const roundedBookPages = Number.isFinite(rawBookPages) ? Math.round(rawBookPages) : 0
  const hasExactPageCount = roundedBookPages > 0
  const totalPages = hasExactPageCount ? roundedBookPages : DEFAULT_TOTAL_PAGES_FALLBACK

  const bookProgress = computeBookProgressFromState(trackerState, book)
  const canToggleRemaining = bookProgress.pagesRead > 0 && bookProgress.pagesRead < totalPages
  const remainingPages =
    bookProgress.totalPages === totalPages
      ? bookProgress.remainingPages
      : Math.max(1, totalPages - bookProgress.pagesRead)

  const activeScope = canToggleRemaining ? scope : 'full'
  const targetPages = activeScope === 'remaining' ? remainingPages : totalPages

  // Cálculo basado en ritmo fijo interno: 1m 20s (80s) por hoja
  const totalSeconds = targetPages * SECONDS_PER_PAGE
  const totalReadingMinutes = Math.max(1, Math.round(totalSeconds / 60))

  const activeMinutes = submittedMinutes || initialMinutes
  const daysNeeded = Math.max(1, Math.ceil(totalReadingMinutes / activeMinutes))
  const pagesPerDay = Math.max(1, Math.round((activeMinutes * 60) / SECONDS_PER_PAGE))
  const formattedFinishDate = formatEstimatedFinishDate(baseTimestamp, daysNeeded)

  const commitMinutes = (rawValue) => {
    const parsed = Math.round(Number(rawValue))
    if (!Number.isFinite(parsed) || parsed <= 0) return
    const clamped = Math.min(360, Math.max(5, parsed))
    setMinutesInput(String(clamped))
    setSubmittedMinutes(clamped)
    saveReaderPreferences(user?.id, { dailyMinutes: clamped })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    commitMinutes(minutesInput)
  }

  const handleReset = () => {
    setSubmittedMinutes(null)
  }

  const pressTap = reduce ? undefined : { transform: `scale(${scale.press})` }
  const parsedDraft = Number(minutesInput)
  const isDraftValid = Number.isFinite(parsedDraft) && parsedDraft >= 5 && parsedDraft <= 360

  return (
    <section
      aria-labelledby="reading-calculator-heading"
      className="pt-8 border-t border-[#18332f]/[0.08] dark:border-white/[0.08] max-w-[60ch]"
    >
      {/* Compact Editorial Header (without showing 1m 20s/page) */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <Clock
            size={17}
            strokeWidth={1.85}
            absoluteStrokeWidth
            aria-hidden="true"
            className="text-[#c9833b] dark:text-[#edbd79] shrink-0"
          />
          <h2
            id="reading-calculator-heading"
            className="text-lg sm:text-[19px] font-semibold text-[#18332f] dark:text-[#f0ede6]"
          >
            Calculadora de lectura
          </h2>
        </div>

        <span className="text-xs text-[#5d726c] dark:text-[#a6b7b1] tabular-nums">
          {targetPages} {targetPages === 1 ? 'página' : 'páginas'}
          {!hasExactPageCount ? ' (est.)' : ''}
        </span>
      </div>

      {/* Optional compact scope switch if user already logged progress */}
      {canToggleRemaining && (
        <div className="flex items-center gap-4 mb-4 text-xs">
          <button
            type="button"
            onClick={() => setScope('remaining')}
            className={`cursor-pointer transition-colors duration-150 ${
              activeScope === 'remaining'
                ? 'font-semibold text-[#0e5146] dark:text-[#edbd79] underline underline-offset-4'
                : 'text-[#5d726c] dark:text-[#a6b7b1] hover:text-[#18332f] dark:hover:text-[#f0ede6]'
            }`}
          >
            Lo que te falta ({remainingPages} págs.)
          </button>
          <button
            type="button"
            onClick={() => setScope('full')}
            className={`cursor-pointer transition-colors duration-150 ${
              activeScope === 'full'
                ? 'font-semibold text-[#0e5146] dark:text-[#edbd79] underline underline-offset-4'
                : 'text-[#5d726c] dark:text-[#a6b7b1] hover:text-[#18332f] dark:hover:text-[#f0ede6]'
            }`}
          >
            Libro completo ({totalPages} págs.)
          </button>
        </div>
      )}

      {/* 2-Step Animated Flow: Input Minutes -> Estimated Duration */}
      <AnimatePresence mode="wait" initial={false}>
        {submittedMinutes === null ? (
          <Motion.form
            key="calc-input"
            onSubmit={handleSubmit}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6, filter: blur.icon }}
            animate={{
              opacity: 1,
              y: 0,
              filter: 'blur(0px)',
              transition: revealTransition,
            }}
            exit={
              reduce
                ? { opacity: 0, transition: swapTransition }
                : { opacity: 0, y: -6, filter: blur.icon, transition: swapTransition }
            }
            className="space-y-4"
          >
            <p className="text-sm text-[#4a615b] dark:text-[#b7c5bf]">
              ¿Cuántos minutos por día pensás leer este libro?
            </p>

            {/* Quick Presets */}
            <div className="flex flex-wrap items-center gap-2">
              {QUICK_MINUTE_PRESETS.map((preset) => (
                <Motion.button
                  key={preset}
                  type="button"
                  onClick={() => commitMinutes(preset)}
                  whileTap={pressTap}
                  transition={pressSpring}
                  style={{ borderRadius: '9999px' }}
                  className="min-h-[38px] px-3.5 py-2 text-xs font-medium tabular-nums bg-[#f5f3ed] hover:bg-[#e9e4d9] dark:bg-[#192824] dark:hover:bg-[#223631] text-[#18332f] dark:text-[#f0ede6] transition-colors duration-150 [-webkit-tap-highlight-color:transparent] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146]"
                >
                  {preset} min
                </Motion.button>
              ))}
            </div>

            {/* Custom Minutes Input (no hover background/spinner effects) + Highlighted "min / día" */}
            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <div className="inline-flex items-baseline gap-2 border-b border-[#18332f]/[0.22] dark:border-white/[0.2] focus-within:border-[#0e5146] dark:focus-within:border-[#edbd79] pb-1 transition-colors duration-150">
                <input
                  id="reading-daily-minutes"
                  type="number"
                  inputMode="numeric"
                  min={5}
                  max={360}
                  value={minutesInput}
                  onChange={(e) => setMinutesInput(e.target.value)}
                  aria-label="Minutos de lectura por día"
                  style={{ backgroundColor: 'transparent' }}
                  className="w-16 text-lg font-semibold text-[#18332f] dark:text-[#f0ede6] tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <label
                  htmlFor="reading-daily-minutes"
                  className="text-sm font-semibold text-[#18332f] dark:text-[#f0ede6] select-none"
                >
                  min / día
                </label>
              </div>

              <Motion.button
                type="submit"
                disabled={!isDraftValid}
                whileTap={!isDraftValid ? undefined : pressTap}
                transition={pressSpring}
                style={{ borderRadius: '9999px' }}
                className="min-h-[40px] px-5 py-2 bg-[#18332f] hover:bg-[#0e5146] dark:bg-[#166e5e] dark:hover:bg-[#1b8270] text-white text-xs sm:text-sm font-medium transition-colors duration-150 [-webkit-tap-highlight-color:transparent] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146]"
              >
                Calcular duración
              </Motion.button>
            </div>
          </Motion.form>
        ) : (
          <Motion.div
            key="calc-result"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10, filter: blur.surface }}
            animate={{
              opacity: 1,
              y: 0,
              filter: 'blur(0px)',
              transition: revealTransition,
            }}
            exit={
              reduce
                ? { opacity: 0, transition: swapTransition }
                : { opacity: 0, y: -6, filter: blur.icon, transition: swapTransition }
            }
            className="space-y-4"
          >
            {/* Primary Estimated Duration Readout (crisp readable sans-serif, no total reading time) */}
            <div className="flex flex-wrap items-baseline gap-x-10 gap-y-3">
              <div>
                <span className="block text-xs font-medium text-[#5d726c] dark:text-[#a6b7b1]">
                  Duración estimada
                </span>
                <div className="mt-1.5 flex items-baseline gap-2 tabular-nums">
                  <span className="font-hero-sans text-4xl sm:text-[42px] font-bold tracking-tight leading-none text-[#18332f] dark:text-[#f0ede6]">
                    {daysNeeded}
                  </span>
                  <span className="font-hero-sans text-lg font-semibold text-[#4a615b] dark:text-[#a6b7b1]">
                    {daysNeeded === 1 ? 'día' : 'días'}
                  </span>
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#5d726c] dark:text-[#a6b7b1]">
                  Avance diario
                </span>
                <span className="mt-1.5 block font-hero-sans text-xl font-semibold text-[#18332f] dark:text-[#f0ede6] tabular-nums">
                  ~{pagesPerDay} {pagesPerDay === 1 ? 'pág.' : 'págs.'}
                </span>
              </div>
            </div>

            {/* Larger Finish Date Paragraph + Change Minutes Action */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="inline-flex items-start gap-2.5 text-[15px] sm:text-base leading-relaxed text-[#3e544e] dark:text-[#c7d3ce]">
                <Calendar
                  size={16}
                  strokeWidth={1.85}
                  absoluteStrokeWidth
                  aria-hidden="true"
                  className="text-[#c9833b] dark:text-[#edbd79] shrink-0 mt-1"
                />
                <span>
                  Leyendo{' '}
                  <strong className="font-semibold text-[#18332f] dark:text-[#f0ede6] tabular-nums">
                    {submittedMinutes} min/día
                  </strong>
                  , aproximadamente lo terminarías un{' '}
                  <strong className="font-semibold text-[#18332f] dark:text-[#f0ede6]">
                    {formattedFinishDate}
                  </strong>
                  .
                </span>
              </p>

              <Motion.button
                type="button"
                onClick={handleReset}
                whileTap={pressTap}
                transition={pressSpring}
                className="inline-flex items-center gap-1.5 py-1.5 text-xs font-semibold text-[#0e5146] dark:text-[#edbd79] hover:underline [-webkit-tap-highlight-color:transparent] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] rounded"
              >
                <RotateCcw size={13} strokeWidth={1.9} absoluteStrokeWidth />
                <span>Cambiar minutos</span>
              </Motion.button>
            </div>
          </Motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
