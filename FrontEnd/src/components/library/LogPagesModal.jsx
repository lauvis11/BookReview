import { useEffect, useState } from 'react'
import { motion as Motion } from 'motion/react'
import { BookOpen, X } from 'lucide-react'
import {
  computeBookProgressFromState,
  logPagesReadRemote,
  resolveBookId,
} from '../../utils/readingTrackerStore'

function formatAuthor(author) {
  if (Array.isArray(author)) {
    const joined = author.filter(Boolean).join(', ')
    return joined || 'Autor desconocido'
  }
  return author || 'Autor desconocido'
}

export default function LogPagesModal({
  userId,
  trackerState,
  book,
  readingIds,
  completedIds,
  onClose,
  onSuccess,
}) {
  const normalizedBook = book
    ? {
        ...book,
        bookId: resolveBookId(book),
        author: formatAuthor(book.author),
      }
    : null

  const currentProgress = normalizedBook
    ? computeBookProgressFromState(trackerState, normalizedBook)
    : { pagesRead: 0, totalPages: 250, remainingPages: 250, percentage: 0, isCompleted: false }

  const [currentPageInput, setCurrentPageInput] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !submitting) {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, submitting])

  const hasTypedValue = currentPageInput.trim() !== ''
  const rawTyped = hasTypedValue ? Math.round(Number(currentPageInput)) : NaN
  const isNumberValid = Number.isFinite(rawTyped) && rawTyped >= 0
  const clampedTarget = isNumberValid
    ? Math.min(currentProgress.totalPages, Math.max(0, rawTyped))
    : currentProgress.pagesRead
  const pagesDelta = isNumberValid ? Math.max(0, clampedTarget - currentProgress.pagesRead) : 0
  const previewPercentage =
    currentProgress.totalPages > 0
      ? Math.min(100, Math.round((clampedTarget / currentProgress.totalPages) * 100))
      : 0
  const willComplete =
    pagesDelta > 0 && currentProgress.totalPages > 0 && clampedTarget >= currentProgress.totalPages

  const canSubmit = Boolean(normalizedBook) && pagesDelta > 0 && !submitting

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!canSubmit || !normalizedBook) return

    setSubmitting(true)
    setErrorMsg('')

    try {
      const result = await logPagesReadRemote(userId, {
        book: normalizedBook,
        mode: 'set',
        pagesInput: clampedTarget,
      })

      if (result.pagesDelta <= 0) {
        setErrorMsg(`Ingresá un número mayor a la página ${currentProgress.pagesRead}.`)
        setSubmitting(false)
        return
      }

      const idStr = String(normalizedBook.bookId)
      const isAlreadyReading = readingIds?.has(idStr)
      const isAlreadyCompleted = completedIds?.has(idStr)
      const shouldRefreshCollections = Boolean(
        result.statusChanged || result.justCompleted || (!isAlreadyReading && !isAlreadyCompleted)
      )

      await onSuccess(result, normalizedBook, shouldRefreshCollections)
    } catch {
      setErrorMsg('No se pudo guardar el avance. Intentá nuevamente.')
      setSubmitting(false)
    }
  }

  if (!normalizedBook) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <Motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.22, ease: [0.215, 0.61, 0.355, 1] }}
        onClick={() => {
          if (!submitting) onClose()
        }}
        className="absolute inset-0 bg-[#0c1412]/45 dark:bg-black/65 backdrop-blur-[4px]"
        aria-hidden="true"
      />

      <Motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="log-pages-modal-title"
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{
          opacity: 0,
          scale: 0.97,
          y: 6,
          transition: { duration: 0.15, ease: [0.33, 0.17, 0.67, 0.5] },
        }}
        transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
        className="relative z-10 w-full max-w-[420px] bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-[#2e2e34] rounded-[20px] shadow-[0_24px_64px_-16px_rgba(12,20,18,0.28)] dark:shadow-[0_24px_64px_-12px_rgba(0,0,0,0.68)] p-6"
      >
        {/* Cabecera compacta con libro detectado automáticamente */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 aspect-[2/3] rounded-[4px] overflow-hidden shrink-0 bg-[#f0eee6] dark:bg-[#252529] outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10">
              {normalizedBook.img ? (
                <img
                  src={normalizedBook.img}
                  alt={`Portada de ${normalizedBook.title}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#0e5146]/40 dark:text-[#edbd79]/40">
                  <BookOpen size={15} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" />
                </div>
              )}
            </div>
            <div className="min-w-0">
              <h3
                id="log-pages-modal-title"
                className="font-hero-sans text-[15px] font-semibold text-[#152e29] dark:text-[#f3f2ee] leading-snug truncate"
              >
                {normalizedBook.title}
              </h3>
              <p className="mt-0.5 font-hero-sans text-[12.5px] text-[#5c726c] dark:text-[#a1a1aa] tabular-nums">
                Página actual: <strong className="font-semibold text-[#152e29] dark:text-[#f3f2ee]">{currentProgress.pagesRead}</strong> de {currentProgress.totalPages}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Cerrar ventana"
            style={{ borderRadius: '9999px' }}
            className="size-8 flex items-center justify-center shrink-0 text-[#5c726c] hover:text-[#152e29] hover:bg-black/[0.05] dark:text-[#a1a1aa] dark:hover:text-[#f3f2ee] dark:hover:bg-white/[0.08] transition-[background-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96] [-webkit-tap-highlight-color:transparent] cursor-pointer"
          >
            <X size={16} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
          </button>
        </div>

        {/* Formulario minimalista estilo calculadora de lectura */}
        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="current-page-input"
              className="block font-hero-sans text-[13px] font-medium text-[#5c726c] dark:text-[#a1a1aa]"
            >
              ¿En qué página estás ahora?
            </label>

            <div className="mt-2.5 flex items-baseline gap-2.5 rounded-[12px] px-3.5 py-2.5 bg-[#f4f2eb]/75 dark:bg-[#1e1e22]/85 focus-within:bg-[#e7e3d7] dark:focus-within:bg-[#2a2a30] transition-[background-color] duration-150">
              <input
                id="current-page-input"
                type="number"
                inputMode="numeric"
                autoFocus
                min={currentProgress.pagesRead + 1}
                max={currentProgress.totalPages}
                value={currentPageInput}
                onChange={(e) => {
                  setCurrentPageInput(e.target.value)
                  if (errorMsg) setErrorMsg('')
                }}
                placeholder=""
                style={{ backgroundColor: 'transparent', outline: 'none', boxShadow: 'none' }}
                className="w-full border-0 font-hero-sans text-[26px] font-semibold text-[#152e29] dark:text-[#f3f2ee] tabular-nums leading-none outline-none! focus:outline-none! focus-visible:outline-none! ring-0! focus:ring-0! [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
              <span className="font-hero-sans text-[13px] text-[#5c726c] dark:text-[#a1a1aa] tabular-nums whitespace-nowrap shrink-0">
                / {currentProgress.totalPages} págs.
              </span>
            </div>

            {/* Cálculo automático de páginas leídas respecto a la página actual */}
            <div className="mt-3 min-h-[38px]">
              {pagesDelta > 0 ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 font-hero-sans text-[13px]">
                    <span className="font-medium text-[#0e5146] dark:text-[#edbd79] tabular-nums">
                      {willComplete
                        ? `¡Completás el libro! (+${pagesDelta} ${pagesDelta === 1 ? 'pág.' : 'págs.'})`
                        : `+${pagesDelta} ${pagesDelta === 1 ? 'página leída' : 'páginas leídas'}`}
                    </span>
                    <span className="text-[#5c726c] dark:text-[#a1a1aa] font-medium tabular-nums">
                      {previewPercentage}%
                    </span>
                  </div>
                  <div
                    className="h-[5px] w-full bg-[#18332f]/[0.08] dark:bg-[#2a2a30] overflow-hidden"
                    style={{ borderRadius: '9999px' }}
                  >
                    <Motion.div
                      initial={false}
                      animate={{ x: `${previewPercentage - 100}%` }}
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full w-full bg-[#0e5146] dark:bg-[#edbd79]"
                      style={{ borderRadius: '9999px' }}
                    />
                  </div>
                </div>
              ) : hasTypedValue ? (
                <p className="font-hero-sans text-[12.5px] text-[#8d571b] dark:text-[#a1a1aa]">
                  Ingresá una página mayor a {currentProgress.pagesRead}.
                </p>
              ) : (
                <p className="font-hero-sans text-[12.5px] text-[#6c817b] dark:text-[#71717a]">
                  Calculamos automáticamente cuántas páginas leíste hoy.
                </p>
              )}
            </div>
          </div>

          {errorMsg && (
            <p role="alert" className="font-hero-sans text-[12.5px] text-[#b42318] dark:text-[#ff8a80]">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="h-10 px-4 rounded-[10px] font-hero-sans text-[13px] font-medium text-[#5c726c] hover:text-[#152e29] hover:bg-black/[0.04] dark:text-[#a1a1aa] dark:hover:text-[#f3f2ee] dark:hover:bg-white/[0.06] transition-[background-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96] [-webkit-tap-highlight-color:transparent] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className="h-10 px-5 rounded-[10px] bg-[#0e5146] hover:bg-[#146c5c] dark:bg-[#edbd79] dark:hover:bg-[#f3cc90] text-white dark:text-[#161618] font-hero-sans text-[13px] font-semibold transition-[background-color,opacity,transform] duration-150 ease-out enabled:active:scale-[0.96] disabled:opacity-40 disabled:cursor-not-allowed [-webkit-tap-highlight-color:transparent] cursor-pointer"
            >
              {submitting ? 'Guardando...' : 'Guardar avance'}
            </button>
          </div>
        </form>
      </Motion.div>
    </div>
  )
}
