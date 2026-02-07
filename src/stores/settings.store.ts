import { create } from 'zustand'
import { persist } from 'zustand/middleware'

type Theme = 'light' | 'dark' | 'sepia'

interface SettingsState {
  theme: Theme
  fontSize: number
  fontFamily: string
  lineHeight: number
  setTheme: (theme: Theme) => void
  setFontSize: (size: number) => void
  setFontFamily: (family: string) => void
  setLineHeight: (height: number) => void
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'light',
      fontSize: 100,
      fontFamily: 'Georgia',
      lineHeight: 1.6,

      setTheme: (theme) => set({ theme }),
      setFontSize: (fontSize) => set({ fontSize }),
      setFontFamily: (fontFamily) => set({ fontFamily }),
      setLineHeight: (lineHeight) => set({ lineHeight })
    }),
    {
      name: 'epub-reader-settings'
    }
  )
)
