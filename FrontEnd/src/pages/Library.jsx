import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence } from 'motion/react'
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Bookmark,
  CheckCircle2,
  Heart,
  LayoutDashboard,
  Plus,
  X,
} from 'lucide-react'
import { getFavorites } from '../api/favorites'
import { getByStatus } from '../api/status'
import LibraryGenreShelves from '../components/library/LibraryGenreShelves'
import LogPagesModal from '../components/library/LogPagesModal'
import MonthlyStatsSection from '../components/library/MonthlyStatsSection'
import ReadingBooksGrid from '../components/library/ReadingBooksGrid'
import ReadingProgressSection from '../components/library/ReadingProgressSection'
import { useAuth } from '../context/AuthContext'
import { useSEO } from '../hooks/useSEO'
import {
  resolveBookId,
  syncReadingTracker,
  useReadingTracker,
} from '../utils/readingTrackerStore'

const VALID_SECTIONS = new Set([
  'dashboard',
  'progress',
  'stats',
  'reading',
  'want_to_read',
  'completed',
  'favorites',
])

const TRACKING_NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'stats', label: 'Estadísticas', icon: BarChart3 },
]

const COLLECTION_NAV_ITEMS = [
  { key: 'reading', label: 'Leyendo', icon: BookOpen },
  { key: 'want_to_read', label: 'Por leer', icon: Bookmark },
  { key: 'completed', label: 'Completados', icon: CheckCircle2 },
  { key: 'favorites', label: 'Favoritos', icon: Heart },
]

const COLLECTION_META = {
  reading: {
    title: 'Leyendo actualmente',
    subtitle: 'Los títulos en tu mesa de lectura. Elegí uno para actualizar en qué página estás.',
    emptyTitle: 'Todavía no estás leyendo ningún libro',
    emptySubtitle: 'Explorá el catálogo y marcá un libro como "Leyendo" para registrar tus páginas.',
  },
  want_to_read: {
    title: 'Por leer',
    subtitle: 'Tus próximas lecturas guardadas para cuando termines el libro actual.',
    emptyTitle: 'Tu lista "Por leer" está vacía',
    emptySubtitle: 'Explorá el catálogo y guardá libros para tenerlos siempre a mano.',
  },
  completed: {
    title: 'Libros completados',
    subtitle: 'Todas las lecturas que llevaste hasta la última página.',
    emptyTitle: 'Aún no completaste ningún libro',
    emptySubtitle: 'Cuando termines un libro o llegues al 100% de sus páginas, aparecerá acá.',
  },
  favorites: {
    title: 'Tus favoritos',
    subtitle: 'Los libros que más te marcaron y querés recomendar o volver a leer.',
    emptyTitle: 'No marcaste favoritos todavía',
    emptySubtitle: 'Tocá el corazón en la ficha de cualquier libro para destacarlo en esta colección.',
  },
}

function normalizeArray(res) {
  return Array.isArray(res?.data) ? res.data : []
}

export default function Library() {
  const { user, isAuthenticated, loading: authLoading } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const sectionParam = searchParams.get('section') || searchParams.get('tab')
  const normalizedSection = sectionParam === 'progress' ? 'dashboard' : sectionParam
  const activeSection = VALID_SECTIONS.has(normalizedSection) ? normalizedSection : 'dashboard'

  const [readingBooks, setReadingBooks] = useState([])
  const [wantToReadBooks, setWantToReadBooks] = useState([])
  const [completedBooks, setCompletedBooks] = useState([])
  const [favoriteBooks, setFavoriteBooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [failedAvatarSrc, setFailedAvatarSrc] = useState(null)

  const [logModalBook, setLogModalBook] = useState(null)
  const [selectingBookForLog, setSelectingBookForLog] = useState(false)
  const [readingSearch, setReadingSearch] = useState('')
  const [flameIgniteKey, setFlameIgniteKey] = useState(1)
  const [logFeedback, setLogFeedback] = useState(null)

  const { trackerState, streakStats } = useReadingTracker(user?.id)

  useSEO({
    title: 'Mi Biblioteca',
    description:
      'Gestioná tus lecturas en curso, libros por leer, completados, favoritos, racha diaria y estadísticas mensuales en BookReview.',
    noindex: true,
  })

  const fetchAllCollections = useCallback(async () => {
    const [readingRes, wantRes, completedRes, favRes] = await Promise.all([
      getByStatus('reading').catch(() => ({ data: [] })),
      getByStatus('want_to_read').catch(() => ({ data: [] })),
      getByStatus('completed').catch(() => ({ data: [] })),
      getFavorites().catch(() => ({ data: [] })),
    ])

    return {
      reading: normalizeArray(readingRes),
      wantToRead: normalizeArray(wantRes),
      completed: normalizeArray(completedRes),
      favorites: normalizeArray(favRes),
    }
  }, [])

  const applyCollections = useCallback((collections) => {
    setReadingBooks(collections.reading)
    setWantToReadBooks(collections.wantToRead)
    setCompletedBooks(collections.completed)
    setFavoriteBooks(collections.favorites)
  }, [])

  const refreshCollections = useCallback(async () => {
    if (!isAuthenticated) return
    const [collections] = await Promise.all([
      fetchAllCollections(),
      syncReadingTracker(user?.id, { force: true }),
    ])
    applyCollections(collections)
  }, [isAuthenticated, user?.id, fetchAllCollections, applyCollections])

  useEffect(() => {
    if (!isAuthenticated) return
    let cancelled = false

    const loadInitial = async () => {
      setLoading(true)
      const [collections] = await Promise.all([
        fetchAllCollections(),
        syncReadingTracker(user?.id, { force: true }),
      ])
      if (!cancelled) {
        applyCollections(collections)
        setLoading(false)
      }
    }

    loadInitial()
    return () => {
      cancelled = true
    }
  }, [isAuthenticated, user?.id, fetchAllCollections, applyCollections])

  const handleSelectSection = useCallback(
    (sectionKey) => {
      if (!VALID_SECTIONS.has(sectionKey)) return
      setSelectingBookForLog(false)
      setSearchParams(sectionKey === 'dashboard' ? {} : { section: sectionKey }, { replace: true })
    },
    [setSearchParams]
  )

  // Botón genérico "Registrar páginas": redirige a "Leyendo" y pide elegir el libro
  const handleRequestPickBook = useCallback(() => {
    setSelectingBookForLog(true)
    if (activeSection !== 'reading') {
      setSearchParams({ section: 'reading' }, { replace: true })
    }
  }, [activeSection, setSearchParams])

  // Botón directo de un libro específico: abre el modal directamente para ese libro
  const handleSelectBookForLog = useCallback((book) => {
    if (!book) return
    setSelectingBookForLog(false)
    setLogModalBook(book)
  }, [])

  const handleCloseLogModal = useCallback(() => {
    setLogModalBook(null)
  }, [])

  const readingIds = useMemo(
    () => new Set(readingBooks.map(resolveBookId).filter(Boolean)),
    [readingBooks]
  )
  const completedIds = useMemo(
    () => new Set(completedBooks.map(resolveBookId).filter(Boolean)),
    [completedBooks]
  )

  const handleLogSuccess = useCallback(
    async (result, book, shouldSyncCollections) => {
      const wasActiveBefore = streakStats.isActiveToday
      setLogModalBook(null)
      setSelectingBookForLog(false)
      if (shouldSyncCollections) {
        await refreshCollections()
      }
      if (!wasActiveBefore && result.pagesDelta > 0) {
        setFlameIgniteKey((k) => k + 1)
      }
      setLogFeedback({
        id: Date.now(),
        type: result.justCompleted ? 'completed' : 'success',
        message: result.justCompleted
          ? `¡Libro completado al 100%! "${book.title}" pasó a Completados (+${result.pagesDelta} págs.).`
          : `+${result.pagesDelta} ${result.pagesDelta === 1 ? 'página registrada' : 'páginas registradas'} en "${book.title}".`,
      })
    },
    [refreshCollections, streakStats.isActiveToday]
  )

  const collectionCounts = useMemo(
    () => ({
      reading: readingBooks.length,
      want_to_read: wantToReadBooks.length,
      completed: completedBooks.length,
      favorites: favoriteBooks.length,
    }),
    [readingBooks.length, wantToReadBooks.length, completedBooks.length, favoriteBooks.length]
  )

  const filteredReadingBooks = useMemo(() => {
    const normalizedQuery = readingSearch
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')

    if (!normalizedQuery) return readingBooks

    return readingBooks.filter((book) => {
      const normalizedTitle = String(book?.title || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
      return normalizedTitle.includes(normalizedQuery)
    })
  }, [readingBooks, readingSearch])

  const activeCollection = useMemo(() => {
    const booksByKey = {
      reading: readingBooks,
      want_to_read: wantToReadBooks,
      completed: completedBooks,
      favorites: favoriteBooks,
    }
    const meta = COLLECTION_META[activeSection]
    if (!meta) return null
    return {
      ...meta,
      books: booksByKey[activeSection] || [],
    }
  }, [activeSection, readingBooks, wantToReadBooks, completedBooks, favoriteBooks])

  if (authLoading) return null
  if (!isAuthenticated) return <Navigate to="/auth" replace />

  const showAvatarImage = Boolean(user?.profile_img) && failedAvatarSrc !== user?.profile_img
  const readerInitial = user?.name?.charAt(0)?.toUpperCase() || 'L'

  return (
    <main className="min-h-screen w-full max-w-[1380px] mx-auto pt-24 md:pt-28 pb-16 md:pb-24 px-4 sm:px-6 lg:px-10">
      <div className="grid grid-cols-1 lg:grid-cols-[268px_minmax(0,1fr)] gap-6 lg:gap-9 items-start">
        {/* Panel lateral flotante estilo Apple Books / macOS Settings */}
        <aside
          aria-label="Panel de gestión de biblioteca"
          className="lg:sticky lg:top-28 bg-white dark:bg-[#18181b] border border-black/[0.07] dark:border-white/[0.08] rounded-[22px] p-4 shadow-[0_1px_2px_rgba(16,42,36,0.04),0_8px_24px_-8px_rgba(16,42,36,0.07)] dark:shadow-none"
        >
          {/* Identidad del lector */}
          <div className="flex items-center gap-3 px-1">
            <div
              style={{ borderRadius: '9999px' }}
              className="size-10 shrink-0 overflow-hidden bg-[#0e5146] dark:bg-[#0e5146] text-[#edbd79] font-hero-display font-semibold text-lg flex items-center justify-center outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
            >
              {showAvatarImage ? (
                <img
                  src={user.profile_img}
                  alt={user?.name || 'Lector'}
                  onError={() => setFailedAvatarSrc(user.profile_img)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{readerInitial}</span>
              )}
            </div>

            <div className="min-w-0">
              <p className="font-hero-display text-[21px] font-semibold text-[#152e29] dark:text-[#f3f2ee] leading-tight truncate">
                {user?.name || 'Lector'}
              </p>
              <p className="font-hero-sans text-[12px] font-medium text-[#5c726c] dark:text-[#a1a1aa] leading-tight mt-0.5">
                Mi Biblioteca
              </p>
            </div>
          </div>

          {/* Acción primaria genérica: lleva a "Leyendo" para elegir el libro */}
          <button
            type="button"
            onClick={handleRequestPickBook}
            className="mt-4 w-full h-10 ps-3.5 pe-4 rounded-[12px] bg-[#0e5146] hover:bg-[#166e5e] dark:bg-[#edbd79] dark:hover:bg-[#f3cc90] text-white dark:text-[#161618] font-hero-sans text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition-[background-color,transform] duration-150 ease-out enabled:active:scale-[0.96] [-webkit-tap-highlight-color:transparent] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79]"
          >
            <Plus size={15} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
            <span>Registrar páginas</span>
          </button>

          <div className="my-4 h-px bg-black/[0.06] dark:bg-white/[0.07]" aria-hidden="true" />

          {/* Navegación agrupada */}
          <nav aria-label="Secciones de biblioteca" className="space-y-4">
            {/* Grupo: Seguimiento */}
            <div>
              <p className="px-2.5 mb-1.5 font-hero-sans text-[12px] font-medium text-[#647a74] dark:text-[#71717a]">
                Seguimiento
              </p>
              <div className="grid grid-cols-2 lg:grid-cols-1 gap-1">
                {TRACKING_NAV_ITEMS.map((item) => {
                  const Icon = item.icon
                  const isActive = activeSection === item.key
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handleSelectSection(item.key)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 h-9 rounded-[10px] font-hero-sans text-[13.5px] text-left transition-[background-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96] [-webkit-tap-highlight-color:transparent] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79] ${
                        isActive
                          ? 'bg-[#0e5146]/[0.09] text-[#0e5146] dark:bg-[#edbd79]/[0.14] dark:text-[#f3f2ee] font-semibold'
                          : 'text-[#485f59] hover:text-[#152e29] hover:bg-black/[0.035] dark:text-[#a1a1aa] dark:hover:text-[#f3f2ee] dark:hover:bg-white/[0.05] font-medium'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <Icon
                          size={16}
                          strokeWidth={isActive ? 2 : 1.65}
                          absoluteStrokeWidth
                          className={
                            isActive
                              ? 'text-[#0e5146] dark:text-[#edbd79] shrink-0'
                              : 'text-[#6c817b] dark:text-[#71717a] shrink-0'
                          }
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Grupo: Colecciones */}
            <div>
              <p className="px-2.5 mb-1.5 font-hero-sans text-[12px] font-medium text-[#647a74] dark:text-[#71717a]">
                Colecciones
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-1">
                {COLLECTION_NAV_ITEMS.map((item) => {
                  const Icon = item.icon
                  const isActive = activeSection === item.key
                  const count = collectionCounts[item.key]
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handleSelectSection(item.key)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 h-9 rounded-[10px] font-hero-sans text-[13.5px] text-left transition-[background-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96] [-webkit-tap-highlight-color:transparent] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79] ${
                        isActive
                          ? 'bg-[#0e5146]/[0.09] text-[#0e5146] dark:bg-[#edbd79]/[0.14] dark:text-[#f3f2ee] font-semibold'
                          : 'text-[#485f59] hover:text-[#152e29] hover:bg-black/[0.035] dark:text-[#a1a1aa] dark:hover:text-[#f3f2ee] dark:hover:bg-white/[0.05] font-medium'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <Icon
                          size={16}
                          strokeWidth={isActive ? 2 : 1.65}
                          absoluteStrokeWidth
                          className={
                            isActive
                              ? 'text-[#0e5146] dark:text-[#edbd79] shrink-0'
                              : 'text-[#6c817b] dark:text-[#71717a] shrink-0'
                          }
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.label}</span>
                      </span>

                      <span
                        className={`text-[12px] tabular-nums shrink-0 ${
                          isActive
                            ? 'text-[#0e5146] dark:text-[#edbd79] font-semibold'
                            : 'text-[#738781] dark:text-[#71717a] font-normal'
                        }`}
                      >
                        {loading ? '—' : count}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </nav>
        </aside>

        {/* Panel principal */}
        <section className="min-w-0">
          {activeSection === 'dashboard' && (
            <ReadingProgressSection
              userId={user?.id}
              readingBooks={readingBooks}
              completedBooks={completedBooks}
              flameIgniteKey={flameIgniteKey}
              feedback={logFeedback}
              onDismissFeedback={() => setLogFeedback(null)}
              onRequestPickBook={handleRequestPickBook}
              onSelectBookForLog={handleSelectBookForLog}
            />
          )}

          {activeSection === 'stats' && (
            <div className="space-y-6">
              <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-black/[0.07] dark:border-white/[0.08]">
                <div className="min-w-0">
                  <h1 className="font-hero-display text-[32px] sm:text-[38px] font-semibold tracking-[-0.025em] text-[#152e29] dark:text-[#f3f2ee] leading-[1.08]">
                    Estadísticas mensuales
                  </h1>
                  <p className="mt-1.5 font-hero-sans text-[14px] text-[#566d67] dark:text-[#a1a1aa] max-w-2xl leading-relaxed">
                    Revisá tus páginas leídas, tiempo dedicado y constancia diaria de cada mes.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleRequestPickBook}
                  className="h-10 ps-3.5 pe-4 rounded-[12px] bg-[#0e5146] hover:bg-[#166e5e] dark:bg-[#edbd79] dark:hover:bg-[#f3cc90] text-white dark:text-[#161618] font-hero-sans text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition-[background-color,transform] duration-150 ease-out enabled:active:scale-[0.96] [-webkit-tap-highlight-color:transparent] cursor-pointer shrink-0 self-start sm:self-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79]"
                >
                  <Plus size={15} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
                  <span>Registrar páginas</span>
                </button>
              </header>

              <MonthlyStatsSection
                userId={user?.id}
                completedBooks={completedBooks}
                readingBooks={readingBooks}
                onRequestLogPages={handleRequestPickBook}
              />
            </div>
          )}

          {activeCollection && (
            <div className="space-y-7">
              <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-black/[0.07] dark:border-white/[0.08]">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <h1 className="font-hero-display text-[32px] sm:text-[38px] font-semibold tracking-[-0.025em] text-[#152e29] dark:text-[#f3f2ee] leading-[1.08]">
                      {activeCollection.title}
                    </h1>
                    <span
                      style={{ borderRadius: '9999px' }}
                      className="px-2.5 py-0.5 bg-[#efede6] dark:bg-[#1e1e22] border border-black/[0.06] dark:border-white/[0.08] font-hero-sans text-[12px] font-semibold text-[#152e29] dark:text-[#f3f2ee] tabular-nums"
                    >
                      {loading
                        ? 'Cargando...'
                        : `${activeCollection.books.length} ${
                            activeCollection.books.length === 1 ? 'libro' : 'libros'
                          }`}
                    </span>
                  </div>
                  <p className="mt-1.5 font-hero-sans text-[14px] text-[#566d67] dark:text-[#a1a1aa] max-w-2xl leading-relaxed">
                    {activeCollection.subtitle}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {activeSection === 'reading' && readingBooks.length > 0 && !selectingBookForLog && (
                    <button
                      type="button"
                      onClick={() => setSelectingBookForLog(true)}
                      className="h-10 ps-3.5 pe-4 rounded-[12px] bg-[#0e5146] hover:bg-[#166e5e] dark:bg-[#edbd79] dark:hover:bg-[#f3cc90] text-white dark:text-[#161618] font-hero-sans text-[13px] font-semibold inline-flex items-center gap-2 transition-[background-color,transform] duration-150 ease-out enabled:active:scale-[0.96] [-webkit-tap-highlight-color:transparent] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79]"
                    >
                      <Plus size={15} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
                      <span>Registrar páginas</span>
                    </button>
                  )}

                  <Link
                    to="/catalog"
                    className="group h-10 ps-4 pe-3.5 rounded-[12px] bg-white hover:bg-[#f4f2eb] dark:bg-[#18181b] dark:hover:bg-[#252529] border border-black/[0.08] dark:border-white/[0.1] text-[#152e29] dark:text-[#f3f2ee] font-hero-sans text-[13px] font-semibold inline-flex items-center gap-1.5 transition-[background-color,transform] duration-150 ease-out active:scale-[0.96] [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79]"
                  >
                    <span>Explorar catálogo</span>
                    <ArrowRight
                      size={14}
                      strokeWidth={2}
                      absoluteStrokeWidth
                      aria-hidden="true"
                      className="text-[#5c726c] dark:text-[#a1a1aa] transition-transform duration-150 ease-out group-hover:translate-x-0.5"
                    />
                  </Link>
                </div>
              </header>

              {/* Aviso de selección de libro cuando se llegó desde un botón genérico "Registrar páginas" */}
              {activeSection === 'reading' && selectingBookForLog && (
                <div
                  role="status"
                  className="rounded-[14px] px-4 py-3 bg-[#f4f2eb] dark:bg-[#1e1e22] border border-[#0e5146]/20 dark:border-[#edbd79]/35 flex items-center justify-between gap-3"
                >
                  <p className="font-hero-sans text-[13.5px] font-medium text-[#152e29] dark:text-[#f3f2ee]">
                    {readingBooks.length > 0
                      ? 'Seleccioná un libro de tu lista para registrar en qué página estás.'
                      : 'Todavía no tenés libros en "Leyendo". Agregá uno desde el catálogo para registrar páginas.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectingBookForLog(false)}
                    aria-label="Cancelar selección"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] font-hero-sans text-[12px] font-semibold text-[#5c726c] hover:text-[#152e29] hover:bg-black/[0.05] dark:text-[#a1a1aa] dark:hover:text-[#f3f2ee] dark:hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
                  >
                    <X size={13} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
                    <span>Cancelar</span>
                  </button>
                </div>
              )}

              {/* "Leyendo": tarjetas estilo BookFusion (3 por fila) con progreso circular y buscador por título */}
              {activeSection === 'reading' ? (
                <ReadingBooksGrid
                  books={filteredReadingBooks}
                  totalCount={readingBooks.length}
                  loading={loading}
                  trackerState={trackerState}
                  searchQuery={readingSearch}
                  onSearchChange={setReadingSearch}
                  selectingBookForLog={selectingBookForLog}
                  onSelectBookForLog={handleSelectBookForLog}
                  emptyTitle={activeCollection.emptyTitle}
                  emptySubtitle={activeCollection.emptySubtitle}
                />
              ) : (
                /* "Por leer", "Completados" y "Favoritos": menús desplegables por género con slide y Ver todos */
                <LibraryGenreShelves
                  key={activeSection}
                  books={activeCollection.books}
                  loading={loading}
                  emptyTitle={activeCollection.emptyTitle}
                  emptySubtitle={activeCollection.emptySubtitle}
                />
              )}
            </div>
          )}
        </section>
      </div>

      {/* Modal minimalista de página actual (sin selector de libro ni tiempo dedicado) */}
      <AnimatePresence>
        {logModalBook && (
          <LogPagesModal
            key={resolveBookId(logModalBook) || 'book-log'}
            userId={user?.id}
            trackerState={trackerState}
            book={logModalBook}
            readingIds={readingIds}
            completedIds={completedIds}
            onClose={handleCloseLogModal}
            onSuccess={handleLogSuccess}
          />
        )}
      </AnimatePresence>
    </main>
  )
}
