import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLibraryStore } from '../stores/library.store'
import { useAnnotationsStore } from '../stores/annotations.store'
import { BookCard } from '../components/library/BookCard'

export function LibraryPage() {
  const navigate = useNavigate()
  const { books, addBook, removeBook, loadBooks, refreshCovers } = useLibraryStore()
  const { removeAllForBook } = useAnnotationsStore()
  const [isLoading, setIsLoading] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [toast, setToast] = useState<{ message: string; type: 'error' | 'success' } | null>(null)

  useEffect(() => {
    loadBooks()
  }, [loadBooks])

  // Refresh covers for books with old file:// paths or missing covers
  const hasRefreshedCovers = useRef(false)
  useEffect(() => {
    if (hasRefreshedCovers.current || books.length === 0) return

    const needsRefresh = books.some(
      (book) => !book.coverPath || book.coverPath.startsWith('file://')
    )
    if (needsRefresh) {
      hasRefreshedCovers.current = true
      refreshCovers()
    }
  }, [books, refreshCovers])

  const showToast = (message: string, type: 'error' | 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const handleOpenFile = async () => {
    setIsLoading(true)
    try {
      const filePaths = await window.electron.openFileDialog()
      for (const filePath of filePaths) {
        const result = await addBook(filePath)
        if (!result.success && result.reason) {
          showToast(result.reason, 'error')
        }
      }
    } catch (error) {
      console.error('Error opening file:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleOpenBook = (bookId: string) => {
    navigate(`/reader/${bookId}`)
  }

  const handleDeleteBook = (bookId: string) => {
    removeBook(bookId)
    removeAllForBook(bookId)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => {
    setIsDragging(false)
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)

    const files = Array.from(e.dataTransfer.files)
    const epubFiles = files.filter((file) => file.name.toLowerCase().endsWith('.epub'))

    if (epubFiles.length === 0) {
      showToast('Sadece EPUB dosyaları destekleniyor', 'error')
      return
    }

    setIsLoading(true)
    try {
      for (const file of epubFiles) {
        // Get file path - note: this only works in Electron
        const filePath = (file as any).path
        if (filePath) {
          const result = await addBook(filePath)
          if (!result.success && result.reason) {
            showToast(result.reason, 'error')
          }
        }
      }
    } catch (error) {
      console.error('Error adding dropped files:', error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div
      className="h-full flex flex-col grain"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Minimal Header */}
      <header className="px-8 pt-8 pb-6">
        <div className="max-w-7xl mx-auto flex items-end justify-between">
          <div className="animate-fade-in">
            <p className="text-sm text-muted-foreground mb-1 tracking-wide">Hoş geldin</p>
            <h1 className="text-3xl font-semibold tracking-tight">Kitaplığın</h1>
          </div>
          <button
            onClick={handleOpenFile}
            disabled={isLoading}
            className="btn-cozy animate-fade-in"
            style={{ animationDelay: '0.1s' }}
          >
            {isLoading ? (
              <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            )}
            <span>Kitap Ekle</span>
          </button>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-auto px-8 pb-8">
        <div className="max-w-7xl mx-auto">
          {books.length === 0 ? (
            <div
              className={`
                h-[60vh] flex flex-col items-center justify-center rounded-3xl
                border-2 border-dashed transition-all duration-300
                ${isDragging
                  ? 'border-primary bg-primary/5 scale-[1.01]'
                  : 'border-border/50 hover:border-border'
                }
              `}
            >
              <div className="text-center animate-fade-in">
                <div className="relative mb-6">
                  <div className="w-20 h-28 rounded-lg bg-gradient-to-br from-primary/20 to-primary/5
                                  border border-primary/20 mx-auto transform -rotate-6" />
                  <div className="w-20 h-28 rounded-lg bg-gradient-to-br from-primary/30 to-primary/10
                                  border border-primary/30 mx-auto absolute top-2 left-1/2 -translate-x-1/2
                                  transform rotate-3" />
                </div>

                <h2 className="text-xl font-medium mb-2 text-foreground/80">
                  Kitaplığın henüz boş
                </h2>
                <p className="text-muted-foreground mb-6 max-w-sm">
                  EPUB dosyalarını sürükle bırak veya "Kitap Ekle" butonunu kullan
                </p>
                <button onClick={handleOpenFile} className="btn-ghost">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                          d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Dosya Seç
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-6 mb-8 text-sm text-muted-foreground animate-fade-in">
                <span>{books.length} kitap</span>
                <span className="w-1 h-1 rounded-full bg-border" />
                <span>
                  {books.filter(b => b.progress && b.progress > 0).length} okunuyor
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6 stagger-children">
                {books.map((book) => (
                  <BookCard
                    key={book.id}
                    book={book}
                    onClick={() => handleOpenBook(book.id)}
                    onDelete={handleDeleteBook}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </main>

      {isDragging && (
        <div className="fixed inset-0 bg-primary/10 backdrop-blur-sm z-50
                        flex items-center justify-center pointer-events-none">
          <div className="bg-card rounded-2xl px-8 py-6 shadow-2xl border border-primary/20">
            <p className="text-lg font-medium">Kitapları buraya bırak</p>
          </div>
        </div>
      )}

      {/* Toast notification */}
      {toast && (
        <div className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-xl
                        shadow-lg border animate-slide-up flex items-center gap-3
                        ${toast.type === 'error'
                          ? 'bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
                          : 'bg-green-50 dark:bg-green-900/30 border-green-200 dark:border-green-800 text-green-700 dark:text-green-300'
                        }`}>
          {toast.type === 'error' ? (
            <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          ) : (
            <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          )}
          <span className="text-sm font-medium">{toast.message}</span>
        </div>
      )}
    </div>
  )
}
