import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import path from 'path'
import fs from 'fs'
import JSZip from 'jszip'

let mainWindow: BrowserWindow | null = null

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged

// Get covers directory
function getCoversDir(): string {
  const userDataPath = app.getPath('userData')
  const coversDir = path.join(userDataPath, 'covers')
  if (!fs.existsSync(coversDir)) {
    fs.mkdirSync(coversDir, { recursive: true })
  }
  return coversDir
}

// Extract cover from EPUB - returns base64 data URL
async function extractCover(epubPath: string, _bookId: string): Promise<string | null> {
  try {
    const data = fs.readFileSync(epubPath)
    const zip = await JSZip.loadAsync(data)

    // Find container.xml to get content.opf path
    const containerXml = await zip.file('META-INF/container.xml')?.async('text')
    if (!containerXml) return null

    // Parse container.xml to find content.opf path
    const rootFileMatch = containerXml.match(/full-path="([^"]+)"/)
    if (!rootFileMatch) return null

    const contentOpfPath = rootFileMatch[1]
    const contentOpf = await zip.file(contentOpfPath)?.async('text')
    if (!contentOpf) return null

    // Find cover image in content.opf - try multiple methods
    let coverHref: string | null = null

    // Method 1: Look for meta cover (most common)
    const coverIdMatch = contentOpf.match(/<meta[^>]*name="cover"[^>]*content="([^"]+)"/)
      || contentOpf.match(/<meta[^>]*content="([^"]+)"[^>]*name="cover"/)
    if (coverIdMatch) {
      const coverId = coverIdMatch[1]
      // Try both attribute orders
      const itemMatch = contentOpf.match(new RegExp(`<item[^>]*id="${coverId}"[^>]*href="([^"]+)"`, 'i'))
        || contentOpf.match(new RegExp(`<item[^>]*href="([^"]+)"[^>]*id="${coverId}"`, 'i'))
      if (itemMatch) {
        coverHref = itemMatch[1]
      }
    }

    // Method 2: Look for item with cover-image property (EPUB3)
    if (!coverHref) {
      const match = contentOpf.match(/<item[^>]*properties="[^"]*cover-image[^"]*"[^>]*href="([^"]+)"/i)
        || contentOpf.match(/<item[^>]*href="([^"]+)"[^>]*properties="[^"]*cover-image[^"]*"/i)
      if (match) {
        coverHref = match[1]
      }
    }

    // Method 3: Look for item with id containing "cover" and image extension
    if (!coverHref) {
      const match = contentOpf.match(/<item[^>]*id="[^"]*cover[^"]*"[^>]*href="([^"]+\.(jpg|jpeg|png|gif|webp))"[^>]*>/i)
      if (match) {
        coverHref = match[1]
      }
    }

    // Method 4: Look for href containing "cover"
    if (!coverHref) {
      const match = contentOpf.match(/<item[^>]*href="([^"]*cover[^"]*\.(jpg|jpeg|png|gif|webp))"[^>]*>/i)
      if (match) {
        coverHref = match[1]
      }
    }

    // Method 5: First image in manifest as fallback
    if (!coverHref) {
      const match = contentOpf.match(/<item[^>]*href="([^"]+\.(jpg|jpeg|png|gif|webp))"[^>]*media-type="image\//i)
        || contentOpf.match(/<item[^>]*media-type="image\/[^"]*"[^>]*href="([^"]+\.(jpg|jpeg|png|gif|webp))"/i)
      if (match) {
        coverHref = match[1]
      }
    }

    if (!coverHref) {
      console.log('No cover found in EPUB')
      return null
    }

    // Decode URL-encoded characters
    coverHref = decodeURIComponent(coverHref)

    // Get the cover image file path relative to content.opf
    const contentOpfDir = path.dirname(contentOpfPath)
    const possiblePaths = [
      contentOpfDir ? path.posix.join(contentOpfDir, coverHref) : coverHref,
      coverHref,
      coverHref.replace(/^\.\.\//, ''),
      coverHref.replace(/^\//, '')
    ]

    // Find the cover file in zip
    let coverFile = null
    for (const tryPath of possiblePaths) {
      coverFile = zip.file(tryPath)
      if (coverFile) break
    }

    // If still not found, search all files
    if (!coverFile) {
      const files = Object.keys(zip.files)
      const coverFileName = path.basename(coverHref).toLowerCase()
      const foundPath = files.find(f =>
        f.toLowerCase().endsWith(coverFileName) ||
        f.toLowerCase().includes('cover') && /\.(jpg|jpeg|png|gif|webp)$/i.test(f)
      )
      if (foundPath) {
        coverFile = zip.file(foundPath)
      }
    }

    if (!coverFile) {
      console.log('Cover file not found in EPUB:', coverHref)
      return null
    }

    // Extract cover and convert to base64 data URL
    const coverData = await coverFile.async('base64')
    const ext = path.extname(coverHref).toLowerCase().replace('.', '') || 'jpeg'
    const mimeType = ext === 'png' ? 'image/png'
      : ext === 'gif' ? 'image/gif'
      : ext === 'webp' ? 'image/webp'
      : 'image/jpeg'

    return `data:${mimeType};base64,${coverData}`
  } catch (error) {
    console.error('Error extracting cover:', error)
    return null
  }
}

// Extract metadata from EPUB
async function extractMetadata(epubPath: string): Promise<{ title: string; author: string | null }> {
  try {
    const data = fs.readFileSync(epubPath)
    const zip = await JSZip.loadAsync(data)

    const containerXml = await zip.file('META-INF/container.xml')?.async('text')
    if (!containerXml) return { title: path.basename(epubPath, '.epub'), author: null }

    const rootFileMatch = containerXml.match(/full-path="([^"]+)"/)
    if (!rootFileMatch) return { title: path.basename(epubPath, '.epub'), author: null }

    const contentOpfPath = rootFileMatch[1]
    const contentOpf = await zip.file(contentOpfPath)?.async('text')
    if (!contentOpf) return { title: path.basename(epubPath, '.epub'), author: null }

    // Extract title
    const titleMatch = contentOpf.match(/<dc:title[^>]*>([^<]+)<\/dc:title>/i)
    const title = titleMatch ? titleMatch[1].trim() : path.basename(epubPath, '.epub')

    // Extract author
    const authorMatch = contentOpf.match(/<dc:creator[^>]*>([^<]+)<\/dc:creator>/i)
    const author = authorMatch ? authorMatch[1].trim() : null

    return { title, author }
  } catch (error) {
    console.error('Error extracting metadata:', error)
    return { title: path.basename(epubPath, '.epub'), author: null }
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    titleBarStyle: 'hiddenInset',
    show: false
  })

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

// IPC Handlers
ipcMain.handle('dialog:openFile', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'EPUB Files', extensions: ['epub'] }]
  })
  return result.filePaths
})

ipcMain.handle('file:read', async (_, filePath: string) => {
  try {
    const data = fs.readFileSync(filePath)
    return { success: true, data: data.toString('base64') }
  } catch (error) {
    return { success: false, error: String(error) }
  }
})

ipcMain.handle('file:getBuffer', async (_, filePath: string) => {
  try {
    const buffer = fs.readFileSync(filePath)
    return { success: true, buffer: new Uint8Array(buffer) }
  } catch (error) {
    return { success: false, error: String(error) }
  }
})

ipcMain.handle('epub:extractCover', async (_, epubPath: string, bookId: string) => {
  try {
    const coverPath = await extractCover(epubPath, bookId)
    return { success: true, coverPath }
  } catch (error) {
    return { success: false, error: String(error) }
  }
})

ipcMain.handle('epub:getMetadata', async (_, epubPath: string) => {
  try {
    const metadata = await extractMetadata(epubPath)
    return { success: true, ...metadata }
  } catch (error) {
    return { success: false, error: String(error) }
  }
})

ipcMain.handle('app:getPath', (_, name: 'userData' | 'documents' | 'home') => {
  return app.getPath(name)
})

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
