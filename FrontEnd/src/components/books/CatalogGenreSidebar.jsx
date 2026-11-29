import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { motion as Motion, AnimatePresence, LayoutGroup } from 'motion/react'
import {
  spring,
  transition as motionTransition,
  scale as motionScale,
  blur as motionBlur,
} from '@animate-ui/react/utils/motion'
import {
  Library,
  Sparkles,
  BookOpen,
  Feather,
  Compass,
  Briefcase,
  Brain,
  Rocket,
  Search,
  Heart,
  Landmark,
  Flame,
  ScrollText,
  SlidersHorizontal,
  X,
  RotateCcw,
} from 'lucide-react'

const CATALOG_GENRES = [
  { name: 'Fantasía', query: 'FANTASY', icon: Sparkles },
  { name: 'Ficción', query: 'FICTION', icon: BookOpen },
  { name: 'Ficción Juvenil', query: 'Juvenile Fiction', icon: Feather },
  { name: 'Ciencia Ficción', query: 'Science Fiction', icon: Rocket },
  { name: 'Misterio y Suspenso', query: 'Mystery', icon: Search },
  { name: 'Romance', query: 'Romance', icon: Heart },
  { name: 'Aventura', query: 'ADVENTURE', icon: Compass },
  { name: 'Negocios y Economía', query: 'Business & Economics', icon: Briefcase },
  { name: 'Autoayuda y Psicología', query: 'SELF-HELP', icon: Brain },
  { name: 'Historia', query: 'History', icon: Landmark },
  { name: 'Terror', query: 'Horror', icon: Flame },
  { name: 'Biografías', query: 'Biography', icon: ScrollText },
]

function findGenreOption(genreQuery) {
  if (!genreQuery) return null
  const normalized = genreQuery.trim().toLowerCase()
  return (
    CATALOG_GENRES.find(
      (g) =>
        g.query.toLowerCase() === normalized ||
        g.name.toLowerCase() === normalized
    ) || null
  )
}

function SidebarNavItem({ label, icon, isActive, onClick, layoutId }) {
  const IconComponent = icon

  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={isActive ? 'true' : undefined}
      className={`group relative w-full flex items-center gap-2.5 rounded-[10px] pl-2.5 pr-3 py-2 text-left font-hero-sans text-[13.5px] leading-snug transition-[color,background-color,transform] duration-150 ease-out enabled:active:scale-[0.96] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:focus-visible:outline-[#edbd79] [-webkit-tap-highlight-color:transparent] ${
        isActive
          ? 'font-semibold text-white dark:text-[#161618]'
          : 'font-medium text-on-surface-variant dark:text-[#a1a1aa] hover:bg-[#f2f0e8] dark:hover:bg-[#252529] hover:text-primary dark:hover:text-[#f3f2ee]'
      }`}
    >
      {isActive && layoutId ? (
        <Motion.span
          layoutId={layoutId}
          aria-hidden="true"
          transition={spring.selection}
          className="absolute inset-0 rounded-[10px] bg-primary dark:bg-[#edbd79] shadow-[0_4px_12px_-3px_rgba(14,81,70,0.34)] dark:shadow-[0_6px_16px_-4px_rgba(0,0,0,0.52)]"
        />
      ) : isActive ? (
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-[10px] bg-primary dark:bg-[#edbd79] shadow-[0_4px_12px_-3px_rgba(14,81,70,0.34)] dark:shadow-[0_6px_16px_-4px_rgba(0,0,0,0.52)]"
        />
      ) : null}

      <IconComponent
        size={15}
        strokeWidth={isActive ? 2.15 : 1.75}
        absoluteStrokeWidth
        aria-hidden="true"
        className={`relative z-10 shrink-0 transition-colors duration-150 ${
          isActive
            ? 'text-[#edbd79] dark:text-[#161618]'
            : 'text-outline dark:text-[#71717a] group-hover:text-primary dark:group-hover:text-[#edbd79]'
        }`}
      />

      <span className="relative z-10 flex-1 truncate">{label}</span>
    </button>
  )
}

function GenreFilterList({
  activeGenre,
  onSelectAll,
  onSelectGenre,
  onClearGenre,
  layoutId,
}) {
  const activeGenreObj = findGenreOption(activeGenre)
  const activeQueryLower = activeGenre ? activeGenre.trim().toLowerCase() : null
  const isAllActive = !activeQueryLower
  const activeGenreLabel = activeGenreObj
    ? activeGenreObj.name
    : activeGenre
    ? activeGenre.charAt(0).toUpperCase() + activeGenre.slice(1).toLowerCase()
    : ''

  return (
    <div className="flex flex-col">
      {/* Vista principal: Todo el catálogo activo por defecto */}
      <div className="space-y-0.5" role="group" aria-label="Vista general del catálogo">
        <SidebarNavItem
          label="Todo el catálogo"
          icon={Library}
          isActive={isAllActive}
          onClick={onSelectAll}
          layoutId={layoutId}
        />
      </div>

      {/* Tarjeta del género seleccionado ubicada debajo de "Todo el catálogo" */}
      <AnimatePresence initial={false}>
        {activeGenre && (
          <Motion.div
            key={`selected-genre-${activeGenre}`}
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: 'auto', marginTop: 8 }}
            exit={{
              opacity: 0,
              height: 0,
              marginTop: 0,
              transition: motionTransition.popOut,
            }}
            transition={motionTransition.swap}
            className="overflow-hidden px-0.5"
          >
            <div className="flex items-center justify-between gap-2 rounded-[10px] pl-3 pr-2 py-2 bg-primary dark:bg-[#0e5146] text-white dark:text-[#edbd79]">
              <div className="min-w-0 flex flex-col">
                <span className="font-hero-sans text-[10px] font-medium uppercase tracking-[0.12em] text-white/75 dark:text-[#f3f2ee]/70 leading-none">
                  Género activo
                </span>
                <span className="mt-1 font-hero-sans text-xs font-semibold truncate leading-tight">
                  {activeGenreLabel}
                </span>
              </div>
              <button
                type="button"
                onClick={onClearGenre}
                aria-label={`Quitar filtro de género ${activeGenreLabel}`}
                style={{ borderRadius: '9999px' }}
                className="size-6 shrink-0 inline-flex items-center justify-center hover:bg-white/15 dark:hover:bg-[#146c5c] text-white/90 dark:text-[#edbd79] transition-[background-color,transform] duration-150 ease-out enabled:active:scale-[0.96] cursor-pointer [-webkit-tap-highlight-color:transparent]"
              >
                <X size={13} strokeWidth={2.3} absoluteStrokeWidth aria-hidden="true" />
              </button>
            </div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* Separador editorial hairline */}
      <div className="my-2.5 mx-1.5 border-t border-outline-variant/55 dark:border-[#2e2e34]" />

      {/* Lista curada de géneros */}
      <p
        id="catalog-genres-heading"
        className="px-2.5 pb-1.5 pt-0.5 font-hero-sans text-[10.5px] font-semibold uppercase tracking-[0.14em] text-outline dark:text-[#71717a]"
      >
        Géneros
      </p>

      <div
        className="space-y-0.5"
        role="group"
        aria-labelledby="catalog-genres-heading"
      >
        {CATALOG_GENRES.map((genre) => {
          const isSelected =
            Boolean(activeQueryLower) &&
            (genre.query.toLowerCase() === activeQueryLower ||
              genre.name.toLowerCase() === activeQueryLower ||
              activeGenreObj?.query === genre.query)

          return (
            <SidebarNavItem
              key={genre.query}
              label={genre.name}
              icon={genre.icon}
              isActive={isSelected}
              onClick={() => onSelectGenre(genre.query)}
              layoutId={layoutId}
            />
          )
        })}
      </div>
    </div>
  )
}

export default function CatalogGenreSidebar({
  activeGenre,
  onSelectAll,
  onSelectGenre,
  onClearGenre,
}) {
  return (
    <aside
      aria-label="Filtrar catálogo por género"
      className="hidden lg:block w-[256px] shrink-0"
    >
      <div className="sticky top-28 flex flex-col max-h-[calc(100vh-8.5rem)] rounded-[20px] border border-outline-variant/65 dark:border-[#2e2e34] bg-white dark:bg-[#18181b] shadow-[0_1px_2px_rgba(14,81,70,0.04),0_12px_28px_-14px_rgba(14,81,70,0.1)] dark:shadow-[0_14px_34px_-12px_rgba(0,0,0,0.58)]">
        {/* Cabecera del panel */}
        <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-3 border-b border-outline-variant/45 dark:border-[#2e2e34]">
          <div className="flex items-center gap-2 min-w-0">
            <SlidersHorizontal
              size={14}
              strokeWidth={2}
              absoluteStrokeWidth
              aria-hidden="true"
              className="text-primary dark:text-[#edbd79] shrink-0"
            />
            <span className="font-hero-sans text-xs font-semibold uppercase tracking-[0.12em] text-primary dark:text-[#f3f2ee] truncate">
              Explorar
            </span>
          </div>

          <AnimatePresence initial={false}>
            {activeGenre && (
              <Motion.button
                key="clear-genre"
                type="button"
                onClick={onClearGenre}
                initial={{ opacity: 0, scale: motionScale.action, filter: motionBlur.icon }}
                animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                exit={{
                  opacity: 0,
                  scale: motionScale.action,
                  filter: motionBlur.icon,
                  transition: motionTransition.swap,
                }}
                transition={motionTransition.swap}
                className="inline-flex items-center gap-1 font-hero-sans text-[11.5px] font-semibold text-primary dark:text-[#1f947d] hover:text-secondary-dark dark:hover:text-[#28ad93] transition-[color,transform] duration-150 ease-out enabled:active:scale-[0.96] cursor-pointer [-webkit-tap-highlight-color:transparent]"
              >
                <RotateCcw size={11.5} strokeWidth={2.1} absoluteStrokeWidth aria-hidden="true" />
                <span>Limpiar</span>
              </Motion.button>
            )}
          </AnimatePresence>
        </div>

        {/* Lista con scroll contenido e indicador deslizante */}
        <div className="p-2.5 overflow-y-auto overscroll-contain hide-scrollbar">
          <LayoutGroup id="catalog-sidebar-desktop">
            <GenreFilterList
              activeGenre={activeGenre}
              onSelectAll={onSelectAll}
              onSelectGenre={onSelectGenre}
              onClearGenre={onClearGenre}
              layoutId="catalog-genre-active-pill"
            />
          </LayoutGroup>
        </div>
      </div>
    </aside>
  )
}

export function CatalogGenreMobileTrigger({
  activeGenre,
  isOpen,
  onOpen,
  onClearGenre,
}) {
  const matchedGenre = findGenreOption(activeGenre)
  const activeLabel = matchedGenre
    ? matchedGenre.name
    : activeGenre
    ? activeGenre
    : 'Todo el catálogo'

  return (
    <div className="lg:hidden flex items-center gap-2 w-full sm:w-auto">
      <button
        type="button"
        onClick={onOpen}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className="flex-1 sm:flex-none inline-flex items-center justify-between gap-2.5 h-10 pl-3.5 pr-2.5 rounded-xl border border-outline-variant/80 dark:border-[#2e2e34] bg-white dark:bg-[#18181b] hover:border-primary/40 dark:hover:border-[#edbd79]/55 hover:bg-surface-container-low/50 dark:hover:bg-[#252529] text-primary dark:text-[#f3f2ee] font-hero-sans text-xs font-semibold shadow-[0_4px_14px_-6px_rgba(14,81,70,0.08)] dark:shadow-[0_6px_18px_-6px_rgba(0,0,0,0.45)] transition-[background-color,border-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96] cursor-pointer [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:focus-visible:outline-[#edbd79]"
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          <SlidersHorizontal
            size={14.5}
            strokeWidth={1.9}
            absoluteStrokeWidth
            aria-hidden="true"
            className="text-primary dark:text-[#edbd79] shrink-0"
          />
          <span className="whitespace-nowrap">Géneros</span>
        </span>

        <span
          style={{ borderRadius: '9999px' }}
          className={`inline-flex items-center px-2.5 py-0.5 text-[11px] font-semibold max-w-[165px] truncate ${
            activeGenre
              ? 'bg-primary dark:bg-[#0e5146] text-white dark:text-[#edbd79]'
              : 'bg-[#eae6da] dark:bg-[#252529] text-on-surface-variant dark:text-[#a1a1aa]'
          }`}
        >
          {activeLabel}
        </span>
      </button>

      {activeGenre && onClearGenre && (
        <button
          type="button"
          onClick={onClearGenre}
          aria-label={`Quitar filtro de género ${activeLabel}`}
          className="size-10 shrink-0 inline-flex items-center justify-center rounded-xl border border-outline-variant/80 dark:border-[#2e2e34] bg-white dark:bg-[#18181b] hover:border-primary/40 dark:hover:border-[#edbd79]/55 text-on-surface-variant dark:text-[#a1a1aa] hover:text-primary dark:hover:text-[#edbd79] transition-[background-color,border-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96] cursor-pointer [-webkit-tap-highlight-color:transparent]"
        >
          <X size={15} strokeWidth={2.1} absoluteStrokeWidth aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

export function CatalogGenreMobileDrawer({
  isOpen,
  onClose,
  activeGenre,
  onSelectAll,
  onSelectGenre,
  onClearGenre,
}) {
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose])

  const handleSelectAndClose = (callback) => (...args) => {
    callback(...args)
    onClose()
  }

  if (typeof document === 'undefined') return null

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[70] lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Filtrar por género"
        >
          {/* Backdrop */}
          <Motion.div
            aria-hidden="true"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: motionTransition.dismiss }}
            transition={motionTransition.overlay}
            className="fixed inset-0 bg-[#18332f]/35 dark:bg-black/65 backdrop-blur-[2px]"
          />

          {/* Panel lateral deslizable desde la derecha hacia la izquierda (diferenciado del menú izquierdo del Nav) */}
          <Motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%', transition: motionTransition.drawerOut }}
            transition={motionTransition.sheet}
            className="fixed inset-y-0 right-0 w-[min(316px,86vw)] bg-white dark:bg-[#18181b] border-l border-outline-variant/65 dark:border-[#2e2e34] shadow-[-16px_0_48px_rgba(14,81,70,0.18)] dark:shadow-[-18px_0_52px_rgba(0,0,0,0.72)] flex flex-col"
          >
            {/* Header del drawer */}
            <div className="flex items-center justify-between gap-3 px-4 py-4 border-b border-outline-variant/50 dark:border-[#2e2e34]">
              <div className="flex items-center gap-2">
                <SlidersHorizontal
                  size={16}
                  strokeWidth={2}
                  absoluteStrokeWidth
                  aria-hidden="true"
                  className="text-primary dark:text-[#edbd79]"
                />
                <h2 className="font-hero-display text-2xl font-semibold tracking-[-0.015em] text-primary dark:text-[#f3f2ee] leading-none">
                  Géneros
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar panel de géneros"
                className="size-9 rounded-[10px] flex items-center justify-center text-on-surface-variant dark:text-[#a1a1aa] hover:bg-[#f2f0e8] dark:hover:bg-[#252529] hover:text-primary dark:hover:text-[#f3f2ee] transition-[color,background-color,transform] duration-150 ease-out enabled:active:scale-[0.96] cursor-pointer [-webkit-tap-highlight-color:transparent]"
              >
                <X size={18} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
              </button>
            </div>

            {/* Contenido con overscroll contenido */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-3">
              <GenreFilterList
                activeGenre={activeGenre}
                onSelectAll={handleSelectAndClose(onSelectAll)}
                onSelectGenre={handleSelectAndClose(onSelectGenre)}
                onClearGenre={handleSelectAndClose(onClearGenre)}
              />
            </div>

            {/* Footer rápido cuando hay un género activo */}
            {activeGenre && (
              <div className="p-3 border-t border-outline-variant/50 dark:border-[#2e2e34] bg-[#f8f7f2] dark:bg-[#1e1e22]">
                <button
                  type="button"
                  onClick={handleSelectAndClose(onClearGenre)}
                  className="w-full inline-flex items-center justify-center gap-1.5 h-10 rounded-[10px] border border-outline-variant/80 dark:border-[#2e2e34] bg-white dark:bg-[#18181b] hover:border-primary/40 dark:hover:border-[#edbd79]/55 text-primary dark:text-[#f3f2ee] font-hero-sans text-xs font-semibold transition-[border-color,background-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96] cursor-pointer [-webkit-tap-highlight-color:transparent]"
                >
                  <RotateCcw size={13} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
                  <span>Quitar filtro de género</span>
                </button>
              </div>
            )}
          </Motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  )
}
