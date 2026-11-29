import { Link } from 'react-router-dom'
import { useSEO } from '../hooks/useSEO'

export default function NotFound() {
  useSEO({
    title: '404 — Página no encontrada',
    description: 'La página que buscás no existe en BookReview.',
    noindex: true,
  })
  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center px-6 bg-surface-container-low dark:bg-[#121214]">
      <span className="material-symbols-outlined text-9xl text-primary/20 dark:text-[#edbd79]/25 mb-6 block">
        library_books
      </span>
      <h1 className="text-6xl md:text-8xl font-black font-headline tracking-tighter text-primary dark:text-[#f3f2ee] mb-4">
        404
      </h1>
      <h2 className="text-2xl md:text-3xl font-headline font-bold text-secondary-dark dark:text-[#edbd79] mb-6">
        Parece que este libro no está en nuestra biblioteca
      </h2>
      <p className="text-lg text-on-surface-variant font-body max-w-md mx-auto mb-10">
        La página que estás buscando no existe, ha sido movida o está temporalmente inaccesible.
      </p>
      
      <div className="flex flex-col sm:flex-row gap-4">
        <Link
          to="/"
          className="px-8 py-3 bg-primary hover:bg-[#166e5e] dark:bg-[#edbd79] dark:hover:bg-[#f3cc90] text-on-primary dark:text-[#161618] font-label uppercase tracking-widest text-xs font-bold rounded shadow-lg hover:shadow-xl hover:scale-105 transition-all cursor-pointer flex items-center justify-center gap-2"
        >
          <span className="material-symbols-outlined text-sm">home</span>
          Volver al Inicio
        </Link>
        <Link
          to="/catalog"
          className="px-8 py-3 border border-outline dark:border-[#2e2e34] dark:bg-[#18181b] text-secondary-dark dark:text-[#edbd79] font-label uppercase tracking-widest text-xs font-bold rounded hover:bg-surface-container dark:hover:bg-[#252529] dark:hover:border-[#edbd79]/50 hover:text-primary dark:hover:text-[#f3cc90] transition-all cursor-pointer flex items-center justify-center gap-2"
        >
          <span className="material-symbols-outlined text-sm">search</span>
          Explorar Catálogo
        </Link>
      </div>
    </div>
  )
}
