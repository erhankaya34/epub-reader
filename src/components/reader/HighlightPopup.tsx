import { useState } from 'react'
import { HighlightColor, highlightColorMeta } from '../../stores/annotations.store'

interface HighlightPopupProps {
  position: { x: number; y: number }
  selectedText: string
  onSave: (color: HighlightColor, note?: string) => void
  onClose: () => void
}

const colors: HighlightColor[] = ['yellow', 'green', 'blue', 'pink', 'orange']

const colorStyles: Record<HighlightColor, string> = {
  yellow: 'bg-yellow-400 hover:bg-yellow-500 ring-yellow-500',
  green: 'bg-green-400 hover:bg-green-500 ring-green-500',
  blue: 'bg-blue-400 hover:bg-blue-500 ring-blue-500',
  pink: 'bg-pink-400 hover:bg-pink-500 ring-pink-500',
  orange: 'bg-orange-400 hover:bg-orange-500 ring-orange-500'
}

export function HighlightPopup({ position, selectedText, onSave, onClose }: HighlightPopupProps) {
  const [selectedColor, setSelectedColor] = useState<HighlightColor | null>(null)
  const [note, setNote] = useState('')
  const [showNoteInput, setShowNoteInput] = useState(false)

  const handleColorClick = (color: HighlightColor) => {
    setSelectedColor(color)
    setShowNoteInput(true)
  }

  const handleSave = () => {
    if (selectedColor) {
      onSave(selectedColor, note.trim() || undefined)
    }
  }

  const handleQuickSave = (color: HighlightColor) => {
    onSave(color, undefined)
  }

  // Calculate position to keep popup in viewport
  const popupStyle = {
    left: Math.min(Math.max(position.x - 140, 10), window.innerWidth - 300),
    top: Math.max(position.y - 60, 10)
  }

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-40" onClick={onClose} />

      {/* Popup */}
      <div
        className="fixed z-50 bg-card border border-border rounded-2xl shadow-2xl animate-scale-in
                   overflow-hidden min-w-[280px]"
        style={popupStyle}
      >
        {!showNoteInput ? (
          // Color Selection View
          <div className="p-4">
            <p className="text-xs text-muted-foreground mb-3 line-clamp-2">
              "{selectedText.slice(0, 60)}{selectedText.length > 60 ? '...' : ''}"
            </p>

            <div className="flex items-center gap-2 mb-3">
              {colors.map((color) => (
                <div key={color} className="group relative">
                  <button
                    onClick={() => handleColorClick(color)}
                    onDoubleClick={() => handleQuickSave(color)}
                    className={`w-9 h-9 rounded-full ${colorStyles[color]} transition-all
                               hover:scale-110 ring-2 ring-transparent hover:ring-offset-2`}
                    title={`${highlightColorMeta[color].label}: ${highlightColorMeta[color].meaning}`}
                  />
                  {/* Tooltip */}
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1
                                  bg-foreground text-background text-[10px] rounded-lg whitespace-nowrap
                                  opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                    {highlightColorMeta[color].meaning}
                  </div>
                </div>
              ))}
            </div>

            <p className="text-[10px] text-muted-foreground text-center">
              Tek tık: not ekle • Çift tık: hızlı kaydet
            </p>
          </div>
        ) : (
          // Note Input View
          <div className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <div className={`w-5 h-5 rounded-full ${colorStyles[selectedColor!]}`} />
              <span className="text-sm font-medium">
                {highlightColorMeta[selectedColor!].meaning}
              </span>
            </div>

            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Not ekle (opsiyonel)..."
              className="w-full h-20 px-3 py-2 text-sm bg-muted/50 border border-border rounded-xl
                         resize-none focus:outline-none focus:ring-2 focus:ring-primary/30"
              autoFocus
            />

            <div className="flex items-center gap-2 mt-3">
              <button
                onClick={() => setShowNoteInput(false)}
                className="flex-1 px-4 py-2 text-sm text-muted-foreground hover:text-foreground
                           hover:bg-muted rounded-lg transition-colors"
              >
                Geri
              </button>
              <button
                onClick={handleSave}
                className="flex-1 px-4 py-2 text-sm bg-primary text-primary-foreground
                           rounded-lg hover:bg-primary/90 transition-colors font-medium"
              >
                {note.trim() ? 'Notla Kaydet' : 'Kaydet'}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
