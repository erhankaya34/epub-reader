import { useState } from 'react'
import { Highlight, HighlightColor, highlightColorMeta, useAnnotationsStore } from '../../stores/annotations.store'

interface AnnotationsPanelProps {
  bookId: string
  bookTitle: string
  highlights: Highlight[]
  onNavigateToHighlight: (cfiRange: string) => void
  onClose: () => void
}

const colorDotStyles: Record<HighlightColor, string> = {
  yellow: 'bg-yellow-400',
  green: 'bg-green-400',
  blue: 'bg-blue-400',
  pink: 'bg-pink-400',
  orange: 'bg-orange-400'
}

const colorBgStyles: Record<HighlightColor, string> = {
  yellow: 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800',
  green: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800',
  blue: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800',
  pink: 'bg-pink-50 dark:bg-pink-900/20 border-pink-200 dark:border-pink-800',
  orange: 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800'
}

export function AnnotationsPanel({
  bookId,
  bookTitle,
  highlights,
  onNavigateToHighlight,
  onClose
}: AnnotationsPanelProps) {
  const { updateHighlight, removeHighlight, exportHighlights, getHighlightsByChapter } = useAnnotationsStore()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editNote, setEditNote] = useState('')
  const [filter, setFilter] = useState<HighlightColor | 'all'>('all')
  const [viewMode, setViewMode] = useState<'list' | 'chapter'>('list')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const highlightsByChapter = getHighlightsByChapter(bookId)

  const filteredHighlights = filter === 'all'
    ? highlights
    : highlights.filter((h) => h.color === filter)

  const handleEditStart = (highlight: Highlight) => {
    setEditingId(highlight.id)
    setEditNote(highlight.note || '')
  }

  const handleEditSave = (id: string) => {
    updateHighlight(id, { note: editNote.trim() || undefined })
    setEditingId(null)
    setEditNote('')
  }

  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleExport = (format: 'markdown' | 'text') => {
    const content = exportHighlights(bookId, format)
    if (!content) return

    navigator.clipboard.writeText(content)
    alert(format === 'markdown' ? 'Markdown olarak kopyalandı!' : 'Metin olarak kopyalandı!')
  }

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const colorCounts = highlights.reduce((acc, h) => {
    acc[h.color] = (acc[h.color] || 0) + 1
    return acc
  }, {} as Record<HighlightColor, number>)

  return (
    <div className="h-full flex flex-col bg-card">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-foreground">Notlarım</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground
                       hover:bg-muted transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-3 mb-4 text-xs text-muted-foreground">
          <span>{highlights.length} vurgu</span>
          <span className="w-1 h-1 rounded-full bg-border" />
          <span>{highlights.filter((h) => h.note).length} not</span>
        </div>

        {/* Color Filter */}
        {highlights.length > 0 && (
          <div className="flex items-center gap-1.5 mb-3">
            <button
              onClick={() => setFilter('all')}
              className={`px-2.5 py-1 text-xs rounded-lg transition-colors
                         ${filter === 'all'
                           ? 'bg-primary text-primary-foreground'
                           : 'bg-muted text-muted-foreground hover:text-foreground'
                         }`}
            >
              Tümü
            </button>
            {(Object.keys(colorCounts) as HighlightColor[]).map((color) => (
              <button
                key={color}
                onClick={() => setFilter(color)}
                className={`flex items-center gap-1 px-2 py-1 text-xs rounded-lg transition-colors
                           ${filter === color
                             ? 'bg-primary text-primary-foreground'
                             : 'bg-muted text-muted-foreground hover:text-foreground'
                           }`}
              >
                <div className={`w-2.5 h-2.5 rounded-full ${colorDotStyles[color]}`} />
                <span>{colorCounts[color]}</span>
              </button>
            ))}
          </div>
        )}

        {/* View Mode & Export */}
        {highlights.length > 0 && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 bg-muted rounded-lg p-0.5">
              <button
                onClick={() => setViewMode('list')}
                className={`px-3 py-1 text-xs rounded-md transition-colors
                           ${viewMode === 'list'
                             ? 'bg-background shadow-sm text-foreground'
                             : 'text-muted-foreground hover:text-foreground'
                           }`}
              >
                Liste
              </button>
              <button
                onClick={() => setViewMode('chapter')}
                className={`px-3 py-1 text-xs rounded-md transition-colors
                           ${viewMode === 'chapter'
                             ? 'bg-background shadow-sm text-foreground'
                             : 'text-muted-foreground hover:text-foreground'
                           }`}
              >
                Bölüm
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => handleExport('markdown')}
                className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted
                           rounded-lg transition-colors"
                title="Markdown olarak kopyala"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                        d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-4">
        {highlights.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                      d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
            </div>
            <h3 className="font-medium text-foreground mb-2">Henüz vurgu yok</h3>
            <p className="text-sm text-muted-foreground max-w-[200px]">
              Kitapta bir metni seçerek vurgulayabilir ve not ekleyebilirsin
            </p>
          </div>
        ) : viewMode === 'list' ? (
          <div className="space-y-3">
            {filteredHighlights.map((highlight) => (
              <HighlightCard
                key={highlight.id}
                highlight={highlight}
                isEditing={editingId === highlight.id}
                editNote={editNote}
                setEditNote={setEditNote}
                copiedId={copiedId}
                onNavigate={() => onNavigateToHighlight(highlight.cfiRange)}
                onEditStart={() => handleEditStart(highlight)}
                onEditSave={() => handleEditSave(highlight.id)}
                onEditCancel={() => setEditingId(null)}
                onCopy={() => handleCopyText(highlight.text, highlight.id)}
                onDelete={() => removeHighlight(highlight.id)}
                formatDate={formatDate}
              />
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            {Array.from(highlightsByChapter.entries())
              .filter(([_, chapterHighlights]) =>
                filter === 'all' || chapterHighlights.some((h) => h.color === filter)
              )
              .map(([chapter, chapterHighlights]) => (
                <div key={chapter}>
                  <h3 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    {chapter}
                  </h3>
                  <div className="space-y-3">
                    {chapterHighlights
                      .filter((h) => filter === 'all' || h.color === filter)
                      .map((highlight) => (
                        <HighlightCard
                          key={highlight.id}
                          highlight={highlight}
                          isEditing={editingId === highlight.id}
                          editNote={editNote}
                          setEditNote={setEditNote}
                          copiedId={copiedId}
                          onNavigate={() => onNavigateToHighlight(highlight.cfiRange)}
                          onEditStart={() => handleEditStart(highlight)}
                          onEditSave={() => handleEditSave(highlight.id)}
                          onEditCancel={() => setEditingId(null)}
                          onCopy={() => handleCopyText(highlight.text, highlight.id)}
                          onDelete={() => removeHighlight(highlight.id)}
                          formatDate={formatDate}
                          compact
                        />
                      ))}
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  )
}

// Highlight Card Component
interface HighlightCardProps {
  highlight: Highlight
  isEditing: boolean
  editNote: string
  setEditNote: (note: string) => void
  copiedId: string | null
  onNavigate: () => void
  onEditStart: () => void
  onEditSave: () => void
  onEditCancel: () => void
  onCopy: () => void
  onDelete: () => void
  formatDate: (date: Date) => string
  compact?: boolean
}

function HighlightCard({
  highlight,
  isEditing,
  editNote,
  setEditNote,
  copiedId,
  onNavigate,
  onEditStart,
  onEditSave,
  onEditCancel,
  onCopy,
  onDelete,
  formatDate,
  compact
}: HighlightCardProps) {
  const [showActions, setShowActions] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  return (
    <div
      className={`group relative rounded-xl border transition-all cursor-pointer
                 ${colorBgStyles[highlight.color]}
                 hover:shadow-md`}
      onClick={onNavigate}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => {
        setShowActions(false)
        setConfirmDelete(false)
      }}
    >
      <div className="p-3">
        {/* Header */}
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${colorDotStyles[highlight.color]}`} />
            <span className="text-[10px] text-muted-foreground">
              {highlightColorMeta[highlight.color].meaning}
            </span>
          </div>
          {!compact && (
            <span className="text-[10px] text-muted-foreground">
              {formatDate(highlight.createdAt)}
            </span>
          )}
        </div>

        {/* Text */}
        <p className="text-sm text-foreground/90 leading-relaxed mb-2">
          "{highlight.text}"
        </p>

        {/* Note */}
        {isEditing ? (
          <div className="mt-2" onClick={(e) => e.stopPropagation()}>
            <textarea
              value={editNote}
              onChange={(e) => setEditNote(e.target.value)}
              placeholder="Not ekle..."
              className="w-full h-16 px-2 py-1.5 text-xs bg-background border border-border rounded-lg
                         resize-none focus:outline-none focus:ring-2 focus:ring-primary/30"
              autoFocus
            />
            <div className="flex items-center gap-2 mt-2">
              <button
                onClick={onEditCancel}
                className="px-3 py-1 text-xs text-muted-foreground hover:text-foreground
                           hover:bg-muted rounded-lg transition-colors"
              >
                İptal
              </button>
              <button
                onClick={onEditSave}
                className="px-3 py-1 text-xs bg-primary text-primary-foreground rounded-lg
                           hover:bg-primary/90 transition-colors"
              >
                Kaydet
              </button>
            </div>
          </div>
        ) : highlight.note ? (
          <div className="mt-2 pt-2 border-t border-border/50">
            <p className="text-xs text-muted-foreground italic flex items-start gap-1.5">
              <svg className="w-3 h-3 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
              </svg>
              {highlight.note}
            </p>
          </div>
        ) : null}

        {/* Actions */}
        {showActions && !isEditing && (
          <div
            className="absolute top-2 right-2 flex items-center gap-0.5 bg-background rounded-lg
                       shadow-sm border border-border p-0.5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={onCopy}
              className="p-1.5 rounded-md text-muted-foreground hover:text-foreground
                         hover:bg-muted transition-colors"
              title="Kopyala"
            >
              {copiedId === highlight.id ? (
                <svg className="w-3.5 h-3.5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
              )}
            </button>
            <button
              onClick={onEditStart}
              className="p-1.5 rounded-md text-muted-foreground hover:text-foreground
                         hover:bg-muted transition-colors"
              title="Not düzenle"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </button>
            <button
              onClick={() => confirmDelete ? onDelete() : setConfirmDelete(true)}
              className={`p-1.5 rounded-md transition-colors
                         ${confirmDelete
                           ? 'bg-red-500 text-white'
                           : 'text-muted-foreground hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10'
                         }`}
              title={confirmDelete ? 'Silmek için tekrar tıkla' : 'Sil'}
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
