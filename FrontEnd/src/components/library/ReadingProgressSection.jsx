import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion as Motion } from 'motion/react'
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trophy,
  X,
} from 'lucide-react'
import StreakFlameIcon from '../ui/StreakFlameIcon'
import {
  computeBookProgressFromState,
  getTodayDateStr,
  resolveBookId,
  resolveBookTotalPages,
  useReadingTracker,
} from '../../utils/readingTrackerStore'

const WEEKDAY_SHORT_LABELS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

function buildCalendarWeek(todayStr, weekOffset, pagesByDate) {
  const [y, m, d] = String(todayStr).split('-').map(Number)
  const todayDate = y && m && d ? new Date(y, m - 1, d) : new Date()
  const sunday = new Date(todayDate)
  sunday.setDate(todayDate.getDate() - todayDate.getDay() + weekOffset * 7)

  const days = []
  for (let i = 0; i < 7; i += 1) {
    const dt = new Date(sunday)
    dt.setDate(sunday.getDate() + i)
    const year = dt.getFullYear()
    const month = String(dt.getMonth() + 1).padStart(2, '0')
    const day = String(dt.getDate()).padStart(2, '0')
    const dateStr = `${year}-${month}-${day}`
    const pages = pagesByDate.get(dateStr) || 0

    days.push({
      date: dateStr,
      dayNum: dt.getDate(),
      weekdayIndex: dt.getDay(),
      shortLabel: WEEKDAY_SHORT_LABELS[dt.getDay()],
      pages,
      active: pages > 0,
      isToday: dateStr === todayStr,
      isFuture: dateStr > todayStr,
    })
  }

  const labelDate = new Date(sunday)
  labelDate.setDate(sunday.getDate() + 3)
  const monthLabel = new Intl.DateTimeFormat('es-AR', {
    month: 'short',
    year: 'numeric',
  }).format(labelDate)

  return {
    days,
    monthLabel: monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1),
  }
}

function formatAuthor(author) {
  if (Array.isArray(author)) {
    const joined = author.filter(Boolean).join(', ')
    return joined || 'Autor desconocido'
  }
  return author || 'Autor desconocido'
}

export default function ReadingProgressSection({
  userId,
  readingBooks = [],
  completedBooks = [],
  flameIgniteKey = 1,
  feedback = null,
  onDismissFeedback,
  onRequestPickBook,
  onSelectBookForLog,
}) {
  const { trackerState, booksProgress, logs, streakStats } = useReadingTracker(userId)
  const [weekOffset, setWeekOffset] = useState(0)
  const [weekDirection, setWeekDirection] = useState(0)

  const todayStr = getTodayDateStr()

  const completedIds = useMemo(
    () => new Set(completedBooks.map(resolveBookId).filter(Boolean)),
    [completedBooks]
  )

  const latestSessionByBook = useMemo(() => {
    const map = new Map()
    ;(logs || []).forEach((entry, idx) => {
      const bookId = entry?.bookId ? String(entry.bookId) : null
      if (!bookId) return
      const rawTime = entry.timestamp || entry.createdAt || entry.date || ''
      const parsed = Date.parse(rawTime)
      const ts = Number.isFinite(parsed) ? parsed : 0
      const prev = map.get(bookId)
      if (!prev || ts > prev.ts || (ts === prev.ts && idx < prev.order)) {
        map.set(bookId, { ts, order: idx })
      }
    })
    return map
  }, [logs])

  const inProgressBooks = useMemo(() => {
    const mergedMap = new Map()

    for (const book of readingBooks) {
      const bookId = resolveBookId(book)
      if (!bookId) continue
      const progress = computeBookProgressFromState(trackerState, book)
      mergedMap.set(bookId, {
        id: bookId,
        bookId,
        title: book.title || trackerState.booksProgress?.[bookId]?.title || 'Libro sin título',
        author: formatAuthor(book.author ?? trackerState.booksProgress?.[bookId]?.author),
        img: book.img || trackerState.booksProgress?.[bookId]?.img || null,
        pages: progress.totalPages,
        totalPages: progress.totalPages,
        progress,
        completedToday: progress.isCompleted && progress.completedAt === todayStr,
      })
    }

    for (const entry of Object.values(booksProgress || {})) {
      const bookId = resolveBookId(entry)
      if (!bookId || mergedMap.has(bookId)) continue
      const progress = computeBookProgressFromState(trackerState, entry)
      const isMarkedCompletedElsewhere = completedIds.has(bookId)
      const completedToday = progress.isCompleted && entry?.completedAt === todayStr

      if ((!progress.isCompleted && !isMarkedCompletedElsewhere) || completedToday) {
        const totalPages = resolveBookTotalPages(entry)
        mergedMap.set(bookId, {
          id: bookId,
          bookId,
          title: entry.title || 'Libro sin título',
          author: formatAuthor(entry.author),
          img: entry.img || null,
          pages: totalPages,
          totalPages,
          progress,
          completedToday,
        })
      }
    }

    return Array.from(mergedMap.values())
      .sort((a, b) => {
        const sessionA = latestSessionByBook.get(String(a.bookId))
        const sessionB = latestSessionByBook.get(String(b.bookId))

        if (sessionA && sessionB) {
          if (sessionA.ts !== sessionB.ts) return sessionB.ts - sessionA.ts
          return sessionA.order - sessionB.order
        }
        if (sessionA && !sessionB) return -1
        if (!sessionA && sessionB) return 1

        if (a.progress.isCompleted !== b.progress.isCompleted) {
          return Number(a.progress.isCompleted) - Number(b.progress.isCompleted)
        }
        const dateA = a.progress.lastReadDate || ''
        const dateB = b.progress.lastReadDate || ''
        if (dateA !== dateB) return dateB.localeCompare(dateA)
        return b.progress.pagesRead - a.progress.pagesRead
      })
      .slice(0, 6)
  }, [readingBooks, booksProgress, trackerState, completedIds, todayStr, latestSessionByBook])

  const pagesByDate = useMemo(() => {
    const map = new Map()
    for (const entry of logs || []) {
      if (!entry?.date) continue
      const dateKey = String(entry.date).slice(0, 10)
      const pages = Math.max(0, Number(entry.pagesDelta ?? entry.pages) || 0)
      if (pages > 0) {
        map.set(dateKey, (map.get(dateKey) || 0) + pages)
      }
    }
    return map
  }, [logs])

  const calendarWeek = useMemo(
    () => buildCalendarWeek(todayStr, weekOffset, pagesByDate),
    [todayStr, weekOffset, pagesByDate]
  )

  const handleWeekChange = (delta) => {
    setWeekDirection(delta)
    setWeekOffset((prev) => Math.min(0, prev + delta))
  }

  return (
    <div className="space-y-7">
      {/* Cabecera editorial limpia */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-black/[0.07] dark:border-white/[0.08]">
        <div className="min-w-0">
          <h1 className="font-hero-display text-[32px] sm:text-[38px] font-semibold tracking-[-0.025em] text-[#152e29] dark:text-[#f3f2ee] leading-[1.08]">
            Dashboard
          </h1>
          <p className="mt-1.5 font-hero-sans text-[14px] text-[#566d67] dark:text-[#a1a1aa] max-w-2xl leading-relaxed">
            Registrá tus páginas cada día para sostener tu racha y seguir el avance real de cada libro.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onRequestPickBook?.()}
          className="h-10 ps-3.5 pe-4 rounded-[12px] bg-[#0e5146] hover:bg-[#166e5e] dark:bg-[#edbd79] dark:hover:bg-[#f3cc90] text-white dark:text-[#161618] font-hero-sans text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition-[background-color,transform] duration-150 ease-out enabled:active:scale-[0.96] [-webkit-tap-highlight-color:transparent] cursor-pointer shrink-0 self-start sm:self-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79]"
        >
          <Plus size={15} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
          <span>Registrar páginas</span>
        </button>
      </header>

      {/* Banner de confirmación tras registrar páginas */}
      <AnimatePresence initial={false}>
        {feedback && (
          <Motion.div
            key={feedback.id}
            role="status"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{
              opacity: 0,
              y: -6,
              scale: 0.98,
              transition: { duration: 0.15, ease: [0.23, 1, 0.32, 1] },
            }}
            transition={{ duration: 0.26, ease: [0.23, 1, 0.32, 1] }}
            className={`rounded-[16px] px-4 py-3 border flex items-center justify-between gap-3 ${
              feedback.type === 'completed'
                ? 'bg-[#f7e4cd]/75 dark:bg-[#0e5146] border-[#c9833b]/30 dark:border-transparent text-[#7a4d16] dark:text-[#f3f2ee]'
                : 'bg-[#0e5146]/[0.07] dark:bg-[#edbd79]/[0.12] border-[#0e5146]/20 dark:border-[#edbd79]/30 text-[#0e5146] dark:text-[#f5d39d]'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {feedback.type === 'completed' ? (
                <Trophy size={17} strokeWidth={2} absoluteStrokeWidth className="shrink-0" aria-hidden="true" />
              ) : (
                <Check size={17} strokeWidth={2.25} absoluteStrokeWidth className="shrink-0" aria-hidden="true" />
              )}
              <p className="font-hero-sans text-[13px] sm:text-[13.5px] font-semibold leading-snug">
                {feedback.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onDismissFeedback?.()}
              aria-label="Ocultar aviso"
              style={{ borderRadius: '9999px' }}
              className="size-7 flex items-center justify-center shrink-0 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-[background-color,transform] duration-150 ease-out enabled:active:scale-[0.96] [-webkit-tap-highlight-color:transparent] cursor-pointer"
            >
              <X size={14} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
            </button>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* A. Tarjeta principal de Racha Diaria + Calendario semanal editorial */}
      <section
        aria-label="Racha diaria de lectura"
        className="bg-white dark:bg-[#18181b] border border-black/[0.07] dark:border-white/[0.08] rounded-[20px] p-5 sm:p-7 shadow-[0_1px_2px_rgba(16,42,36,0.04),0_8px_24px_-8px_rgba(16,42,36,0.06)] dark:shadow-none"
      >
        {/* Estado (Activa / Inactiva) + Racha con números naranja fuego + Mejor racha */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                style={{ borderRadius: '9999px' }}
                className={`inline-flex items-center gap-2 px-3 py-1 text-[12px] font-hero-sans font-semibold ${
                  streakStats.isActiveToday
                    ? 'bg-[#fff3e0] text-[#c2410c] dark:bg-[#2a1f14] dark:text-[#fbbf24]'
                    : 'bg-[#f3f2ed] text-[#647a74] dark:bg-white/[0.07] dark:text-[#a1a1aa]'
                }`}
              >
                <span
                  style={{ borderRadius: '9999px' }}
                  className={`size-1.5 shrink-0 ${
                    streakStats.isActiveToday
                      ? 'bg-[#f97316] dark:bg-[#facc15]'
                      : 'bg-[#94a3a0] dark:bg-[#71717a]'
                  }`}
                  aria-hidden="true"
                />
                <span>{streakStats.isActiveToday ? 'Activa' : 'Inactiva'}</span>
              </span>
            </div>

            <div className="mt-4 flex items-center gap-3">
              <StreakFlameIcon
                isActive={streakStats.isActiveToday}
                igniteKey={flameIgniteKey}
              />
              <span
                className={`font-hero-sans text-[38px] sm:text-[42px] font-bold tabular-nums leading-none tracking-[-0.03em] ${
                  streakStats.currentStreak > 0
                    ? 'text-[#ea580c] dark:text-[#fb923c]'
                    : 'text-[#152e29] dark:text-[#f3f2ee]'
                }`}
              >
                {streakStats.currentStreak}
              </span>
              <span className="font-hero-sans text-[16px] sm:text-[17px] font-medium text-[#5c726c] dark:text-[#a1a1aa] leading-none">
                {streakStats.currentStreak === 1 ? 'día de racha' : 'días de racha'}
              </span>
            </div>
          </div>

          {/* Métrica secundaria: Mejor racha */}
          <div className="flex items-center pt-4 md:pt-0 border-t md:border-t-0 border-black/[0.06] dark:border-white/[0.07]">
            <div>
              <p className="font-hero-sans text-[12px] font-medium text-[#647a74] dark:text-[#71717a]">
                Mejor racha
              </p>
              <p className="mt-1.5 flex items-center gap-1.5 font-hero-sans text-[24px] sm:text-[26px] font-bold tabular-nums leading-none">
                <span
                  className={
                    streakStats.bestStreak > 0
                      ? 'text-[#ea580c] dark:text-[#fb923c]'
                      : 'text-[#152e29] dark:text-[#f3f2ee]'
                  }
                >
                  {streakStats.bestStreak}
                </span>
                <span className="text-[13px] font-medium text-[#5c726c] dark:text-[#a1a1aa]">
                  {streakStats.bestStreak === 1 ? 'día' : 'días'}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Calendario semanal editorial: días activos diferenciados por tipografía naranja (sin leyendas ni cajas extra) */}
        <div className="mt-6 pt-5 border-t border-black/[0.06] dark:border-white/[0.07]">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-baseline gap-2.5 min-w-0">
              <h2 className="font-hero-display text-[21px] sm:text-[23px] font-semibold tracking-[-0.015em] text-[#152e29] dark:text-[#f3f2ee] leading-tight">
                Calendario semanal
              </h2>
              <span className="font-hero-sans text-[12px] font-medium text-[#647a74] dark:text-[#71717a] truncate">
                {calendarWeek.monthLabel}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => handleWeekChange(-1)}
                aria-label="Semana anterior"
                className="size-8 rounded-[9px] inline-flex items-center justify-center text-[#4a615b] dark:text-[#a1a1aa] hover:text-[#152e29] dark:hover:text-[#f3f2ee] hover:bg-black/[0.045] dark:hover:bg-white/[0.06] transition-[background-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96] [-webkit-tap-highlight-color:transparent] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79]"
              >
                <ChevronLeft size={16} strokeWidth={1.9} absoluteStrokeWidth aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => handleWeekChange(1)}
                disabled={weekOffset >= 0}
                aria-label="Semana siguiente"
                className="size-8 rounded-[9px] inline-flex items-center justify-center text-[#4a615b] dark:text-[#a1a1aa] hover:text-[#152e29] dark:hover:text-[#f3f2ee] hover:bg-black/[0.045] dark:hover:bg-white/[0.06] transition-[background-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96] disabled:opacity-30 disabled:cursor-not-allowed [-webkit-tap-highlight-color:transparent] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79]"
              >
                <ChevronRight size={16} strokeWidth={1.9} absoluteStrokeWidth aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="overflow-hidden">
            <Motion.div
              key={weekOffset}
              initial={weekDirection !== 0 ? { opacity: 0, x: weekDirection > 0 ? 18 : -18 } : false}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
              className="grid grid-cols-7 gap-1 sm:gap-2 py-1"
            >
              {calendarWeek.days.map((day) => {
                const titleText = day.active
                  ? `${day.shortLabel} ${day.dayNum}: ${day.pages} ${day.pages === 1 ? 'página leída' : 'páginas leídas'}`
                  : day.isToday
                  ? `${day.shortLabel} ${day.dayNum} (Hoy)`
                  : `${day.shortLabel} ${day.dayNum}`

                return (
                  <div
                    key={day.date}
                    title={titleText}
                    className="flex flex-col items-center justify-center"
                  >
                    <div
                      style={{ borderRadius: '9999px' }}
                      className={`w-full max-w-[54px] py-3 px-1 flex flex-col items-center justify-center gap-2 transition-[background-color] duration-150 ${
                        day.isToday ? 'bg-[#f2efe7] dark:bg-[#252529]' : 'bg-transparent'
                      }`}
                    >
                      <span
                        className={`font-hero-sans text-[11.5px] sm:text-[12px] leading-none ${
                          day.active
                            ? 'font-semibold text-[#ea580c] dark:text-[#fb923c]'
                            : day.isToday
                            ? 'font-semibold text-[#152e29] dark:text-[#f3f2ee]'
                            : 'font-medium text-[#6c817b] dark:text-[#71717a]'
                        }`}
                      >
                        {day.shortLabel}
                      </span>

                      <span
                        className={`font-hero-sans text-[14px] sm:text-[15px] tabular-nums leading-none ${
                          day.active
                            ? 'font-bold text-[#ea580c] dark:text-[#fb923c]'
                            : day.isToday
                            ? 'font-bold text-[#152e29] dark:text-[#f3f2ee]'
                            : day.isFuture
                            ? 'font-medium text-[#9eb0aa] dark:text-[#52525b]'
                            : 'font-semibold text-[#2d453f] dark:text-[#a1a1aa]'
                        }`}
                      >
                        {day.dayNum}
                      </span>
                    </div>
                  </div>
                )
              })}
            </Motion.div>
          </div>
        </div>
      </section>

      {/* B. Avance por libro: filas horizontales limpias con barra de progreso y acceso rápido */}
      <section aria-label="Avance por libro" className="space-y-3.5">
        <div className="flex items-baseline justify-between gap-4 px-0.5">
          <div>
            <h2 className="font-hero-display text-[24px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[#152e29] dark:text-[#f3f2ee] leading-tight">
              Avance por libro
            </h2>
            <p className="mt-0.5 font-hero-sans text-[13px] text-[#5c726c] dark:text-[#a1a1aa]">
              Seguí tus páginas leídas y el porcentaje completado de cada lectura en curso.
            </p>
          </div>
          <span className="font-hero-sans text-[12.5px] font-medium text-[#5c726c] dark:text-[#a1a1aa] tabular-nums shrink-0">
            {inProgressBooks.length} {inProgressBooks.length === 1 ? 'libro' : 'libros'}
          </span>
        </div>

        {inProgressBooks.length === 0 ? (
          <div className="bg-white dark:bg-[#18181b] border border-black/[0.07] dark:border-[#2e2e34] rounded-[20px] p-8 sm:p-10 text-center shadow-[0_1px_2px_rgba(16,42,36,0.04),0_8px_24px_-8px_rgba(16,42,36,0.05)] dark:shadow-none">
            <div
              style={{ borderRadius: '9999px' }}
              className="mx-auto size-12 bg-[#f4f2eb] dark:bg-[#1e1e22] border border-black/[0.06] dark:border-[#2e2e34] flex items-center justify-center text-[#0e5146] dark:text-[#edbd79] mb-4"
            >
              <BookOpen size={21} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" />
            </div>
            <h3 className="font-hero-display text-[24px] sm:text-[26px] font-semibold text-[#152e29] dark:text-[#f3f2ee]">
              No tenés libros en curso todavía
            </h3>
            <p className="mt-1.5 font-hero-sans text-[14px] text-[#5c726c] dark:text-[#a1a1aa] max-w-md mx-auto leading-relaxed">
              Marcá un libro como &ldquo;Leyendo&rdquo; desde el catálogo para empezar a registrar tus páginas acá.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <Link
                to="/catalog"
                className="h-10 px-5 rounded-[12px] bg-[#0e5146] hover:bg-[#166e5e] dark:bg-[#edbd79] dark:hover:bg-[#f3cc90] text-white dark:text-[#161618] font-hero-sans text-[13px] font-semibold inline-flex items-center transition-[background-color,transform] duration-150 ease-out active:scale-[0.96] [-webkit-tap-highlight-color:transparent]"
              >
                Explorar catálogo
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {inProgressBooks.map((item, index) => {
              const { progress } = item
              const pagesLabel = progress.pagesRead === 1 ? 'pág.' : 'págs.'

              return (
                <Motion.article
                  key={item.bookId}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.3,
                    delay: Math.min(index * 0.045, 0.25),
                    ease: [0.23, 1, 0.32, 1],
                  }}
                  className="group bg-white dark:bg-[#18181b] border border-[#18332f]/[0.07] hover:border-[#0e5146]/20 dark:border-[#2e2e34] dark:hover:border-[#3f3f46] rounded-xl px-3.5 sm:px-5 py-3 shadow-[0_1px_2px_rgba(16,42,36,0.03),0_4px_14px_-4px_rgba(16,42,36,0.05)] hover:shadow-[0_2px_6px_rgba(16,42,36,0.05),0_10px_22px_-6px_rgba(16,42,36,0.08)] dark:shadow-none transition-[border-color,box-shadow,background-color] duration-150 ease-out grid grid-cols-[36px_minmax(0,1fr)_auto] gap-x-3 gap-y-2 items-center md:grid-cols-[36px_minmax(120px,1.15fr)_74px_minmax(108px,1.5fr)_116px_136px] md:gap-x-3 lg:gap-x-3.5 xl:gap-x-5 md:gap-y-0"
                >
                  {/* 1. Miniatura de portada */}
                  <Link
                    to={`/books/${item.bookId}`}
                    aria-label={`Ver detalle de ${item.title}`}
                    className="row-span-2 md:row-span-1 w-9 h-[52px] rounded-[4px] overflow-hidden shrink-0 bg-[#f0eee6] dark:bg-[#252529] outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10 block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79]"
                  >
                    {item.img ? (
                      <img
                        src={item.img}
                        alt={`Portada de ${item.title}`}
                        loading="lazy"
                        className="w-full h-full object-cover transition-[transform] duration-200 ease-out group-hover:scale-[1.04]"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#0e5146]/40 dark:text-[#edbd79]/45">
                        <BookOpen size={16} strokeWidth={1.65} absoluteStrokeWidth aria-hidden="true" />
                      </div>
                    )}
                  </Link>

                  {/* 2. Título del libro */}
                  <Link
                    to={`/books/${item.bookId}`}
                    title={item.title}
                    className="min-w-0 font-hero-sans text-[14px] sm:text-[15px] font-medium text-[#18332f] hover:text-[#0e5146] dark:text-[#f3f2ee] dark:hover:text-[#edbd79] transition-[color] duration-150 truncate block rounded-[4px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79]"
                  >
                    {item.title}
                  </Link>

                  {/* 6. Acción directa para este libro (abre el modal sin selector de libro) */}
                  <div className="md:order-last justify-self-end md:w-full">
                    {progress.isCompleted ? (
                      <Link
                        to={`/books/${item.bookId}`}
                        aria-label={`Ver ${item.title} (completado)`}
                        className="h-8 sm:h-8.5 ps-2.5 pe-3 rounded-[8px] bg-[#0e5146]/[0.09] hover:bg-[#0e5146]/[0.15] dark:bg-[#0e5146] dark:hover:bg-[#146c5c] text-[#0e5146] dark:text-[#edbd79] font-hero-sans text-[12px] sm:text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.96] [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79] md:w-full"
                      >
                        <CheckCircle2 size={14} strokeWidth={2.1} absoluteStrokeWidth aria-hidden="true" />
                        <span>Completado</span>
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectBookForLog?.(item)}
                        aria-label={`Sumar páginas a ${item.title}`}
                        className="h-8 sm:h-8.5 ps-2.5 pe-3 rounded-[8px] bg-[#0e5146] hover:bg-[#146c5c] dark:bg-[#0e5146] dark:hover:bg-[#146c5c] text-white dark:text-[#f3f2ee] font-hero-sans text-[12px] sm:text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-[background-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96] [-webkit-tap-highlight-color:transparent] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79] md:w-full"
                      >
                        <Plus size={14} strokeWidth={2.2} absoluteStrokeWidth aria-hidden="true" />
                        <span>Sumar páginas</span>
                      </button>
                    )}
                  </div>

                  {/* 3, 4 y 5. Páginas leídas + Barra de progreso animada + Porcentaje completado */}
                  <div className="col-start-2 col-span-2 flex items-center gap-2.5 md:contents">
                    <span
                      title={`${progress.pagesRead} de ${progress.totalPages} págs. · ${progress.remainingPages} restantes`}
                      className="font-hero-sans text-[12.5px] md:text-[13px] text-[#5d726c] dark:text-[#a1a1aa] tabular-nums whitespace-nowrap shrink-0"
                    >
                      {progress.pagesRead} {pagesLabel}
                    </span>

                    <div
                      role="progressbar"
                      aria-valuenow={progress.percentage}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Progreso de ${item.title}: ${progress.percentage}%`}
                      className="flex-1 md:w-full min-w-[60px] h-[6px] bg-[#18332f]/[0.08] dark:bg-[#2a2a30] overflow-hidden"
                      style={{ borderRadius: '9999px' }}
                    >
                      <Motion.div
                        initial={{ x: '-100%' }}
                        animate={{ x: `${progress.percentage - 100}%` }}
                        transition={{
                          duration: 0.6,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className={`h-full w-full ${
                          progress.isCompleted
                            ? 'bg-[#0e5146] dark:bg-[#0e5146]'
                            : 'bg-[#0e5146] dark:bg-[#edbd79]'
                        }`}
                        style={{ borderRadius: '9999px' }}
                      />
                    </div>

                    <span
                      className={`font-hero-sans text-[12.5px] md:text-[13px] tabular-nums whitespace-nowrap shrink-0 md:text-right ${
                        progress.isCompleted
                          ? 'font-semibold text-[#0e5146] dark:text-[#edbd79]'
                          : 'font-medium text-[#4a615b] dark:text-[#a1a1aa]'
                      }`}
                    >
                      {progress.percentage}%<span className="hidden sm:inline"> completado</span>
                    </span>
                  </div>
                </Motion.article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
