import { Link } from 'react-router-dom'
import { motion as Motion } from 'motion/react'
import { BookOpen, Search, X } from 'lucide-react'
import {
  computeBookProgressFromState,
  resolveBookId,
} from '../../utils/readingTrackerStore'

function formatAuthor(author) {
  if (Array.isArray(author)) {
    const joined = author.filter(Boolean).join(', ')
    return joined || 'Autor desconocido'
  }
  return author || 'Autor desconocido'
}

function CircularProgressRing({ percentage }) {
  const safePct = Math.min(100, Math.max(0, Number(percentage) || 0))
  const size = 24
  const strokeWidth = 2.8
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (safePct / 100) * circumference

  return (
    <span
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={safePct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`${safePct}% completado`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-[#18332f]/[0.12] dark:stroke-[#2e2e34]"
        />
        <Motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="stroke-[#0e5146] dark:stroke-[#edbd79]"
        />
      </svg>
    </span>
  )
}

export default function ReadingBooksGrid({
  books = [],
  totalCount = 0,
  loading = false,
  trackerState,
  searchQuery = '',
  onSearchChange,
  selectingBookForLog = false,
  onSelectBookForLog,
  emptyTitle,
  emptySubtitle,
}) {
  if (loading) {
    return (
      <div className="pt-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-5 gap-y-8">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="bg-white dark:bg-[#18181b] border border-black/[0.06] dark:border-[#2e2e34] rounded-[18px] p-4 flex items-stretch gap-4 animate-pulse"
          >
            <div className="w-[82px] aspect-[2/3] -mt-7 rounded-[7px] bg-[#eae6da] dark:bg-[#252529] shrink-0" />
            <div className="flex-1 min-w-0 py-0.5 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="h-3 w-2/3 rounded bg-[#eae6da] dark:bg-[#252529]" />
                <div className="h-4 w-full rounded bg-[#eae6da] dark:bg-[#252529]" />
                <div className="h-4 w-4/5 rounded bg-[#eae6da] dark:bg-[#252529]" />
              </div>
              <div className="mt-4 flex items-center gap-2">
                <div
                  className="size-6 bg-[#eae6da] dark:bg-[#252529]"
                  style={{ borderRadius: '9999px' }}
                />
                <div className="h-3.5 w-16 rounded bg-[#eae6da] dark:bg-[#252529]" />
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (totalCount === 0) {
    return (
      <div className="bg-white dark:bg-[#18181b] border border-black/[0.07] dark:border-[#2e2e34] rounded-[20px] p-8 sm:p-10 text-center shadow-[0_1px_2px_rgba(16,42,36,0.04),0_8px_24px_-8px_rgba(16,42,36,0.05)] dark:shadow-none">
        <div
          style={{ borderRadius: '9999px' }}
          className="mx-auto size-12 bg-[#f4f2eb] dark:bg-[#1e1e22] border border-black/[0.06] dark:border-[#2e2e34] flex items-center justify-center text-[#0e5146] dark:text-[#edbd79] mb-4"
        >
          <BookOpen size={21} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" />
        </div>
        <h3 className="font-hero-display text-[24px] sm:text-[26px] font-semibold text-[#152e29] dark:text-[#f3f2ee]">
          {emptyTitle}
        </h3>
        <p className="mt-1.5 font-hero-sans text-[14px] text-[#5c726c] dark:text-[#a1a1aa] max-w-md mx-auto leading-relaxed">
          {emptySubtitle}
        </p>
        <div className="mt-6">
          <Link
            to="/catalog"
            className="h-10 px-5 rounded-[12px] bg-[#0e5146] hover:bg-[#166e5e] dark:bg-[#edbd79] dark:hover:bg-[#f3cc90] text-white dark:text-[#161618] font-hero-sans text-[13px] font-semibold inline-flex items-center transition-[background-color,transform] duration-150 ease-out active:scale-[0.96] [-webkit-tap-highlight-color:transparent]"
          >
            Explorar catálogo
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Buscador por nombre exclusivo de "Leyendo" */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-[300px]">
          <Search
            size={15}
            strokeWidth={2}
            absoluteStrokeWidth
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6c817b] dark:text-[#71717a]"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder="Buscar libro por nombre..."
            aria-label="Buscar libro en Leyendo por nombre"
            style={{ outline: 'none', boxShadow: 'none' }}
            className="w-full h-10 pl-9.5 pr-9 rounded-[12px] bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-[#2e2e34] focus:bg-[#f6f4ed] dark:focus:bg-[#222227] focus:border-[#0e5146]/35 dark:focus:border-[#edbd79]/45 font-hero-sans text-[13.5px] text-[#152e29] dark:text-[#f3f2ee] placeholder:text-[#738781] dark:placeholder:text-[#71717a] outline-none! focus:outline-none! focus-visible:outline-none! transition-[background-color,border-color] duration-150"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange?.('')}
              aria-label="Limpiar búsqueda"
              style={{ borderRadius: '9999px' }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 size-6 flex items-center justify-center text-[#6c817b] hover:text-[#152e29] hover:bg-black/[0.05] dark:text-[#a1a1aa] dark:hover:text-[#f3f2ee] dark:hover:bg-white/[0.08] transition-[background-color,color] duration-150 cursor-pointer"
            >
              <X size={13} strokeWidth={2.1} absoluteStrokeWidth aria-hidden="true" />
            </button>
          )}
        </div>

        {searchQuery.trim() && (
          <p className="font-hero-sans text-[12.5px] text-[#5c726c] dark:text-[#a1a1aa] tabular-nums">
            {books.length} {books.length === 1 ? 'resultado' : 'resultados'} de {totalCount}
          </p>
        )}
      </div>

      {books.length === 0 ? (
        <div className="bg-white dark:bg-[#18181b] border border-black/[0.07] dark:border-[#2e2e34] rounded-[18px] p-8 text-center">
          <p className="font-hero-sans text-[14.5px] font-semibold text-[#152e29] dark:text-[#f3f2ee]">
            No encontramos libros con &ldquo;{searchQuery.trim()}&rdquo;
          </p>
          <p className="mt-1 font-hero-sans text-[13px] text-[#5c726c] dark:text-[#a1a1aa]">
            Probá con otra palabra del título o limpiá la búsqueda.
          </p>
          <button
            type="button"
            onClick={() => onSearchChange?.('')}
            className="mt-4 h-9 px-4 rounded-[10px] bg-[#f4f2eb] hover:bg-[#e9e5d9] dark:bg-[#252529] dark:hover:bg-[#2e2e34] text-[#152e29] dark:text-[#f3f2ee] font-hero-sans text-[12.5px] font-semibold transition-colors cursor-pointer"
          >
            Limpiar búsqueda
          </button>
        </div>
      ) : (
        <div className="pt-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-5 gap-y-9">
          {books.map((book, index) => {
            const bookId = resolveBookId(book)
            const progress = computeBookProgressFromState(trackerState, book)
            const authorText = formatAuthor(book.author)

            return (
              <Motion.article
                key={bookId}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.28,
                  delay: Math.min(index * 0.04, 0.2),
                  ease: [0.23, 1, 0.32, 1],
                }}
                onClick={selectingBookForLog ? () => onSelectBookForLog?.(book) : undefined}
                className={`group relative bg-white dark:bg-[#18181b] border rounded-[18px] px-4 py-4 flex items-stretch gap-4 shadow-[0_2px_8px_rgba(16,42,36,0.04),0_12px_28px_-14px_rgba(16,42,36,0.12)] dark:shadow-none transition-[border-color,box-shadow,transform] duration-200 ease-out ${
                  selectingBookForLog
                    ? 'border-[#0e5146]/45 dark:border-[#edbd79]/55 hover:border-[#0e5146] dark:hover:border-[#edbd79] cursor-pointer active:scale-[0.985]'
                    : 'border-black/[0.06] hover:border-[#0e5146]/25 dark:border-[#2e2e34] dark:hover:border-[#3f3f46]'
                }`}
              >
                {/* Portada elevada sobresaliendo por arriba al estilo BookFusion */}
                <div className="w-[82px] sm:w-[88px] shrink-0 -mt-8 self-start">
                  {selectingBookForLog ? (
                    <div className="w-full aspect-[2/3] rounded-[7px] overflow-hidden bg-[#eae6da] dark:bg-[#252529] shadow-[0_12px_22px_-8px_rgba(16,42,36,0.34)] dark:shadow-[0_12px_24px_-8px_rgba(0,0,0,0.75)] outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10">
                      {book.img ? (
                        <img
                          src={book.img}
                          alt={`Portada de ${book.title}`}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#0e5146]/40 dark:text-[#edbd79]/40">
                          <BookOpen size={22} strokeWidth={1.6} absoluteStrokeWidth aria-hidden="true" />
                        </div>
                      )}
                    </div>
                  ) : (
                    <Link
                      to={`/books/${bookId}`}
                      aria-label={`Ver detalle de ${book.title}`}
                      className="block w-full aspect-[2/3] rounded-[7px] overflow-hidden bg-[#eae6da] dark:bg-[#252529] shadow-[0_12px_22px_-8px_rgba(16,42,36,0.34)] dark:shadow-[0_12px_24px_-8px_rgba(0,0,0,0.75)] outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79]"
                    >
                      {book.img ? (
                        <img
                          src={book.img}
                          alt={`Portada de ${book.title}`}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#0e5146]/40 dark:text-[#edbd79]/40">
                          <BookOpen size={22} strokeWidth={1.6} absoluteStrokeWidth aria-hidden="true" />
                        </div>
                      )}
                    </Link>
                  )}
                </div>

                {/* Detalles + anillo circular de progreso y acción Continuar */}
                <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                  <div className="min-w-0">
                    <p
                      title={authorText}
                      className="font-hero-sans text-[12px] font-medium text-[#6c817b] dark:text-[#9ca3af] truncate"
                    >
                      {authorText}
                    </p>
                    {selectingBookForLog ? (
                      <h3
                        title={book.title}
                        className="mt-0.5 font-hero-sans text-[15px] font-semibold text-[#152e29] dark:text-[#f3f2ee] group-hover:text-[#0e5146] dark:group-hover:text-[#edbd79] leading-snug line-clamp-2 transition-colors"
                      >
                        {book.title}
                      </h3>
                    ) : (
                      <Link
                        to={`/books/${bookId}`}
                        title={book.title}
                        className="mt-0.5 block font-hero-sans text-[15px] font-semibold text-[#152e29] hover:text-[#0e5146] dark:text-[#f3f2ee] dark:hover:text-[#edbd79] leading-snug line-clamp-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79] rounded-[4px]"
                      >
                        {book.title}
                      </Link>
                    )}
                  </div>

                  <div className="mt-3.5 pt-1 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        onSelectBookForLog?.(book)
                      }}
                      title={`${progress.pagesRead} de ${progress.totalPages} págs. (${progress.percentage}%)`}
                      className="inline-flex items-center gap-2 text-left group/btn cursor-pointer [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79] rounded-[8px]"
                    >
                      <CircularProgressRing percentage={progress.percentage} />
                      <span className="font-hero-sans text-[13px] font-semibold text-[#0e5146] group-hover/btn:text-[#166e5e] dark:text-[#edbd79] dark:group-hover/btn:text-[#f3cc90] transition-colors">
                        Continuar
                      </span>
                    </button>

                    <span className="font-hero-sans text-[12px] font-semibold text-[#5c726c] dark:text-[#a1a1aa] tabular-nums shrink-0">
                      {progress.percentage}%
                    </span>
                  </div>
                </div>
              </Motion.article>
            )
          })}
        </div>
      )}
    </div>
  )
}
