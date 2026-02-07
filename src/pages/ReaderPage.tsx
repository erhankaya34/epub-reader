import { useEffect, useState, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ReactReader } from 'react-reader'
import type { Rendition, Book as EpubBook } from 'epubjs'
import { useLibraryStore } from '../stores/library.store'
import { useReaderStore } from '../stores/reader.store'
import { useSettingsStore } from '../stores/settings.store'
import { useAnnotationsStore, HighlightColor, highlightColorMeta } from '../stores/annotations.store'
import { ReaderToolbar } from '../components/reader/ReaderToolbar'
import { TableOfContents } from '../components/reader/TableOfContents'
import { AnnotationsPanel } from '../components/reader/AnnotationsPanel'
import { HighlightPopup } from '../components/reader/HighlightPopup'
import { ProgressSlider } from '../components/reader/ProgressSlider'

// Convert base64 to ArrayBuffer
function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binaryString = window.atob(base64)
  const len = binaryString.length
  const bytes = new Uint8Array(len)
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i)
  }
  return bytes.buffer
}

interface ChapterInfo {
  label: string
  href: string
  percentage: number
}

export function ReaderPage() {
  const { bookId } = useParams<{ bookId: string }>()
  const navigate = useNavigate()

  // Stores
  const { books, updateProgress } = useLibraryStore()
  const { setCurrentBook, tocItems, setTocItems } = useReaderStore()
  const { theme, fontSize } = useSettingsStore()
  const { addHighlight, removeHighlight, getHighlightsForBook } = useAnnotationsStore()

  // Find book
  const book = books.find((b) => b.id === bookId)

  // Local state
  const [isTocOpen, setIsTocOpen] = useState(false)
  const [isAnnotationsOpen, setIsAnnotationsOpen] = useState(false)
  const [bookData, setBookData] = useState<ArrayBuffer | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Reading state
  const [location, setLocation] = useState<string | null>(null)
  const [currentProgress, setCurrentProgress] = useState(0)
  const [currentChapter, setCurrentChapter] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [chapters, setChapters] = useState<ChapterInfo[]>([])

  // Highlight popup state
  const [highlightPopup, setHighlightPopup] = useState<{
    visible: boolean
    x: number
    y: number
    cfiRange: string
    text: string
  } | null>(null)

  // Refs
  const renditionRef = useRef<Rendition | null>(null)
  const epubRef = useRef<EpubBook | null>(null)
  const isFirstLoad = useRef(true)

  // Get highlights
  const highlights = bookId ? getHighlightsForBook(bookId) : []

  // Load book data
  useEffect(() => {
    if (!book) {
      navigate('/')
      return
    }

    // Set current book in reader store
    setCurrentBook(book.id)
    isFirstLoad.current = true

    const loadBook = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const result = await window.electron.readFile(book.filePath)
        if (result.success && result.data) {
          const arrayBuffer = base64ToArrayBuffer(result.data)
          setBookData(arrayBuffer)

          // Set initial location - use saved location or start from beginning
          if (book.currentLocation) {
            setLocation(book.currentLocation)
          } else {
            setLocation(null) // Will start from beginning
          }
        } else {
          setError(result.error || 'Dosya okunamadı')
        }
      } catch (err) {
        console.error('Error loading book:', err)
        setError(String(err))
      } finally {
        setIsLoading(false)
      }
    }

    loadBook()
  }, [book?.id]) // Only reload when book ID changes

  // Build chapter info with percentages
  useEffect(() => {
    if (tocItems.length === 0 || !epubRef.current) return

    const buildChapterInfo = async () => {
      const spine = epubRef.current?.spine
      if (!spine) return

      const chapterInfos: ChapterInfo[] = []
      const totalLocations = epubRef.current?.locations?.total || 100

      for (const item of tocItems) {
        try {
          // Get CFI for chapter start
          const href = item.href.split('#')[0]
          const spineItem = (spine as any).get(href)
          if (spineItem) {
            const cfi = spineItem.cfiBase
            const location = epubRef.current?.locations?.locationFromCfi(cfi)
            const percentage = location ? location / totalLocations : 0

            chapterInfos.push({
              label: item.label,
              href: item.href,
              percentage: Math.min(percentage, 1)
            })
          }
        } catch (e) {
          // Skip chapters we can't locate
        }
      }

      setChapters(chapterInfos)
    }

    buildChapterInfo()
  }, [tocItems])

  // Apply highlights to rendition
  const applyHighlights = useCallback((rendition: Rendition) => {
    if (!bookId) return

    const savedHighlights = getHighlightsForBook(bookId)
    savedHighlights.forEach((hl) => {
      try {
        rendition.annotations.add(
          'highlight',
          hl.cfiRange,
          {},
          undefined,
          'hl',
          { fill: highlightColorMeta[hl.color].bg, 'fill-opacity': '1' }
        )
      } catch (e) {
        // Ignore errors for highlights that can't be applied
      }
    })
  }, [bookId, getHighlightsForBook])

  // Handle text selection
  const handleTextSelection = useCallback((cfiRange: string, contents: any) => {
    if (!cfiRange) return

    const selection = contents.window.getSelection()
    if (!selection || selection.isCollapsed) return

    const selectedText = selection.toString().trim()
    if (!selectedText || selectedText.length < 3) return

    const range = selection.getRangeAt(0)
    const rect = range.getBoundingClientRect()
    const iframe = document.querySelector('iframe')
    const iframeRect = iframe?.getBoundingClientRect() || { left: 0, top: 0 }

    setHighlightPopup({
      visible: true,
      x: rect.left + iframeRect.left + rect.width / 2,
      y: rect.top + iframeRect.top,
      cfiRange,
      text: selectedText
    })
  }, [])

  // Handle highlight save
  const handleHighlightSave = (color: HighlightColor, note?: string) => {
    if (!highlightPopup || !bookId || !renditionRef.current) return

    addHighlight({
      bookId,
      cfiRange: highlightPopup.cfiRange,
      text: highlightPopup.text,
      color,
      note,
      chapter: currentChapter
    })

    try {
      renditionRef.current.annotations.add(
        'highlight',
        highlightPopup.cfiRange,
        {},
        undefined,
        'hl',
        { fill: highlightColorMeta[color].bg, 'fill-opacity': '1' }
      )
    } catch (e) {
      console.error('Error adding highlight:', e)
    }

    const iframe = document.querySelector('iframe')
    if (iframe?.contentWindow) {
      iframe.contentWindow.getSelection()?.removeAllRanges()
    }
    setHighlightPopup(null)
  }

  // Handle location change
  const handleLocationChange = useCallback((epubcfi: string) => {
    if (!epubcfi || !renditionRef.current) return

    setLocation(epubcfi)

    try {
      const currentLoc = renditionRef.current.currentLocation() as any
      if (currentLoc?.start) {
        // Update progress
        const progress = currentLoc.start.percentage || 0
        setCurrentProgress(progress)

        // Update page info
        if (currentLoc.start.displayed) {
          setCurrentPage(currentLoc.start.displayed.page || 1)
          setTotalPages(currentLoc.start.displayed.total || 1)
        }

        // Find current chapter
        const href = currentLoc.start.href
        if (href) {
          const chapter = tocItems.find(item =>
            item.href.includes(href) || href.includes(item.href.split('#')[0])
          )
          if (chapter) {
            setCurrentChapter(chapter.label)
          }
        }

        // Save progress (debounced)
        if (bookId && !isFirstLoad.current) {
          updateProgress(bookId, progress, epubcfi)
        }
        isFirstLoad.current = false
      }
    } catch (e) {
      // Ignore errors during location processing
    }
  }, [bookId, tocItems, updateProgress])

  // Handle seek from progress slider
  const handleSeek = useCallback((percentage: number) => {
    if (!epubRef.current || !renditionRef.current) return

    try {
      const locations = epubRef.current.locations
      if (locations && locations.total) {
        const targetLocation = Math.floor(percentage * locations.total)
        const cfi = locations.cfiFromLocation(targetLocation)
        if (cfi) {
          renditionRef.current.display(cfi)
        }
      } else {
        // Fallback: use spine percentage
        const spine = epubRef.current.spine as any
        if (spine && spine.length) {
          const targetIndex = Math.floor(percentage * spine.length)
          const spineItem = spine.get(targetIndex)
          if (spineItem) {
            renditionRef.current.display(spineItem.href)
          }
        }
      }
    } catch (e) {
      console.error('Error seeking:', e)
    }
  }, [])

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!renditionRef.current) return
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return

      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault()
        renditionRef.current.next()
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault()
        renditionRef.current.prev()
      } else if (e.key === ' ') {
        e.preventDefault()
        if (e.shiftKey) {
          renditionRef.current.prev()
        } else {
          renditionRef.current.next()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Render states
  if (!book) {
    return (
      <div className="h-full flex items-center justify-center bg-background">
        <p className="text-muted-foreground">Kitap bulunamadı...</p>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Kitap yükleniyor...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center bg-background">
        <div className="text-center max-w-md px-8">
          <p className="text-red-500 mb-4">{error}</p>
          <button onClick={() => navigate('/')} className="btn-cozy">
            Kitaplığa Dön
          </button>
        </div>
      </div>
    )
  }

  if (!bookData) {
    return (
      <div className="h-full flex items-center justify-center bg-background">
        <p className="text-muted-foreground">Kitap verisi bulunamadı</p>
      </div>
    )
  }

  // Theme colors
  const themeColors = {
    light: { bg: '#ffffff', fg: '#1a1a1a' },
    dark: { bg: '#1a1a1a', fg: '#e5e5e5' },
    sepia: { bg: '#f4ecd8', fg: '#5c4b37' }
  }
  const colors = themeColors[theme as keyof typeof themeColors] || themeColors.light

  return (
    <div className={`h-full flex flex-col ${theme}`} style={{ background: colors.bg }}>
      <ReaderToolbar
        book={book}
        onBack={() => navigate('/')}
        onToggleToc={() => setIsTocOpen(!isTocOpen)}
        isTocOpen={isTocOpen}
        onToggleAnnotations={() => setIsAnnotationsOpen(!isAnnotationsOpen)}
        isAnnotationsOpen={isAnnotationsOpen}
        highlightCount={highlights.length}
      />

      <div className="flex-1 flex overflow-hidden">
        {isTocOpen && (
          <div className="w-72 border-r border-border overflow-auto bg-card">
            <TableOfContents
              items={tocItems}
              onNavigate={(href) => {
                if (renditionRef.current) {
                  renditionRef.current.display(href)
                }
                setIsTocOpen(false)
              }}
            />
          </div>
        )}

        <div className="flex-1 flex flex-col" style={{ background: colors.bg }}>
          {/* Reader */}
          <div className="flex-1 relative">
            <ReactReader
              key={`reader-${theme}-${fontSize}`}
              url={bookData}
              location={location || undefined}
              locationChanged={handleLocationChange}
              tocChanged={setTocItems}
              epubOptions={{
                flow: 'paginated',
                manager: 'continuous'
              }}
              getRendition={(rendition) => {
                renditionRef.current = rendition
                epubRef.current = rendition.book

                // Generate locations for accurate page numbers
                rendition.book.ready.then(() => {
                  return rendition.book.locations.generate(1024)
                }).then(() => {
                  // Locations ready, update total pages
                  const total = rendition.book.locations.total
                  if (total) setTotalPages(total)
                })

                // Apply font size
                rendition.themes.fontSize(`${fontSize}%`)

                // Apply theme with smooth transitions
                rendition.themes.default({
                  body: {
                    background: `${colors.bg} !important`,
                    color: `${colors.fg} !important`,
                    'font-family': 'Georgia, serif !important',
                    'line-height': '1.8 !important',
                    transition: 'background 0.3s, color 0.3s !important'
                  },
                  'p, div, span, h1, h2, h3, h4, h5, h6': {
                    color: `${colors.fg} !important`
                  },
                  a: {
                    color: `${theme === 'dark' ? '#6db3f2' : '#1a5a96'} !important`
                  }
                })

                // Apply saved highlights
                applyHighlights(rendition)

                // Text selection for highlighting
                rendition.on('selected', handleTextSelection)
              }}
            />

            {/* Current chapter indicator */}
            {currentChapter && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 px-4 py-2
                             bg-card/80 backdrop-blur-sm rounded-full border border-border/50
                             text-xs text-muted-foreground pointer-events-none z-10
                             opacity-0 hover:opacity-100 transition-opacity">
                {currentChapter}
              </div>
            )}

            {/* Page number indicator */}
            <div className="absolute bottom-4 right-4 px-3 py-1.5
                           bg-card/60 backdrop-blur-sm rounded-lg border border-border/30
                           text-xs text-muted-foreground pointer-events-none">
              {currentPage} / {totalPages}
            </div>
          </div>

          {/* Progress Slider */}
          <ProgressSlider
            progress={currentProgress}
            chapters={chapters}
            currentChapter={currentChapter}
            onSeek={handleSeek}
            currentPage={currentPage}
            totalPages={totalPages}
          />
        </div>

        {isAnnotationsOpen && (
          <div className="w-80 border-l border-border overflow-hidden">
            <AnnotationsPanel
              bookId={bookId!}
              bookTitle={book.title}
              highlights={highlights}
              onNavigateToHighlight={(cfiRange) => {
                if (renditionRef.current) {
                  renditionRef.current.display(cfiRange)
                }
              }}
              onClose={() => setIsAnnotationsOpen(false)}
            />
          </div>
        )}
      </div>

      {/* Highlight Popup */}
      {highlightPopup?.visible && (
        <HighlightPopup
          position={{ x: highlightPopup.x, y: highlightPopup.y }}
          selectedText={highlightPopup.text}
          onSave={handleHighlightSave}
          onClose={() => setHighlightPopup(null)}
        />
      )}
    </div>
  )
}
