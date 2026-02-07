import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuidv4 } from 'uuid'
import { Book } from '../types/book.types'

interface LibraryState {
  books: Book[]
  loadBooks: () => void
  addBook: (filePath: string) => Promise<{ success: boolean; reason?: string }>
  removeBook: (id: string) => void
  updateBook: (id: string, data: Partial<Book>) => void
  updateProgress: (id: string, progress: number, location: string) => void
  refreshCovers: () => Promise<void>
}

export const useLibraryStore = create<LibraryState>()(
  persist(
    (set, get) => ({
      books: [],

      loadBooks: () => {
        // Books are automatically loaded from localStorage by persist middleware
      },

      addBook: async (filePath: string) => {
        // Check if book already exists
        const existingBook = get().books.find(
          (book) => book.filePath.toLowerCase() === filePath.toLowerCase()
        )
        if (existingBook) {
          return { success: false, reason: `"${existingBook.title}" zaten kütüphanede mevcut` }
        }

        const bookId = uuidv4()

        // Extract metadata from EPUB
        let title = filePath.split(/[\\/]/).pop()?.replace(/\.epub$/i, '') || 'Unknown'
        let author: string | null = null
        let coverPath: string | null = null

        try {
          // Get metadata
          const metadataResult = await window.electron.getMetadata(filePath)
          if (metadataResult.success) {
            title = metadataResult.title || title
            author = metadataResult.author || null
          }

          // Extract cover - returns base64 data URL
          const coverResult = await window.electron.extractCover(filePath, bookId)
          if (coverResult.success && coverResult.coverPath) {
            coverPath = coverResult.coverPath
          }
        } catch (error) {
          console.error('Error extracting book info:', error)
        }

        const newBook: Book = {
          id: bookId,
          filePath,
          title,
          author,
          publisher: null,
          language: null,
          description: null,
          coverPath,
          addedAt: new Date(),
          lastOpenedAt: null,
          isFinished: false,
          progress: 0,
          currentLocation: null
        }

        set((state) => ({
          books: [...state.books, newBook]
        }))

        return { success: true }
      },

      removeBook: (id: string) => {
        set((state) => ({
          books: state.books.filter((book) => book.id !== id)
        }))
      },

      updateBook: (id: string, data: Partial<Book>) => {
        set((state) => ({
          books: state.books.map((book) =>
            book.id === id ? { ...book, ...data } : book
          )
        }))
      },

      updateProgress: (id: string, progress: number, location: string) => {
        set((state) => ({
          books: state.books.map((book) =>
            book.id === id
              ? {
                  ...book,
                  progress,
                  currentLocation: location,
                  lastOpenedAt: new Date()
                }
              : book
          )
        }))
      },

      refreshCovers: async () => {
        const books = get().books
        for (const book of books) {
          try {
            const coverResult = await window.electron.extractCover(book.filePath, book.id)
            if (coverResult.success && coverResult.coverPath) {
              set((state) => ({
                books: state.books.map((b) =>
                  b.id === book.id ? { ...b, coverPath: coverResult.coverPath } : b
                )
              }))
            }
          } catch (error) {
            console.error('Error refreshing cover for:', book.title, error)
          }
        }
      }
    }),
    {
      name: 'epub-reader-library'
    }
  )
)
