import { createRoot } from 'react-dom/client'
import { useCooking } from './core/cooking'
import { saveReviews } from './core/reviews'
import { GameShell } from './ui/GameShell'
import '@fontsource-variable/nunito'
import './ui/game-shell.css'

const root = document.getElementById('root')

if (!root) {
  throw new Error('Không tìm thấy vùng hiển thị trò chơi.')
}

// Reviews persist independently of the opening balance, including replies before day close.
const unsubscribe = useCooking.subscribe((state, previous) => {
  if (state.reviews === previous.reviews) return
  const archiveAvailable = saveReviews(state.reviews)
  if (archiveAvailable !== state.archiveAvailable) useCooking.setState({ archiveAvailable })
})
if (import.meta.hot) import.meta.hot.dispose(unsubscribe)

createRoot(root).render(<GameShell />)
