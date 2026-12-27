import { createRoot } from 'react-dom/client'
import { GameShell } from './ui/GameShell'
import './ui/game-shell.css'

const root = document.getElementById('root')

if (!root) {
  throw new Error('Không tìm thấy vùng hiển thị trò chơi.')
}

createRoot(root).render(<GameShell />)
