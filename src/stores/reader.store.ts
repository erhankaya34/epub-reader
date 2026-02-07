import { create } from 'zustand'
import { NavItem } from 'epubjs'

interface ReaderState {
  // Current book being read
  currentBookId: string | null
  tocItems: NavItem[]

  // Actions
  setCurrentBook: (bookId: string) => void
  setTocItems: (items: NavItem[]) => void
  reset: () => void
}

export const useReaderStore = create<ReaderState>((set) => ({
  currentBookId: null,
  tocItems: [],

  setCurrentBook: (bookId) => set({ currentBookId: bookId, tocItems: [] }),
  setTocItems: (tocItems) => set({ tocItems }),

  reset: () => set({
    currentBookId: null,
    tocItems: []
  })
}))
