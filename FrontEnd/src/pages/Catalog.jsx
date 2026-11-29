import { useState, useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion as Motion, LayoutGroup } from 'motion/react'
import { spring } from '@animate-ui/react/utils/motion'
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react'
import { getBooks } from '../api/books'
import BookGrid from '../components/books/BookGrid'
import SearchBar from '../components/books/SearchBar'
import CatalogGenreSidebar, {
  CatalogGenreMobileTrigger,
  CatalogGenreMobileDrawer,
} from '../components/books/CatalogGenreSidebar'
import { useSEO } from '../hooks/useSEO'

const PAGE_SIZE = 12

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
}

function getGenreDisplayLabel(genreValue) {
  if (!genreValue) return ''
  const trimmed = genreValue.trim()
  const mapped = GENRE_DISPLAY_LABELS[trimmed.toLowerCase()]
  if (mapped) return mapped
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase()
}

function buildPageNumbers(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }

  // Muestra 1, 2, 3, 4, 5 ... último cuando estamos en las primeras páginas
  if (currentPage <= 4) {
    return [1, 2, 3, 4, 5, 'ellipsis-right', totalPages]
  }

  // Muestra 1 ... últimos 5 números cuando estamos al final
  if (currentPage >= totalPages - 3) {
    return [
      1,
      'ellipsis-left',
      totalPages - 4,
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ]
  }

  // En el medio: 1 ... [p-2, p-1, p, p+1, p+2] ... último
  return [
    1,
    'ellipsis-left',
    currentPage - 2,
    currentPage - 1,
    currentPage,
    currentPage + 1,
    currentPage + 2,
    'ellipsis-right',
    totalPages,
  ]
}

export default function Catalog() {
  const [books, setBooks] = useState([])
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const [searchParams, setSearchParams] = useSearchParams()
  const resultsTopRef = useRef(null)

  const qParam = searchParams.get('q') || ''
  const genre = searchParams.get('genre') || ''
  const author = searchParams.get('author') || ''
  const titleParam = searchParams.get('title') || ''
  const editorial = searchParams.get('editorial') || ''

  const rawPage = Number(searchParams.get('page'))
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1

  const activeSearchValue = qParam || titleParam || author || editorial
  const hasSearchFilter = Boolean(activeSearchValue)
  const hasAnyFilter = Boolean(genre || hasSearchFilter)

  const genreDisplayLabel = getGenreDisplayLabel(genre)

  const seoTitle = qParam
    ? `Búsqueda: "${qParam}"`
    : genre
    ? `Libros de ${genreDisplayLabel}`
    : author
    ? `Libros de ${author}`
    : titleParam
    ? `Búsqueda: "${titleParam}"`
    : editorial
    ? `Editorial ${editorial}`
    : 'Catálogo Completo'

  const seoDescription = genre
    ? `Explorá todos los libros de ${genreDisplayLabel} disponibles en BookReview. Calificaciones, reseñas y más.`
    : 'Explorá el catálogo completo de BookReview. Buscá por libro, autor o editorial y filtrá por género para descubrir tu próxima lectura.'

  useSEO({
    title: seoTitle,
    description: seoDescription,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `${seoTitle} — BookReview`,
      description: seoDescription,
      url: `https://book-review-six-rho.vercel.app/catalog${
        searchParams.toString() ? `?${searchParams.toString()}` : ''
      }`,
      isPartOf: {
        '@type': 'WebSite',
        name: 'BookReview',
        url: 'https://book-review-six-rho.vercel.app/',
      },
    },
  })

  useEffect(() => {
    let cancelled = false

    const loadBooks = async () => {
      setLoading(true)
      try {
        const apiParams = { page, limit: PAGE_SIZE }
        if (qParam) apiParams.q = qParam
        if (genre) apiParams.genre = genre
        if (author) apiParams.author = author
        if (titleParam) apiParams.title = titleParam
        if (editorial) apiParams.editorial = editorial

        const response = await getBooks(apiParams)
        const list = Array.isArray(response.data) ? response.data : []

        const headerPages = Number(response.headers?.['x-total-pages'])
        const resolvedTotalPages =
          Number.isInteger(headerPages) && headerPages >= 1
            ? headerPages
            : list.length >= PAGE_SIZE
            ? page + 1
            : Math.max(1, page)

        if (!cancelled) {
          setBooks(list)
          setTotalPages(resolvedTotalPages)
        }
      } catch (err) {
        console.error(err)
        if (!cancelled) {
          setBooks([])
          setTotalPages(1)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadBooks()
    return () => {
      cancelled = true
    }
  }, [page, qParam, genre, author, titleParam, editorial])

  const scrollToResultsTop = () => {
    if (!resultsTopRef.current) return
    const rect = resultsTopRef.current.getBoundingClientRect()
    if (rect.top < 96) {
      window.scrollTo({
        top: Math.max(0, window.scrollY + rect.top - 112),
        behavior: 'smooth',
      })
    }
  }

  const handleSearch = (filters) => {
    const next = new URLSearchParams()
    if (genre) next.set('genre', genre)
    if (filters.q && String(filters.q).trim()) {
      next.set('q', String(filters.q).trim())
    }
    setSearchParams(next)
  }

  const handleSelectAll = () => {
    setSearchParams({})
    scrollToResultsTop()
  }

  const handleSelectGenre = (nextGenre) => {
    const next = new URLSearchParams()
    next.set('genre', nextGenre)
    if (qParam) next.set('q', qParam)
    if (titleParam) next.set('title', titleParam)
    if (author) next.set('author', author)
    if (editorial) next.set('editorial', editorial)
    setSearchParams(next)
    scrollToResultsTop()
  }

  const handleClearGenre = () => {
    const next = new URLSearchParams(searchParams)
    next.delete('genre')
    next.delete('page')
    setSearchParams(next)
  }

  const handlePageChange = (nextPage) => {
    const safePage = Math.min(Math.max(1, nextPage), totalPages)
    if (safePage === page) return
    const next = new URLSearchParams(searchParams)
    if (safePage === 1) {
      next.delete('page')
    } else {
      next.set('page', String(safePage))
    }
    setSearchParams(next)
    scrollToResultsTop()
  }

  const resultsTransitionKey = `${genre}-${qParam}-${titleParam}-${author}-${editorial}-${page}`
  const showPagination = !loading && books.length > 0 && totalPages > 1
  const pageItems = buildPageNumbers(page, totalPages)

  return (
    <main className="pt-24 sm:pt-28 md:pt-36 pb-16 md:pb-24 max-w-[1440px] mx-auto px-4 sm:px-6 md:px-12 min-h-screen">
      <section>
        {/* Cabecera editorial: Título dinámico a la izquierda + Buscador universal en la misma línea a la derecha */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 sm:gap-5 mb-6 sm:mb-8 pb-5 sm:pb-6 border-b border-outline-variant/50 dark:border-[#2e2e34]">
          <div className="min-w-0">
            <h1 className="font-hero-display text-[32px] sm:text-4xl md:text-5xl font-semibold tracking-[-0.02em] text-primary dark:text-[#f3f2ee] leading-[1.06]">
              {genre ? (
                <>
                  Libros de{' '}
                  <span className="italic font-medium text-secondary-dark">{genreDisplayLabel}</span>
                </>
              ) : hasSearchFilter ? (
                <>
                  Resultados del{' '}
                  <span className="italic font-medium text-secondary-dark">catálogo</span>
                </>
              ) : (
                <>
                  Catálogo{' '}
                  <span className="italic font-medium text-secondary-dark">completo</span>
                </>
              )}
            </h1>
            <p className="mt-1.5 sm:mt-2 font-hero-sans text-[13.5px] sm:text-[15px] leading-relaxed text-on-surface-variant dark:text-[#a1a1aa] max-w-xl">
              Explorá toda la colección y filtrá por género o buscá directamente por libro, autor o editorial.
            </p>
          </div>

          <div className="w-full md:w-[360px] lg:w-[410px] shrink-0">
            <SearchBar
              key={activeSearchValue}
              onSearch={handleSearch}
              initialQuery={activeSearchValue}
              activeGenre={genre}
            />
          </div>
        </div>

        {/* Layout de 2 columnas: Sidebar izquierdo sticky + Grilla de libros a la derecha */}
        <div className="flex flex-col lg:flex-row items-start gap-5 sm:gap-7 xl:gap-10">
          <CatalogGenreSidebar
            activeGenre={genre}
            onSelectAll={handleSelectAll}
            onSelectGenre={handleSelectGenre}
            onClearGenre={handleClearGenre}
          />

          {/* Columna derecha: Trigger móvil + Grilla + Paginación numerada */}
          <div ref={resultsTopRef} className="flex-1 min-w-0 w-full">
            <div className="lg:hidden mb-5">
              <CatalogGenreMobileTrigger
                activeGenre={genre}
                isOpen={mobileDrawerOpen}
                onOpen={() => setMobileDrawerOpen(true)}
                onClearGenre={handleClearGenre}
              />
            </div>

            {/* Grilla de libros con transición fluida */}
            <Motion.div
              key={resultsTransitionKey}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
            >
              <BookGrid
                books={books}
                loading={loading}
                variant={!hasAnyFilter && page === 1 ? 'home' : 'catalog'}
                columns="sidebar"
                skeletonCount={PAGE_SIZE}
                emptyTitle={
                  hasAnyFilter
                    ? 'No encontramos libros con esos filtros'
                    : 'No hay libros disponibles'
                }
                emptySubtitle={
                  hasAnyFilter
                    ? 'Probá quitar algún filtro o buscar otro título, autor o editorial.'
                    : 'Volvé a intentarlo en unos instantes.'
                }
                emptyAction={
                  hasAnyFilter ? (
                    <button
                      type="button"
                      onClick={handleSelectAll}
                      className="inline-flex items-center gap-2 h-10 px-5 rounded-[10px] bg-primary dark:bg-[#edbd79] hover:bg-primary-container dark:hover:bg-[#f3cc90] text-white dark:text-[#161618] font-hero-sans text-xs font-semibold transition-[background-color,transform] duration-150 ease-out enabled:active:scale-[0.96] cursor-pointer [-webkit-tap-highlight-color:transparent]"
                    >
                      <RotateCcw size={13.5} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
                      <span>Ver todo el catálogo</span>
                    </button>
                  ) : null
                }
              />
            </Motion.div>

            {/* Paginación numerada en una sola línea (1 2 3 4 5 … N) sobre LIMIT y OFFSET */}
            {showPagination && (
              <nav
                aria-label="Paginación del catálogo"
                className="flex flex-nowrap items-center justify-center gap-1 sm:gap-2 mt-12 sm:mt-14 md:mt-16 overflow-x-auto hide-scrollbar py-1"
              >
                <button
                  type="button"
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page === 1}
                  aria-label="Página anterior"
                  className="shrink-0 inline-flex items-center justify-center gap-1.5 size-8 sm:w-auto sm:h-10 sm:pl-3 sm:pr-4 rounded-[9px] sm:rounded-[10px] border border-outline-variant/80 dark:border-[#2e2e34] bg-white dark:bg-[#18181b] hover:border-primary/40 dark:hover:border-[#edbd79]/55 hover:bg-surface-container-low/60 dark:hover:bg-[#252529] text-primary dark:text-[#f3f2ee] dark:hover:text-[#edbd79] font-hero-sans text-xs font-semibold transition-[background-color,border-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer [-webkit-tap-highlight-color:transparent]"
                >
                  <ChevronLeft size={14} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
                  <span className="hidden sm:inline">Anterior</span>
                </button>

                <LayoutGroup id="catalog-pagination">
                  <div className="flex flex-nowrap items-center gap-[3px] sm:gap-1.5 shrink-0">
                    {pageItems.map((item) => {
                      if (typeof item !== 'number') {
                        return (
                          <span
                            key={item}
                            aria-hidden="true"
                            className="shrink-0 inline-flex items-center justify-center w-3.5 sm:w-7 h-8 sm:h-10 font-hero-sans text-[11px] sm:text-xs font-medium text-on-surface-variant dark:text-[#71717a] select-none"
                          >
                            …
                          </span>
                        )
                      }

                      const isCurrent = item === page
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => handlePageChange(item)}
                          aria-label={`Ir a página ${item}`}
                          aria-current={isCurrent ? 'page' : undefined}
                          className={`relative shrink-0 inline-flex items-center justify-center min-w-[27px] sm:min-w-10 h-8 sm:h-10 px-1 sm:px-2.5 rounded-[9px] sm:rounded-[10px] font-hero-sans text-[11px] sm:text-xs font-semibold tabular-nums transition-[color,background-color,border-color,transform] duration-150 ease-out enabled:active:scale-[0.96] cursor-pointer [-webkit-tap-highlight-color:transparent] ${
                            isCurrent
                              ? 'text-white dark:text-[#161618]'
                              : 'border border-outline-variant/70 dark:border-[#2e2e34] bg-white dark:bg-[#18181b] text-primary dark:text-[#f3f2ee] hover:border-primary/40 dark:hover:border-[#edbd79]/55 hover:bg-surface-container-low/60 dark:hover:bg-[#252529] dark:hover:text-[#edbd79]'
                          }`}
                        >
                          {isCurrent && (
                            <Motion.span
                              layoutId="catalog-pagination-active"
                              aria-hidden="true"
                              transition={spring.selection}
                              className="absolute inset-0 rounded-[9px] sm:rounded-[10px] bg-primary dark:bg-[#edbd79] shadow-[0_4px_12px_-3px_rgba(14,81,70,0.32)] dark:shadow-[0_6px_16px_-4px_rgba(0,0,0,0.52)]"
                            />
                          )}
                          <span className="relative z-10">{item}</span>
                        </button>
                      )
                    })}
                  </div>
                </LayoutGroup>

                <button
                  type="button"
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page >= totalPages}
                  aria-label="Página siguiente"
                  className="shrink-0 inline-flex items-center justify-center gap-1.5 size-8 sm:w-auto sm:h-10 sm:pl-4 sm:pr-3 rounded-[9px] sm:rounded-[10px] border border-outline-variant/80 dark:border-[#2e2e34] bg-white dark:bg-[#18181b] hover:border-primary/40 dark:hover:border-[#edbd79]/55 hover:bg-surface-container-low/60 dark:hover:bg-[#252529] text-primary dark:text-[#f3f2ee] dark:hover:text-[#edbd79] font-hero-sans text-xs font-semibold transition-[background-color,border-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer [-webkit-tap-highlight-color:transparent]"
                >
                  <span className="hidden sm:inline">Siguiente</span>
                  <ChevronRight size={14} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
                </button>
              </nav>
            )}
          </div>
        </div>
      </section>

      {/* Drawer de géneros para móvil/tablet (< lg) */}
      <CatalogGenreMobileDrawer
        isOpen={mobileDrawerOpen}
        onClose={() => setMobileDrawerOpen(false)}
        activeGenre={genre}
        onSelectAll={handleSelectAll}
        onSelectGenre={handleSelectGenre}
        onClearGenre={handleClearGenre}
      />
    </main>
  )
}
