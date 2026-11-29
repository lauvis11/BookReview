import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronLeft, ChevronRight, Star } from 'lucide-react'
import { useAIChatContext } from '../../context/AIChatContext'
import ScrollReveal from '../ui/ScrollReveal'
import { REVEAL_EASE_EXPO, REVEAL_EASE_OUT, getRevealStyle } from '../../utils/revealMotion'
import {
  CoverHabitosAtomicos,
  CoverIkigai,
  CoverNombreDelViento,
  CoverPsicologiaDinero,
  CoverSapiens,
} from '../../utils/editorialCovers'

/**
 * Selección curada manualmente de los 5 Best Sellers.
 * Usa las portadas SVG editoriales del Hero; más adelante cada ítem acepta `imageUrl` y `bookId` real.
 */
const BEST_SELLERS = [
  {
    rank: '01',
    title: 'Hábitos Atómicos',
    author: 'James Clear',
    genre: 'Autoayuda',
    rate: 4.9,
    reviewsLabel: '1.840',
    synopsis:
      'Un método práctico y comprobado para construir buenos hábitos y transformar resultados extraordinarios a partir de cambios mínimos cada día.',
    query: 'Hábitos Atómicos',
    imageUrl: null,
    CoverSvg: CoverHabitosAtomicos,
  },
  {
    rank: '02',
    title: 'Ikigai',
    author: 'Héctor García y Francesc Miralles',
    genre: 'Bienestar',
    rate: 4.8,
    reviewsLabel: '1.120',
    synopsis:
      'Los secretos de la isla japonesa de Okinawa para encontrar tu propósito vital, mantener la mente activa y vivir con serenidad.',
    query: 'Ikigai',
    imageUrl: null,
    CoverSvg: CoverIkigai,
  },
  {
    rank: '03',
    title: 'El Nombre del Viento',
    author: 'Patrick Rothfuss',
    genre: 'Fantasía',
    rate: 4.9,
    reviewsLabel: '2.490',
    synopsis:
      'La historia de Kvothe narrada por él mismo: música, magia, pérdida y leyenda en una de las fantasías modernas más aclamadas.',
    query: 'El Nombre del Viento',
    imageUrl: null,
    CoverSvg: CoverNombreDelViento,
  },
  {
    rank: '04',
    title: 'La Psicología del Dinero',
    author: 'Morgan Housel',
    genre: 'Finanzas',
    rate: 4.8,
    reviewsLabel: '1.360',
    synopsis:
      'Dieciocho lecciones atemporales sobre cómo nuestras emociones y hábitos definen el éxito financiero mucho más que las fórmulas.',
    query: 'Psicología del Dinero',
    imageUrl: null,
    CoverSvg: CoverPsicologiaDinero,
  },
  {
    rank: '05',
    title: 'Sapiens',
    author: 'Yuval Noah Harari',
    genre: 'Historia',
    rate: 4.7,
    reviewsLabel: '2.150',
    synopsis:
      'Un recorrido fascinante por la historia de la humanidad, desde los primeros cazadores-recolectores hasta las revoluciones científicas modernas.',
    query: 'Sapiens',
    imageUrl: null,
    CoverSvg: CoverSapiens,
  },
]

function BookCover({ book }) {
  const CoverSvg = book.CoverSvg
  return (
    <div className="relative aspect-[2/3] w-[126px] lg:w-[132px] shrink-0 overflow-hidden rounded-[3px] outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10 shadow-[0_14px_24px_-10px_rgba(24,51,47,0.22),0_4px_10px_-4px_rgba(24,51,47,0.10)] dark:shadow-[0_16px_28px_-8px_rgba(0,0,0,0.62),0_4px_12px_-4px_rgba(0,0,0,0.40)] transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:-translate-y-[3px]">
      {book.imageUrl ? (
        <img
          src={book.imageUrl}
          alt={`Portada de ${book.title}`}
          className="h-full w-full object-cover"
          loading="lazy"
          decoding="async"
        />
      ) : (
        <CoverSvg />
      )}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-[6px] bg-gradient-to-r from-black/18 via-white/16 to-transparent"
      />
    </div>
  )
}

function MobileBookCoverFrame({ book }) {
  const CoverSvg = book.CoverSvg
  return (
    <div className="relative aspect-[2/3] overflow-hidden rounded-[5px] ring-1 ring-black/[0.08] dark:ring-white/10 shadow-[0_14px_28px_-6px_rgba(24,51,47,0.24),0_4px_10px_-2px_rgba(24,51,47,0.12)] dark:shadow-[0_18px_32px_-6px_rgba(0,0,0,0.68),0_4px_12px_-2px_rgba(0,0,0,0.45)]">
      {book.imageUrl ? (
        <img
          src={book.imageUrl}
          alt={`Portada de ${book.title}`}
          className="h-full w-full object-cover"
          loading="lazy"
          decoding="async"
        />
      ) : (
        <CoverSvg />
      )}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-[7px] bg-gradient-to-r from-black/18 via-white/18 to-transparent"
      />
    </div>
  )
}

function StarRow({ rate }) {
  const filled = Math.round(rate)
  return (
    <div
      className="mt-2.5 flex items-center gap-0.5"
      aria-label={`Calificación ${rate.toFixed(1)} de 5`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={13}
          strokeWidth={1.75}
          absoluteStrokeWidth
          aria-hidden="true"
          className={
            n <= filled
              ? 'fill-current text-[#d4943a] dark:text-[#edbd79]'
              : 'fill-transparent text-[#18332f]/20 dark:text-[#f3f2ee]/20'
          }
        />
      ))}
      <span className="ml-1.5 font-hero-sans text-xs font-semibold text-[#18332f] dark:text-[#f3f2ee] tabular-nums">
        {rate.toFixed(1)}
      </span>
    </div>
  )
}

export default function BestSellersSection({ books = BEST_SELLERS }) {
  const { isSideOpen } = useAIChatContext()
  const trackRef = useRef(null)
  const slideAnimRef = useRef({ rafId: 0, targetLeft: null })
  const touchStartRef = useRef(null)
  const [scrollState, setScrollState] = useState({ canPrev: false, canNext: true })
  const [mobileIdx, setMobileIdx] = useState(0)

  const safeMobileIdx = books.length > 0 ? Math.min(mobileIdx, books.length - 1) : 0

  const handleMobileStep = useCallback(
    (delta) => {
      if (books.length <= 1) return
      setMobileIdx((prev) => {
        const clamped = Math.min(prev, books.length - 1)
        return Math.max(0, Math.min(books.length - 1, clamped + delta))
      })
    },
    [books.length]
  )

  const handleMobileTouchStart = (e) => {
    const touch = e.touches[0]
    if (!touch) return
    touchStartRef.current = { x: touch.clientX, y: touch.clientY }
  }

  const handleMobileTouchEnd = (e) => {
    const start = touchStartRef.current
    touchStartRef.current = null
    if (!start) return
    const touch = e.changedTouches[0]
    if (!touch) return
    const dx = touch.clientX - start.x
    const dy = touch.clientY - start.y
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      handleMobileStep(dx < 0 ? 1 : -1)
    }
  }

  const cancelSlideAnimation = useCallback(() => {
    const anim = slideAnimRef.current
    if (anim.rafId) {
      cancelAnimationFrame(anim.rafId)
      anim.rafId = 0
    }
    anim.targetLeft = null
    if (trackRef.current) {
      trackRef.current.style.scrollSnapType = ''
    }
  }, [])

  useEffect(() => cancelSlideAnimation, [cancelSlideAnimation])

  const updateScrollControls = useCallback(() => {
    const el = trackRef.current
    if (!el) return
    const nextCanPrev = el.scrollLeft > 4
    const nextCanNext = el.scrollLeft + el.clientWidth < el.scrollWidth - 4
    setScrollState((prev) =>
      prev.canPrev === nextCanPrev && prev.canNext === nextCanNext
        ? prev
        : { canPrev: nextCanPrev, canNext: nextCanNext }
    )
  }, [])

  useEffect(() => {
    const el = trackRef.current
    if (!el) return undefined

    const frameId = requestAnimationFrame(updateScrollControls)

    if (typeof ResizeObserver !== 'undefined') {
      const resizeObserver = new ResizeObserver(updateScrollControls)
      resizeObserver.observe(el)
      return () => {
        cancelAnimationFrame(frameId)
        resizeObserver.disconnect()
      }
    }

    window.addEventListener('resize', updateScrollControls)
    return () => {
      cancelAnimationFrame(frameId)
      window.removeEventListener('resize', updateScrollControls)
    }
  }, [updateScrollControls, isSideOpen, books.length])

  const scrollTrack = useCallback(
    (direction) => {
      const el = trackRef.current
      if (!el) return

      const items = el.querySelectorAll('[data-bestseller-item]')
      let step = Math.max(300, Math.round(el.clientWidth * 0.65))
      if (items.length >= 2) {
        const delta = items[1].offsetLeft - items[0].offsetLeft
        if (delta > 0) step = delta
      } else if (items.length === 1 && items[0].offsetWidth > 0) {
        step = items[0].offsetWidth
      }

      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth)
      const anim = slideAnimRef.current
      const baseLeft = anim.targetLeft !== null ? anim.targetLeft : el.scrollLeft
      const targetLeft = Math.min(maxScroll, Math.max(0, baseLeft + direction * step))

      if (anim.rafId) {
        cancelAnimationFrame(anim.rafId)
      }

      const startLeft = el.scrollLeft
      const distance = targetLeft - startLeft
      if (Math.abs(distance) < 1) {
        anim.targetLeft = null
        return
      }

      anim.targetLeft = targetLeft
      el.style.scrollSnapType = 'none'

      const duration = 460
      const startTime = performance.now()

      const tick = (now) => {
        const elapsed = now - startTime
        const progress = Math.min(1, elapsed / duration)
        // Curva ease-out fuerte consistente con cubic-bezier(0.23, 1, 0.32, 1)
        const eased = 1 - Math.pow(1 - progress, 3.5)

        el.scrollLeft = startLeft + distance * eased
        updateScrollControls()

        if (progress < 1) {
          anim.rafId = requestAnimationFrame(tick)
        } else {
          anim.rafId = 0
          anim.targetLeft = null
          el.style.scrollSnapType = ''
          updateScrollControls()
        }
      }

      anim.rafId = requestAnimationFrame(tick)
    },
    [updateScrollControls]
  )

  return (
    <ScrollReveal
      as="section"
      aria-labelledby="bestsellers-section-title"
      distance={0}
      duration={360}
      threshold={0.14}
      className="relative mb-16 md:mb-24"
    >
      {(isVisible) => (
        <>
          {/* Encabezado de sección alineado al borde izquierdo como el resto del Home */}
          <div
            style={getRevealStyle(isVisible, {
              delay: 0,
              duration: 480,
              distance: 12,
              ease: REVEAL_EASE_OUT,
            })}
            className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-3 mb-7 pb-4 border-b border-outline-variant/45"
          >
            <h2
              id="bestsellers-section-title"
              className="font-hero-display text-3xl sm:text-[34px] md:text-[38px] font-semibold tracking-[-0.015em] text-primary dark:text-[#f3f2ee] leading-tight"
            >
              Los{' '}
              <span className="italic font-medium text-secondary-dark">"Best Sellers"</span>
            </h2>
          </div>

          {/* Vista mobile (< md): diseño editorial original 1 por 1 sin ranking */}
          <div
            style={getRevealStyle(isVisible, {
              delay: 70,
              duration: 520,
              distance: 14,
              ease: REVEAL_EASE_EXPO,
            })}
            className="md:hidden relative"
          >
            {/* Flechas sutiles a los lados de la portada */}
            <button
              type="button"
              onClick={() => handleMobileStep(-1)}
              disabled={safeMobileIdx === 0}
              tabIndex={safeMobileIdx > 0 ? 0 : -1}
              aria-label="Libro anterior"
              style={{ borderRadius: '9999px' }}
              className={`absolute left-1 top-[96px] sm:top-[112px] z-20 inline-flex items-center justify-center size-9 bg-[#f8f7f2]/80 hover:bg-[#f8f7f2]/95 dark:bg-[#18181b]/80 dark:hover:bg-[#18181b]/95 backdrop-blur-md border border-[#18332f]/12 dark:border-white/14 dark:hover:border-[#edbd79]/40 text-[#18332f] dark:text-[#f3f2ee] dark:hover:text-[#edbd79] shadow-[0_6px_18px_-6px_rgba(24,51,47,0.22)] dark:shadow-[0_8px_22px_-6px_rgba(0,0,0,0.6)] transition-[background-color,opacity,transform] duration-200 enabled:active:scale-[0.95] [-webkit-tap-highlight-color:transparent] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:focus-visible:outline-secondary ${
                safeMobileIdx > 0 ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              <ChevronLeft size={17} strokeWidth={1.85} absoluteStrokeWidth aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => handleMobileStep(1)}
              disabled={safeMobileIdx >= books.length - 1}
              tabIndex={safeMobileIdx < books.length - 1 ? 0 : -1}
              aria-label="Siguiente libro"
              style={{ borderRadius: '9999px' }}
              className={`absolute right-1 top-[96px] sm:top-[112px] z-20 inline-flex items-center justify-center size-9 bg-[#f8f7f2]/80 hover:bg-[#f8f7f2]/95 dark:bg-[#18181b]/80 dark:hover:bg-[#18181b]/95 backdrop-blur-md border border-[#18332f]/12 dark:border-white/14 dark:hover:border-[#edbd79]/40 text-[#18332f] dark:text-[#f3f2ee] dark:hover:text-[#edbd79] shadow-[0_6px_18px_-6px_rgba(24,51,47,0.22)] dark:shadow-[0_8px_22px_-6px_rgba(0,0,0,0.6)] transition-[background-color,opacity,transform] duration-200 enabled:active:scale-[0.95] [-webkit-tap-highlight-color:transparent] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:focus-visible:outline-secondary ${
                safeMobileIdx < books.length - 1 ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              <ChevronRight size={17} strokeWidth={1.85} absoluteStrokeWidth aria-hidden="true" />
            </button>

            {/* Contenedor de slide horizontal 1 por 1 */}
            <div
              onTouchStart={handleMobileTouchStart}
              onTouchEnd={handleMobileTouchEnd}
              className="overflow-hidden"
            >
              <div
                className="flex"
                style={{
                  transform: `translate3d(-${safeMobileIdx * 100}%, 0, 0)`,
                  transition: 'transform 440ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                {books.map((book, idx) => {
                  const isCurrent = idx === safeMobileIdx
                  const bookHref = book.bookId
                    ? `/books/${book.bookId}`
                    : `/catalog?title=${encodeURIComponent(book.query)}`

                  return (
                    <div
                      key={book.rank ?? book.title}
                      aria-hidden={!isCurrent}
                      className="w-full shrink-0 px-3 py-3 sm:px-5 sm:py-4 flex flex-col items-center justify-between text-center"
                    >
                      <div className="w-full flex flex-col items-center">
                        <Link
                          to={bookHref}
                          tabIndex={isCurrent ? 0 : -1}
                          className="w-[136px] sm:w-[152px] shrink-0 block rounded-[5px] [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary dark:focus-visible:outline-secondary"
                        >
                          <MobileBookCoverFrame book={book} />
                        </Link>

                        <div className="mt-4 w-full flex flex-col items-center">
                          <h3 className="font-bestseller-display text-[24px] sm:text-[27px] font-semibold leading-[1.15] tracking-[-0.015em] text-primary dark:text-[#f3f2ee] line-clamp-2 max-w-[20ch]">
                            {book.title}
                          </h3>

                          <p className="mt-1.5 truncate max-w-[28ch] font-hero-sans text-[13px] sm:text-sm font-medium text-on-surface-variant">
                            {book.author}
                          </p>

                          <div className="flex justify-center">
                            <StarRow rate={book.rate} />
                          </div>
                        </div>
                      </div>

                      <div className="pt-4">
                        <Link
                          to={bookHref}
                          tabIndex={isCurrent ? 0 : -1}
                          className="group/btn inline-flex items-center gap-2 h-10 px-5 rounded-[10px] bg-primary hover:bg-[#166e5e] dark:hover:bg-[#f3cc90] text-white dark:text-[#161618] font-hero-sans text-xs font-semibold shadow-[0_6px_16px_-4px_rgba(14,81,70,0.28)] dark:shadow-[0_6px_18px_-4px_rgba(0,0,0,0.45)] transition-[background-color,transform] duration-150 active:scale-[0.97] [-webkit-tap-highlight-color:transparent]"
                        >
                          <span>Descubrir este libro</span>
                          <ArrowRight
                            size={14}
                            strokeWidth={2}
                            absoluteStrokeWidth
                            aria-hidden="true"
                            className="transition-transform duration-150 group-hover/btn:translate-x-0.5"
                          />
                        </Link>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Indicadores discretos por puntos (sin ranking numérico) */}
            {books.length > 1 && (
              <div
                className="mt-4 flex items-center justify-center gap-2"
                role="tablist"
                aria-label="Seleccionar libro destacado"
              >
                {books.map((book, idx) => {
                  const isActive = idx === safeMobileIdx
                  return (
                    <button
                      key={book.rank ?? book.title}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`Ver ${book.title}`}
                      onClick={() => setMobileIdx(idx)}
                      style={{ borderRadius: '9999px' }}
                      className={`h-1.5 transition-[width,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:focus-visible:outline-secondary ${
                        isActive
                          ? 'w-6 bg-primary dark:bg-[#edbd79]'
                          : 'w-1.5 bg-[#18332f]/20 hover:bg-[#18332f]/40 dark:bg-white/20 dark:hover:bg-white/40'
                      }`}
                    />
                  )
                })}
              </div>
            )}
          </div>

          {/* Vista desktop (md+): rediseño editorial con rectángulo desplazado */}
          <div className="hidden md:block relative md:py-14 lg:py-16">
            {/* Rectángulo cálido desplazado a la derecha: el 1.er libro desborda a la izquierda y la portada del 3.er libro sobresale ligeramente por el borde derecho */}
            <div
              aria-hidden="true"
              style={getRevealStyle(isVisible, {
                delay: 40,
                duration: 540,
                distance: 12,
                ease: REVEAL_EASE_EXPO,
              })}
              className={`pointer-events-none absolute inset-y-0 bg-[#eae4d7] dark:bg-[#1c1c20] dark:border dark:border-white/[0.07] md:rounded-[2px] ${
                isSideOpen
                  ? 'md:left-[64px] md:w-[490px] lg:left-[84px] lg:w-[560px]'
                  : 'md:left-[72px] md:w-[560px] lg:left-[92px] lg:w-[732px]'
              }`}
            />

            {/* Botón translúcido < (visible solo al avanzar para poder regresar) */}
            <button
              type="button"
              onClick={() => scrollTrack(-1)}
              disabled={!scrollState.canPrev}
              tabIndex={scrollState.canPrev ? 0 : -1}
              aria-label="Ver libros anteriores"
              style={{ borderRadius: '9999px' }}
              className={`absolute left-3 top-1/2 -translate-y-1/2 z-20 inline-flex items-center justify-center size-11 bg-[#f8f7f2]/75 hover:bg-[#f8f7f2]/92 dark:bg-[#18181b]/80 dark:hover:bg-[#18181b]/95 backdrop-blur-md border border-[#18332f]/12 dark:border-white/14 dark:hover:border-[#edbd79]/40 text-[#18332f] dark:text-[#f3f2ee] dark:hover:text-[#edbd79] shadow-[0_8px_24px_-6px_rgba(24,51,47,0.22)] dark:shadow-[0_10px_28px_-6px_rgba(0,0,0,0.65)] transition-[background-color,opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] enabled:active:scale-[0.96] [-webkit-tap-highlight-color:transparent] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:focus-visible:outline-secondary ${
                scrollState.canPrev ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              <ChevronLeft size={18} strokeWidth={1.85} absoluteStrokeWidth aria-hidden="true" />
            </button>

            {/* Botón translúcido > posicionado encima del 4.º libro cortado */}
            <button
              type="button"
              onClick={() => scrollTrack(1)}
              disabled={!scrollState.canNext}
              tabIndex={scrollState.canNext ? 0 : -1}
              aria-label="Ver siguientes libros"
              style={{ borderRadius: '9999px' }}
              className={`absolute right-3 top-1/2 -translate-y-1/2 z-20 inline-flex items-center justify-center size-11 bg-[#f8f7f2]/75 hover:bg-[#f8f7f2]/92 dark:bg-[#18181b]/80 dark:hover:bg-[#18181b]/95 backdrop-blur-md border border-[#18332f]/12 dark:border-white/14 dark:hover:border-[#edbd79]/40 text-[#18332f] dark:text-[#f3f2ee] dark:hover:text-[#edbd79] shadow-[0_8px_24px_-6px_rgba(24,51,47,0.22)] dark:shadow-[0_10px_28px_-6px_rgba(0,0,0,0.65)] transition-[background-color,opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] enabled:active:scale-[0.96] [-webkit-tap-highlight-color:transparent] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:focus-visible:outline-secondary ${
                scrollState.canNext ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              <ChevronRight size={18} strokeWidth={1.85} absoluteStrokeWidth aria-hidden="true" />
            </button>

            {/* Fila horizontal abierta de libros */}
            <div
              ref={trackRef}
              onScroll={updateScrollControls}
              onWheel={cancelSlideAnimation}
              onTouchStart={cancelSlideAnimation}
              role="list"
              aria-label="Selección de Best Sellers"
              className={`relative z-10 flex items-center gap-7 lg:gap-8 overflow-x-auto overscroll-x-contain snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden py-4 -my-4 md:pr-6 ${
                isSideOpen
                  ? 'md:pl-6 lg:pl-8 md:scroll-px-6 lg:scroll-px-8'
                  : 'md:pl-8 lg:pl-10 md:scroll-px-8 lg:scroll-px-10'
              }`}
            >
              {books.map((book, idx) => {
                const bookHref = book.bookId
                  ? `/books/${book.bookId}`
                  : `/catalog?title=${encodeURIComponent(book.query)}`

                return (
                  <div
                    key={book.rank ?? book.title}
                    role="listitem"
                    data-bestseller-item
                    style={getRevealStyle(isVisible, {
                      delay: 90 + idx * 80,
                      duration: 560,
                      distance: 18,
                      scaleFrom: 0.98,
                      ease: REVEAL_EASE_EXPO,
                    })}
                    className="snap-start shrink-0"
                  >
                    <Link
                      to={bookHref}
                      className="group flex items-center gap-4 rounded-[4px] [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary dark:focus-visible:outline-secondary"
                    >
                      <BookCover book={book} />

                      <div className="w-[158px] lg:w-[162px] min-w-0 flex flex-col justify-center text-left">
                        <h3 className="font-hero-sans text-[17.5px] lg:text-[18.5px] font-semibold leading-[1.24] text-[#18332f] dark:text-[#f3f2ee] line-clamp-2 transition-colors duration-150 group-hover:text-[#0e5146] dark:group-hover:text-[#ffffff]">
                          {book.title}
                        </h3>

                        <p className="font-hero-sans text-xs text-[#5d726c] dark:text-[#a1a1aa] mt-1 truncate">
                          {book.author}
                        </p>

                        <StarRow rate={book.rate} />

                        <span className="font-hero-sans text-xs text-[#4a615b] dark:text-[#a1a1aa] mt-1.5 tabular-nums transition-colors duration-150 group-hover:text-[#0e5146] dark:group-hover:text-[#edbd79]">
                          Ver reseñas ({book.reviewsLabel ?? book.rate.toFixed(1)})
                        </span>
                      </div>
                    </Link>
                  </div>
                )
              })}
            </div>
          </div>
        </>
      )}
    </ScrollReveal>
  )
}
