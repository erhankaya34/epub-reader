import { Routes, Route } from 'react-router-dom'
import { LibraryPage } from './pages/LibraryPage'
import { ReaderPage } from './pages/ReaderPage'

function App() {
  return (
    <div className="h-screen bg-background text-foreground">
      <Routes>
        <Route path="/" element={<LibraryPage />} />
        <Route path="/reader/:bookId" element={<ReaderPage />} />
      </Routes>
    </div>
  )
}

export default App
