import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { useState, useRef, useEffect } from 'react'
import { Moon, Sun, Menu, X, Home, BookOpen, Bookmark, Users, User, LayoutDashboard } from 'lucide-react'
import { getProfile } from '../../api/profile'
import BrandLogo from '../ui/BrandLogo'
import StreakFlameIcon from '../ui/StreakFlameIcon'
import { syncReadingTracker, useReadingTracker } from '../../utils/readingTrackerStore'

export default function Navbar() {
  const { user, isAuthenticated, logout, updateUser } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const menuRef = useRef(null)
  const { streakStats } = useReadingTracker(isAuthenticated ? user?.id : null)

  // Sync reading streak once per authenticated session
  useEffect(() => {
    if (isAuthenticated && user?.id) {
      syncReadingTracker(user.id)
    }
  }, [isAuthenticated, user?.id])

  // Track scroll for subtle navbar elevation
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 16)
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Close user dropdown on outside click or Escape
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false)
        setMobileMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  // Notify ChatWidget & lock body scroll when mobile menu opens
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('mobile-menu-toggle', { detail: { open: mobileMenuOpen } }))
    document.body.style.overflow = mobileMenuOpen ? 'hidden' : ''
    return () => {
      window.dispatchEvent(new CustomEvent('mobile-menu-toggle', { detail: { open: false } }))
      document.body.style.overflow = ''
    }
  }, [mobileMenuOpen])

  // Fetch profile to get avatar for existing sessions
  useEffect(() => {
    if (user?.id && !user.profile_img && updateUser) {
      getProfile(user.id)
        .then((res) => {
          updateUser({ profile_img: res.data.profile_img })
        })
        .catch(() => {})
    }
  }, [user?.id, user?.profile_img, updateUser])

  const handleLogout = async () => {
    setMenuOpen(false)
    setMobileMenuOpen(false)
    await logout()
    navigate('/')
  }

  const isAdmin = user?.role === 'admin'
  const isActive = (path) => location.pathname === path

  return (
    <>
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-[background-color,border-color,box-shadow] duration-200 ${
          scrolled
            ? 'bg-surface/98 md:bg-surface/94 dark:bg-[#121214]/95 md:dark:bg-[#121214]/92 md:backdrop-blur-md border-b border-outline-variant/50 dark:border-outline-variant/80 shadow-[0_6px_24px_-10px_rgba(14,81,70,0.10)] dark:shadow-[0_8px_28px_-10px_rgba(0,0,0,0.58)]'
            : 'bg-surface/95 md:bg-surface/88 dark:bg-[#121214]/92 md:dark:bg-[#121214]/88 md:backdrop-blur-sm border-b border-transparent'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-12">
          <div className="flex items-center justify-between md:grid md:grid-cols-[1fr_auto_1fr] gap-2 sm:gap-4 h-16 md:h-20">
            {/* Left Section: Mobile Menu Toggle + Logo */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
                aria-expanded={mobileMenuOpen}
                style={{ borderRadius: '9999px' }}
                className="md:hidden size-8 sm:size-9 -ml-1 text-primary dark:text-[#f3f2ee] hover:bg-primary/[0.06] dark:hover:bg-white/[0.07] transition-colors cursor-pointer flex items-center justify-center active:scale-[0.96] [-webkit-tap-highlight-color:transparent]"
              >
                {mobileMenuOpen ? (
                  <X size={20} strokeWidth={1.9} absoluteStrokeWidth aria-hidden="true" />
                ) : (
                  <Menu size={20} strokeWidth={1.9} absoluteStrokeWidth aria-hidden="true" />
                )}
              </button>

              <Link
                to="/"
                className="flex items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary rounded-sm"
                onClick={() => setMobileMenuOpen(false)}
              >
                <BrandLogo variant={isDark ? 'dark' : 'light'} className="h-7 sm:h-9 md:h-10 w-auto" />
              </Link>
            </div>

            {/* Center Section: Minimal Editorial Links (Desktop) */}
            <div className="hidden md:flex items-center justify-center gap-8 lg:gap-10">
              <NavItem to="/" active={isActive('/')} icon={Home}>
                Inicio
              </NavItem>
              <NavItem to="/catalog" active={isActive('/catalog')} icon={BookOpen}>
                Catálogo
              </NavItem>
              <NavItem to="/library" active={isActive('/library')} icon={Bookmark}>
                Biblioteca
              </NavItem>
              <NavItem to="/comunidad" active={isActive('/comunidad')} icon={Users}>
                Comunidad
              </NavItem>
            </div>

            {/* Right Section: Streak Indicator (Auth) + Theme Toggle + Avatar Bubble / Login Button */}
            <div className="flex items-center justify-end gap-1.5 sm:gap-3 md:gap-4 shrink-0">
              {/* Indicador de racha diaria para usuarios registrados (sin fondo y no clickeable) */}
              {isAuthenticated && (
                <div
                  title={
                    streakStats.isActiveToday
                      ? `Racha activa: ${streakStats.currentStreak} ${streakStats.currentStreak === 1 ? 'día' : 'días'}`
                      : `Racha actual: ${streakStats.currentStreak} ${streakStats.currentStreak === 1 ? 'día' : 'días'}`
                  }
                  aria-label={`Racha de lectura: ${streakStats.currentStreak} ${streakStats.currentStreak === 1 ? 'día' : 'días'}`}
                  className="inline-flex items-center gap-1.5 px-1 select-none"
                >
                  <StreakFlameIcon isActive={streakStats.isActiveToday} size={22} />
                  <span
                    className={`font-hero-sans text-[14px] font-bold tabular-nums leading-none ${
                      streakStats.isActiveToday
                        ? 'text-[#ea580c] dark:text-[#fb923c]'
                        : 'text-[#647a74] dark:text-[#a1a1aa]'
                    }`}
                  >
                    {streakStats.currentStreak}
                  </span>
                </div>
              )}

              {/* Theme Mode Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                aria-pressed={isDark}
                title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                style={{ borderRadius: '9999px' }}
                className="size-8 sm:size-9 md:size-10 flex items-center justify-center text-on-surface-variant hover:text-primary dark:hover:text-[#edbd79] hover:bg-primary/[0.06] dark:hover:bg-white/[0.08] transition-[color,background-color,transform] duration-150 ease-out active:scale-[0.96] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [-webkit-tap-highlight-color:transparent]"
              >
                {isDark ? (
                  <Sun size={18} strokeWidth={1.85} absoluteStrokeWidth aria-hidden="true" />
                ) : (
                  <Moon size={18} strokeWidth={1.85} absoluteStrokeWidth aria-hidden="true" />
                )}
              </button>

              {/* Auth Area: Avatar Bubble + Dropdown OR Login Button */}
              {isAuthenticated ? (
                <div className="relative" ref={menuRef}>
                  <button
                    type="button"
                    onClick={() => setMenuOpen((prev) => !prev)}
                    aria-label="Abrir menú de usuario"
                    aria-expanded={menuOpen}
                    aria-haspopup="menu"
                    style={{ borderRadius: '9999px' }}
                    className={`relative size-9 md:size-10 flex items-center justify-center overflow-hidden bg-primary dark:bg-[#0e5146] text-secondary-light dark:text-[#edbd79] font-hero-display text-base font-semibold transition-[box-shadow,transform] duration-150 ease-out active:scale-[0.96] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [-webkit-tap-highlight-color:transparent] ${
                      menuOpen
                        ? 'ring-2 ring-secondary-dark ring-offset-2 ring-offset-surface shadow-[0_6px_18px_rgba(14,81,70,0.18)] dark:shadow-[0_6px_18px_rgba(0,0,0,0.45)]'
                        : 'ring-1 ring-primary/15 dark:ring-1 dark:ring-[#edbd79]/35 hover:ring-2 hover:ring-secondary/80 hover:ring-offset-2 hover:ring-offset-surface shadow-[0_2px_10px_rgba(14,81,70,0.12)] dark:shadow-[0_2px_12px_rgba(0,0,0,0.4)]'
                    }`}
                  >
                    {user?.profile_img ? (
                      <img
                        src={user.profile_img}
                        alt={user.name}
                        className="w-full h-full object-cover bg-surface-container-high"
                      />
                    ) : (
                      <span>{user?.name?.charAt(0)?.toUpperCase()}</span>
                    )}
                  </button>

                  {/* User Dropdown Menu */}
                  {menuOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 top-full mt-3 w-64 bg-white dark:bg-[#18181b] rounded-2xl shadow-[0_16px_42px_-8px_rgba(14,81,70,0.16),0_4px_14px_rgba(0,0,0,0.04)] dark:shadow-[0_18px_46px_-8px_rgba(0,0,0,0.68),0_4px_14px_rgba(0,0,0,0.35)] border border-outline-variant/60 dark:border-[#2e2e34] overflow-hidden z-50 animate-[dropdownIn_0.18s_ease]"
                    >
                      {/* User Header */}
                      <div className="px-5 py-4 bg-surface-container-low/80 dark:bg-[#1e1e22] border-b border-outline-variant/40 dark:border-[#2e2e34]/80">
                        <div className="flex items-center gap-3">
                          <div
                            style={{ borderRadius: '9999px' }}
                            className="size-11 shrink-0 bg-primary dark:bg-[#0e5146] flex items-center justify-center text-secondary-light dark:text-[#edbd79] dark:ring-1 dark:ring-[#edbd79]/35 font-hero-display font-semibold text-lg overflow-hidden"
                          >
                            {user?.profile_img ? (
                              <img
                                src={user.profile_img}
                                alt={user.name}
                                className="w-full h-full object-cover bg-surface-container-high"
                              />
                            ) : (
                              user?.name?.charAt(0)?.toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-headline font-bold text-primary dark:text-[#f3f2ee] text-sm">
                              {user?.name}
                            </p>
                            {isAdmin && (
                              <span
                                style={{ borderRadius: '9999px' }}
                                className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary dark:bg-[#0e5146] text-secondary-light dark:text-[#edbd79] dark:border-transparent text-[9px] font-hero-sans uppercase tracking-wider mt-1"
                              >
                                <span
                                  className="material-symbols-outlined text-[10px]"
                                  style={{ fontVariationSettings: "'FILL' 1" }}
                                >
                                  shield
                                </span>
                                Administrador
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Menu Items */}
                      <div className="py-1.5">
                        <DropdownItem
                          to={`/user/${user?.id}`}
                          icon="person"
                          onClick={() => setMenuOpen(false)}
                        >
                          Mi Perfil
                        </DropdownItem>

                        <DropdownItem
                          to="/library"
                          icon="bookmark"
                          onClick={() => setMenuOpen(false)}
                        >
                          Mi Biblioteca
                        </DropdownItem>

                        {isAdmin && (
                          <>
                            <div className="my-1.5 mx-4 border-b border-outline-variant/40 dark:border-outline-variant/75" />
                            <DropdownItem
                              to="/admin"
                              icon="dashboard"
                              highlight
                              onClick={() => setMenuOpen(false)}
                            >
                              Panel de Administración
                            </DropdownItem>
                          </>
                        )}
                      </div>

                      {/* Logout */}
                      <div className="border-t border-outline-variant/40 dark:border-outline-variant/80 py-1.5">
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full flex items-center gap-3 px-5 py-2.5 text-[#ba1a1a] dark:text-[#ff8a80] hover:bg-[#ffdad6]/35 dark:hover:bg-[#ff8a80]/12 transition-colors cursor-pointer group"
                        >
                          <span className="material-symbols-outlined text-lg group-hover:scale-110 transition-transform">
                            logout
                          </span>
                          <span className="font-hero-sans text-sm font-medium">Cerrar Sesión</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  to="/auth"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center justify-center px-2.5 sm:px-4 md:px-5 h-[30px] sm:h-9 md:h-10 rounded-lg sm:rounded-[10px] bg-primary hover:bg-[#166e5e] dark:hover:bg-[#f3cc90] text-white dark:text-[#161618] font-hero-sans text-[11px] sm:text-xs md:text-[13px] font-semibold tracking-normal sm:tracking-wide whitespace-nowrap shadow-[0_2px_8px_rgba(14,81,70,0.18)] dark:shadow-[0_4px_14px_rgba(0,0,0,0.45)] hover:shadow-[0_6px_16px_rgba(14,81,70,0.24)] dark:hover:shadow-[0_6px_18px_rgba(237,189,121,0.22)] transition-[background-color,box-shadow,transform] duration-150 ease-out active:scale-[0.96] [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  Iniciar sesión
                </Link>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Overlay - Left side drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed top-16 left-0 right-0 bottom-0 z-50 flex">
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 bg-[#18332f]/40 dark:bg-black/68 animate-[drawerBackdropIn_180ms_ease_both]"
            aria-hidden="true"
          />

          <aside className="relative z-10 w-[72%] max-w-[300px] h-full bg-surface dark:bg-[#121214] border-r border-outline-variant/60 dark:border-[#2e2e34] shadow-[8px_0_28px_rgba(14,81,70,0.14)] dark:shadow-[8px_0_36px_rgba(0,0,0,0.65)] flex flex-col overflow-y-auto overscroll-contain animate-[drawerSlideLeft_260ms_var(--ease-drawer)_both]">
            <div className="flex-1 flex flex-col items-stretch justify-start gap-1 px-4 py-6">
              <MobileNavItem to="/" active={isActive('/')} icon={Home} onClick={() => setMobileMenuOpen(false)}>
                Inicio
              </MobileNavItem>
              <MobileNavItem to="/catalog" active={isActive('/catalog')} icon={BookOpen} onClick={() => setMobileMenuOpen(false)}>
                Catálogo
              </MobileNavItem>
              <MobileNavItem to="/library" active={isActive('/library')} icon={Bookmark} onClick={() => setMobileMenuOpen(false)}>
                Biblioteca
              </MobileNavItem>
              <MobileNavItem to="/comunidad" active={isActive('/comunidad')} icon={Users} onClick={() => setMobileMenuOpen(false)}>
                Comunidad
              </MobileNavItem>
              {isAuthenticated && (
                <>
                  <div className="my-2 border-b border-outline-variant/50 dark:border-outline-variant/80" />
                  <MobileNavItem
                    to={`/user/${user?.id}`}
                    active={isActive(`/user/${user?.id}`)}
                    icon={User}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Mi Perfil
                  </MobileNavItem>
                  {isAdmin && (
                    <MobileNavItem to="/admin" active={isActive('/admin')} icon={LayoutDashboard} onClick={() => setMobileMenuOpen(false)}>
                      Panel de Administración
                    </MobileNavItem>
                  )}
                </>
              )}
            </div>

            <div className="px-4 py-5 border-t border-outline-variant/50 dark:border-outline-variant/80">
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-[#ba1a1a]/30 dark:border-[#ff8a80]/35 text-[#ba1a1a] dark:text-[#ff8a80] rounded-[10px] font-hero-sans text-xs font-semibold hover:bg-[#ffdad6]/40 dark:hover:bg-[#ff8a80]/12 transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-base">logout</span>
                  <span>Cerrar sesión</span>
                </button>
              ) : (
                <Link
                  to="/auth"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full flex items-center justify-center px-4 py-2.5 bg-primary hover:bg-[#166e5e] dark:hover:bg-[#f3cc90] text-white dark:text-[#161618] rounded-[10px] font-hero-sans text-xs font-semibold transition-colors"
                >
                  Iniciar sesión
                </Link>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  )
}

function NavItem({ to, active, icon: Icon, children }) {
  return (
    <Link
      to={to}
      className={`relative inline-flex items-center gap-2 font-hero-sans text-[15.5px] transition-colors duration-200 py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary rounded-xs ${
        active
          ? 'text-primary dark:text-[#edbd79] font-semibold'
          : 'text-on-surface-variant/75 dark:text-on-surface-variant font-medium hover:text-primary dark:hover:text-[#f3f2ee]'
      }`}
    >
      {Icon && (
        <Icon
          size={17}
          strokeWidth={active ? 2.1 : 1.75}
          absoluteStrokeWidth
          aria-hidden="true"
        />
      )}
      <span>{children}</span>
    </Link>
  )
}

function MobileNavItem({ to, active, icon: Icon, children, onClick }) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className={`w-full flex items-center gap-3 text-left px-4 py-3 font-hero-sans text-[15px] transition-colors rounded-xl ${
        active
          ? 'bg-primary/[0.08] dark:bg-[#edbd79]/14 text-primary dark:text-[#edbd79] font-semibold'
          : 'text-on-surface-variant/80 dark:text-on-surface-variant font-medium hover:text-primary dark:hover:text-[#f3f2ee] hover:bg-primary/[0.05] dark:hover:bg-white/[0.06]'
      }`}
    >
      {Icon && (
        <Icon
          size={18}
          strokeWidth={active ? 2.1 : 1.75}
          absoluteStrokeWidth
          aria-hidden="true"
        />
      )}
      <span>{children}</span>
    </Link>
  )
}

function DropdownItem({ to, icon, children, onClick, highlight }) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className={`flex items-center gap-3 px-5 py-2.5 transition-colors duration-150 group ${
        highlight
          ? 'text-primary dark:text-[#edbd79] hover:bg-secondary-container/40 dark:hover:bg-[#edbd79]/12'
          : 'text-primary dark:text-[#f3f2ee] hover:bg-surface-container-low dark:hover:bg-[#252529]'
      }`}
    >
      <span
        className={`material-symbols-outlined text-lg transition-transform duration-150 group-hover:scale-110 ${
          highlight ? 'text-secondary-dark' : 'text-outline dark:text-on-surface-variant'
        }`}
      >
        {icon}
      </span>
      <span className={`font-hero-sans text-sm ${highlight ? 'font-semibold' : 'font-medium'}`}>
        {children}
      </span>
      {highlight && (
        <span className="ml-auto material-symbols-outlined text-sm text-secondary-dark">
          arrow_forward
        </span>
      )}
    </Link>
  )
}
