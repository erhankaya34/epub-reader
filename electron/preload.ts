import { contextBridge, ipcRenderer } from 'electron'

export interface ElectronAPI {
  openFileDialog: () => Promise<string[]>
  readFile: (filePath: string) => Promise<{ success: boolean; data?: string; error?: string }>
  getFileBuffer: (filePath: string) => Promise<{ success: boolean; buffer?: Uint8Array; error?: string }>
  extractCover: (epubPath: string, bookId: string) => Promise<{ success: boolean; coverPath?: string | null; error?: string }>
  getMetadata: (epubPath: string) => Promise<{ success: boolean; title?: string; author?: string | null; error?: string }>
  getAppPath: (name: 'userData' | 'documents' | 'home') => Promise<string>
}

const electronAPI: ElectronAPI = {
  openFileDialog: () => ipcRenderer.invoke('dialog:openFile'),
  readFile: (filePath: string) => ipcRenderer.invoke('file:read', filePath),
  getFileBuffer: (filePath: string) => ipcRenderer.invoke('file:getBuffer', filePath),
  extractCover: (epubPath: string, bookId: string) => ipcRenderer.invoke('epub:extractCover', epubPath, bookId),
  getMetadata: (epubPath: string) => ipcRenderer.invoke('epub:getMetadata', epubPath),
  getAppPath: (name: 'userData' | 'documents' | 'home') => ipcRenderer.invoke('app:getPath', name)
}

contextBridge.exposeInMainWorld('electron', electronAPI)

declare global {
  interface Window {
    electron: ElectronAPI
  }
}
