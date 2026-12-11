import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion as Motion } from 'motion/react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Heart,
  Library,
  MessageSquare,
  Pencil,
  ShieldCheck,
  Star,
  UserX,
} from 'lucide-react'
import { updateEmail } from '../api/auth'
import { getProfile, updateProfile } from '../api/profile'
import EditProfileModal from '../components/profile/EditProfileModal'
import StreakFlameIcon from '../components/ui/StreakFlameIcon'
import { useAuth } from '../context/AuthContext'
import { useSEO } from '../hooks/useSEO'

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

function getGenreLabel(rawGenre) {
  if (!rawGenre) return ''
  const trimmed = String(rawGenre).trim()
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined') return ''
  const mapped = GENRE_DISPLAY_LABELS[trimmed.toLowerCase()]
  if (mapped) return mapped
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase()
}

function formatAuthor(author) {
  if (Array.isArray(author)) {
    const joined = author.filter(Boolean).join(', ')
    return joined || 'Autor desconocido'
  }
  return author || 'Autor desconocido'
}

function formatMemberSince(dateValue) {
  if (!dateValue) return ''
  try {
    const formatted = new Intl.DateTimeFormat('es-AR', {
      month: 'long',
      year: 'numeric',
    }).format(new Date(dateValue))
    return formatted.charAt(0).toUpperCase() + formatted.slice(1)
  } catch {
    return ''
  }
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

function formatNumber(value) {
  return new Intl.NumberFormat('es-AR').format(Math.max(0, Number(value) || 0))
}

function buildPageNumbers(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }
  if (currentPage <= 4) {
    return [1, 2, 3, 4, 5, 'ellipsis-right', totalPages]
  }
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
  return [
    1,
    'ellipsis-left',
    currentPage - 1,
    currentPage,
    currentPage + 1,
    'ellipsis-right',
    totalPages,
  ]
}

export default function UserProfile() {
  const { id } = useParams()
  const { user, isAuthenticated, updateUser } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const isInvalidId = !id || id === 'undefined'
  const isOwn = isAuthenticated && !isInvalidId && String(user?.id) === String(id)

  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(!isInvalidId)
  const [failedAvatarSrc, setFailedAvatarSrc] = useState(null)

  const [editing, setEditing] = useState(
    Boolean(location.state?.openEdit || location.state?.requireProfileName)
  )
  const [requireProfileName, setRequireProfileName] = useState(
    Boolean(location.state?.requireProfileName)
  )
  const [profileName, setProfileName] = useState('')
  const [bio, setBio] = useState('')
  const [profileImg, setProfileImg] = useState('')
  const [recoveryEmail, setRecoveryEmail] = useState(user?.email || '')
  const [nameError, setNameError] = useState('')
  const [emailError, setEmailError] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)

  const [activePanel, setActivePanel] = useState('shelf')
  const [activeTab, setActiveTab] = useState('reading')
  const [currentPage, setCurrentPage] = useState(1)

  useSEO({
    title: profile?.name ? `${profile.name} — Perfil lector` : 'Perfil de lector',
    description: profile?.bio
      ? profile.bio
      : 'Perfil de lector, reseñas, calificaciones y estanterías en BookReview.',
    noindex: true,
  })

  const fetchProfile = useCallback(async () => {
    if (isInvalidId) {
      setLoading(false)
      setProfile(null)
      return
    }
    setLoading(true)
    try {
      const { data } = await getProfile(id)
      setProfile(data)
      const isTempName = /^lector_[a-f0-9]{8}$/i.test(data?.name || '')
      setProfileName(requireProfileName || isTempName ? '' : data?.name || '')
      setBio(data?.bio || '')
      setProfileImg(data?.profile_img || '')
      if (isOwn && isTempName && !requireProfileName) {
        setRequireProfileName(true)
        setEditing(true)
      }

      // Seleccionar pestaña inicial con contenido real si "Leyendo" está vacía
      const hasReading = Array.isArray(data?.reading) && data.reading.length > 0
      const hasCompleted = Array.isArray(data?.completed) && data.completed.length > 0
      const hasFavorites = Array.isArray(data?.favorites) && data.favorites.length > 0
      const hasWant = Array.isArray(data?.want_to_read) && data.want_to_read.length > 0
      if (!hasReading) {
        if (hasCompleted) setActiveTab('completed')
        else if (hasFavorites) setActiveTab('favorites')
        else if (hasWant) setActiveTab('want_to_read')
      } else {
        setActiveTab('reading')
      }
      setActivePanel('shelf')
      setCurrentPage(1)
    } catch {
      setProfile(null)
    } finally {
      setLoading(false)
    }
  }, [id, isInvalidId, isOwn, requireProfileName])

  useEffect(() => {
    fetchProfile()
  }, [fetchProfile])

  const reading = useMemo(
    () => (Array.isArray(profile?.reading) ? profile.reading : []),
    [profile]
  )
  const completed = useMemo(
    () => (Array.isArray(profile?.completed) ? profile.completed : []),
    [profile]
  )
  const wantToRead = useMemo(
    () => (Array.isArray(profile?.want_to_read) ? profile.want_to_read : []),
    [profile]
  )
  const favorites = useMemo(
    () => (Array.isArray(profile?.favorites) ? profile.favorites : []),
    [profile]
  )
  const recentReviews = useMemo(
    () => (Array.isArray(profile?.recent_reviews) ? profile.recent_reviews : []),
    [profile]
  )

  const stats = useMemo(() => {
    const raw = profile?.stats || {}
    const completedPagesFallback = completed.reduce(
      (acc, b) => acc + Math.max(0, Number(b?.pages) || 0),
      0
    )
    const readingPagesFallback = reading.reduce(
      (acc, b) => acc + Math.max(0, Number(b?.pages_read) || 0),
      0
    )
    return {
      readingCount: raw.reading_count ?? reading.length,
      completedCount: raw.completed_count ?? completed.length,
      wantToReadCount: raw.want_to_read_count ?? wantToRead.length,
      favoritesCount: raw.favorites_count ?? favorites.length,
      ratingsCount: Number(raw.ratings_count) || 0,
      averageRating: Number(raw.average_rating) || 0,
      totalPagesRead:
        raw.total_pages_read !== undefined
          ? Number(raw.total_pages_read) || 0
          : completedPagesFallback + readingPagesFallback,
      bestStreak: Number(raw.best_streak) || 0,
    }
  }, [profile, reading, completed, wantToRead, favorites])

  // Géneros más leídos (deduplicados por libro y traducidos al español)
  const topGenres = useMemo(() => {
    const seenBooks = new Map()
    for (const book of [...reading, ...completed, ...favorites, ...wantToRead]) {
      const bookId = String(book?.id || book?.book_id || '')
      if (bookId && !seenBooks.has(bookId)) {
        seenBooks.set(bookId, book)
      }
    }

    const counts = new Map()
    for (const book of seenBooks.values()) {
      const rawGenres = Array.isArray(book.genre)
        ? book.genre.flatMap((g) => String(g || '').split(','))
        : String(book.genre || '').split(',')

      const uniqueForBook = new Set()
      for (const g of rawGenres) {
        const label = getGenreLabel(g)
        if (label) uniqueForBook.add(label)
      }
      for (const label of uniqueForBook) {
        counts.set(label, (counts.get(label) || 0) + 1)
      }
    }

    const sorted = Array.from(counts.entries())
      .sort((a, b) => (b[1] !== a[1] ? b[1] - a[1] : a[0].localeCompare(b[0], 'es')))
      .slice(0, 5)

    const max = sorted[0]?.[1] || 1
    return sorted.map(([name, count]) => ({
      name,
      count,
      percentage: Math.round((count / max) * 100),
    }))
  }, [reading, completed, favorites, wantToRead])

  // Autores más frecuentes en la biblioteca del lector
  const topAuthors = useMemo(() => {
    const seenBooks = new Map()
    for (const book of [...completed, ...favorites, ...reading]) {
      const bookId = String(book?.id || book?.book_id || '')
      if (bookId && !seenBooks.has(bookId)) {
        seenBooks.set(bookId, book)
      }
    }

    const counts = new Map()
    for (const book of seenBooks.values()) {
      const rawAuthors = Array.isArray(book.author)
        ? book.author.flatMap((a) => String(a || '').split(','))
        : String(book.author || '').split(',')

      for (const a of rawAuthors) {
        const name = a.trim()
        if (name && name.toLowerCase() !== 'autor desconocido') {
          counts.set(name, (counts.get(name) || 0) + 1)
        }
      }
    }

    return Array.from(counts.entries())
      .sort((a, b) => (b[1] !== a[1] ? b[1] - a[1] : a[0].localeCompare(b[0], 'es')))
      .slice(0, 3)
      .map(([name, count]) => ({ name, count }))
  }, [completed, favorites, reading])

  const handleSave = async () => {
    setNameError('')
    setEmailError('')

    const trimmedName = profileName.trim()
    const needsNameUpdate = requireProfileName || trimmedName !== (profile?.name || '')
    if (needsNameUpdate && (trimmedName.length < 3 || trimmedName.length > 50)) {
      setNameError('Ingresá un nombre de perfil de entre 3 y 50 caracteres.')
      return
    }

    setSavingProfile(true)
    try {
      if (!requireProfileName) {
        const trimmedEmail = recoveryEmail.trim().toLowerCase()
        const currentEmail = (user?.email || '').trim().toLowerCase()
        if (trimmedEmail && trimmedEmail !== currentEmail) {
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
            setEmailError('Ingresá un correo electrónico válido.')
            setSavingProfile(false)
            return
          }
          const { data: emailRes } = await updateEmail({ email: trimmedEmail })
          if (updateUser) updateUser({ email: emailRes.email })
        }
      }

      const updates = {}
      if (needsNameUpdate) updates.name = trimmedName
      if (bio !== (profile?.bio || '')) updates.bio = bio
      if (profileImg !== (profile?.profile_img || '')) updates.profile_img = profileImg

      if (Object.keys(updates).length > 0) {
        const { data: updatedProfile } = await updateProfile(updates)
        if (updateUser) {
          const authPatch = {}
          if (updatedProfile?.name) authPatch.name = updatedProfile.name
          if (updatedProfile?.profile_img) authPatch.profile_img = updatedProfile.profile_img
          if (Object.keys(authPatch).length > 0) updateUser(authPatch)
        }
        await fetchProfile()
      }

      if (requireProfileName) {
        setRequireProfileName(false)
        navigate(location.pathname, { replace: true, state: {} })
      }
      setEditing(false)
    } catch (err) {
      if (err.response?.data?.field === 'name') {
        setNameError(err.response.data.message)
      } else if (err.response?.data?.message) {
        setEmailError(err.response.data.message)
      }
    } finally {
      setSavingProfile(false)
    }
  }

  const tabs = [
    { id: 'reading', label: 'Leyendo', icon: BookOpen, count: stats.readingCount },
    { id: 'completed', label: 'Completados', icon: CheckCircle2, count: stats.completedCount },
    { id: 'want_to_read', label: 'Por leer', icon: Bookmark, count: stats.wantToReadCount },
    { id: 'favorites', label: 'Favoritos', icon: Heart, count: stats.favoritesCount },
  ]

  const activeBooks =
    activeTab === 'reading'
      ? reading
      : activeTab === 'completed'
      ? completed
      : activeTab === 'want_to_read'
      ? wantToRead
      : favorites

  const itemsPerPage = 10
  const totalPages = Math.ceil(activeBooks.length / itemsPerPage)
  const paginatedBooks = activeBooks.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  )

  if (isInvalidId) {
    return (
      <main className="min-h-screen pt-28 pb-20 px-4 sm:px-6 flex items-center justify-center">
        <div className="max-w-md w-full bg-white dark:bg-[#18181b] border border-black/[0.07] dark:border-[#2e2e34] rounded-[20px] p-8 text-center">
          <div
            style={{ borderRadius: '9999px' }}
            className="mx-auto size-12 bg-[#f4f2eb] dark:bg-[#252529] flex items-center justify-center text-[#5c726c] dark:text-[#edbd79] mb-4"
          >
            <UserX size={22} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" />
          </div>
          <h1 className="font-hero-display text-[28px] font-semibold text-[#152e29] dark:text-[#f3f2ee]">
            Enlace inválido
          </h1>
          <p className="mt-1.5 font-hero-sans text-[14px] text-[#5c726c] dark:text-[#a1a1aa]">
            El perfil que intentás abrir no está disponible.
          </p>
          <Link
            to="/"
            className="mt-6 h-10 ps-3.5 pe-4 rounded-[12px] bg-[#0e5146] hover:bg-[#146c5c] dark:bg-[#edbd79] dark:hover:bg-[#f3cc90] text-white dark:text-[#161618] font-hero-sans text-[13px] font-semibold inline-flex items-center gap-2 transition-[background-color,transform] duration-150 ease-out active:scale-[0.96]"
          >
            <ArrowLeft size={15} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
            <span>Volver al inicio</span>
          </Link>
        </div>
      </main>
    )
  }

  if (loading) {
    return (
      <main className="min-h-screen w-full max-w-[1200px] mx-auto pt-24 md:pt-28 pb-16 md:pb-24 px-4 sm:px-6 lg:px-10">
        <div className="space-y-6 animate-pulse">
          <div className="bg-white dark:bg-[#18181b] border border-black/[0.07] dark:border-[#2e2e34] rounded-[20px] p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
              <div
                className="size-24 bg-[#eae6da] dark:bg-[#252529] shrink-0"
                style={{ borderRadius: '9999px' }}
              />
              <div className="flex-1 w-full space-y-3">
                <div className="h-9 w-52 rounded bg-[#eae6da] dark:bg-[#252529] mx-auto sm:mx-0" />
                <div className="h-4 w-40 rounded bg-[#eae6da] dark:bg-[#252529] mx-auto sm:mx-0" />
                <div className="h-12 w-full max-w-xl rounded bg-[#eae6da] dark:bg-[#252529]" />
                <div className="pt-4 mt-4 border-t border-black/[0.06] dark:border-[#2e2e34] flex flex-wrap justify-center sm:justify-start gap-8">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="space-y-1.5">
                      <div className="h-6 w-14 rounded bg-[#eae6da] dark:bg-[#252529]" />
                      <div className="h-3 w-20 rounded bg-[#eae6da] dark:bg-[#252529]" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-72 bg-white dark:bg-[#18181b] border border-black/[0.07] dark:border-[#2e2e34] rounded-[20px]" />
            <div className="h-72 bg-white dark:bg-[#18181b] border border-black/[0.07] dark:border-[#2e2e34] rounded-[20px]" />
          </div>
        </div>
      </main>
    )
  }

  if (!profile) {
    return (
      <main className="min-h-screen pt-28 pb-20 px-4 sm:px-6 flex items-center justify-center">
        <div className="max-w-md w-full bg-white dark:bg-[#18181b] border border-black/[0.07] dark:border-[#2e2e34] rounded-[20px] p-8 text-center">
          <div
            style={{ borderRadius: '9999px' }}
            className="mx-auto size-12 bg-[#f4f2eb] dark:bg-[#252529] flex items-center justify-center text-[#5c726c] dark:text-[#edbd79] mb-4"
          >
            <UserX size={22} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" />
          </div>
          <h1 className="font-hero-display text-[28px] font-semibold text-[#152e29] dark:text-[#f3f2ee]">
            Usuario no encontrado
          </h1>
          <p className="mt-1.5 font-hero-sans text-[14px] text-[#5c726c] dark:text-[#a1a1aa]">
            Este perfil no existe o ya no se encuentra disponible.
          </p>
          <Link
            to="/"
            className="mt-6 h-10 ps-3.5 pe-4 rounded-[12px] bg-[#0e5146] hover:bg-[#146c5c] dark:bg-[#edbd79] dark:hover:bg-[#f3cc90] text-white dark:text-[#161618] font-hero-sans text-[13px] font-semibold inline-flex items-center gap-2 transition-[background-color,transform] duration-150 ease-out active:scale-[0.96]"
          >
            <ArrowLeft size={15} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
            <span>Volver al inicio</span>
          </Link>
        </div>
      </main>
    )
  }

  const showAvatar = Boolean(profile.profile_img) && failedAvatarSrc !== profile.profile_img
  const memberSinceText = formatMemberSince(profile.created_at)
  const isAdminUser = profile.role === 'admin'

  return (
    <main className="min-h-screen w-full max-w-[1200px] mx-auto pt-24 md:pt-28 pb-16 md:pb-24 px-4 sm:px-6 lg:px-10">
      <div className="space-y-6">
        {/* ==================== 1. CABECERA EDITORIAL DEL LECTOR ==================== */}
        <header className="bg-white dark:bg-[#18181b] border border-transparent dark:border-[#2e2e34] rounded-[20px] shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_1px_2px_-1px_rgba(0,0,0,0.06),0_4px_12px_-2px_rgba(16,42,36,0.05)] dark:shadow-none p-5 sm:p-8">
          <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 sm:gap-6 min-w-0 flex-1 w-full text-center sm:text-left">
              {/* Avatar con contorno puro negro/blanco */}
              <div
                style={{ borderRadius: '9999px' }}
                className="size-20 sm:size-24 shrink-0 overflow-hidden bg-[#0e5146] dark:bg-[#0e5146] text-[#edbd79] font-hero-display text-3xl sm:text-4xl font-semibold flex items-center justify-center outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
              >
                {showAvatar ? (
                  <img
                    src={profile.profile_img}
                    alt={`Avatar de ${profile.name}`}
                    onError={() => setFailedAvatarSrc(profile.profile_img)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{profile.name?.charAt(0)?.toUpperCase() || 'L'}</span>
                )}
              </div>

              {/* Identidad, biografía y métricas editoriales */}
              <div className="min-w-0 flex-1 w-full">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                  <h1 className="font-hero-display text-[30px] sm:text-[40px] font-semibold tracking-[-0.025em] text-[#152e29] dark:text-[#f3f2ee] leading-[1.06] break-words">
                    {profile.name}
                  </h1>
                  {isAdminUser && (
                    <span
                      style={{ borderRadius: '9999px' }}
                      className="inline-flex items-center gap-1 ps-2.5 pe-3 py-0.5 bg-[#f4f2eb] dark:bg-[#252529] border border-transparent dark:border-[#2e2e34] shadow-[0_0_0_1px_rgba(0,0,0,0.06)] dark:shadow-none font-hero-sans text-[12px] font-semibold text-[#0e5146] dark:text-[#edbd79]"
                    >
                      <ShieldCheck size={13} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
                      <span>Administrador</span>
                    </span>
                  )}
                </div>

                <p className="mt-1.5 font-hero-sans text-[13.5px] text-[#5c726c] dark:text-[#a1a1aa]">
                  {memberSinceText ? `Lector desde ${memberSinceText}` : 'Miembro de BookReview'}
                </p>

                {profile.bio ? (
                  <p className="mt-3.5 max-w-2xl font-hero-sans text-[14.5px] sm:text-[15px] text-[#2d453f] dark:text-[#d4d4d8] leading-relaxed">
                    {profile.bio}
                  </p>
                ) : isOwn ? (
                  <p className="mt-3 font-hero-sans text-[13.5px] text-[#738781] dark:text-[#71717a]">
                    Todavía no escribiste una biografía. Podés agregar tus géneros o autores favoritos desde Editar perfil.
                  </p>
                ) : null}

                {/* Métricas editoriales tipográficas: 2x2 simétrico en móvil, fila abierta con divisores finos en sm+ */}
                <dl
                  aria-label="Resumen de lectura"
                  className="mt-6 pt-5 border-t border-black/[0.06] dark:border-white/[0.07] grid grid-cols-2 gap-x-4 gap-y-5 sm:flex sm:flex-wrap sm:items-center sm:justify-start sm:gap-x-8 md:gap-x-9 sm:gap-y-4"
                >
                  <div className="flex flex-col items-center sm:items-start">
                    <dd className="font-hero-sans text-[22px] sm:text-[24px] font-bold text-[#152e29] dark:text-[#f3f2ee] tabular-nums leading-none tracking-[-0.025em]">
                      {formatNumber(stats.completedCount)}
                    </dd>
                    <dt className="mt-1.5 font-hero-sans text-[12px] font-medium text-[#5c726c] dark:text-[#a1a1aa] leading-none">
                      {stats.completedCount === 1 ? 'Completado' : 'Completados'}
                    </dt>
                  </div>

                  <span
                    aria-hidden="true"
                    className="hidden sm:block h-7 w-px bg-black/[0.08] dark:bg-white/[0.1] shrink-0"
                  />

                  <div className="flex flex-col items-center sm:items-start">
                    <dd className="font-hero-sans text-[22px] sm:text-[24px] font-bold text-[#152e29] dark:text-[#f3f2ee] tabular-nums leading-none tracking-[-0.025em]">
                      {formatNumber(stats.totalPagesRead)}
                    </dd>
                    <dt className="mt-1.5 font-hero-sans text-[12px] font-medium text-[#5c726c] dark:text-[#a1a1aa] leading-none">
                      Páginas leídas
                    </dt>
                  </div>

                  <span
                    aria-hidden="true"
                    className="hidden sm:block h-7 w-px bg-black/[0.08] dark:bg-white/[0.1] shrink-0"
                  />

                  <div className="flex flex-col items-center sm:items-start">
                    <dd className="inline-flex items-center gap-1.5 font-hero-sans text-[22px] sm:text-[24px] font-bold text-[#152e29] dark:text-[#f3f2ee] tabular-nums leading-none tracking-[-0.025em]">
                      <Star
                        size={16}
                        strokeWidth={1.9}
                        absoluteStrokeWidth
                        className="text-[#c9833b] dark:text-[#edbd79] fill-current shrink-0"
                        aria-hidden="true"
                      />
                      <span>{stats.ratingsCount > 0 ? stats.averageRating.toFixed(1) : '—'}</span>
                    </dd>
                    <dt className="mt-1.5 font-hero-sans text-[12px] font-medium text-[#5c726c] dark:text-[#a1a1aa] leading-none">
                      Nota media
                    </dt>
                  </div>

                  <span
                    aria-hidden="true"
                    className="hidden sm:block h-7 w-px bg-black/[0.08] dark:bg-white/[0.1] shrink-0"
                  />

                  <div className="flex flex-col items-center sm:items-start">
                    <dd className="inline-flex items-center gap-1.5 leading-none">
                      <StreakFlameIcon isActive={stats.bestStreak > 0} size={19} />
                      <span
                        className={`font-hero-sans text-[22px] sm:text-[24px] font-bold tabular-nums leading-none tracking-[-0.025em] ${
                          stats.bestStreak > 0
                            ? 'text-[#ea580c] dark:text-[#fb923c]'
                            : 'text-[#152e29] dark:text-[#f3f2ee]'
                        }`}
                      >
                        {stats.bestStreak}
                      </span>
                      <span className="font-hero-sans text-[13px] font-medium text-[#5c726c] dark:text-[#a1a1aa] leading-none">
                        {stats.bestStreak === 1 ? 'día' : 'días'}
                      </span>
                    </dd>
                    <dt className="mt-1.5 font-hero-sans text-[12px] font-medium text-[#5c726c] dark:text-[#a1a1aa] leading-none">
                      Mejor racha
                    </dt>
                  </div>
                </dl>
              </div>
            </div>

            {/* Acciones del propietario: simétricas en móvil, compactas en escritorio */}
            {isOwn && (
              <div className="w-full sm:w-auto grid grid-cols-2 sm:flex sm:flex-wrap items-center justify-center md:justify-end gap-2.5 shrink-0">
                <Link
                  to="/library"
                  className="h-10 ps-3.5 pe-4 rounded-[12px] bg-white hover:bg-[#f4f2eb] dark:bg-[#1e1e22] dark:hover:bg-[#252529] border border-black/[0.08] dark:border-[#2e2e34] text-[#152e29] dark:text-[#f3f2ee] font-hero-sans text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition-[background-color,transform] duration-150 ease-out active:scale-[0.96] [-webkit-tap-highlight-color:transparent]"
                >
                  <Library size={15} strokeWidth={1.85} absoluteStrokeWidth aria-hidden="true" />
                  <span>Mi biblioteca</span>
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setProfileName(profile?.name || '')
                    setBio(profile?.bio || '')
                    setProfileImg(profile?.profile_img || '')
                    setRecoveryEmail(user?.email || '')
                    setNameError('')
                    setEmailError('')
                    setEditing(true)
                  }}
                  className="h-10 ps-3.5 pe-4 rounded-[12px] bg-[#0e5146] hover:bg-[#146c5c] dark:bg-[#edbd79] dark:hover:bg-[#f3cc90] text-white dark:text-[#161618] font-hero-sans text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition-[background-color,transform] duration-150 ease-out enabled:active:scale-[0.96] [-webkit-tap-highlight-color:transparent] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79]"
                >
                  <Pencil size={14} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
                  <span>Editar perfil</span>
                </button>
              </div>
            )}
          </div>
        </header>

        {/* ==================== 2. PANEL UNIFICADO CON SELECTOR DE ANCHO COMPLETO ==================== */}
        <div className="bg-white dark:bg-[#18181b] border border-transparent dark:border-[#2e2e34] rounded-[20px] shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_1px_2px_-1px_rgba(0,0,0,0.06),0_4px_12px_-2px_rgba(16,42,36,0.05)] dark:shadow-none overflow-hidden">
          {/* Opciones ocupando el 100% del ancho superior con borde inferior marcado */}
          <div
            role="tablist"
            aria-label="Secciones del perfil"
            className="grid grid-cols-2 w-full border-b border-black/[0.08] dark:border-[#2e2e34] divide-x divide-black/[0.06] dark:divide-[#2e2e34]"
          >
            {[
              { id: 'shelf', label: 'Estantería', icon: BookOpen },
              { id: 'insights', label: 'Reseñas y géneros', icon: MessageSquare },
            ].map((panel) => {
              const Icon = panel.icon
              const isSelected = activePanel === panel.id
              return (
                <button
                  key={panel.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActivePanel(panel.id)}
                  className={`relative h-11 sm:h-[52px] px-2.5 sm:px-4 inline-flex items-center justify-center font-hero-sans text-[12.5px] sm:text-[14px] whitespace-nowrap transition-[background-color,color] duration-150 ease-out [-webkit-tap-highlight-color:transparent] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79] ${
                    isSelected
                      ? 'bg-white dark:bg-[#18181b] font-semibold text-[#0e5146] dark:text-[#f3f2ee]'
                      : 'bg-[#f6f4ee]/75 hover:bg-[#efece3] dark:bg-[#141417] dark:hover:bg-[#1c1c21] font-medium text-[#5c726c] hover:text-[#152e29] dark:text-[#a1a1aa] dark:hover:text-[#f3f2ee]'
                  }`}
                >
                  <span className="relative h-full inline-flex items-center gap-1.5 sm:gap-2">
                    <Icon
                      strokeWidth={isSelected ? 2 : 1.75}
                      absoluteStrokeWidth
                      className={`size-3.5 sm:size-4 shrink-0 ${
                        isSelected ? 'text-[#0e5146] dark:text-[#edbd79]' : ''
                      }`}
                      aria-hidden="true"
                    />
                    <span>{panel.label}</span>

                    {isSelected && (
                      <Motion.span
                        layoutId="profile-panel-underline"
                        transition={{ type: 'spring', duration: 0.28, bounce: 0 }}
                        aria-hidden="true"
                        className="absolute left-0 right-0 bottom-0 h-[2.5px] bg-[#0e5146] dark:bg-[#edbd79]"
                      />
                    )}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Contenido del panel activo */}
          <div className="p-5 sm:p-7">
            <AnimatePresence mode="wait" initial={false}>
              {activePanel === 'shelf' ? (
                <Motion.section
                  key="panel-shelf"
                  role="tabpanel"
                  aria-labelledby="reader-shelf-heading"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6, transition: { duration: 0.12, ease: 'easeOut' } }}
                  transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                >
                  <h2 id="reader-shelf-heading" className="sr-only">
                    Estantería
                  </h2>

                  {/* Underline tabs + enlace directo a biblioteca */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:border-b sm:border-black/[0.08] sm:dark:border-[#2e2e34]">
                    <div
                      role="tablist"
                      aria-label="Colecciones del lector"
                      className="-ml-1 pl-1 -mr-5 pr-6 sm:mx-0 sm:px-0 flex items-center gap-1 sm:gap-2 overflow-x-auto border-b border-black/[0.08] dark:border-[#2e2e34] sm:border-b-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    >
                      {tabs.map((tab) => {
                        const Icon = tab.icon
                        const isSelected = activeTab === tab.id
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={isSelected}
                            onClick={() => {
                              setActiveTab(tab.id)
                              setCurrentPage(1)
                            }}
                            className={`relative shrink-0 inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 pb-2.5 sm:pb-3 pt-1 font-hero-sans text-[12.5px] sm:text-[13.5px] whitespace-nowrap transition-colors duration-150 cursor-pointer [-webkit-tap-highlight-color:transparent] ${
                              isSelected
                                ? 'font-semibold text-[#0e5146] dark:text-[#f3f2ee]'
                                : 'font-medium text-[#5c726c] hover:text-[#152e29] dark:text-[#a1a1aa] dark:hover:text-[#f3f2ee]'
                            }`}
                          >
                            <Icon
                              strokeWidth={isSelected ? 2 : 1.7}
                              absoluteStrokeWidth
                              className={`size-3.5 sm:size-[15px] shrink-0 ${
                                isSelected ? 'text-[#0e5146] dark:text-[#edbd79]' : ''
                              }`}
                              aria-hidden="true"
                            />
                            <span>{tab.label}</span>
                            <span
                              className={`text-[11px] sm:text-[12px] tabular-nums ${
                                isSelected
                                  ? 'text-[#0e5146] dark:text-[#edbd79] font-semibold'
                                  : 'text-[#738781] dark:text-[#71717a]'
                              }`}
                            >
                              {tab.count}
                            </span>
                            {isSelected && (
                              <span
                                aria-hidden="true"
                                className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#0e5146] dark:bg-[#edbd79]"
                              />
                            )}
                          </button>
                        )
                      })}
                    </div>

                    {isOwn && (
                      <Link
                        to="/library"
                        className="pb-1 sm:pb-3 inline-flex items-center gap-1 font-hero-sans text-[12.5px] sm:text-[13px] font-semibold text-[#0e5146] hover:text-[#146c5c] dark:text-[#edbd79] dark:hover:text-[#f3cc90] transition-colors shrink-0 self-start sm:self-auto"
                      >
                        <span>Administrar en Mi biblioteca</span>
                        <ArrowRight size={14} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
                      </Link>
                    )}
                  </div>

                  {/* Grilla de libros de la pestaña activa */}
                  <div className="mt-6">
                    {activeBooks.length > 0 ? (
                      <>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-4 sm:gap-x-5 gap-y-7">
                          {paginatedBooks.map((book) => {
                            const bookId = book.id || book.book_id
                            const authorText = formatAuthor(book.author)
                            const totalBookPages = Math.max(0, Number(book.pages) || 0)
                            const pagesRead = Math.max(0, Number(book.pages_read) || 0)
                            const pct =
                              totalBookPages > 0 && pagesRead > 0
                                ? Math.min(100, Math.round((pagesRead / totalBookPages) * 100))
                                : 0
                            const userRate = Number(book.user_rate) || 0

                            return (
                              <Link
                                key={bookId}
                                to={`/books/${bookId}`}
                                className="group block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e5146] dark:focus-visible:outline-[#edbd79] rounded-[10px]"
                              >
                                <div className="w-full aspect-[2/3] rounded-[7px] overflow-hidden bg-[#eae6da] dark:bg-[#252529] outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10 shadow-[0_6px_16px_-6px_rgba(16,42,36,0.2)] dark:shadow-[0_8px_18px_-6px_rgba(0,0,0,0.65)]">
                                  {book.img ? (
                                    <img
                                      src={book.img}
                                      alt={`Portada de ${book.title}`}
                                      loading="lazy"
                                      className="w-full h-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-[#0e5146]/40 dark:text-[#edbd79]/40">
                                      <BookOpen size={24} strokeWidth={1.6} absoluteStrokeWidth aria-hidden="true" />
                                    </div>
                                  )}
                                </div>

                                <div className="mt-2.5 min-w-0">
                                  <h3
                                    title={book.title}
                                    className="font-hero-sans text-[13.5px] font-semibold text-[#152e29] group-hover:text-[#0e5146] dark:text-[#f3f2ee] dark:group-hover:text-[#edbd79] leading-snug line-clamp-2 transition-colors"
                                  >
                                    {book.title}
                                  </h3>

                                  <div className="mt-1 flex items-center justify-between gap-2">
                                    <p
                                      title={authorText}
                                      className="font-hero-sans text-[12px] text-[#6c817b] dark:text-[#9ca3af] truncate"
                                    >
                                      {authorText}
                                    </p>
                                    {userRate > 0 && (
                                      <span className="inline-flex items-center gap-0.5 shrink-0 font-hero-sans text-[11.5px] font-semibold text-[#152e29] dark:text-[#edbd79] tabular-nums">
                                        <Star
                                          size={11}
                                          strokeWidth={1.9}
                                          absoluteStrokeWidth
                                          className="text-[#c9833b] dark:text-[#edbd79] fill-current"
                                          aria-hidden="true"
                                        />
                                        {userRate.toFixed(1)}
                                      </span>
                                    )}
                                  </div>

                                  {/* Avance real en libros que está leyendo */}
                                  {activeTab === 'reading' && pct > 0 && (
                                    <div className="mt-2 space-y-1">
                                      <div
                                        style={{ borderRadius: '9999px' }}
                                        className="h-1 w-full bg-[#efede6] dark:bg-[#252529] overflow-hidden"
                                      >
                                        <div
                                          style={{
                                            width: `${pct}%`,
                                            borderRadius: '9999px',
                                          }}
                                          className="h-full bg-[#0e5146] dark:bg-[#edbd79]"
                                        />
                                      </div>
                                      <p className="font-hero-sans text-[11px] text-[#5c726c] dark:text-[#a1a1aa] tabular-nums">
                                        {pct}% · {pagesRead}/{totalBookPages} págs.
                                      </p>
                                    </div>
                                  )}
                                </div>
                              </Link>
                            )
                          })}
                        </div>

                        {/* Paginación numerada limpia */}
                        {totalPages > 1 && (
                          <nav
                            aria-label="Paginación de estantería"
                            className="mt-8 pt-5 border-t border-black/[0.06] dark:border-[#2e2e34] flex items-center justify-center gap-1 sm:gap-1.5"
                          >
                            <button
                              type="button"
                              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                              disabled={currentPage === 1}
                              aria-label="Página anterior"
                              style={{ borderRadius: '9999px' }}
                              className="size-8 sm:size-9 inline-flex items-center justify-center border border-black/[0.08] dark:border-[#2e2e34] text-[#152e29] dark:text-[#f3f2ee] hover:bg-[#f4f2eb] dark:hover:bg-[#252529] disabled:opacity-35 disabled:cursor-not-allowed transition-[background-color,transform] duration-150 ease-out enabled:active:scale-[0.96] cursor-pointer"
                            >
                              <ChevronLeft size={16} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
                            </button>

                            {buildPageNumbers(currentPage, totalPages).map((entry) =>
                              typeof entry === 'string' ? (
                                <span
                                  key={entry}
                                  className="px-1 sm:px-1.5 font-hero-sans text-[13px] text-[#738781] dark:text-[#71717a]"
                                >
                                  …
                                </span>
                              ) : (
                                <button
                                  key={entry}
                                  type="button"
                                  onClick={() => setCurrentPage(entry)}
                                  aria-current={currentPage === entry ? 'page' : undefined}
                                  style={{ borderRadius: '9999px' }}
                                  className={`size-8 sm:size-9 font-hero-sans text-[13px] font-semibold tabular-nums transition-[background-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96] cursor-pointer ${
                                    currentPage === entry
                                      ? 'bg-[#0e5146] text-white dark:bg-[#edbd79] dark:text-[#161618]'
                                      : 'text-[#5c726c] hover:bg-[#f4f2eb] dark:text-[#a1a1aa] dark:hover:bg-[#252529]'
                                  }`}
                                >
                                  {entry}
                                </button>
                              )
                            )}

                            <button
                              type="button"
                              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                              disabled={currentPage === totalPages}
                              aria-label="Página siguiente"
                              style={{ borderRadius: '9999px' }}
                              className="size-8 sm:size-9 inline-flex items-center justify-center border border-black/[0.08] dark:border-[#2e2e34] text-[#152e29] dark:text-[#f3f2ee] hover:bg-[#f4f2eb] dark:hover:bg-[#252529] disabled:opacity-35 disabled:cursor-not-allowed transition-[background-color,transform] duration-150 ease-out enabled:active:scale-[0.96] cursor-pointer"
                            >
                              <ChevronRight size={16} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
                            </button>
                          </nav>
                        )}
                      </>
                    ) : (
                      <div className="py-12 text-center">
                        <p className="font-hero-sans text-[14.5px] font-medium text-[#152e29] dark:text-[#f3f2ee]">
                          {isOwn
                            ? activeTab === 'reading'
                              ? 'No estás leyendo ningún libro todavía'
                              : activeTab === 'completed'
                              ? 'Aún no completaste ningún libro'
                              : activeTab === 'want_to_read'
                              ? 'Tu lista "Por leer" está vacía'
                              : 'Todavía no marcaste libros como favoritos'
                            : activeTab === 'reading'
                            ? 'Este lector no tiene libros en curso'
                            : activeTab === 'completed'
                            ? 'Aún no registró libros completados'
                            : activeTab === 'want_to_read'
                            ? 'No tiene libros pendientes en "Por leer"'
                            : 'Todavía no destacó libros en favoritos'}
                        </p>
                        {isOwn && (
                          <Link
                            to="/catalog"
                            className="mt-3 inline-flex items-center gap-1.5 font-hero-sans text-[13px] font-semibold text-[#0e5146] hover:text-[#146c5c] dark:text-[#edbd79] dark:hover:text-[#f3cc90] transition-colors"
                          >
                            <span>Explorar catálogo</span>
                            <ArrowRight size={14} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                </Motion.section>
              ) : (
                <Motion.div
                  key="panel-insights"
                  role="tabpanel"
                  aria-label="Reseñas y géneros frecuentes"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6, transition: { duration: 0.12, ease: 'easeOut' } }}
                  transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                  className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] divide-y lg:divide-y-0 lg:divide-x divide-black/[0.07] dark:divide-[#2e2e34]"
                >
                  {/* Izquierda: Géneros frecuentes y autores */}
                  <section
                    aria-labelledby="reader-genres-heading"
                    className="flex flex-col pb-6 lg:pb-0 lg:pr-7"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <h2
                        id="reader-genres-heading"
                        className="font-hero-display text-[24px] font-semibold tracking-[-0.02em] text-[#152e29] dark:text-[#f3f2ee] leading-tight"
                      >
                        Géneros frecuentes
                      </h2>
                      {topGenres.length > 0 && (
                        <span className="font-hero-sans text-[12.5px] text-[#5c726c] dark:text-[#a1a1aa] tabular-nums">
                          Top {topGenres.length}
                        </span>
                      )}
                    </div>

                    {topGenres.length > 0 ? (
                      <div className="mt-4 space-y-3.5">
                        {topGenres.map((genre) => (
                          <div key={genre.name} className="space-y-1.5">
                            <div className="flex items-baseline justify-between gap-3">
                              <span className="font-hero-sans text-[13.5px] font-medium text-[#152e29] dark:text-[#f3f2ee] truncate">
                                {genre.name}
                              </span>
                              <span className="font-hero-sans text-[12px] text-[#5c726c] dark:text-[#a1a1aa] tabular-nums shrink-0">
                                {genre.count} {genre.count === 1 ? 'libro' : 'libros'}
                              </span>
                            </div>
                            <div
                              style={{ borderRadius: '9999px' }}
                              className="h-1.5 w-full bg-[#efede6] dark:bg-[#252529] overflow-hidden"
                            >
                              <div
                                style={{
                                  width: `${genre.percentage}%`,
                                  borderRadius: '9999px',
                                }}
                                className="h-full bg-[#0e5146] dark:bg-[#edbd79] transition-[width] duration-300 ease-out"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-3 font-hero-sans text-[13.5px] text-[#6c817b] dark:text-[#71717a]">
                        {isOwn
                          ? 'Guardá libros en tu biblioteca para descubrir tus géneros preferidos.'
                          : 'Todavía no hay suficientes libros para calcular géneros.'}
                      </p>
                    )}

                    {topAuthors.length > 0 && (
                      <div className="mt-auto pt-5">
                        <div className="pt-4 border-t border-black/[0.06] dark:border-white/[0.07]">
                          <p className="font-hero-sans text-[13px] text-[#5c726c] dark:text-[#a1a1aa] leading-relaxed">
                            <span className="font-semibold text-[#152e29] dark:text-[#f3f2ee]">
                              Autores frecuentes:{' '}
                            </span>
                            {topAuthors.map((a, idx) => (
                              <span key={a.name}>
                                {a.name}
                                {a.count > 1 ? ` (${a.count})` : ''}
                                {idx < topAuthors.length - 1 ? ' · ' : ''}
                              </span>
                            ))}
                          </p>
                        </div>
                      </div>
                    )}
                  </section>

                  {/* Derecha: Reseñas recientes del lector */}
                  <section
                    aria-labelledby="reader-reviews-heading"
                    className="flex flex-col pt-6 lg:pt-0 lg:pl-7"
                  >
                    <h2
                      id="reader-reviews-heading"
                      className="font-hero-display text-[24px] font-semibold tracking-[-0.02em] text-[#152e29] dark:text-[#f3f2ee] leading-tight"
                    >
                      Reseñas recientes
                    </h2>

                    {recentReviews.length > 0 ? (
                      <div className="mt-4 divide-y divide-black/[0.06] dark:divide-[#2e2e34] flex-1">
                        {recentReviews.slice(0, 3).map((review) => (
                          <article key={review.id} className="py-4 first:pt-1 last:pb-0">
                            <div className="flex items-start gap-3.5">
                              <Link
                                to={`/books/${review.book_id}`}
                                aria-label={`Ver ${review.book_title}`}
                                className="w-11 aspect-[2/3] rounded-[5px] overflow-hidden shrink-0 bg-[#eae6da] dark:bg-[#252529] outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
                              >
                                {review.book_img ? (
                                  <img
                                    src={review.book_img}
                                    alt={`Portada de ${review.book_title}`}
                                    loading="lazy"
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-[#0e5146]/40 dark:text-[#edbd79]/40">
                                    <BookOpen size={15} strokeWidth={1.7} absoluteStrokeWidth aria-hidden="true" />
                                  </div>
                                )}
                              </Link>

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                                  <Link
                                    to={`/books/${review.book_id}`}
                                    className="font-hero-sans text-[14.5px] font-semibold text-[#152e29] hover:text-[#0e5146] dark:text-[#f3f2ee] dark:hover:text-[#edbd79] transition-colors truncate max-w-full"
                                  >
                                    {review.book_title}
                                  </Link>

                                  <div className="flex items-center gap-2.5 shrink-0">
                                    {Number(review.user_rate) > 0 && (
                                      <span className="inline-flex items-center gap-1 font-hero-sans text-[12px] font-semibold text-[#152e29] dark:text-[#edbd79] tabular-nums">
                                        <Star
                                          size={12}
                                          strokeWidth={1.9}
                                          absoluteStrokeWidth
                                          className="text-[#c9833b] dark:text-[#edbd79] fill-current"
                                          aria-hidden="true"
                                        />
                                        {Number(review.user_rate).toFixed(1)}
                                      </span>
                                    )}
                                    <time className="font-hero-sans text-[12px] text-[#738781] dark:text-[#71717a] tabular-nums">
                                      {formatShortDate(review.create_at)}
                                    </time>
                                  </div>
                                </div>

                                <p className="mt-1.5 font-hero-sans text-[13.5px] text-[#3f554f] dark:text-[#d4d4d8] leading-relaxed line-clamp-2">
                                  “{review.content}”
                                </p>

                                <div className="mt-2 flex items-center gap-3 font-hero-sans text-[12px] text-[#6c817b] dark:text-[#a1a1aa]">
                                  <span className="inline-flex items-center gap-1 tabular-nums shrink-0">
                                    <Heart size={12} strokeWidth={1.85} absoluteStrokeWidth aria-hidden="true" />
                                    <span>{Number(review.likes_count) || 0} me gusta</span>
                                  </span>
                                  {review.book_author && (
                                    <span className="truncate text-[#738781] dark:text-[#71717a]">
                                      · {review.book_author}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </article>
                        ))}
                      </div>
                    ) : (
                      <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
                        <div
                          style={{ borderRadius: '9999px' }}
                          className="size-11 bg-[#f4f2eb] dark:bg-[#252529] flex items-center justify-center text-[#5c726c] dark:text-[#a1a1aa] mb-3"
                        >
                          <MessageSquare size={19} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" />
                        </div>
                        <p className="font-hero-sans text-[14px] font-medium text-[#152e29] dark:text-[#f3f2ee]">
                          {isOwn ? 'Todavía no publicaste reseñas' : 'Sin reseñas publicadas'}
                        </p>
                        <p className="mt-1 max-w-xs font-hero-sans text-[13px] text-[#6c817b] dark:text-[#71717a]">
                          {isOwn
                            ? 'Elegí un libro del catálogo para compartir tu primera opinión con la comunidad.'
                            : 'Cuando este lector escriba reseñas en los libros, aparecerán acá.'}
                        </p>
                        {isOwn && (
                          <Link
                            to="/catalog"
                            className="mt-4 inline-flex items-center gap-1.5 font-hero-sans text-[13px] font-semibold text-[#0e5146] hover:text-[#146c5c] dark:text-[#edbd79] dark:hover:text-[#f3cc90] transition-colors"
                          >
                            <span>Explorar catálogo</span>
                            <ArrowRight size={14} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
                          </Link>
                        )}
                      </div>
                    )}
                  </section>
                </Motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Modal pulido de edición / onboarding */}
      <AnimatePresence>
        {editing && (
          <EditProfileModal
            requireProfileName={requireProfileName}
            profileName={profileName}
            setProfileName={setProfileName}
            nameError={nameError}
            setNameError={setNameError}
            profileImg={profileImg}
            setProfileImg={setProfileImg}
            bio={bio}
            setBio={setBio}
            recoveryEmail={recoveryEmail}
            setRecoveryEmail={setRecoveryEmail}
            emailError={emailError}
            setEmailError={setEmailError}
            savingProfile={savingProfile}
            onClose={() => setEditing(false)}
            onSave={handleSave}
          />
        )}
      </AnimatePresence>
    </main>
  )
}
