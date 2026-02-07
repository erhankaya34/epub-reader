export interface Book {
  id: string
  filePath: string
  title: string
  author: string | null
  publisher: string | null
  language: string | null
  description: string | null
  coverPath: string | null
  addedAt: Date
  lastOpenedAt: Date | null
  isFinished: boolean
  progress?: number
  currentLocation?: string | null
}

export interface ReadingProgress {
  id: string
  bookId: string
  location: string
  progress: number
  currentChapter: string | null
  updatedAt: Date
}

export type HighlightColor = 'yellow' | 'green' | 'blue' | 'pink' | 'orange'

export interface Highlight {
  id: string
  bookId: string
  cfiRange: string
  text: string
  color: HighlightColor
  chapterTitle: string | null
  note: Note | null
  createdAt: Date
  updatedAt: Date
}

export interface Note {
  id: string
  highlightId: string
  content: string
  createdAt: Date
  updatedAt: Date
}

export interface Bookmark {
  id: string
  bookId: string
  location: string
  title: string | null
  chapterTitle: string | null
  createdAt: Date
}
