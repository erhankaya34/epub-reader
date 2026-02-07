import { useState, useRef, useEffect } from 'react'

interface Chapter {
  label: string
  href: string
  percentage: number
}

interface ProgressSliderProps {
  progress: number  // 0 to 1
  chapters: Chapter[]
  currentChapter: string
  onSeek: (percentage: number) => void
  totalPages?: number
  currentPage?: number
}

export function ProgressSlider({
  progress,
  chapters,
  currentChapter,
  onSeek,
  totalPages,
  currentPage
}: ProgressSliderProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [hoverProgress, setHoverProgress] = useState<number | null>(null)
  const [hoverChapter, setHoverChapter] = useState<string | null>(null)
  const sliderRef = useRef<HTMLDivElement>(null)

  const displayProgress = isDragging && hoverProgress !== null ? hoverProgress : progress
  const percentage = Math.round(displayProgress * 100)

  const getProgressFromEvent = (e: React.MouseEvent | MouseEvent) => {
    if (!sliderRef.current) return 0
    const rect = sliderRef.current.getBoundingClientRect()
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width))
    return x / rect.width
  }

  const getChapterAtProgress = (prog: number): string => {
    if (chapters.length === 0) return ''

    // Find the chapter that contains this progress
    for (let i = chapters.length - 1; i >= 0; i--) {
      if (prog >= chapters[i].percentage) {
        return chapters[i].label
      }
    }
    return chapters[0]?.label || ''
  }

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true)
    const prog = getProgressFromEvent(e)
    setHoverProgress(prog)
    setHoverChapter(getChapterAtProgress(prog))
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    const prog = getProgressFromEvent(e)
    setHoverProgress(prog)
    setHoverChapter(getChapterAtProgress(prog))
  }

  const handleMouseLeave = () => {
    if (!isDragging) {
      setHoverProgress(null)
      setHoverChapter(null)
    }
  }

  useEffect(() => {
    if (!isDragging) return

    const handleGlobalMouseMove = (e: MouseEvent) => {
      const prog = getProgressFromEvent(e)
      setHoverProgress(prog)
      setHoverChapter(getChapterAtProgress(prog))
    }

    const handleGlobalMouseUp = (e: MouseEvent) => {
      const prog = getProgressFromEvent(e)
      onSeek(prog)
      setIsDragging(false)
      setHoverProgress(null)
      setHoverChapter(null)
    }

    window.addEventListener('mousemove', handleGlobalMouseMove)
    window.addEventListener('mouseup', handleGlobalMouseUp)

    return () => {
      window.removeEventListener('mousemove', handleGlobalMouseMove)
      window.removeEventListener('mouseup', handleGlobalMouseUp)
    }
  }, [isDragging, onSeek])

  return (
    <div className="px-4 py-3 bg-card/80 backdrop-blur-sm border-t border-border/50">
      {/* Info row */}
      <div className="flex items-center justify-between mb-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <span className="font-medium text-foreground">%{percentage}</span>
          {currentPage && totalPages && (
            <>
              <span className="w-1 h-1 rounded-full bg-border" />
              <span>{currentPage} / {totalPages}</span>
            </>
          )}
        </div>
        <div className="truncate max-w-[200px]" title={currentChapter}>
          {hoverChapter || currentChapter}
        </div>
      </div>

      {/* Slider */}
      <div
        ref={sliderRef}
        className="relative h-8 flex items-center cursor-pointer group"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        {/* Track background */}
        <div className="absolute inset-x-0 h-1.5 bg-muted rounded-full overflow-hidden">
          {/* Chapter markers */}
          {chapters.map((chapter, i) => (
            <div
              key={i}
              className="absolute top-0 bottom-0 w-px bg-border/50"
              style={{ left: `${chapter.percentage * 100}%` }}
              title={chapter.label}
            />
          ))}

          {/* Progress fill */}
          <div
            className="h-full bg-primary rounded-full transition-all duration-150"
            style={{ width: `${displayProgress * 100}%` }}
          />
        </div>

        {/* Thumb */}
        <div
          className={`absolute w-4 h-4 rounded-full bg-primary shadow-lg border-2 border-background
                     transform -translate-x-1/2 transition-transform
                     ${isDragging ? 'scale-125' : 'scale-100 group-hover:scale-110'}`}
          style={{ left: `${displayProgress * 100}%` }}
        />

        {/* Hover tooltip */}
        {hoverProgress !== null && (
          <div
            className="absolute bottom-full mb-2 px-2 py-1 bg-foreground text-background
                       text-xs rounded-lg whitespace-nowrap transform -translate-x-1/2
                       pointer-events-none"
            style={{ left: `${hoverProgress * 100}%` }}
          >
            %{Math.round(hoverProgress * 100)}
          </div>
        )}
      </div>

      {/* Quick jump buttons */}
      <div className="flex items-center justify-center gap-2 mt-2">
        <QuickJumpButton label="Başlangıç" onClick={() => onSeek(0)} />
        <QuickJumpButton label="%25" onClick={() => onSeek(0.25)} active={percentage >= 20 && percentage < 30} />
        <QuickJumpButton label="%50" onClick={() => onSeek(0.5)} active={percentage >= 45 && percentage < 55} />
        <QuickJumpButton label="%75" onClick={() => onSeek(0.75)} active={percentage >= 70 && percentage < 80} />
        <QuickJumpButton label="Son" onClick={() => onSeek(0.99)} />
      </div>
    </div>
  )
}

function QuickJumpButton({
  label,
  onClick,
  active
}: {
  label: string
  onClick: () => void
  active?: boolean
}) {
  return (
    <button
      onClick={onClick}
      className={`px-2.5 py-1 text-[10px] rounded-lg transition-colors
                 ${active
                   ? 'bg-primary/20 text-primary'
                   : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                 }`}
    >
      {label}
    </button>
  )
}
