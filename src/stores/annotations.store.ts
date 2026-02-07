import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// Renklerin anlamları
export type HighlightColor = 'yellow' | 'green' | 'blue' | 'pink' | 'orange'

export const highlightColorMeta: Record<HighlightColor, { label: string; meaning: string; bg: string }> = {
  yellow: { label: 'Sarı', meaning: 'Önemli', bg: 'rgba(255, 235, 59, 0.4)' },
  green: { label: 'Yeşil', meaning: 'Katılıyorum', bg: 'rgba(76, 175, 80, 0.4)' },
  blue: { label: 'Mavi', meaning: 'Tanım / Kavram', bg: 'rgba(33, 150, 243, 0.4)' },
  pink: { label: 'Pembe', meaning: 'Soru / Merak', bg: 'rgba(233, 30, 99, 0.4)' },
  orange: { label: 'Turuncu', meaning: 'Alıntı / Hatırla', bg: 'rgba(255, 152, 0, 0.4)' }
}

export interface Highlight {
  id: string
  bookId: string
  cfiRange: string
  text: string
  color: HighlightColor
  note?: string
  chapter?: string  // Bölüm adı
  createdAt: Date
  updatedAt?: Date
}

interface AnnotationsState {
  highlights: Highlight[]

  // Highlights
  addHighlight: (highlight: Omit<Highlight, 'id' | 'createdAt'>) => string
  updateHighlight: (id: string, data: Partial<Pick<Highlight, 'note' | 'color'>>) => void
  removeHighlight: (id: string) => void
  getHighlightsForBook: (bookId: string) => Highlight[]
  getHighlightsByChapter: (bookId: string) => Map<string, Highlight[]>
  exportHighlights: (bookId: string, format: 'markdown' | 'text') => string

  // Cleanup
  removeAllForBook: (bookId: string) => void
}

export const useAnnotationsStore = create<AnnotationsState>()(
  persist(
    (set, get) => ({
      highlights: [],

      addHighlight: (highlight) => {
        const id = `hl-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
        const newHighlight: Highlight = {
          ...highlight,
          id,
          createdAt: new Date()
        }
        set((state) => ({
          highlights: [...state.highlights, newHighlight]
        }))
        return id
      },

      updateHighlight: (id, data) => {
        set((state) => ({
          highlights: state.highlights.map((h) =>
            h.id === id ? { ...h, ...data, updatedAt: new Date() } : h
          )
        }))
      },

      removeHighlight: (id) => {
        set((state) => ({
          highlights: state.highlights.filter((h) => h.id !== id)
        }))
      },

      getHighlightsForBook: (bookId) => {
        return get().highlights
          .filter((h) => h.bookId === bookId)
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      },

      getHighlightsByChapter: (bookId) => {
        const highlights = get().highlights.filter((h) => h.bookId === bookId)
        const byChapter = new Map<string, Highlight[]>()

        highlights.forEach((h) => {
          const chapter = h.chapter || 'Diğer'
          if (!byChapter.has(chapter)) {
            byChapter.set(chapter, [])
          }
          byChapter.get(chapter)!.push(h)
        })

        return byChapter
      },

      exportHighlights: (bookId, format) => {
        const highlights = get().highlights
          .filter((h) => h.bookId === bookId)
          .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())

        if (highlights.length === 0) return ''

        if (format === 'markdown') {
          let md = '# Kitap Notlarım\n\n'
          const byChapter = new Map<string, Highlight[]>()

          highlights.forEach((h) => {
            const chapter = h.chapter || 'Diğer'
            if (!byChapter.has(chapter)) byChapter.set(chapter, [])
            byChapter.get(chapter)!.push(h)
          })

          byChapter.forEach((chapterHighlights, chapter) => {
            md += `## ${chapter}\n\n`
            chapterHighlights.forEach((h) => {
              const colorInfo = highlightColorMeta[h.color]
              md += `> "${h.text}"\n`
              md += `> — *${colorInfo.meaning}*`
              if (h.note) md += ` | ${h.note}`
              md += `\n\n`
            })
          })

          return md
        } else {
          return highlights.map((h) => {
            let line = `"${h.text}"`
            if (h.note) line += ` — Not: ${h.note}`
            return line
          }).join('\n\n')
        }
      },

      removeAllForBook: (bookId) => {
        set((state) => ({
          highlights: state.highlights.filter((h) => h.bookId !== bookId)
        }))
      }
    }),
    {
      name: 'epub-reader-annotations'
    }
  )
)
