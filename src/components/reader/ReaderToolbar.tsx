import { Book } from '../../types/book.types'
import { useSettingsStore } from '../../stores/settings.store'

interface ReaderToolbarProps {
  book: Book
  onBack: () => void
  onToggleToc: () => void
  isTocOpen: boolean
  onToggleAnnotations: () => void
  isAnnotationsOpen: boolean
  highlightCount: number
}

export function ReaderToolbar({
  book,
  onBack,
  onToggleToc,
  isTocOpen,
  onToggleAnnotations,
  isAnnotationsOpen,
  highlightCount
}: ReaderToolbarProps) {
  const { theme, setTheme, fontSize, setFontSize } = useSettingsStore()

  return (
    <header className="flex items-center justify-between px-4 py-3 bg-card/80 backdrop-blur-xl
                       border-b border-border/50 animate-fade-in">
      {/* Left section */}
      <div className="flex items-center gap-1">
        <button
          onClick={onBack}
          className="p-2.5 rounded-xl text-muted-foreground hover:text-foreground
                     hover:bg-muted transition-all duration-200"
          title="Kitaplığa Dön"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <div className="w-px h-6 bg-border/50 mx-1" />

        <button
          onClick={onToggleToc}
          className={`p-2.5 rounded-xl transition-all duration-200
                     ${isTocOpen
                       ? 'bg-primary/10 text-primary'
                       : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                     }`}
          title="İçindekiler"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M4 6h16M4 10h16M4 14h10M4 18h7" />
          </svg>
        </button>

        <button
          onClick={onToggleAnnotations}
          className={`relative p-2.5 rounded-xl transition-all duration-200
                     ${isAnnotationsOpen
                       ? 'bg-primary/10 text-primary'
                       : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                     }`}
          title="Notlarım"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
          </svg>
          {highlightCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-primary text-primary-foreground
                             text-[10px] font-medium rounded-full flex items-center justify-center">
              {highlightCount > 9 ? '9+' : highlightCount}
            </span>
          )}
        </button>
      </div>

      {/* Center - Book title */}
      <div className="flex-1 text-center px-4">
        <h2 className="text-sm font-medium text-foreground/80 truncate max-w-md mx-auto"
            title={book.title}>
          {book.title}
        </h2>
      </div>

      {/* Right section */}
      <div className="flex items-center gap-2">
        {/* Font Size Control */}
        <div className="flex items-center bg-muted/50 rounded-xl p-1">
          <button
            onClick={() => setFontSize(Math.max(80, fontSize - 10))}
            className="w-8 h-8 flex items-center justify-center rounded-lg
                       text-muted-foreground hover:text-foreground hover:bg-background
                       transition-all duration-200 text-sm"
            title="Küçült"
          >
            A-
          </button>
          <span className="w-10 text-center text-xs text-muted-foreground font-medium">
            {fontSize}%
          </span>
          <button
            onClick={() => setFontSize(Math.min(200, fontSize + 10))}
            className="w-8 h-8 flex items-center justify-center rounded-lg
                       text-muted-foreground hover:text-foreground hover:bg-background
                       transition-all duration-200 text-base"
            title="Büyüt"
          >
            A+
          </button>
        </div>

        {/* Theme Selector */}
        <div className="flex items-center bg-muted/50 rounded-xl p-1 gap-0.5">
          <button
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200
                       ${theme === 'light'
                         ? 'bg-background shadow-sm text-foreground'
                         : 'text-muted-foreground hover:text-foreground'
                       }`}
            onClick={() => setTheme('light')}
            title="Açık Tema"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="5" strokeWidth={1.5} />
              <path strokeLinecap="round" strokeWidth={1.5}
                    d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
            </svg>
          </button>
          <button
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200
                       ${theme === 'sepia'
                         ? 'bg-background shadow-sm text-foreground'
                         : 'text-muted-foreground hover:text-foreground'
                       }`}
            onClick={() => setTheme('sepia')}
            title="Sepya Tema"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </button>
          <button
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200
                       ${theme === 'dark'
                         ? 'bg-background shadow-sm text-foreground'
                         : 'text-muted-foreground hover:text-foreground'
                       }`}
            onClick={() => setTheme('dark')}
            title="Koyu Tema"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                    d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  )
}
