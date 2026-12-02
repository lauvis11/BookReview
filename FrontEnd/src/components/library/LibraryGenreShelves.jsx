import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion as Motion } from 'motion/react'
import { BookOpen, ChevronLeft, ChevronRight } from 'lucide-react'
import { resolveBookId } from '../../utils/readingTrackerStore'

const GENRE_DISPLAY_LABELS = {
  fantasy: 'Fantasía',
  fiction: 'Ficción',
  'juvenile fiction': 'Ficción Juvenil',
  'science fiction': 'Ciencia Ficción',
  mystery: 'Misterio y Suspenso',
  romance: 'Romance',
  adventure: 'Aventura',
  'business & economics': 'Negocios y Economía',
  'self-help': 'Autoayuda y Psicología',
  history: 'Historia',
  horror: 'Terror',
  biography: 'Biografías',
  'biography & autobiography': 'Biografías',
  thriller: 'Suspenso',
  drama: 'Drama',
  poetry: 'Poesía',
  classics: 'Clásicos',
  philosophy: 'Filosofía',
  psychology: 'Psicología',
}

function getGenreDisplayLabel(rawGenre) {
  if (!rawGenre) return 'General'
  const trimmed = String(rawGenre).trim()
  if (!trimmed) return 'General'
  const mapped = GENRE_DISPLAY_LABELS[trimmed.toLowerCase()]
  if (mapped) return mapped
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase()
}

function extractBookGenres(book) {
  const raw = book?.genre ?? book?.genres
  let list = []
  if (Array.isArray(raw)) {
    list = raw.flatMap((item) => String(item || '').split(','))
  } else if (typeof raw === 'string') {
    list = raw.split(',')
  }

  const cleaned = list
    .map((g) => g.trim())
    .filter(Boolean)

  if (cleaned.length === 0) {
    return [{ key: 'general', label: 'General' }]
  }

  const seen = new Set()
  const result = []
  for (const g of cleaned) {
    const label = getGenreDisplayLabel(g)
    const key = label.toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      result.push({ key, label })
    }
  }
  return result
}

function formatAuthor(author) {
  if (Array.isArray(author)) {
    const joined = author.filter(Boolean).join(', ')
    return joined || 'Autor desconocido'
  }
  return author || 'Autor desconocido'
}

function ShelfBookCard({ book, isGrid = false }) {
  const bookId = resolveBookId(book)
  const authorText = formatAuthor(book.author)

  return (
    <Link
      to={`/books/${bookId}`}
      className={`group block text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79] rounded-[10px] ${
        isGrid ? 'w-full' : 'w-[126px] sm:w-[138px] shrink-0 snap-start'
      }`}
    >
      <div className="w-full aspect-[2/3] rounded-[8px] overflow-hidden bg-[#eae6da] dark:bg-[#252529] shadow-[0_6px_16px_-6px_rgba(16,42,36,0.22)] dark:shadow-[0_8px_18px_-6px_rgba(0,0,0,0.68)] outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10">
        {book.img ? (
          <img
            src={book.img}
            alt={`Portada de ${book.title}`}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.035]"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[#0e5146]/40 dark:text-[#edbd79]/40">
            <BookOpen size={24} strokeWidth={1.6} absoluteStrokeWidth aria-hidden="true" />
          </div>
        )}
      </div>

      <p
        title={authorText}
        className="mt-2.5 font-hero-sans text-[11.5px] font-medium text-[#6c817b] dark:text-[#9ca3af] truncate"
      >
        {authorText}
      </p>
      <h3
        title={book.title}
        className="mt-0.5 font-hero-sans text-[13.5px] font-semibold text-[#152e29] group-hover:text-[#0e5146] dark:text-[#f3f2ee] dark:group-hover:text-[#edbd79] leading-snug line-clamp-2 transition-colors"
      >
        {book.title}
      </h3>
    </Link>
  )
}

function GenreShelfRow({ group, isOpen, isExpandedAll, onToggleOpen, onToggleViewAll }) {
  const scrollerRef = useRef(null)

  const handleSlide = (direction) => {
    const node = scrollerRef.current
    if (!node) return
    const distance = Math.max(280, Math.round(node.clientWidth * 0.72))
    node.scrollBy({
      left: direction * distance,
      behavior: 'smooth',
    })
  }

  return (
    <section aria-label={`Género ${group.label}`} className="py-3.5 first:pt-2 last:pb-2">
      {/* Cabecera del menú de género */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={isOpen}
          className="group/toggle inline-flex items-center gap-2 min-w-0 py-1 text-left cursor-pointer [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79] rounded-[8px]"
        >
          <ChevronRight
            size={16}
            strokeWidth={2.2}
            absoluteStrokeWidth
            aria-hidden="true"
            className={`shrink-0 text-[#5c726c] dark:text-[#a1a1aa] transition-transform duration-200 ease-out ${
              isOpen ? 'rotate-90 text-[#0e5146] dark:text-[#edbd79]' : ''
            }`}
          />
          <span className="font-hero-sans text-[15px] sm:text-[15.5px] font-semibold text-[#152e29] group-hover/toggle:text-[#0e5146] dark:text-[#f3f2ee] dark:group-hover/toggle:text-[#edbd79] truncate transition-colors">
            {group.label}
          </span>
          <span className="font-hero-sans text-[13px] font-medium text-[#738781] dark:text-[#71717a] tabular-nums shrink-0">
            {group.books.length}
          </span>
        </button>

        {isOpen && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleViewAll}
              style={{ borderRadius: '9999px' }}
              className="h-7 px-3 bg-[#0e5146]/[0.08] hover:bg-[#0e5146]/[0.14] dark:bg-[#252529] dark:hover:bg-[#2e2e34] text-[#0e5146] dark:text-[#edbd79] font-hero-sans text-[12px] font-semibold transition-[background-color,transform] duration-150 ease-out active:scale-[0.96] cursor-pointer [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79]"
            >
              {isExpandedAll ? 'Ver menos' : 'Ver todos'}
            </button>

            {!isExpandedAll && (
              <div className="hidden sm:flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => handleSlide(-1)}
                  aria-label={`Deslizar ${group.label} a la izquierda`}
                  style={{ borderRadius: '9999px' }}
                  className="size-7 inline-flex items-center justify-center text-[#5c726c] hover:text-[#152e29] hover:bg-black/[0.05] dark:text-[#a1a1aa] dark:hover:text-[#f3f2ee] dark:hover:bg-white/[0.08] transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.94] cursor-pointer [-webkit-tap-highlight-color:transparent]"
                >
                  <ChevronLeft size={16} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => handleSlide(1)}
                  aria-label={`Deslizar ${group.label} a la derecha`}
                  style={{ borderRadius: '9999px' }}
                  className="size-7 inline-flex items-center justify-center text-[#5c726c] hover:text-[#152e29] hover:bg-black/[0.05] dark:text-[#a1a1aa] dark:hover:text-[#f3f2ee] dark:hover:bg-white/[0.08] transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.94] cursor-pointer [-webkit-tap-highlight-color:transparent]"
                >
                  <ChevronRight size={16} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Contenido desplegable: slide horizontal o grilla completa (Ver todos) */}
      <AnimatePresence initial={false}>
        {isOpen && (
          <Motion.div
            key="shelf-content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
            className="overflow-hidden"
          >
            <div className="pt-3.5 pb-1">
              {isExpandedAll ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-x-4 gap-y-6">
                  {group.books.map((book) => (
                    <ShelfBookCard
                      key={`${group.key}-${resolveBookId(book)}`}
                      book={book}
                      isGrid
                    />
                  ))}
                </div>
              ) : (
                <div
                  ref={scrollerRef}
                  className="flex items-start gap-4 overflow-x-auto pb-1.5 scroll-smooth snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {group.books.map((book) => (
                    <ShelfBookCard
                      key={`${group.key}-${resolveBookId(book)}`}
                      book={book}
                    />
                  ))}
                </div>
              )}
            </div>
          </Motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

export default function LibraryGenreShelves({
  books = [],
  loading = false,
  emptyTitle,
  emptySubtitle,
}) {
  const [openOverrides, setOpenOverrides] = useState({})
  const [expandedAllMap, setExpandedAllMap] = useState({})

  const genreGroups = useMemo(() => {
    const map = new Map()

    for (const book of books) {
      const bookId = resolveBookId(book)
      if (!bookId) continue
      const genres = extractBookGenres(book)

      for (const g of genres) {
        if (!map.has(g.key)) {
          map.set(g.key, {
            key: g.key,
            label: g.label,
            books: [],
            seenIds: new Set(),
          })
        }
        const entry = map.get(g.key)
        if (!entry.seenIds.has(bookId)) {
          entry.seenIds.add(bookId)
          entry.books.push(book)
        }
      }
    }

    return Array.from(map.values())
      .map(({ key, label, books: genreBooks }) => ({ key, label, books: genreBooks }))
      .sort((a, b) => {
        if (b.books.length !== a.books.length) return b.books.length - a.books.length
        return a.label.localeCompare(b.label, 'es')
      })
  }, [books])

  if (loading) {
    return (
      <div className="bg-white dark:bg-[#18181b] border border-black/[0.06] dark:border-[#2e2e34] rounded-[20px] p-5 sm:p-6 space-y-5 animate-pulse">
        <div className="flex items-center justify-between">
          <div className="h-5 w-40 rounded bg-[#eae6da] dark:bg-[#252529]" />
          <div className="h-7 w-20 rounded-full bg-[#eae6da] dark:bg-[#252529]" />
        </div>
        <div className="flex gap-4 overflow-hidden">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="w-[132px] shrink-0 space-y-2">
              <div className="w-full aspect-[2/3] rounded-[8px] bg-[#eae6da] dark:bg-[#252529]" />
              <div className="h-3 w-3/4 rounded bg-[#eae6da] dark:bg-[#252529]" />
              <div className="h-3.5 w-full rounded bg-[#eae6da] dark:bg-[#252529]" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (books.length === 0) {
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
    <div className="bg-white dark:bg-[#18181b] border border-black/[0.06] dark:border-[#2e2e34] rounded-[20px] px-5 sm:px-6 py-3 divide-y divide-black/[0.06] dark:divide-[#2e2e34] shadow-[0_1px_2px_rgba(16,42,36,0.03),0_8px_24px_-10px_rgba(16,42,36,0.06)] dark:shadow-none">
      {genreGroups.map((group, index) => {
        const isOpen =
          openOverrides[group.key] !== undefined
            ? openOverrides[group.key]
            : index === 0
        const isExpandedAll = Boolean(expandedAllMap[group.key])

        return (
          <GenreShelfRow
            key={group.key}
            group={group}
            isOpen={isOpen}
            isExpandedAll={isExpandedAll}
            onToggleOpen={() =>
              setOpenOverrides((prev) => ({
                ...prev,
                [group.key]: !isOpen,
              }))
            }
            onToggleViewAll={() =>
              setExpandedAllMap((prev) => ({
                ...prev,
                [group.key]: !prev[group.key],
              }))
            }
          />
        )
      })}
    </div>
  )
}
