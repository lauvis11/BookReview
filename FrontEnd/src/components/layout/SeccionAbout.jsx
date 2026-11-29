import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { frases } from '../../utils/frases'

export default function SeccionAbout() {
  const sectionRef = useRef(null)
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === 'undefined')
  const [quote] = useState(() => frases[Math.floor(Math.random() * frases.length)])

  useEffect(() => {
    const node = sectionRef.current
    if (!node || typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.2 }
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const revealUp = (delayMs) => ({
    style: {
      transitionDelay: `${delayMs}ms`,
      transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
    },
    className: `transition-[opacity,translate] duration-600 ${
      visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
    }`,
  })

  return (
    <section
      ref={sectionRef}
      id="seccion-about"
      aria-labelledby="seccion-about-title"
      className="mt-12 sm:mt-16 lg:mt-20 border-t border-outline-variant/50 pt-10 sm:pt-14 lg:pt-16 pb-6 sm:pb-8 lg:pb-8"
    >
      <div className="grid grid-cols-1 lg:grid-cols-[0.95fr_1.05fr] gap-5 sm:gap-8 lg:gap-14 items-center">
        {/* Columna Izquierda: Ilustración de libros flotantes */}
        <div
          style={{
            transitionDelay: '100ms',
            transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          }}
          className={`flex items-center justify-center transition-[opacity,translate,scale] duration-600 ${
            visible ? 'opacity-100 translate-x-0 scale-100' : 'opacity-0 -translate-x-4 scale-[0.98]'
          }`}
        >
          <img
            src="/Libros-flotantes.png"
            alt="Libros destacados flotando con insignias de Best Seller y 4.8 de calificación"
            className="w-full max-w-[265px] sm:max-w-[330px] lg:max-w-[430px] xl:max-w-[470px] h-auto object-contain select-none md:drop-shadow-[0_20px_32px_rgba(14,81,70,0.14)] dark:md:drop-shadow-[0_22px_36px_rgba(0,0,0,0.55)]"
            loading="lazy"
            decoding="async"
          />
        </div>

        {/* Columna Derecha: Titular, descripción y acciones */}
        <div className="text-center lg:text-left">
          <div {...revealUp(140)}>
            <h2
              id="seccion-about-title"
              className="font-hero-display text-[34px] sm:text-[42px] lg:text-[50px] xl:text-[54px] font-semibold leading-[1.03] tracking-[-0.02em] text-primary dark:text-[#f3f2ee]"
            >
              Descubre Tu Próximo
              <span className="block italic font-medium text-secondary-dark">
                Libro Favorito
              </span>
            </h2>
          </div>

          <div {...revealUp(210)}>
            <p className="mt-3.5 sm:mt-4 lg:mt-5 font-hero-sans text-[14.5px] sm:text-[15.5px] lg:text-base leading-[1.6] lg:leading-[1.7] text-on-surface-variant max-w-[460px] mx-auto lg:mx-0">
              Organiza tus lecturas, explora bestsellers y clásicos inolvidables, y descubre recomendaciones reales de nuestra comunidad de lectores.
            </p>
          </div>

          {/* Botones de acción (Primario sólido + Secundario delineado) */}
          <div {...revealUp(280)}>
            <div className="mt-5 sm:mt-6 lg:mt-7 flex flex-wrap items-center justify-center lg:justify-start gap-3 sm:gap-3.5">
              <Link
                to="/catalog"
                className="inline-flex items-center justify-center h-[42px] lg:h-11 px-5.5 lg:px-6 rounded-[10px] bg-primary hover:bg-[#166e5e] dark:hover:bg-[#f3cc90] text-white dark:text-[#161618] font-hero-sans text-[13.5px] lg:text-sm font-semibold shadow-[0_6px_18px_-4px_rgba(14,81,70,0.28)] dark:shadow-[0_6px_20px_-4px_rgba(0,0,0,0.5)] hover:shadow-[0_10px_24px_-4px_rgba(14,81,70,0.34)] dark:hover:shadow-[0_10px_24px_-4px_rgba(237,189,121,0.22)] transition-[background-color,box-shadow,scale] duration-150 ease-out active:scale-[0.96] [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Explorar libros
              </Link>

              <Link
                to="/library"
                className="inline-flex items-center justify-center h-[42px] lg:h-11 px-5.5 lg:px-6 rounded-[10px] bg-transparent dark:bg-[#0e5146] border border-primary/40 dark:border-[#0e5146] hover:border-primary dark:hover:border-[#146c5c] hover:bg-primary/[0.05] dark:hover:bg-[#146c5c] text-primary dark:text-[#f3f2ee] font-hero-sans text-[13.5px] lg:text-sm font-semibold transition-[background-color,border-color,scale] duration-150 ease-out active:scale-[0.96] [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Mis guardados
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Frase literaria centrada como epígrafe de cierre de About */}
      <div {...revealUp(340)}>
        <blockquote className="mt-8 sm:mt-10 lg:mt-12 max-w-3xl mx-auto text-center px-2">
          <span
            aria-hidden="true"
            className="block mx-auto mb-3.5 lg:mb-4 h-[2px] w-11 lg:w-12 bg-secondary-dark/65"
            style={{ borderRadius: '9999px' }}
          />
          <p className="font-hero-display italic font-semibold text-[22px] sm:text-[26px] lg:text-[32px] leading-[1.24] tracking-[-0.01em] text-primary dark:text-[#f3f2ee] text-balance">
            “{quote.frase}”
          </p>
          <cite className="mt-2.5 sm:mt-3 block font-hero-sans not-italic text-[11.5px] sm:text-xs lg:text-[13px] uppercase tracking-[0.22em] text-secondary-dark font-bold">
            — {quote.autor} —
          </cite>
        </blockquote>
      </div>
    </section>
  )
}
