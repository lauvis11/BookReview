import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { AnimatePresence, motion as Motion } from 'motion/react'
import {
  ReducedMotionConfig,
  blur,
  scale,
  spring,
  transition as motionTransition,
  useShouldReduceMotion,
  useTempoTransition,
} from '@animate-ui/react/utils/motion'
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  CornerDownRight,
  Heart,
  MessageSquare,
  Send,
  Star,
  Trash2,
  X,
} from 'lucide-react'
import { getBookById } from '../api/books'
import {
  createComment,
  deleteComment,
  deleteLike,
  getComments,
  getReplies,
  likeComment,
} from '../api/comments'
import { deleteFavorite, getFavorites, saveFavorite } from '../api/favorites'
import { getUserRating, saveRating } from '../api/rating'
import { deleteStatus, getByStatus, saveStatus } from '../api/status'
import ReadingTimeCalculator from '../components/book-detail/ReadingTimeCalculator'
import AiSparkleIcon from '../components/ui/AiSparkleIcon'
import ScrollReveal from '../components/ui/ScrollReveal'
import {
  REVEAL_EASE_EXPO,
  REVEAL_EASE_OUT,
  getRevealStyle,
  useMountReveal,
} from '../utils/revealMotion'
import { useAuth } from '../context/AuthContext'
import { useAIChatContext } from '../context/AIChatContext'
import { useSEO } from '../hooks/useSEO'
import {
  computeBookProgressFromState,
  syncReadingTracker,
  useReadingTracker,
} from '../utils/readingTrackerStore'

const STATUS_OPTIONS = [
  {
    id: 'reading',
    label: 'Leyendo',
    icon: BookOpen,
    accentClass: 'bg-[#0e5146] text-white dark:bg-[#edbd79] dark:text-[#161618]',
  },
  {
    id: 'want_to_read',
    label: 'Por leer',
    icon: Bookmark,
    accentClass: 'bg-[#c9833b] text-white dark:bg-[#edbd79]/18 dark:text-[#edbd79]',
  },
  {
    id: 'completed',
    label: 'Completado',
    icon: CheckCircle2,
    accentClass: 'bg-[#183f38] text-[#d6e8b5] dark:bg-[#0e5146] dark:text-[#f3f2ee] dark:ring-0',
  },
]

const STATUS_BUTTON_LABELS = {
  none: 'Guardar en biblioteca',
  want_to_read: 'Por leer',
  reading: 'Leyendo',
  completed: 'Completado',
}

const SYNOPSIS_COLLAPSE_THRESHOLD = 520

function useCanHover() {
  const [canHover, setCanHover] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)')
    const sync = () => setCanHover(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  return canHover
}

function formatShortDate(dateValue) {
  if (!dateValue) return ''
  try {
    return new Intl.DateTimeFormat('es-AR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(dateValue))
  } catch {
    return ''
  }
}

export default function BookDetail() {
  return (
    <ReducedMotionConfig>
      <BookDetailContent />
    </ReducedMotionConfig>
  )
}

function BookDetailContent() {
  const { id } = useParams()
  const { user, isAuthenticated } = useAuth()
  const { isSideOpen } = useAIChatContext()
  const { trackerState } = useReadingTracker(user?.id)
  const reduce = useShouldReduceMotion()
  const canHover = useCanHover()

  const pressTransition = useTempoTransition(spring.press)
  const swapTransition = useTempoTransition(motionTransition.swap)
  const disclosureTransition = useTempoTransition(motionTransition.disclosure)
  const toastTransition = useTempoTransition(spring.toast)
  const dismissTransition = useTempoTransition(motionTransition.dismiss)
  const checkPopTransition = useTempoTransition(spring.checkPop)
  const progressTransition = useTempoTransition(spring.progress)

  const [book, setBook] = useState(null)
  const [loading, setLoading] = useState(true)
  const heroRevealed = useMountReveal(!loading && Boolean(book))
  const [myRating, setMyRating] = useState(null)
  const [hoveredStar, setHoveredStar] = useState(0)
  const [ratingBusy, setRatingBusy] = useState(false)

  const [currentStatus, setCurrentStatus] = useState(null)
  const [isFavorite, setIsFavorite] = useState(false)
  const [statusModalOpen, setStatusModalOpen] = useState(false)
  const [synopsisExpanded, setSynopsisExpanded] = useState(false)

  const [comments, setComments] = useState([])
  const [newComment, setNewComment] = useState('')
  const [submittingComment, setSubmittingComment] = useState(false)
  const [repliesMap, setRepliesMap] = useState({})
  const [openReplies, setOpenReplies] = useState({})
  const [loadingReplies, setLoadingReplies] = useState({})
  const [replyDrafts, setReplyDrafts] = useState({})
  const [submittingReply, setSubmittingReply] = useState({})
  const [likedComments, setLikedComments] = useState(() => new Set())
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  const [toast, setToast] = useState(null)
  const toastTimerRef = useRef(null)
  const statusTriggerRef = useRef(null)
  const commentAreaRef = useRef(null)

  const flash = useCallback((message, tone = 'default') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    setToast({ id: Date.now(), message, tone })
    toastTimerRef.current = setTimeout(() => {
      setToast(null)
    }, 2600)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [])

  const genresList = useMemo(() => {
    if (!book?.genre) return []
    if (Array.isArray(book.genre)) return book.genre.filter(Boolean)
    return String(book.genre)
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
  }, [book])

  const authorsText = useMemo(() => {
    if (!book?.author) return ''
    if (Array.isArray(book.author)) return book.author.filter(Boolean).join(', ')
    return String(book.author)
  }, [book])

  // Build JSON-LD Book schema from loaded book data
  const bookJsonLd = useMemo(() => {
    if (!book) return null
    return {
      '@context': 'https://schema.org',
      '@type': 'Book',
      name: book.title,
      author: book.author
        ? (Array.isArray(book.author) ? book.author : String(book.author).split(',')).map((a) => ({
            '@type': 'Person',
            name: String(a).trim(),
          }))
        : undefined,
      genre: book.genre,
      numberOfPages: book.pages,
      datePublished: String(book.year),
      image: book.img || undefined,
      description: book.sinopsis || undefined,
      publisher: book.editorial ? { '@type': 'Organization', name: book.editorial } : undefined,
      aggregateRating:
        book.rate && Number(book.rate) > 0
          ? {
              '@type': 'AggregateRating',
              ratingValue: Number(book.rate),
              bestRating: 5,
              worstRating: 1,
            }
          : undefined,
      url: `https://book-review-six-rho.vercel.app/books/${id}`,
    }
  }, [book, id])

  useSEO({
    title: book ? book.title : 'Cargando libro...',
    description: book
      ? `${book.title}${authorsText ? ` de ${authorsText}` : ''}. ${
          book.sinopsis
            ? book.sinopsis.slice(0, 140) + '...'
            : 'Leé reseñas, calificá y agregá a tus favoritos en BookReview.'
        }`
      : 'Detalle de libro en BookReview.',
    image: book?.img || undefined,
    type: 'book',
    jsonLd: bookJsonLd,
  })

  const refreshBookOnly = useCallback(async () => {
    try {
      const { data } = await getBookById(id)
      setBook(data)
    } catch {
      // Keep current book state if background refresh fails
    }
  }, [id])

  const refreshComments = useCallback(async () => {
    try {
      const { data } = await getComments(id)
      const list = Array.isArray(data) ? data : []
      setComments(list)
      setLikedComments((prev) => {
        const next = new Set(prev)
        list.forEach((c) => {
          if (c.user_liked) next.add(c.id)
          else next.delete(c.id)
        })
        return next
      })
    } catch {
      // Ignore comment fetch failure
    }
  }, [id])

  useEffect(() => {
    let cancelled = false

    async function loadPageData() {
      setLoading(true)
      setBook(null)
      setSynopsisExpanded(false)
      setOpenReplies({})
      setRepliesMap({})
      setConfirmDeleteId(null)

      try {
        const { data } = await getBookById(id)
        if (!cancelled) setBook(data)
      } catch {
        if (!cancelled) setBook(null)
      } finally {
        if (!cancelled) setLoading(false)
      }

      try {
        const { data } = await getComments(id)
        if (!cancelled) {
          const list = Array.isArray(data) ? data : []
          setComments(list)
          const liked = new Set()
          list.forEach((c) => {
            if (c.user_liked) liked.add(c.id)
          })
          setLikedComments(liked)
        }
      } catch {
        if (!cancelled) setComments([])
      }

      if (!isAuthenticated) {
        if (!cancelled) {
          setMyRating(null)
          setIsFavorite(false)
          setCurrentStatus(null)
        }
        return
      }

      const [ratingRes, favRes, readingRes, wantRes, completedRes] = await Promise.allSettled([
        getUserRating(id),
        getFavorites(),
        getByStatus('reading'),
        getByStatus('want_to_read'),
        getByStatus('completed'),
      ])

      if (cancelled) return

      if (ratingRes.status === 'fulfilled') {
        setMyRating(ratingRes.value?.data?.rate ?? null)
      }

      if (favRes.status === 'fulfilled') {
        const favList = Array.isArray(favRes.value?.data) ? favRes.value.data : []
        setIsFavorite(
          favList.some((b) => String(b.id) === String(id) || String(b.book_id) === String(id))
        )
      }

      const matchesBook = (res) => {
        if (res.status !== 'fulfilled') return false
        const arr = Array.isArray(res.value?.data) ? res.value.data : []
        return arr.some((b) => String(b.id) === String(id) || String(b.book_id) === String(id))
      }

      if (matchesBook(readingRes)) setCurrentStatus('reading')
      else if (matchesBook(completedRes)) setCurrentStatus('completed')
      else if (matchesBook(wantRes)) setCurrentStatus('want_to_read')
      else setCurrentStatus(null)
    }

    loadPageData()
    return () => {
      cancelled = true
    }
  }, [id, isAuthenticated])

  const bookProgress = useMemo(() => {
    if (!book || !isAuthenticated) return null
    const computed = computeBookProgressFromState(trackerState, book)
    if (!computed || computed.pagesRead <= 0) return null
    return computed
  }, [book, isAuthenticated, trackerState])

  const handleRate = async (rate) => {
    if (!isAuthenticated || ratingBusy) return
    const previous = myRating
    setMyRating(rate)
    setRatingBusy(true)
    try {
      await saveRating(id, rate)
      await refreshBookOnly()
      flash(`Calificación guardada: ${rate} de 5`)
    } catch {
      setMyRating(previous)
      flash('No se pudo guardar tu calificación', 'error')
    } finally {
      setRatingBusy(false)
    }
  }

  const handleFavorite = async () => {
    if (!isAuthenticated) {
      flash('Iniciá sesión para guardar favoritos')
      return
    }
    const prev = isFavorite
    setIsFavorite(!prev)
    try {
      if (prev) {
        await deleteFavorite(id)
        flash('Quitado de tus favoritos')
      } else {
        await saveFavorite(id)
        flash('Guardado en favoritos')
      }
    } catch {
      setIsFavorite(prev)
      flash('No se pudo actualizar favoritos', 'error')
    }
  }

  const handleStatusSelect = async (status) => {
    if (!isAuthenticated) return
    const prev = currentStatus
    setCurrentStatus(status)
    setStatusModalOpen(false)
    try {
      await saveStatus({ book_id: id, status })
      void syncReadingTracker(user?.id, { force: true })
      flash(`Guardado en ${STATUS_BUTTON_LABELS[status] || status}`)
    } catch {
      setCurrentStatus(prev)
      flash('No se pudo actualizar el estado de lectura', 'error')
    }
  }

  const handleRemoveStatus = async () => {
    if (!isAuthenticated || !currentStatus) return
    const prev = currentStatus
    setCurrentStatus(null)
    setStatusModalOpen(false)
    try {
      await deleteStatus(id)
      void syncReadingTracker(user?.id, { force: true })
      flash('Quitado de tu biblioteca')
    } catch {
      setCurrentStatus(prev)
      flash('No se pudo quitar de tu biblioteca', 'error')
    }
  }

  const handleCommentSubmit = async (e) => {
    e.preventDefault()
    const content = newComment.trim()
    if (!content || submittingComment) return
    setSubmittingComment(true)
    try {
      await createComment(id, { content, parent_id: null })
      setNewComment('')
      await refreshComments()
      flash('Reseña publicada')
    } catch {
      flash('No se pudo publicar tu reseña', 'error')
    } finally {
      setSubmittingComment(false)
    }
  }

  const handleDeleteComment = async (cid) => {
    try {
      await deleteComment(cid)
      setConfirmDeleteId(null)
      await refreshComments()
      flash('Reseña eliminada')
    } catch {
      flash('No se pudo eliminar la reseña', 'error')
    }
  }

  const handleToggleReplies = async (cid) => {
    if (openReplies[cid]) {
      setOpenReplies((prev) => ({ ...prev, [cid]: false }))
      return
    }
    setOpenReplies((prev) => ({ ...prev, [cid]: true }))
    setLoadingReplies((prev) => ({ ...prev, [cid]: true }))
    try {
      const { data } = await getReplies(cid)
      const list = Array.isArray(data) ? data : []
      setRepliesMap((prev) => ({ ...prev, [cid]: list }))
      setLikedComments((prev) => {
        const next = new Set(prev)
        list.forEach((r) => {
          if (r.user_liked) next.add(r.id)
        })
        return next
      })
    } catch {
      setRepliesMap((prev) => ({ ...prev, [cid]: prev[cid] || [] }))
    } finally {
      setLoadingReplies((prev) => ({ ...prev, [cid]: false }))
    }
  }

  const handleReplySubmit = async (e, parentId) => {
    e.preventDefault()
    const content = (replyDrafts[parentId] || '').trim()
    if (!content || submittingReply[parentId]) return
    setSubmittingReply((prev) => ({ ...prev, [parentId]: true }))
    try {
      await createComment(id, { content, parent_id: parentId })
      setReplyDrafts((prev) => ({ ...prev, [parentId]: '' }))
      const { data } = await getReplies(parentId)
      setRepliesMap((prev) => ({ ...prev, [parentId]: Array.isArray(data) ? data : [] }))
      flash('Respuesta publicada')
    } catch {
      flash('No se pudo publicar la respuesta', 'error')
    } finally {
      setSubmittingReply((prev) => ({ ...prev, [parentId]: false }))
    }
  }

  const handleLike = async (cid) => {
    if (!isAuthenticated) {
      flash('Iniciá sesión para dar me gusta')
      return
    }
    const isLiked = likedComments.has(cid)

    setLikedComments((prev) => {
      const next = new Set(prev)
      if (isLiked) next.delete(cid)
      else next.add(cid)
      return next
    })

    try {
      if (isLiked) await deleteLike(cid)
      else await likeComment(cid)

      const { data } = await getComments(id)
      setComments(Array.isArray(data) ? data : [])

      const openIds = Object.keys(openReplies).filter((key) => openReplies[key])
      await Promise.all(
        openIds.map(async (commentId) => {
          try {
            const { data: replies } = await getReplies(commentId)
            setRepliesMap((prev) => ({
              ...prev,
              [commentId]: Array.isArray(replies) ? replies : [],
            }))
          } catch {
            // Keep existing replies on error
          }
        })
      )
    } catch {
      setLikedComments((prev) => {
        const next = new Set(prev)
        if (isLiked) next.add(cid)
        else next.delete(cid)
        return next
      })
    }
  }

  const handleOpenLibChat = () => {
    if (!book) return
    window.dispatchEvent(
      new CustomEvent('open-ai-chat', {
        detail: {
          message: `Contame más sobre el libro "${book.title}" sin spoilers.`,
        },
      })
    )
  }

  const activeStatusMeta = STATUS_OPTIONS.find((item) => item.id === currentStatus) || null
  const StatusButtonIcon = activeStatusMeta ? activeStatusMeta.icon : Bookmark
  const statusKey = currentStatus || 'none'
  const pressTap = reduce ? undefined : { transform: `scale(${scale.press})` }

  const synopsisText = book?.sinopsis?.trim() || ''
  const isLongSynopsis = synopsisText.length > SYNOPSIS_COLLAPSE_THRESHOLD
  const synopsisPreview = isLongSynopsis
    ? `${synopsisText.slice(0, SYNOPSIS_COLLAPSE_THRESHOLD).replace(/\s+\S*$/, '')}…`
    : synopsisText

  const avgRating = Number(book?.rate) || 0
  const ratingsCount = Number(book?.ratings_count) || 0
  const titleLength = book?.title?.trim().length || 0
  const titleSizeClass =
    titleLength > 80
      ? 'text-[26px] sm:text-3xl lg:text-[34px] leading-[1.12]'
      : titleLength > 45
        ? 'text-[30px] sm:text-4xl lg:text-[42px] leading-[1.08]'
        : 'text-[34px] sm:text-[42px] lg:text-[50px] leading-[1.05]'

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f3efe7] dark:bg-[#121214] pt-20 sm:pt-24 pb-16 sm:pb-20 px-0 sm:px-5 md:px-6 lg:px-8">
        <div className="max-w-[1080px] mx-auto animate-pulse">
          <div className="px-5 sm:px-2 mb-6 sm:mb-8 md:mb-10">
            <div className="h-4 w-36 rounded bg-[#18332f]/[0.08] dark:bg-white/[0.06]" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-[2rem_220px_minmax(0,1fr)_2rem] lg:grid-cols-[3.5rem_320px_minmax(0,1fr)_3.5rem] xl:grid-cols-[3.5rem_355px_minmax(0,1fr)_3.5rem]">
            <div
              aria-hidden="true"
              className="hidden md:block md:col-start-1 md:col-span-4 md:row-start-2 bg-white dark:bg-[#18181b]"
            />
            <div className="md:col-start-2 md:row-start-1 md:row-span-2 z-10 flex justify-center md:justify-end mb-5 sm:mb-6 md:mb-0">
              <div className="aspect-[2/3] w-[178px] sm:w-[208px] md:w-[210px] lg:w-[255px] xl:w-[265px] rounded bg-[#18332f]/[0.1] dark:bg-white/[0.08]" />
            </div>
            <div className="md:col-start-3 md:row-start-1 z-10 px-5 sm:px-8 md:px-0 md:pl-10 lg:pl-16 xl:pl-20 pb-6 sm:pb-7 md:pb-8 md:min-h-[140px] lg:min-h-[150px] space-y-3 flex flex-col items-center md:items-start">
              <div className="h-10 sm:h-11 w-4/5 rounded-lg bg-[#18332f]/[0.08] dark:bg-white/[0.06]" />
              <div className="h-5 w-40 rounded bg-[#18332f]/[0.07] dark:bg-white/[0.06]" />
            </div>
            <div className="md:col-start-3 md:row-start-2 z-10 bg-white dark:bg-[#18181b] md:bg-transparent md:dark:bg-transparent rounded-t-[24px] md:rounded-none px-5 sm:px-8 py-7 md:p-0 md:pl-10 lg:pl-16 xl:pl-20 md:pt-8 space-y-6">
              <div className="flex gap-3">
                <div
                  style={{ borderRadius: '9999px' }}
                  className="h-11 flex-1 sm:flex-none sm:w-48 bg-[#18332f]/[0.1] dark:bg-white/[0.08]"
                />
                <div
                  style={{ borderRadius: '9999px' }}
                  className="h-11 w-11 shrink-0 bg-[#18332f]/[0.06] dark:bg-white/[0.06]"
                />
              </div>
              <div className="h-px bg-[#18332f]/[0.08] dark:bg-white/[0.08]" />
              <div className="h-16 w-2/3 rounded bg-[#18332f]/[0.05] dark:bg-white/[0.05]" />
            </div>
          </div>
        </div>
      </main>
    )
  }

  if (!book) {
    return (
      <main className="min-h-screen bg-[#f3efe7] dark:bg-[#121214] pt-28 pb-24 px-5 sm:px-8 flex items-center justify-center">
        <div className="max-w-md text-center space-y-4">
          <div
            style={{ borderRadius: '9999px' }}
            className="w-14 h-14 mx-auto bg-[#18332f]/[0.06] dark:bg-[#1e1e22] flex items-center justify-center text-[#5d726c] dark:text-[#edbd79]"
          >
            <BookOpen size={24} strokeWidth={1.6} absoluteStrokeWidth />
          </div>
          <h1 className="font-hero-display text-3xl font-semibold text-[#18332f] dark:text-[#f3f2ee]">
            No encontramos este libro
          </h1>
          <p className="font-hero-sans text-sm text-[#4a615b] dark:text-[#a1a1aa] leading-relaxed">
            Puede haber sido retirado del catálogo o el enlace ya no está disponible.
          </p>
          <div className="pt-2">
            <Link
              to="/catalog"
              style={{ borderRadius: '9999px' }}
              className="inline-flex items-center gap-2 ps-4 pe-5 py-2.5 bg-[#0e5146] hover:bg-[#146c5c] dark:bg-[#edbd79] dark:hover:bg-[#f3cc90] text-white dark:text-[#161618] font-hero-sans text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79]"
            >
              <ArrowLeft size={16} strokeWidth={1.85} absoluteStrokeWidth />
              <span>Explorar el catálogo</span>
            </Link>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-[#f3efe7] dark:bg-[#121214] text-[#18332f] dark:text-[#f3f2ee] font-hero-sans pt-20 sm:pt-24 md:pt-28 pb-16 sm:pb-20 md:pb-28">
      <div
        className={`max-w-[1080px] mx-auto px-0 sm:px-5 md:px-6 ${
          isSideOpen ? 'lg:px-6 xl:px-8' : 'lg:px-8'
        }`}
      >
        {/* Subtle Back Link */}
        <nav
          aria-label="Navegación de retorno"
          className="mb-5 sm:mb-7 md:mb-10 px-5 sm:px-2 md:px-3"
          style={getRevealStyle(heroRevealed, {
            delay: 0,
            duration: 380,
            distance: 8,
            ease: REVEAL_EASE_OUT,
          })}
        >
          <Link
            to="/catalog"
            className="inline-flex items-center gap-2 py-1.5 -ml-1.5 px-1.5 text-xs sm:text-sm font-medium text-[#5d726c] hover:text-[#18332f] dark:text-[#a1a1aa] dark:hover:text-[#edbd79] transition-colors duration-150 [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79] rounded"
          >
            <ArrowLeft size={15} strokeWidth={1.75} absoluteStrokeWidth />
            <span>Volver al catálogo</span>
          </Link>
        </nav>

        {/* ==================== UNIFIED HERO + SPLIT SHEET GRID ==================== */}
        {/* Single CSS Grid locks the top of the Title to the exact top edge of the Book Cover regardless of title line count */}
        <section
          aria-labelledby="book-title-heading"
          className={`relative grid grid-cols-1 items-start ${
            isSideOpen
              ? 'md:grid-cols-[2rem_220px_minmax(0,1fr)_2rem] lg:grid-cols-[1.5rem_215px_minmax(0,1fr)_1.5rem] xl:grid-cols-[2.5rem_260px_minmax(0,1fr)_2.5rem]'
              : 'md:grid-cols-[2rem_220px_minmax(0,1fr)_2rem] lg:grid-cols-[3.5rem_320px_minmax(0,1fr)_3.5rem] xl:grid-cols-[3.5rem_355px_minmax(0,1fr)_3.5rem]'
          }`}
        >
          {/* Full-width white sheet backdrop for Row 2 on md+ (automatically begins right below Title+Author) */}
          <div
            aria-hidden="true"
            className="hidden md:block md:col-start-1 md:col-span-4 md:row-start-2 self-stretch bg-white dark:bg-[#18181b] pointer-events-none"
          />

          {/* Book Cover: spans Row 1 & Row 2 on md+, GPU-composited entrance (no filter blur) */}
          <div className="md:col-start-2 md:row-start-1 md:row-span-2 z-10 self-start flex justify-center md:justify-end mb-5 sm:mb-6 md:mb-0 md:pb-2">
            <div
              style={getRevealStyle(heroRevealed, {
                delay: 40,
                duration: 520,
                distance: 16,
                scaleFrom: 0.985,
                ease: REVEAL_EASE_EXPO,
              })}
              className={`w-[178px] sm:w-[208px] md:w-[210px] ${
                isSideOpen ? 'lg:w-[210px] xl:w-[250px]' : 'lg:w-[255px] xl:w-[265px]'
              }`}
            >
              <div className="relative aspect-[2/3] w-full rounded-[3px] overflow-hidden bg-[#e7e2d7] dark:bg-[#1e1e22] outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10 shadow-[-12px_20px_36px_-10px_rgba(24,51,47,0.32),0_8px_18px_-6px_rgba(24,51,47,0.16)] md:shadow-[-16px_26px_44px_-12px_rgba(24,51,47,0.34),0_10px_22px_-8px_rgba(24,51,47,0.18)] dark:shadow-[-18px_28px_52px_-12px_rgba(0,0,0,0.8)]">
                {book.img ? (
                  <img
                    src={book.img}
                    alt={`Portada de ${book.title}`}
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center text-[#5d726c] dark:text-[#a1a1aa]">
                    <BookOpen size={40} strokeWidth={1.25} absoluteStrokeWidth />
                    <span className="font-hero-display text-lg font-medium line-clamp-3">
                      {book.title}
                    </span>
                  </div>
                )}

                {/* Subtle realistic book spine crease */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/28 via-black/6 to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-[12px] w-px bg-white/25"
                />
              </div>
            </div>
          </div>

          {/* Row 1 Right: Title & Author — centered on mobile below cover, top-aligned with cover on md+ */}
          <div
            style={getRevealStyle(heroRevealed, {
              delay: 95,
              duration: 480,
              distance: 12,
              ease: REVEAL_EASE_OUT,
            })}
            className={`md:col-start-3 md:row-start-1 z-10 self-start px-5 sm:px-8 md:px-0 pb-6 sm:pb-7 md:pb-8 md:min-h-[140px] lg:min-h-[150px] min-w-0 text-center md:text-left ${
              isSideOpen ? 'md:pl-8 lg:pl-8 xl:pl-10' : 'md:pl-10 lg:pl-16 xl:pl-20'
            }`}
          >
            <div className="space-y-2 sm:space-y-2.5 max-w-[520px] mx-auto md:mx-0">
              <h1
                id="book-title-heading"
                className={`font-hero-display ${titleSizeClass} font-medium text-[#18332f] dark:text-[#f3f2ee] tracking-[-0.015em] text-balance break-words`}
              >
                {book.title}
              </h1>

              {authorsText && (
                <p className="text-[14.5px] sm:text-base font-semibold text-[#4a615b] dark:text-[#a1a1aa] pt-0.5">
                  {authorsText}
                </p>
              )}
            </div>
          </div>

          {/* Row 2 Right: Actions + Hairline + Valoración & Páginas + Tu calificación */}
          <div
            className={`md:col-start-3 md:row-start-2 z-10 bg-white dark:bg-[#18181b] md:bg-transparent md:dark:bg-transparent rounded-t-[24px] md:rounded-none px-5 sm:px-8 md:px-0 pt-7 md:pt-8 pb-2 space-y-6 min-w-0 ${
              isSideOpen ? 'md:pl-8 lg:pl-8 xl:pl-10' : 'md:pl-10 lg:pl-16 xl:pl-20'
            }`}
          >
            <div
              style={getRevealStyle(heroRevealed, {
                delay: 155,
                duration: 460,
                distance: 12,
                ease: REVEAL_EASE_OUT,
              })}
            >
              {/* Action Row — wraps circular actions cleanly below when space is constrained (e.g. side chat open) */}
              {isAuthenticated ? (
                <div className="flex flex-wrap items-center justify-between sm:justify-start gap-3 sm:gap-3.5">
                  {/* Primary Status Pill */}
                  <Motion.button
                    ref={statusTriggerRef}
                    type="button"
                    onClick={() => setStatusModalOpen(true)}
                    whileTap={pressTap}
                    transition={pressTransition}
                    aria-haspopup="dialog"
                    aria-expanded={statusModalOpen}
                    style={{ borderRadius: '9999px' }}
                    className="shrink-0 min-h-[40px] sm:min-h-[44px] inline-flex items-center justify-center gap-2 sm:gap-2.5 px-4 sm:ps-5 sm:pe-6 py-2 sm:py-2.5 bg-[#18332f] hover:bg-[#0e5146] dark:bg-[#edbd79] dark:hover:bg-[#f3cc90] text-white dark:text-[#161618] text-[13px] sm:text-sm font-medium transition-colors duration-150 [-webkit-tap-highlight-color:transparent] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79]"
                  >
                    <span className="relative inline-flex items-center justify-center w-4 h-4">
                      <AnimatePresence mode="popLayout" initial={false}>
                        <Motion.span
                          key={statusKey}
                          className="inline-flex items-center justify-center"
                          initial={{
                            opacity: 0,
                            scale: reduce ? 1 : scale.icon,
                            filter: blur.icon,
                          }}
                          animate={{
                            opacity: 1,
                            scale: 1,
                            filter: 'blur(0px)',
                            transition: swapTransition,
                          }}
                          exit={{
                            opacity: 0,
                            scale: reduce ? 1 : scale.icon,
                            filter: blur.icon,
                            transition: swapTransition,
                          }}
                        >
                          <StatusButtonIcon size={15} strokeWidth={1.85} absoluteStrokeWidth />
                        </Motion.span>
                      </AnimatePresence>
                    </span>

                    <span className="relative inline-grid place-items-center text-left">
                      {Object.values(STATUS_BUTTON_LABELS).map((label) => (
                        <span
                          key={label}
                          aria-hidden="true"
                          className="invisible [grid-area:1/1] whitespace-nowrap"
                        >
                          {label}
                        </span>
                      ))}
                      <span className="[grid-area:1/1] justify-self-start">
                        <AnimatePresence mode="popLayout" initial={false}>
                          <Motion.span
                            key={statusKey}
                            className="inline-block whitespace-nowrap"
                            initial={{ opacity: 0, filter: blur.icon }}
                            animate={{
                              opacity: 1,
                              filter: 'blur(0px)',
                              transition: swapTransition,
                            }}
                            exit={{
                              opacity: 0,
                              filter: blur.icon,
                              transition: swapTransition,
                            }}
                          >
                            {STATUS_BUTTON_LABELS[statusKey]}
                          </Motion.span>
                        </AnimatePresence>
                      </span>
                    </span>
                  </Motion.button>

                  {/* Circular Utility Actions: Favorite + Ask Lib */}
                  <div className="flex items-center gap-3 shrink-0">
                    <Motion.button
                      type="button"
                      onClick={handleFavorite}
                      aria-pressed={isFavorite}
                      aria-label={isFavorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}
                      title={isFavorite ? 'En favoritos' : 'Guardar en favoritos'}
                      whileTap={pressTap}
                      transition={pressTransition}
                      style={{ borderRadius: '9999px' }}
                      className={`w-10 h-10 sm:w-11 sm:h-11 shrink-0 flex items-center justify-center transition-colors duration-150 [-webkit-tap-highlight-color:transparent] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79] ${
                        isFavorite
                          ? 'bg-[#f7e4cd]/85 dark:bg-[#edbd79]/14 text-[#a35e18] dark:text-[#edbd79] dark:ring-1 dark:ring-inset dark:ring-[#edbd79]/35'
                          : 'bg-[#f5f3ed] hover:bg-[#ebe7dd] dark:bg-[#252529] dark:hover:bg-[#2c2c32] text-[#18332f] dark:text-[#f3f2ee]'
                      }`}
                    >
                      <span className="relative inline-flex items-center justify-center w-[18px] h-[18px]">
                        <AnimatePresence mode="popLayout" initial={false}>
                          <Motion.span
                            key={isFavorite ? 'fav-on' : 'fav-off'}
                            className="inline-flex items-center justify-center"
                            initial={{
                              opacity: 0,
                              scale: reduce ? 1 : scale.icon,
                              filter: blur.icon,
                            }}
                            animate={{
                              opacity: 1,
                              scale: 1,
                              filter: 'blur(0px)',
                              transition: isFavorite ? checkPopTransition : swapTransition,
                            }}
                            exit={{
                              opacity: 0,
                              scale: reduce ? 1 : scale.icon,
                              filter: blur.icon,
                              transition: swapTransition,
                            }}
                          >
                            <Heart
                              size={16}
                              strokeWidth={1.75}
                              absoluteStrokeWidth
                              className={isFavorite ? 'fill-current' : ''}
                            />
                          </Motion.span>
                        </AnimatePresence>
                      </span>
                    </Motion.button>

                    <Motion.button
                      type="button"
                      onClick={handleOpenLibChat}
                      aria-label="Preguntar a Lib sobre este libro sin spoilers"
                      title="Preguntar a Lib"
                      whileTap={pressTap}
                      transition={pressTransition}
                      style={{ borderRadius: '9999px' }}
                      className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 flex items-center justify-center bg-gradient-to-br from-[#0e5b4f] to-[#0e5146] dark:bg-none dark:bg-[#0e5146] dark:hover:bg-[#146c5c] text-white dark:text-[#edbd79] border border-transparent dark:border-transparent shadow-[0_6px_20px_rgba(14,81,70,0.38),0_2px_6px_rgba(24,51,47,0.14)] hover:shadow-[0_10px_24px_rgba(14,81,70,0.48),0_0_0_5px_rgba(14,91,79,0.12)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.52)] dark:hover:shadow-[0_10px_26px_rgba(0,0,0,0.65)] transition-[background-color,box-shadow] duration-150 [-webkit-tap-highlight-color:transparent] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79]"
                    >
                      <AiSparkleIcon size={18} />
                    </Motion.button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between sm:justify-start gap-3 sm:gap-3.5">
                  <Link
                    to="/auth"
                    style={{ borderRadius: '9999px' }}
                    className="shrink-0 min-h-[40px] sm:min-h-[44px] inline-flex items-center justify-center px-4 sm:px-6 py-2 sm:py-2.5 bg-[#18332f] hover:bg-[#0e5146] dark:bg-[#edbd79] dark:hover:bg-[#f3cc90] text-white dark:text-[#161618] text-[13px] sm:text-sm font-medium transition-colors duration-150 [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79]"
                  >
                    <span>Iniciar sesión para guardar</span>
                  </Link>

                  <Motion.button
                    type="button"
                    onClick={handleOpenLibChat}
                    aria-label="Preguntar a Lib sobre este libro sin spoilers"
                    title="Preguntar a Lib"
                    whileTap={pressTap}
                    transition={pressTransition}
                    style={{ borderRadius: '9999px' }}
                    className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 flex items-center justify-center bg-gradient-to-br from-[#0e5b4f] to-[#0e5146] dark:bg-none dark:bg-[#0e5146] dark:hover:bg-[#146c5c] text-white dark:text-[#edbd79] border border-transparent dark:border-transparent shadow-[0_6px_20px_rgba(14,81,70,0.38),0_2px_6px_rgba(24,51,47,0.14)] hover:shadow-[0_10px_24px_rgba(14,81,70,0.48),0_0_0_5px_rgba(14,91,79,0.12)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.52)] dark:hover:shadow-[0_10px_26px_rgba(0,0,0,0.65)] transition-[background-color,box-shadow] duration-150 [-webkit-tap-highlight-color:transparent] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79]"
                  >
                    <AiSparkleIcon size={18} />
                  </Motion.button>
                </div>
              )}

            </div>

              {/* Subtle Hairline Rule + Ranking & Pages Stack */}
              <div
                style={getRevealStyle(heroRevealed, {
                  delay: 220,
                  duration: 480,
                  distance: 12,
                  ease: REVEAL_EASE_OUT,
                })}
                className="space-y-6"
              >
                <div className="h-px w-full bg-[#18332f]/[0.08] dark:bg-white/[0.08]" />

                {/* Minimalist Borderless Ranking & Pages Stack */}
                <div className="space-y-5">
                {/* Row 1: Valoración (same-size aligned X / 5) + Páginas side by side */}
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-start gap-x-6 sm:gap-x-12 gap-y-4">
                  <div>
                    <span className="block text-[13px] font-semibold text-[#5d726c] dark:text-[#a1a1aa]">
                      Valoración
                    </span>
                    <div className="mt-1.5 flex items-center gap-2 tabular-nums">
                      <Star
                        size={18}
                        strokeWidth={1.75}
                        absoluteStrokeWidth
                        className="text-[#c9833b] dark:text-[#edbd79] fill-current shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-xl font-semibold leading-none text-[#18332f] dark:text-[#f3f2ee]">
                        {avgRating > 0 ? `${avgRating.toFixed(1)} / 5` : '— / 5'}
                      </span>
                      {!isAuthenticated && (
                        <span className="text-xs text-[#5d726c] dark:text-[#a1a1aa] ms-1">
                          ({ratingsCount} {ratingsCount === 1 ? 'valoración' : 'valoraciones'})
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <span className="block text-[13px] font-semibold text-[#5d726c] dark:text-[#a1a1aa]">
                      Páginas
                    </span>
                    <div className="mt-1.5 flex items-center gap-1.5 tabular-nums">
                      <span className="text-xl font-semibold leading-none text-[#18332f] dark:text-[#f3f2ee]">
                        {book.pages ? book.pages : '—'}
                      </span>
                      {book.pages ? (
                        <span className="text-sm text-[#5d726c] dark:text-[#a1a1aa] leading-none">
                          págs.
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                {/* Row 2: Larger Tu calificación directly underneath Valoración + ratings count beside stars */}
                {isAuthenticated && (
                  <div className="space-y-2">
                    <div className="flex items-baseline gap-2.5">
                      <span className="text-sm font-semibold text-[#18332f] dark:text-[#f3f2ee]">
                        Tu calificación
                      </span>
                      {myRating ? (
                        <span className="text-xs font-medium text-[#0e5146] dark:text-[#edbd79] tabular-nums">
                          Tu voto: {Number(myRating).toFixed(0)} / 5
                        </span>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3.5 sm:gap-x-4 gap-y-2">
                      <div
                        role="radiogroup"
                        aria-label="Calificar este libro de 1 a 5 estrellas"
                        className="flex items-center -ml-2 sm:-ml-1.5"
                        onMouseLeave={canHover ? () => setHoveredStar(0) : undefined}
                      >
                        {[1, 2, 3, 4, 5].map((starValue) => {
                          const displayValue = hoveredStar || Math.round(Number(myRating) || 0)
                          const isFilled = starValue <= displayValue
                          const isSelected = Math.round(Number(myRating) || 0) === starValue
                          return (
                            <Motion.button
                              key={starValue}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              aria-label={`${starValue} ${starValue === 1 ? 'estrella' : 'estrellas'}`}
                              disabled={ratingBusy}
                              onClick={() => handleRate(starValue)}
                              onMouseEnter={canHover ? () => setHoveredStar(starValue) : undefined}
                              whileTap={pressTap}
                              transition={pressTransition}
                              className={`min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 sm:p-1.5 rounded-lg [-webkit-tap-highlight-color:transparent] cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79] disabled:opacity-60 ${
                                isFilled
                                  ? 'text-[#c9833b] dark:text-[#edbd79]'
                                  : 'text-[#18332f]/20 dark:text-white/20 hover:text-[#c9833b]/70 dark:hover:text-[#edbd79]/70'
                              }`}
                            >
                              <Star
                                size={24}
                                strokeWidth={1.7}
                                absoluteStrokeWidth
                                className={isFilled ? 'fill-current' : ''}
                              />
                            </Motion.button>
                          )
                        })}
                      </div>

                      <span className="text-sm text-[#5d726c] dark:text-[#a1a1aa] tabular-nums">
                        {ratingsCount} {ratingsCount === 1 ? 'valoración' : 'valoraciones'}
                      </span>
                    </div>
                  </div>
                )}
                </div>
              </div>
            </div>
        </section>

        {/* ==================== WHITE SHEET CONTINUATION: SINOPSIS, CALCULADORA, METADATA & RESEÑAS ==================== */}
        <div className="bg-white dark:bg-[#18181b] sm:rounded-b-[24px] md:rounded-none px-5 sm:px-8 lg:px-14 pt-8 sm:pt-10 md:pt-12 pb-12 md:pb-16 shadow-[0_1px_0_rgba(24,51,47,0.04)] dark:shadow-none">
          {/* LOWER ROW: Mobile order = Sinopsis -> Detalles -> Calculadora | Desktop = Left (Sinopsis + Calculadora), Right (Detalles) */}
          <div className="pt-8 sm:pt-10 border-t border-[#18332f]/[0.07] dark:border-white/[0.08] grid grid-cols-1 md:grid-cols-[1.15fr_0.85fr] lg:grid-cols-[1.12fr_0.88fr] gap-y-8 md:gap-y-10 md:gap-x-10 lg:gap-x-14 items-start">
            {/* 1. SINOPSIS */}
            <ScrollReveal
              delay={0}
              duration={480}
              distance={14}
              ease={REVEAL_EASE_OUT}
              className="order-1 md:col-start-1 md:row-start-1 min-w-0"
            >
              {synopsisText ? (
                <section aria-labelledby="synopsis-heading">
                  <h2
                    id="synopsis-heading"
                    className="text-[15px] font-semibold text-[#18332f] dark:text-[#f3f2ee] mb-3.5"
                  >
                    Sinopsis
                  </h2>
                  <div className="text-[14.5px] sm:text-[15.5px] leading-[1.78] text-[#4a615b] dark:text-[#d4d4d8] max-w-[60ch] space-y-4">
                    <p>{isLongSynopsis && !synopsisExpanded ? synopsisPreview : synopsisText}</p>
                    {isLongSynopsis && (
                      <button
                        type="button"
                        onClick={() => setSynopsisExpanded((prev) => !prev)}
                        aria-expanded={synopsisExpanded}
                        className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-[#0e5146] dark:text-[#edbd79] hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79] rounded"
                      >
                        <span>{synopsisExpanded ? 'Mostrar menos' : 'Seguir leyendo'}</span>
                        <ChevronDown
                          size={14}
                          strokeWidth={2}
                          absoluteStrokeWidth
                          className={`transition-transform duration-350 ease-[cubic-bezier(0.215,0.61,0.355,1)] ${
                            synopsisExpanded ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                    )}
                  </div>
                </section>
              ) : (
                <p className="text-sm italic text-[#5d726c] dark:text-[#a1a1aa]">
                  Este libro todavía no tiene sinopsis cargada.
                </p>
              )}
            </ScrollReveal>

            {/* 2. DETALLES (Autor, Editorial, etc.) — 2nd on mobile, right column on md+ */}
            <ScrollReveal
              as="aside"
              aria-label="Detalles de la edición"
              delay={75}
              duration={480}
              distance={14}
              ease={REVEAL_EASE_OUT}
              className="order-2 md:col-start-2 md:row-start-1 md:row-span-2 pt-8 border-t border-[#18332f]/[0.07] dark:border-white/[0.08] md:pt-0 md:border-t-0 space-y-6 md:space-y-7 min-w-0"
            >
              {/* Compact 2-column grid on mobile, single editorial stack on md+ */}
              <div className="grid grid-cols-2 md:grid-cols-1 gap-x-6 gap-y-5 md:gap-y-7">
                {/* Autor */}
                {authorsText && (
                  <div className="min-w-0">
                    <h3 className="text-[14px] font-semibold text-[#18332f] dark:text-[#f3f2ee]">
                      Autor
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#4a615b] dark:text-[#a1a1aa] break-words">
                      {authorsText}
                    </p>
                  </div>
                )}

                {/* Editorial */}
                <div className="min-w-0">
                  <h3 className="text-[14px] font-semibold text-[#18332f] dark:text-[#f3f2ee]">
                    Editorial
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4a615b] dark:text-[#a1a1aa] break-words">
                    {book.editorial || 'Edición independiente'}
                  </p>
                </div>

                {/* Publicación */}
                {book.year && (
                  <div className="min-w-0">
                    <h3 className="text-[14px] font-semibold text-[#18332f] dark:text-[#f3f2ee]">
                      Publicación
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#4a615b] dark:text-[#a1a1aa] tabular-nums">
                      {book.year}
                    </p>
                  </div>
                )}

                {/* Géneros */}
                {genresList.length > 0 && (
                  <div className="min-w-0">
                    <h3 className="text-[14px] font-semibold text-[#18332f] dark:text-[#f3f2ee]">
                      Géneros
                    </h3>
                    <div className="mt-1.5 flex flex-wrap gap-x-2 gap-y-1 dark:gap-1.5 text-sm text-[#4a615b] dark:text-[#a1a1aa]">
                      {genresList.map((genre, idx) => (
                        <span key={genre} className="inline-flex items-center">
                          <Link
                            to={`/catalog?genre=${encodeURIComponent(genre)}`}
                            className="hover:text-[#0e5146] hover:underline dark:hover:no-underline dark:px-2.5 dark:py-0.5 dark:rounded-full dark:text-xs dark:font-medium dark:bg-[#0e5146] dark:text-[#f3f2ee] dark:hover:bg-[#146c5c] dark:hover:text-[#edbd79] dark:border dark:border-transparent transition-colors duration-150"
                          >
                            {genre}
                          </Link>
                          {idx < genresList.length - 1 && (
                            <span aria-hidden="true" className="dark:hidden">
                              ,
                            </span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Minimalist Reading Progress (only when user has pages logged) */}
              {bookProgress && (
                <div className="pt-5 border-t border-[#18332f]/[0.07] dark:border-white/[0.08] space-y-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-[14px] font-semibold text-[#18332f] dark:text-[#f3f2ee]">
                      Tu progreso
                    </h3>
                    <span className="text-xs font-medium text-[#0e5146] dark:text-[#edbd79] tabular-nums">
                      {bookProgress.percentage}%
                    </span>
                  </div>

                  <div
                    style={{ borderRadius: '9999px' }}
                    className="h-1.5 w-full bg-[#18332f]/[0.08] dark:bg-white/[0.08] overflow-hidden"
                  >
                    <Motion.div
                      initial={false}
                      animate={{
                        transform: `translateX(-${100 - Math.min(100, Math.max(0, bookProgress.percentage))}%)`,
                      }}
                      transition={reduce ? motionTransition.instant : progressTransition}
                      style={{ borderRadius: '9999px' }}
                      className="h-full w-full bg-[#0e5146] dark:bg-[#0e5146]"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs text-[#5d726c] dark:text-[#a1a1aa] tabular-nums">
                    <span>
                      {bookProgress.pagesRead} de {bookProgress.totalPages} págs.
                    </span>
                    <Link
                      to="/library?section=progress"
                      className="font-medium text-[#0e5146] dark:text-[#edbd79] hover:underline"
                    >
                      Registrar avance
                    </Link>
                  </div>
                </div>
              )}

              {/* Non-sticky Minimalist Lib IA Editorial Prompt */}
              <div className="pt-5 border-t border-[#18332f]/[0.07] dark:border-white/[0.08] space-y-2.5">
                <div className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#18332f] dark:text-[#f3f2ee]">
                  <AiSparkleIcon size={15} className="text-[#c9833b] dark:text-[#edbd79]" />
                  <span>Asistente Lib</span>
                </div>
                <p className="text-sm leading-relaxed text-[#4a615b] dark:text-[#a1a1aa]">
                  Consultá el tono, ritmo o lecturas similares a este título, siempre sin spoilers.
                </p>
                <div className="pt-1">
                  <Motion.button
                    type="button"
                    onClick={handleOpenLibChat}
                    whileTap={pressTap}
                    transition={pressTransition}
                    style={{ borderRadius: '9999px' }}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-[#0e5146] hover:bg-[#146c5c] dark:bg-[#0e5146] dark:hover:bg-[#146c5c] dark:border dark:border-transparent text-white dark:text-[#f3f2ee] text-xs sm:text-sm font-medium transition-colors duration-150 [-webkit-tap-highlight-color:transparent] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79]"
                  >
                    <AiSparkleIcon size={14} className="text-[#edbd79]" />
                    <span>Preguntar a Lib</span>
                    <ArrowUpRight size={14} strokeWidth={1.85} absoluteStrokeWidth />
                  </Motion.button>
                </div>
              </div>
            </ScrollReveal>

            {/* 3. CALCULADORA — after Autor/Editorial/etc. on mobile, below Sinopsis on md+ */}
            <ScrollReveal
              delay={60}
              duration={500}
              distance={14}
              ease={REVEAL_EASE_EXPO}
              className="order-3 md:col-start-1 md:row-start-2 min-w-0"
            >
              <ReadingTimeCalculator key={book.id || id} book={book} />
            </ScrollReveal>
          </div>

          {/* ==================== REVIEWS SECTION INSIDE WHITE SHEET (SEPARATED BY SUBTLE BORDER) ==================== */}
          <ScrollReveal
            as="section"
            aria-labelledby="reviews-heading"
            delay={40}
            duration={480}
            distance={14}
            ease={REVEAL_EASE_OUT}
            className="mt-12 md:mt-16 -mx-5 sm:-mx-8 lg:-mx-14 px-5 sm:px-8 lg:px-14 pt-9 sm:pt-10 md:pt-12 border-t border-[#18332f]/[0.11] dark:border-white/[0.1]"
          >
            {(reviewsVisible) => (
            <div className="max-w-[740px] space-y-8">
              <div className="flex items-baseline justify-between gap-4">
                <div className="flex items-baseline gap-2.5">
                  <h2
                    id="reviews-heading"
                    className="font-hero-display text-2xl sm:text-[30px] font-medium text-[#18332f] dark:text-[#f3f2ee] tracking-[-0.015em]"
                  >
                    Reseñas de lectores
                  </h2>
                  <span className="text-sm font-medium text-[#5d726c] dark:text-[#a1a1aa] tabular-nums">
                    ({comments.length})
                  </span>
                </div>

                {isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => commentAreaRef.current?.focus()}
                    className="text-xs sm:text-sm font-medium text-[#0e5146] dark:text-[#edbd79] hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79] rounded"
                  >
                    Escribir reseña
                  </button>
                )}
              </div>

              {/* Minimalist Borderless Comment Composer */}
              {isAuthenticated && (
                <form onSubmit={handleCommentSubmit} className="flex items-start gap-3.5">
                  {user?.profile_img ? (
                    <img
                      src={user.profile_img}
                      alt={user.name}
                      style={{ borderRadius: '9999px' }}
                      className="w-9 h-9 mt-0.5 object-cover shrink-0 outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
                    />
                  ) : (
                    <div
                      style={{ borderRadius: '9999px' }}
                      className="w-9 h-9 mt-0.5 shrink-0 bg-[#18332f] dark:bg-[#252529] text-white dark:text-[#edbd79] text-xs font-semibold flex items-center justify-center"
                    >
                      {user?.name?.charAt(0)?.toUpperCase() || 'L'}
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <textarea
                      ref={commentAreaRef}
                      id="comment-area"
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      maxLength={500}
                      rows={2}
                      placeholder="Compartí tu opinión sobre este libro..."
                      className="w-full bg-transparent text-sm sm:text-[15px] leading-relaxed text-[#18332f] dark:text-[#f3f2ee] placeholder:text-[#5d726c]/75 dark:placeholder:text-[#71717a] border-0 border-b border-[#18332f]/[0.14] dark:border-[#2e2e34] focus:border-[#0e5146] dark:focus:border-[#edbd79] focus:ring-0 focus:outline-none resize-none pb-2 transition-colors duration-150"
                    />

                    <div className="mt-2.5 flex items-center justify-between gap-3">
                      <span className="text-xs text-[#5d726c] dark:text-[#a1a1aa] tabular-nums">
                        {newComment.length} / 500
                      </span>

                      <Motion.button
                        type="submit"
                        disabled={!newComment.trim() || submittingComment}
                        whileTap={!newComment.trim() || submittingComment ? undefined : pressTap}
                        transition={pressTransition}
                        style={{ borderRadius: '9999px' }}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#18332f] hover:bg-[#0e5146] dark:bg-[#edbd79] dark:hover:bg-[#f3cc90] text-white dark:text-[#161618] text-xs font-medium transition-colors duration-150 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79]"
                      >
                        <Send size={12} strokeWidth={1.9} absoluteStrokeWidth />
                        <span>{submittingComment ? 'Publicando...' : 'Publicar'}</span>
                      </Motion.button>
                    </div>
                  </div>
                </form>
              )}

              {/* Open Reviews List */}
              {comments.length === 0 ? (
                <p className="text-sm italic text-[#5d726c] dark:text-[#a1a1aa] py-2">
                  {isAuthenticated
                    ? 'Todavía no hay reseñas. Sé el primero en contar qué te pareció.'
                    : 'Todavía no hay reseñas para este libro.'}
                </p>
              ) : (
                <div className="divide-y divide-[#18332f]/[0.08] dark:divide-white/[0.08]">
                  {comments.map((comment, index) => {
                    const isLiked = likedComments.has(comment.id)
                    const isOwner = isAuthenticated && user?.name === comment.name
                    const repliesOpen = Boolean(openReplies[comment.id])
                    const replies = repliesMap[comment.id] || []
                    const isConfirmingDelete = confirmDeleteId === comment.id

                    return (
                      <article
                        key={comment.id}
                        style={getRevealStyle(reviewsVisible, {
                          delay: 90 + Math.min(index, 5) * 65,
                          duration: 460,
                          distance: 12,
                          ease: REVEAL_EASE_OUT,
                        })}
                        className="py-6 first:pt-1 last:pb-0"
                      >
                        <div className="flex items-start gap-3.5">
                          <Link
                            to={`/user/${comment.user_id}`}
                            style={{ borderRadius: '9999px' }}
                            className="w-10 h-10 mt-0.5 shrink-0 overflow-hidden bg-[#18332f] dark:bg-[#252529] text-white dark:text-[#edbd79] text-xs font-semibold flex items-center justify-center outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79]"
                          >
                            {comment.profile_img ? (
                              <img
                                src={comment.profile_img}
                                alt={comment.name}
                                decoding="async"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              comment.name?.charAt(0)?.toUpperCase() || 'L'
                            )}
                          </Link>

                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                              <Link
                                to={`/user/${comment.user_id}`}
                                className="text-sm font-semibold text-[#18332f] dark:text-[#f3f2ee] hover:text-[#0e5146] dark:hover:text-[#edbd79] transition-colors duration-150"
                              >
                                {comment.name}
                              </Link>
                              <time className="text-xs text-[#5d726c] dark:text-[#a1a1aa] tabular-nums">
                                {formatShortDate(comment.create_at)}
                              </time>
                            </div>

                            <p className="mt-1.5 text-[14.5px] sm:text-[15px] italic leading-[1.7] text-[#3e544e] dark:text-[#d4d4d8] break-words">
                              {comment.content}
                            </p>

                            {/* Subtle Actions */}
                            <div className="mt-3 flex flex-wrap items-center gap-4">
                              <Motion.button
                                type="button"
                                onClick={() => handleLike(comment.id)}
                                aria-pressed={isLiked}
                                aria-label={isLiked ? 'Quitar me gusta' : 'Dar me gusta'}
                                whileTap={pressTap}
                                transition={pressTransition}
                                className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79] rounded ${
                                  isLiked
                                    ? 'text-[#0e5146] dark:text-[#edbd79]'
                                    : 'text-[#5d726c] dark:text-[#a1a1aa] hover:text-[#18332f] dark:hover:text-[#f3f2ee]'
                                }`}
                              >
                                <span className="relative inline-flex items-center justify-center w-3.5 h-3.5">
                                  <AnimatePresence mode="popLayout" initial={false}>
                                    <Motion.span
                                      key={isLiked ? 'liked' : 'unliked'}
                                      className="inline-flex items-center justify-center"
                                      initial={{
                                        opacity: 0,
                                        scale: reduce ? 1 : scale.icon,
                                        filter: blur.icon,
                                      }}
                                      animate={{
                                        opacity: 1,
                                        scale: 1,
                                        filter: 'blur(0px)',
                                        transition: isLiked ? checkPopTransition : swapTransition,
                                      }}
                                      exit={{
                                        opacity: 0,
                                        scale: reduce ? 1 : scale.icon,
                                        filter: blur.icon,
                                        transition: swapTransition,
                                      }}
                                    >
                                      <Heart
                                        size={14}
                                        strokeWidth={1.85}
                                        absoluteStrokeWidth
                                        className={isLiked ? 'fill-current' : ''}
                                      />
                                    </Motion.span>
                                  </AnimatePresence>
                                </span>
                                <span className="tabular-nums">{comment.likes || 0}</span>
                              </Motion.button>

                              <button
                                type="button"
                                onClick={() => handleToggleReplies(comment.id)}
                                aria-expanded={repliesOpen}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#5d726c] dark:text-[#a1a1aa] hover:text-[#18332f] dark:hover:text-[#f3f2ee] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79] rounded"
                              >
                                <MessageSquare size={13} strokeWidth={1.8} absoluteStrokeWidth />
                                <span>{repliesOpen ? 'Ocultar' : 'Respuestas'}</span>
                                <ChevronDown
                                  size={13}
                                  strokeWidth={1.9}
                                  absoluteStrokeWidth
                                  className={`transition-transform duration-350 ease-[cubic-bezier(0.215,0.61,0.355,1)] ${
                                    repliesOpen ? 'rotate-180' : ''
                                  }`}
                                />
                              </button>

                              {isOwner && (
                                <div className="ms-auto flex items-center gap-2">
                                  {isConfirmingDelete ? (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteComment(comment.id)}
                                        className="text-xs font-semibold text-[#ba1a1a] dark:text-[#ff8a80] hover:underline cursor-pointer"
                                      >
                                        Confirmar
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(null)}
                                        className="text-xs text-[#5d726c] dark:text-[#a1a1aa] hover:text-[#18332f] dark:hover:text-[#f3f2ee] cursor-pointer"
                                      >
                                        Cancelar
                                      </button>
                                    </>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(comment.id)}
                                      aria-label="Eliminar reseña"
                                      className="p-1 rounded text-[#5d726c] dark:text-[#a1a1aa] hover:text-[#ba1a1a] dark:hover:text-[#ff8a80] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ba1a1a]"
                                    >
                                      <Trash2 size={14} strokeWidth={1.75} absoluteStrokeWidth />
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Animated Replies Disclosure */}
                            <AnimatePresence initial={false}>
                              {repliesOpen && (
                                <Motion.div
                                  initial={{
                                    height: 0,
                                    opacity: 0,
                                    filter: blur.disclosure,
                                  }}
                                  animate={{
                                    height: 'auto',
                                    opacity: 1,
                                    filter: 'blur(0px)',
                                    transitionEnd: { filter: 'none' },
                                  }}
                                  exit={{
                                    height: 0,
                                    opacity: 0,
                                    filter: blur.disclosure,
                                  }}
                                  transition={disclosureTransition}
                                  style={{ overflow: 'hidden' }}
                                >
                                  <div className="mt-4 pl-3 sm:pl-4 border-l border-[#18332f]/[0.12] dark:border-[#2e2e34] space-y-3.5">
                                    {loadingReplies[comment.id] ? (
                                      <p className="text-xs text-[#5d726c] dark:text-[#a1a1aa]">
                                        Cargando respuestas...
                                      </p>
                                    ) : replies.length > 0 ? (
                                      replies.map((reply) => {
                                        const replyLiked = likedComments.has(reply.id)
                                        return (
                                          <div key={reply.id} className="flex items-start gap-2.5">
                                            <Link
                                              to={`/user/${reply.user_id}`}
                                              style={{ borderRadius: '9999px' }}
                                              className="w-6 h-6 mt-0.5 shrink-0 overflow-hidden bg-[#f5f3ed] dark:bg-[#252529] text-[#18332f] dark:text-[#edbd79] text-[11px] font-semibold flex items-center justify-center outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
                                            >
                                              {reply.profile_img ? (
                                                <img
                                                  src={reply.profile_img}
                                                  alt={reply.name}
                                                  decoding="async"
                                                  className="w-full h-full object-cover"
                                                />
                                              ) : (
                                                reply.name?.charAt(0)?.toUpperCase() || 'L'
                                              )}
                                            </Link>
                                            <div className="flex-1 min-w-0">
                                              <div className="flex flex-wrap items-baseline gap-2">
                                                <Link
                                                  to={`/user/${reply.user_id}`}
                                                  className="text-xs font-semibold text-[#18332f] dark:text-[#f3f2ee] hover:text-[#0e5146] dark:hover:text-[#edbd79]"
                                                >
                                                  {reply.name}
                                                </Link>
                                                <time className="text-[11px] text-[#5d726c] dark:text-[#a1a1aa] tabular-nums">
                                                  {formatShortDate(reply.create_at)}
                                                </time>
                                              </div>
                                              <p className="mt-0.5 text-[13px] text-[#4a615b] dark:text-[#d4d4d8] leading-relaxed break-words">
                                                {reply.content}
                                              </p>
                                              <button
                                                type="button"
                                                onClick={() => handleLike(reply.id)}
                                                aria-pressed={replyLiked}
                                                className={`mt-1 inline-flex items-center gap-1 text-[11px] font-medium transition-colors duration-150 cursor-pointer ${
                                                  replyLiked
                                                    ? 'text-[#0e5146] dark:text-[#edbd79]'
                                                    : 'text-[#5d726c] dark:text-[#a1a1aa] hover:text-[#18332f] dark:hover:text-[#f3f2ee]'
                                                }`}
                                              >
                                                <Heart
                                                  size={12}
                                                  strokeWidth={1.85}
                                                  absoluteStrokeWidth
                                                  className={replyLiked ? 'fill-current' : ''}
                                                />
                                                <span className="tabular-nums">
                                                  {reply.likes || 0}
                                                </span>
                                              </button>
                                            </div>
                                          </div>
                                        )
                                      })
                                    ) : (
                                      <p className="text-xs italic text-[#5d726c] dark:text-[#a1a1aa]">
                                        Todavía no hay respuestas.
                                      </p>
                                    )}

                                    {isAuthenticated && (
                                      <form
                                        onSubmit={(e) => handleReplySubmit(e, comment.id)}
                                        className="flex items-center gap-2 pt-1"
                                      >
                                        <CornerDownRight
                                          size={13}
                                          strokeWidth={1.75}
                                          absoluteStrokeWidth
                                          className="text-[#5d726c] dark:text-[#a1a1aa] shrink-0"
                                          aria-hidden="true"
                                        />
                                        <input
                                          type="text"
                                          maxLength={500}
                                          value={replyDrafts[comment.id] || ''}
                                          onChange={(e) =>
                                            setReplyDrafts((prev) => ({
                                              ...prev,
                                              [comment.id]: e.target.value,
                                            }))
                                          }
                                          placeholder={`Responder a ${comment.name}...`}
                                          className="flex-1 min-w-0 py-1.5 bg-transparent border-0 border-b border-[#18332f]/[0.14] dark:border-[#2e2e34] focus:border-[#0e5146] dark:focus:border-[#edbd79] focus:outline-none text-xs text-[#18332f] dark:text-[#f3f2ee] placeholder:text-[#5d726c]/70 dark:placeholder:text-[#71717a]"
                                        />
                                        <Motion.button
                                          type="submit"
                                          disabled={
                                            !(replyDrafts[comment.id] || '').trim() ||
                                            submittingReply[comment.id]
                                          }
                                          whileTap={
                                            !(replyDrafts[comment.id] || '').trim() ||
                                            submittingReply[comment.id]
                                              ? undefined
                                              : pressTap
                                          }
                                          transition={pressTransition}
                                          className="text-xs font-semibold text-[#0e5146] dark:text-[#edbd79] hover:underline cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                                        >
                                          Responder
                                        </Motion.button>
                                      </form>
                                    )}
                                  </div>
                                </Motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </div>
            )}
          </ScrollReveal>
        </div>
      </div>

      {/* Animated Status Modal (Animate UI modal recipe) */}
      <AnimatePresence>
        {statusModalOpen && (
          <StatusModal
            currentStatus={currentStatus}
            onClose={() => {
              setStatusModalOpen(false)
              statusTriggerRef.current?.focus()
            }}
            onSelect={handleStatusSelect}
            onRemove={handleRemoveStatus}
          />
        )}
      </AnimatePresence>

      {/* Live Region Toast */}
      <div
        role="status"
        aria-live="polite"
        className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-4"
      >
        <AnimatePresence mode="popLayout">
          {toast && (
            <Motion.div
              key={toast.id}
              initial={{
                opacity: 0,
                y: reduce ? 0 : 12,
                scale: reduce ? 1 : scale.toast,
                filter: blur.surface,
              }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                filter: 'blur(0px)',
                transition: toastTransition,
              }}
              exit={{
                opacity: 0,
                y: reduce ? 0 : 8,
                scale: reduce ? 1 : scale.toast,
                filter: blur.surface,
                transition: dismissTransition,
              }}
              style={{ borderRadius: '9999px' }}
              className={`px-4 py-2.5 text-xs sm:text-sm font-medium shadow-[0_14px_36px_-10px_rgba(12,20,18,0.35)] border ${
                toast.tone === 'error'
                  ? 'bg-[#ba1a1a] text-white border-[#ba1a1a]'
                  : 'bg-[#18332f] dark:bg-[#f3f2ee] text-[#f8f7f2] dark:text-[#121214] border-white/10 dark:border-black/10'
              }`}
            >
              {toast.message}
            </Motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  )
}

function StatusModal({ currentStatus, onClose, onSelect, onRemove }) {
  const reduce = useShouldReduceMotion()
  const dialogSpring = useTempoTransition(spring.dialog)
  const dialogFade = useTempoTransition(motionTransition.dialogFade)
  const dismissTransition = useTempoTransition(motionTransition.dismiss)
  const overlayTransition = useTempoTransition(motionTransition.overlay)
  const pressTransition = useTempoTransition(spring.press)
  const closeBtnRef = useRef(null)

  useEffect(() => {
    closeBtnRef.current?.focus()
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const tipped = `perspective(500px) rotateX(-20deg) scale(${scale.dialog})`
  const upright = 'perspective(500px) rotateX(0deg) scale(1)'
  const hidden = {
    opacity: 0,
    filter: blur.surface,
    transform: reduce ? upright : tipped,
  }

  return (
    <Motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="status-modal-title"
      onClick={onClose}
      initial={{ backgroundColor: 'rgba(12, 20, 18, 0)', backdropFilter: 'blur(0px)' }}
      animate={{
        backgroundColor: 'rgba(12, 20, 18, 0.5)',
        backdropFilter: 'blur(4px)',
        transition: overlayTransition,
      }}
      exit={{
        backgroundColor: 'rgba(12, 20, 18, 0)',
        backdropFilter: 'blur(0px)',
        transition: overlayTransition,
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <Motion.div
        onClick={(e) => e.stopPropagation()}
        initial={hidden}
        animate={{
          opacity: 1,
          filter: 'blur(0px)',
          transform: upright,
          transition: { ...dialogSpring, opacity: dialogFade },
          transitionEnd: { filter: 'none' },
        }}
        exit={{
          ...hidden,
          transition: dismissTransition,
        }}
        className="w-full max-w-sm max-h-[85dvh] overflow-y-auto bg-white dark:bg-[#18181b] border border-[#18332f]/[0.1] dark:border-[#2e2e34] rounded-[20px] shadow-[0_24px_64px_-16px_rgba(12,20,18,0.38)] dark:shadow-[0_28px_72px_-16px_rgba(0,0,0,0.8)] overscroll-contain"
      >
        <div className="px-5 py-4 border-b border-[#18332f]/[0.08] dark:border-[#2e2e34] flex items-center justify-between gap-3">
          <h3
            id="status-modal-title"
            className="font-hero-display text-xl font-semibold text-[#18332f] dark:text-[#f3f2ee]"
          >
            Estado de lectura
          </h3>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar selector de estado"
            className="w-8 h-8 rounded-xl flex items-center justify-center text-[#5d726c] dark:text-[#a1a1aa] hover:bg-[#18332f]/[0.06] dark:hover:bg-[#252529] hover:text-[#18332f] dark:hover:text-[#f3f2ee] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79]"
          >
            <X size={18} strokeWidth={1.85} absoluteStrokeWidth />
          </button>
        </div>

        <div className="p-2 space-y-1">
          {STATUS_OPTIONS.map((option) => {
            const Icon = option.icon
            const isSelected = currentStatus === option.id
            return (
              <Motion.button
                key={option.id}
                type="button"
                onClick={() => onSelect(option.id)}
                whileTap={reduce ? undefined : { transform: `scale(${scale.choice})` }}
                transition={pressTransition}
                className={`w-full min-h-[48px] flex items-center gap-3.5 px-3 py-2.5 rounded-xl border text-left transition-[background-color,border-color] duration-150 [-webkit-tap-highlight-color:transparent] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79] ${
                  isSelected
                    ? 'bg-[#f2f5f0] dark:bg-[#edbd79]/14 border-[#0e5146]/30 dark:border-[#edbd79]/35'
                    : 'border-transparent hover:bg-[#f8f7f2] dark:hover:bg-[#252529]'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl shrink-0 flex items-center justify-center ${option.accentClass}`}
                >
                  <Icon size={17} strokeWidth={1.85} absoluteStrokeWidth />
                </div>

                <span className="flex-1 min-w-0 text-sm font-semibold text-[#18332f] dark:text-[#f3f2ee]">
                  {option.label}
                </span>

                {isSelected && (
                  <span className="text-[#0e5146] dark:text-[#edbd79] shrink-0">
                    <Check size={18} strokeWidth={2.2} absoluteStrokeWidth />
                  </span>
                )}
              </Motion.button>
            )
          })}

          {currentStatus && (
            <div className="pt-1 mt-1 border-t border-[#18332f]/[0.07] dark:border-white/[0.07]">
              <button
                type="button"
                onClick={onRemove}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold text-[#ba1a1a] dark:text-[#ff8a80] hover:bg-[#ba1a1a]/[0.07] dark:hover:bg-[#ff8a80]/10 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#ba1a1a]"
              >
                <Trash2 size={14} strokeWidth={1.85} absoluteStrokeWidth />
                <span>Quitar de mi biblioteca</span>
              </button>
            </div>
          )}
        </div>
      </Motion.div>
    </Motion.div>
  )
}
