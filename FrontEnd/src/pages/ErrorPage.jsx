import { AlertCircle, Home, RotateCw } from 'lucide-react'
import BrandLogo from '../components/ui/BrandLogo'
import { getRevealStyle, useMountReveal } from '../utils/revealMotion'

export default function ErrorPage({ resetErrorBoundary } = {}) {
  const revealed = useMountReveal(true)

  const handleRetry = () => {
    if (typeof resetErrorBoundary === 'function') {
      resetErrorBoundary()
      return
    }
    window.location.reload()
  }

  return (
    <div className="relative min-h-screen flex flex-col justify-between overflow-hidden bg-[#f8f7f2] dark:bg-[#121214] text-[#18332f] dark:text-[#f3f2ee] font-hero-sans px-6 py-8 sm:px-10 sm:py-10 selection:bg-[#0e5146]/15 dark:selection:bg-[#edbd79]/20">
      {/* Calidez editorial sutil en la parte superior */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] opacity-70 dark:opacity-50"
        style={{
          background:
            'radial-gradient(60% 100% at 50% 0%, rgba(237, 189, 121, 0.14) 0%, rgba(14, 81, 70, 0.04) 48%, transparent 100%)',
        }}
      />

      {/* Marca */}
      <header
        className="relative z-10 flex justify-center"
        style={getRevealStyle(revealed, { delay: 0, duration: 420, distance: 8 })}
      >
        <a
          href="/"
          aria-label="BookReview — Ir al inicio"
          className="inline-flex items-center transition-opacity duration-200 hover:opacity-80 [-webkit-tap-highlight-color:transparent]"
        >
          <BrandLogo variant="light" className="h-8 w-auto dark:hidden" />
          <BrandLogo variant="dark" className="h-8 w-auto hidden dark:block" />
        </a>
      </header>

      {/* Contenido central */}
      <main className="relative z-10 flex-1 flex items-center justify-center py-12">
        <div className="w-full max-w-[460px] mx-auto text-center">
          {/* Ícono limpio sin contenedor */}
          <div
            className="flex justify-center mb-6"
            style={getRevealStyle(revealed, {
              delay: 50,
              duration: 460,
              distance: 10,
            })}
          >
            <AlertCircle
              size={60}
              strokeWidth={2.25}
              aria-hidden="true"
              className="text-[#c9833b] dark:text-[#edbd79]"
            />
          </div>

          {/* Titular + mensaje */}
          <div
            style={getRevealStyle(revealed, {
              delay: 110,
              duration: 500,
              distance: 12,
            })}
          >
            <h1 className="font-hero-display text-[2.625rem] sm:text-[3.375rem] font-medium leading-[1.06] tracking-[-0.02em] text-[#18332f] dark:text-[#f3f2ee]">
              Error Inesperado
            </h1>

            <p className="mt-4 text-[15px] sm:text-[16px] leading-[1.65] text-[#4a615b] dark:text-[#a1a1aa] max-w-[40ch] mx-auto">
              Ocurrió un inconveniente al cargar esta pantalla. Podés volver a
              intentarlo en unos segundos o regresar al inicio para seguir
              explorando.
            </p>
          </div>

          {/* Acciones */}
          <div
            className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3"
            style={getRevealStyle(revealed, {
              delay: 180,
              duration: 480,
              distance: 12,
            })}
          >
            <button
              type="button"
              onClick={handleRetry}
              style={{ borderRadius: '9999px' }}
              className="w-full sm:w-auto min-w-[162px] inline-flex items-center justify-center gap-2 px-6 py-3 text-[14px] font-medium bg-[#0e5146] hover:bg-[#0b4239] dark:bg-[#edbd79] dark:hover:bg-[#f3cc90] text-white dark:text-[#161618] shadow-[0_1px_2px_rgba(14,81,70,0.18),0_6px_16px_-6px_rgba(14,81,70,0.3)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.35),0_8px_20px_-8px_rgba(0,0,0,0.5)] transition-[background-color,transform,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] enabled:active:scale-[0.96] [-webkit-tap-highlight-color:transparent] cursor-pointer"
            >
              <RotateCw
                className="w-4 h-4 shrink-0"
                strokeWidth={1.8}
                absoluteStrokeWidth
                aria-hidden="true"
              />
              <span>Reintentar</span>
            </button>

            <a
              href="/"
              style={{ borderRadius: '9999px' }}
              className="w-full sm:w-auto min-w-[162px] inline-flex items-center justify-center gap-2 px-6 py-3 text-[14px] font-medium text-[#18332f] dark:text-[#f3f2ee] bg-[#ffffff]/80 hover:bg-[#ffffff] dark:bg-[#18181b] dark:hover:bg-[#252529] border border-[#18332f]/[0.12] hover:border-[#18332f]/[0.22] dark:border-[#2e2e34] dark:hover:border-[#edbd79]/40 transition-[background-color,border-color,color,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.96] [-webkit-tap-highlight-color:transparent]"
            >
              <Home
                className="w-4 h-4 shrink-0 text-[#4a615b] dark:text-[#a1a1aa]"
                strokeWidth={1.75}
                absoluteStrokeWidth
                aria-hidden="true"
              />
              <span>Volver al inicio</span>
            </a>
          </div>
        </div>
      </main>

      {/* Equilibrio óptico inferior */}
      <div aria-hidden="true" className="h-8" />
    </div>
  )
}
