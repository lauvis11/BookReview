import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, X } from 'lucide-react'
import { getBooks } from '../../api/books'

export default function SearchBar({
  onSearch,
  initialQuery = '',
  activeGenre = '',
  className = '',
}) {
  const [query, setQuery] = useState(initialQuery)
  const [results, setResults] = useState([])
  const [showDropdown, setShowDropdown] = useState(false)
  const dropdownRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    const trimmed = query.trim()
    if (!trimmed) {
      return
    }

    let cancelled = false
    const timeoutId = setTimeout(async () => {
      try {
        const requestParams = { q: trimmed, limit: 5 }
        if (activeGenre) {
          requestParams.genre = activeGenre
        }
        const res = await getBooks(requestParams)
        if (!cancelled) {
          setResults(Array.isArray(res.data) ? res.data.slice(0, 4) : [])
          setShowDropdown(true)
        }
      } catch {
        if (!cancelled) setResults([])
      }
    }, 300)

    return () => {
      cancelled = true
      clearTimeout(timeoutId)
    }
  }, [query, activeGenre])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setShowDropdown(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  const handleSubmit = (e) => {
    e.preventDefault()
    setShowDropdown(false)
    const trimmed = query.trim()
    onSearch(trimmed ? { q: trimmed } : {})
  }

  const handleClear = () => {
    setQuery('')
    setResults([])
    setShowDropdown(false)
    onSearch({})
  }

  const handleResultClick = (bookId) => {
    setShowDropdown(false)
    navigate(`/books/${bookId}`)
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`relative w-full ${className}`}
      ref={dropdownRef}
    >
      <div className="flex items-center rounded-xl bg-white dark:bg-[#18181b] border border-outline-variant/80 dark:border-[#2e2e34] pl-3 pr-1 py-1 h-11 shadow-[0_6px_20px_-6px_rgba(14,81,70,0.08)] dark:shadow-[0_8px_22px_-6px_rgba(0,0,0,0.45)] transition-[border-color,box-shadow] duration-200 focus-within:border-primary/45 dark:focus-within:border-[#edbd79]/70 focus-within:shadow-[0_10px_26px_-6px_rgba(14,81,70,0.14)] dark:focus-within:shadow-[0_10px_28px_-6px_rgba(0,0,0,0.58)]">
        <Search
          size={15.5}
          strokeWidth={1.9}
          absoluteStrokeWidth
          aria-hidden="true"
          className="text-outline dark:text-[#71717a] shrink-0"
        />
        <input
          className="min-w-0 flex-1 bg-transparent hover:bg-transparent! px-2.5 font-hero-sans text-sm text-primary dark:text-[#f3f2ee] outline-none! focus:outline-none! focus-visible:outline-none! focus:translate-y-0! placeholder:text-outline dark:placeholder:text-[#71717a]"
          placeholder="Buscar por libro, autor o editorial..."
          type="text"
          value={query}
          onChange={(e) => {
            const next = e.target.value
            setQuery(next)
            if (!next.trim()) {
              setResults([])
              setShowDropdown(false)
            }
          }}
          onFocus={() => {
            if (query.trim() && results.length > 0) setShowDropdown(true)
          }}
        />
        {query && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Limpiar búsqueda"
            className="p-1.5 mr-0.5 text-outline dark:text-[#71717a] hover:text-primary dark:hover:text-[#f3f2ee] transition-[color,transform] duration-150 ease-out enabled:active:scale-[0.96] cursor-pointer [-webkit-tap-highlight-color:transparent]"
          >
            <X size={14.5} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
          </button>
        )}
        <button
          type="submit"
          className="h-full px-3.5 rounded-[8px] bg-primary dark:bg-[#edbd79] hover:bg-primary-container dark:hover:bg-[#f3cc90] text-white dark:text-[#161618] font-hero-sans text-xs font-semibold transition-[background-color,transform] duration-150 ease-out enabled:active:scale-[0.96] cursor-pointer shrink-0 [-webkit-tap-highlight-color:transparent]"
        >
          Buscar
        </button>
      </div>

      {/* Autocomplete Dropdown */}
      {showDropdown && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-[#18181b] rounded-2xl shadow-[0_18px_40px_rgba(24,51,47,0.16)] dark:shadow-[0_20px_48px_rgba(0,0,0,0.68)] border border-outline-variant/50 dark:border-[#2e2e34] overflow-hidden z-50 animate-[dropdownIn_180ms_var(--ease-out-strong)_both]">
          <ul className="divide-y divide-surface-container-low dark:divide-[#2e2e34]/70 max-h-80 overflow-y-auto overscroll-contain">
            {results.map((book) => (
              <li key={book.id}>
                <button
                  type="button"
                  onClick={() => handleResultClick(book.id)}
                  className="w-full px-4 py-3 hover:bg-surface-container-low dark:hover:bg-[#252529] cursor-pointer transition-colors duration-150 flex items-center gap-3.5 text-left"
                >
                  <div className="w-9 h-12 bg-[#eae6da] dark:bg-[#252529] rounded-[4px] overflow-hidden shrink-0">
                    {book.img ? (
                      <img
                        src={book.img}
                        alt={book.title}
                        className="w-full h-full object-cover outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs">📖</div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-hero-sans font-semibold text-primary dark:text-[#f3f2ee] truncate text-sm">
                      {book.title}
                    </p>
                    <p className="font-hero-sans text-xs text-on-surface-variant dark:text-[#a1a1aa] truncate">
                      {Array.isArray(book.author) ? book.author.join(', ') : book.author}
                    </p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </form>
  )
}
