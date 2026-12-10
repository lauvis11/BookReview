import { useEffect } from 'react'
import { motion as Motion } from 'motion/react'
import { Check, Loader2, Mail, User, X } from 'lucide-react'
import { PREDEFINED_AVATARS } from '../../utils/avatars'

export default function EditProfileModal({
  requireProfileName = false,
  profileName,
  setProfileName,
  nameError,
  setNameError,
  profileImg,
  setProfileImg,
  bio,
  setBio,
  recoveryEmail,
  setRecoveryEmail,
  emailError,
  setEmailError,
  savingProfile = false,
  onClose,
  onSave,
}) {
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !requireProfileName && !savingProfile) {
        onClose?.()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, requireProfileName, savingProfile])

  const handleSubmit = (event) => {
    event.preventDefault()
    onSave?.()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <Motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2, ease: [0.215, 0.61, 0.355, 1] }}
        onClick={() => {
          if (!requireProfileName && !savingProfile) onClose?.()
        }}
        className="absolute inset-0 bg-[#0c1412]/45 dark:bg-black/70 backdrop-blur-[4px]"
        aria-hidden="true"
      />

      <Motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-profile-modal-title"
        initial={{ opacity: 0, scale: 0.97, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{
          opacity: 0,
          scale: 0.98,
          y: -8,
          transition: { duration: 0.15, ease: [0.33, 0.17, 0.67, 0.5] },
        }}
        transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
        className="relative z-10 w-full max-w-[540px] rounded-[20px] bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-[#2e2e34] shadow-[0_24px_64px_-16px_rgba(12,20,18,0.28)] dark:shadow-[0_24px_64px_-12px_rgba(0,0,0,0.72)] overflow-hidden"
      >
        {/* Cabecera limpia sin bloque oscuro pesado */}
        <div className="px-6 pt-5 pb-4 border-b border-black/[0.06] dark:border-white/[0.07] flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2
              id="edit-profile-modal-title"
              className="font-hero-display text-[26px] font-semibold tracking-[-0.02em] text-[#152e29] dark:text-[#f3f2ee] leading-tight"
            >
              {requireProfileName ? 'Completá tu perfil' : 'Editar perfil'}
            </h2>
            <p className="mt-1 font-hero-sans text-[13px] text-[#5c726c] dark:text-[#a1a1aa]">
              {requireProfileName
                ? 'Elegí cómo querés aparecer en BookReview para continuar.'
                : 'Actualizá tu nombre visible, avatar, biografía o correo de acceso.'}
            </p>
          </div>

          {!requireProfileName && (
            <button
              type="button"
              onClick={onClose}
              disabled={savingProfile}
              aria-label="Cerrar ventana"
              style={{ borderRadius: '9999px' }}
              className="size-8 shrink-0 inline-flex items-center justify-center text-[#5c726c] hover:text-[#152e29] hover:bg-black/[0.05] dark:text-[#a1a1aa] dark:hover:text-[#f3f2ee] dark:hover:bg-white/[0.08] transition-[background-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96] [-webkit-tap-highlight-color:transparent] cursor-pointer"
            >
              <X size={16} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Formulario con scroll contenido */}
        <form onSubmit={handleSubmit}>
          <div className="px-6 py-5 space-y-5 max-h-[70vh] overflow-y-auto overscroll-contain">
            {/* Nombre de perfil */}
            <div>
              <label
                htmlFor="profile-display-name"
                className="block font-hero-sans text-[13px] font-medium text-[#152e29] dark:text-[#f3f2ee] mb-1.5"
              >
                Nombre de perfil{requireProfileName ? ' *' : ''}
              </label>
              <div className="relative flex items-center">
                <User
                  size={15}
                  strokeWidth={1.85}
                  absoluteStrokeWidth
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 text-[#738781] dark:text-[#71717a]"
                />
                <input
                  id="profile-display-name"
                  type="text"
                  value={profileName}
                  onChange={(e) => {
                    setProfileName(e.target.value)
                    setNameError('')
                  }}
                  maxLength={50}
                  autoFocus={requireProfileName}
                  placeholder="Tu nombre visible (3 a 50 caracteres)"
                  style={{ outline: 'none' }}
                  className={`w-full h-11 rounded-[12px] pl-10 pr-3.5 font-hero-sans text-[14px] text-[#152e29] dark:text-[#f3f2ee] placeholder:text-[#7a8f89] dark:placeholder:text-[#71717a] bg-[#f6f4ed]/85 dark:bg-[#1e1e22] border transition-[background-color,border-color] duration-150 outline-none! focus:outline-none! focus-visible:outline-none! ${
                    nameError
                      ? 'border-[#b42318] dark:border-[#ff8a80] focus:bg-white dark:focus:bg-[#252529]'
                      : 'border-black/[0.09] dark:border-[#2e2e34] focus:border-[#0e5146] dark:focus:border-[#edbd79] focus:bg-white dark:focus:bg-[#252529]'
                  }`}
                />
              </div>
              {nameError && (
                <p role="alert" className="mt-1.5 font-hero-sans text-[12px] text-[#b42318] dark:text-[#ff8a80]">
                  {nameError}
                </p>
              )}
            </div>

            {/* Selector de avatar */}
            <div>
              <span className="block font-hero-sans text-[13px] font-medium text-[#152e29] dark:text-[#f3f2ee] mb-2.5">
                Elegí tu avatar
              </span>
              <div className="flex flex-wrap gap-3 justify-center sm:justify-start">
                {PREDEFINED_AVATARS.map((avatar, index) => {
                  const selected = profileImg === avatar
                  return (
                    <button
                      key={avatar}
                      type="button"
                      onClick={() => setProfileImg(avatar)}
                      aria-pressed={selected}
                      aria-label={`Seleccionar avatar ${index + 1}`}
                      style={{ borderRadius: '9999px' }}
                      className={`relative size-14 shrink-0 transition-[transform,opacity,box-shadow] duration-150 ease-out enabled:active:scale-[0.96] [-webkit-tap-highlight-color:transparent] cursor-pointer ${
                        selected
                          ? 'ring-2 ring-[#0e5146] dark:ring-[#edbd79] ring-offset-2 ring-offset-white dark:ring-offset-[#18181b] opacity-100 scale-[1.04]'
                          : 'opacity-75 hover:opacity-100 hover:scale-[1.03]'
                      }`}
                    >
                      <img
                        src={avatar}
                        alt={`Avatar ${index + 1}`}
                        style={{ borderRadius: '9999px' }}
                        className="w-full h-full object-cover bg-[#eae6da] dark:bg-[#252529] outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
                      />
                      {selected && (
                        <span
                          style={{ borderRadius: '9999px' }}
                          className="absolute -bottom-0.5 -right-0.5 size-5 bg-[#0e5146] dark:bg-[#edbd79] text-white dark:text-[#161618] flex items-center justify-center ring-2 ring-white dark:ring-[#18181b]"
                        >
                          <Check size={11} strokeWidth={2.75} absoluteStrokeWidth aria-hidden="true" />
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Biografía */}
            <div>
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <label
                  htmlFor="profile-bio"
                  className="block font-hero-sans text-[13px] font-medium text-[#152e29] dark:text-[#f3f2ee]"
                >
                  Biografía
                </label>
                <span className="font-hero-sans text-[12px] text-[#738781] dark:text-[#71717a] tabular-nums">
                  {bio.length} / 300
                </span>
              </div>
              <textarea
                id="profile-bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={3}
                maxLength={300}
                placeholder="Contá qué géneros disfrutás o qué tipo de lecturas buscás..."
                style={{ outline: 'none' }}
                className="w-full rounded-[12px] bg-[#f6f4ed]/85 dark:bg-[#1e1e22] focus:bg-white dark:focus:bg-[#252529] text-[#152e29] dark:text-[#f3f2ee] placeholder:text-[#7a8f89] dark:placeholder:text-[#71717a] border border-black/[0.09] dark:border-[#2e2e34] focus:border-[#0e5146] dark:focus:border-[#edbd79] font-hero-sans text-[14px] leading-relaxed p-3.5 resize-none transition-[background-color,border-color] duration-150 outline-none! focus:outline-none! focus-visible:outline-none!"
              />
            </div>

            {/* Correo de recuperación */}
            {!requireProfileName && (
              <div>
                <label
                  htmlFor="profile-recovery-email"
                  className="block font-hero-sans text-[13px] font-medium text-[#152e29] dark:text-[#f3f2ee] mb-1.5"
                >
                  Correo electrónico
                </label>
                <div className="relative flex items-center">
                  <Mail
                    size={15}
                    strokeWidth={1.85}
                    absoluteStrokeWidth
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 text-[#738781] dark:text-[#71717a]"
                  />
                  <input
                    id="profile-recovery-email"
                    type="email"
                    value={recoveryEmail}
                    onChange={(e) => {
                      setRecoveryEmail(e.target.value)
                      setEmailError('')
                    }}
                    placeholder="tu@correo.com"
                    style={{ outline: 'none' }}
                    className={`w-full h-11 rounded-[12px] pl-10 pr-3.5 font-hero-sans text-[14px] text-[#152e29] dark:text-[#f3f2ee] placeholder:text-[#7a8f89] dark:placeholder:text-[#71717a] bg-[#f6f4ed]/85 dark:bg-[#1e1e22] border transition-[background-color,border-color] duration-150 outline-none! focus:outline-none! focus-visible:outline-none! ${
                      emailError
                        ? 'border-[#b42318] dark:border-[#ff8a80] focus:bg-white dark:focus:bg-[#252529]'
                        : 'border-black/[0.09] dark:border-[#2e2e34] focus:border-[#0e5146] dark:focus:border-[#edbd79] focus:bg-white dark:focus:bg-[#252529]'
                    }`}
                  />
                </div>
                {emailError && (
                  <p role="alert" className="mt-1.5 font-hero-sans text-[12px] text-[#b42318] dark:text-[#ff8a80]">
                    {emailError}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Pie de acciones */}
          <div className="px-6 py-4 bg-[#f8f6f0] dark:bg-[#141417] border-t border-black/[0.06] dark:border-white/[0.07] flex items-center justify-end gap-2.5">
            {!requireProfileName && (
              <button
                type="button"
                onClick={onClose}
                disabled={savingProfile}
                className="h-10 px-4 rounded-[10px] font-hero-sans text-[13px] font-medium text-[#5c726c] hover:text-[#152e29] hover:bg-black/[0.05] dark:text-[#a1a1aa] dark:hover:text-[#f3f2ee] dark:hover:bg-white/[0.06] transition-[background-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96] [-webkit-tap-highlight-color:transparent] cursor-pointer"
              >
                Cancelar
              </button>
            )}
            <button
              type="submit"
              disabled={savingProfile}
              className="h-10 ps-4 pe-5 rounded-[10px] bg-[#0e5146] hover:bg-[#146c5c] dark:bg-[#edbd79] dark:hover:bg-[#f3cc90] text-white dark:text-[#161618] font-hero-sans text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition-[background-color,opacity,transform] duration-150 ease-out enabled:active:scale-[0.96] disabled:opacity-50 disabled:cursor-not-allowed [-webkit-tap-highlight-color:transparent] cursor-pointer"
            >
              {savingProfile ? (
                <>
                  <Loader2 size={15} strokeWidth={2} absoluteStrokeWidth className="animate-spin" aria-hidden="true" />
                  <span>Guardando...</span>
                </>
              ) : (
                <span>{requireProfileName ? 'Guardar y continuar' : 'Guardar cambios'}</span>
              )}
            </button>
          </div>
        </form>
      </Motion.div>
    </div>
  )
}
