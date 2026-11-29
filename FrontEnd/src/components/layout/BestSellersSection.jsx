import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Star } from 'lucide-react'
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
    <div className="relative aspect-[2/3] w-[116px] sm:w-[126px] lg:w-[132px] shrink-0 overflow-hidden rounded-[3px] outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10 shadow-[0_14px_24px_-10px_rgba(24,51,47,0.22),0_4px_10px_-4px_rgba(24,51,47,0.10)] dark:shadow-[0_16px_28px_-8px_rgba(0,0,0,0.62),0_4px_12px_-4px_rgba(0,0,0,0.40)] transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:-translate-y-[3px]">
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
              : 'fill-transparent text-[#18332f]/20 dark:text-[#f0ede6]/20'
          }
        />
      ))}
      <span className="ml-1.5 font-hero-sans text-xs font-semibold text-[#18332f] dark:text-[#f0ede6] tabular-nums">
        {rate.toFixed(1)}
      </span>
    </div>
  )
}

export default function BestSellersSection({ books = BEST_SELLERS }) {
  const { isSideOpen } = useAIChatContext()
  const trackRef = useRef(null)
  const slideAnimRef = useRef({ rafId: 0, targetLeft: null })
  const [scrollState, setScrollState] = useState({ canPrev: false, canNext: true })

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
              className="font-hero-display text-3xl sm:text-[34px] md:text-[38px] font-semibold tracking-[-0.015em] text-primary dark:text-[#e8e3d6] leading-tight"
            >
              Los{' '}
              <span className="italic font-medium text-secondary-dark">Best Sellers</span>
            </h2>
          </div>

          <div className="relative py-10 sm:py-12 md:py-14 lg:py-16">
            {/* Rectángulo cálido desplazado a la derecha: el 1.er libro desborda a la izquierda y la portada del 3.er libro sobresale ligeramente por el borde derecho */}
            <div
              aria-hidden="true"
              style={getRevealStyle(isVisible, {
                delay: 40,
                duration: 540,
                distance: 12,
                ease: REVEAL_EASE_EXPO,
              })}
              className={`pointer-events-none absolute inset-y-0 bg-[#eae4d7] dark:bg-[#14221e] dark:border dark:border-white/[0.06] ${
                isSideOpen
                  ? 'inset-x-0 rounded-[4px] md:left-[64px] md:w-[490px] lg:left-[84px] lg:w-[560px] md:rounded-[2px]'
                  : 'inset-x-0 rounded-[4px] md:left-[72px] md:w-[560px] lg:left-[92px] lg:w-[732px] md:rounded-[2px]'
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
              className={`absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-20 inline-flex items-center justify-center size-10 sm:size-11 bg-[#f8f7f2]/75 hover:bg-[#f8f7f2]/92 dark:bg-[#131f1c]/75 dark:hover:bg-[#131f1c]/92 backdrop-blur-md border border-[#18332f]/12 dark:border-white/14 text-[#18332f] dark:text-[#f0ede6] shadow-[0_8px_24px_-6px_rgba(24,51,47,0.22)] dark:shadow-[0_10px_28px_-6px_rgba(0,0,0,0.65)] transition-[background-color,opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] enabled:active:scale-[0.96] [-webkit-tap-highlight-color:transparent] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:focus-visible:outline-secondary ${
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
              className={`absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-20 inline-flex items-center justify-center size-10 sm:size-11 bg-[#f8f7f2]/75 hover:bg-[#f8f7f2]/92 dark:bg-[#131f1c]/75 dark:hover:bg-[#131f1c]/92 backdrop-blur-md border border-[#18332f]/12 dark:border-white/14 text-[#18332f] dark:text-[#f0ede6] shadow-[0_8px_24px_-6px_rgba(24,51,47,0.22)] dark:shadow-[0_10px_28px_-6px_rgba(0,0,0,0.65)] transition-[background-color,opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] enabled:active:scale-[0.96] [-webkit-tap-highlight-color:transparent] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:focus-visible:outline-secondary ${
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
              className={`relative z-10 flex items-center gap-6 sm:gap-7 lg:gap-8 overflow-x-auto overscroll-x-contain snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden py-4 -my-4 px-5 sm:px-6 md:pr-6 scroll-px-5 sm:scroll-px-6 ${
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
                      className="group flex items-center gap-3.5 sm:gap-4 rounded-[4px] [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary dark:focus-visible:outline-secondary"
                    >
                      <BookCover book={book} />

                      <div className="w-[148px] sm:w-[158px] lg:w-[162px] min-w-0 flex flex-col justify-center text-left">
                        <h3 className="font-hero-sans text-[16.5px] sm:text-[17.5px] lg:text-[18.5px] font-semibold leading-[1.24] text-[#18332f] dark:text-[#f0ede6] line-clamp-2 transition-colors duration-150 group-hover:text-[#0e5146] dark:group-hover:text-[#ffffff]">
                          {book.title}
                        </h3>

                        <p className="font-hero-sans text-xs text-[#5d726c] dark:text-[#a6b7b1] mt-1 truncate">
                          {book.author}
                        </p>

                        <StarRow rate={book.rate} />

                        <span className="font-hero-sans text-xs text-[#4a615b] dark:text-[#a6b7b1] mt-1.5 tabular-nums transition-colors duration-150 group-hover:text-[#0e5146] dark:group-hover:text-[#edbd79]">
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
