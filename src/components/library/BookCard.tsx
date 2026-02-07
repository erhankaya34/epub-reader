import { useState } from 'react'
import { Book } from '../../types/book.types'

// Format last read time
function formatLastRead(date: Date | string): string {
  const d = new Date(date)
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'Az önce'
  if (diffMins < 60) return `${diffMins} dakika önce`
  if (diffHours < 24) return `${diffHours} saat önce`
  if (diffDays < 7) return `${diffDays} gün önce`

  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })
}

interface BookCardProps {
  book: Book
  onClick: () => void
  onDelete: (id: string) => void
}

export function BookCard({ book, onClick, onDelete }: BookCardProps) {
  const [showMenu, setShowMenu] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (confirmDelete) {
      onDelete(book.id)
      setConfirmDelete(false)
      setShowMenu(false)
    } else {
      setConfirmDelete(true)
      setTimeout(() => setConfirmDelete(false), 3000)
    }
  }

  const handleMenuClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    setShowMenu(!showMenu)
    setConfirmDelete(false)
  }

  return (
    <div className="relative group">
      <button
        onClick={onClick}
        className="w-full flex flex-col text-left hover-lift rounded-2xl overflow-hidden
                   bg-card/50 hover:bg-card border border-transparent hover:border-border/50"
      >
        {/* Cover */}
        <div className="aspect-[2/3] relative overflow-hidden rounded-t-2xl">
          {book.coverPath && book.coverPath.startsWith('data:') ? (
            <img
              src={book.coverPath}
              alt={book.title}
              className="w-full h-full object-cover transition-transform duration-500
                         group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full relative overflow-hidden">
              {/* Aesthetic gradient background */}
              <div className="absolute inset-0 bg-gradient-to-br from-amber-100 via-orange-50 to-rose-100
                              dark:from-amber-900/40 dark:via-orange-900/30 dark:to-rose-900/40" />

              {/* Book spine effect */}
              <div className="absolute left-0 top-0 bottom-0 w-4 bg-gradient-to-r from-black/10 to-transparent" />
              <div className="absolute left-3 top-0 bottom-0 w-px bg-black/10" />

              {/* Decorative pattern */}
              <div className="absolute inset-0 opacity-[0.03]"
                   style={{
                     backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                   }}
              />

              {/* Content */}
              <div className="relative h-full flex flex-col items-center justify-center p-4 text-center">
                <div className="w-12 h-12 rounded-full bg-white/60 dark:bg-white/10 backdrop-blur-sm
                                flex items-center justify-center mb-3 shadow-sm">
                  <svg
                    className="w-6 h-6 text-amber-700/60 dark:text-amber-300/60"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                    />
                  </svg>
                </div>
                <span className="text-xs text-amber-900/70 dark:text-amber-100/70 line-clamp-3 px-2
                                 font-medium leading-relaxed">
                  {book.title}
                </span>
              </div>

              {/* Subtle page edge effect */}
              <div className="absolute right-0 top-2 bottom-2 w-1 bg-gradient-to-l from-black/5 to-transparent" />
            </div>
          )}

          {/* Progress indicator on cover */}
          {book.progress !== undefined && book.progress > 0 && (
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/20">
              <div
                className="h-full bg-white/90 transition-all duration-500"
                style={{ width: `${book.progress * 100}%` }}
              />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="p-4 space-y-1.5">
          <h3
            className="font-medium text-sm leading-snug line-clamp-2 text-foreground/90
                       group-hover:text-foreground transition-colors"
            title={book.title}
          >
            {book.title}
          </h3>

          {book.author && (
            <p className="text-xs text-muted-foreground line-clamp-1">
              {book.author}
            </p>
          )}

          {book.progress !== undefined && book.progress > 0 ? (
            <div className="pt-2 space-y-2">
              {/* Progress bar */}
              <div>
                <div className="flex items-center justify-between text-[10px] text-muted-foreground mb-1">
                  <span className="flex items-center gap-1">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                    </svg>
                    Kaldığın yer
                  </span>
                  <span className="font-medium">{Math.round(book.progress * 100)}%</span>
                </div>
                <div className="progress-cozy">
                  <div
                    className="progress-cozy-fill"
                    style={{ width: `${book.progress * 100}%` }}
                  />
                </div>
              </div>

              {/* Last read time */}
              {book.lastOpenedAt && (
                <p className="text-[10px] text-muted-foreground/70">
                  {formatLastRead(book.lastOpenedAt)}
                </p>
              )}

              {/* Continue reading indicator */}
              <div className="flex items-center gap-1.5 text-xs text-primary font-medium
                             opacity-0 group-hover:opacity-100 transition-opacity">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Okumaya devam et
              </div>
            </div>
          ) : (
            <div className="pt-2">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground
                             opacity-0 group-hover:opacity-100 transition-opacity">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
                Okumaya başla
              </div>
            </div>
          )}
        </div>
      </button>

      {/* Menu Button */}
      <button
        onClick={handleMenuClick}
        className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/40 backdrop-blur-sm
                   flex items-center justify-center text-white opacity-0 group-hover:opacity-100
                   transition-opacity hover:bg-black/60"
      >
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
          <circle cx="12" cy="6" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="12" cy="18" r="2" />
        </svg>
      </button>

      {/* Dropdown Menu */}
      {showMenu && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => {
              setShowMenu(false)
              setConfirmDelete(false)
            }}
          />
          <div className="absolute top-12 right-2 z-50 bg-card border border-border rounded-xl shadow-xl
                          py-1 min-w-[140px] animate-scale-in">
            <button
              onClick={handleDelete}
              className={`w-full px-4 py-2 text-left text-sm flex items-center gap-2
                         transition-colors ${confirmDelete
                           ? 'bg-red-500 text-white'
                           : 'text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10'
                         }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              {confirmDelete ? 'Emin misin?' : 'Sil'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
