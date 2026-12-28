import { useEffect, useRef } from 'react'
import { useGameStore } from '../core'
import { mountGame } from '../game'

function DayHud() {
  const day = useGameStore(state => state.day)

  return (
    <output className="day-hud">
      <span className="day-hud__label">Ngày</span>
      <span className="day-hud__value">{day}</span>
    </output>
  )
}

function GameStage() {
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = hostRef.current

    if (host) {
      return mountGame(host)
    }
  }, [])

  return (
    <section className="game-stage" aria-label="Khu vực chơi">
      <div className="game-stage__host" ref={hostRef} />
    </section>
  )
}

export function GameShell() {
  return (
    <main className="game-shell">
      <header className="game-header">
        <h1>Huỳnh Ký Mỳ Gia</h1>
        <DayHud />
      </header>
      <GameStage />
    </main>
  )
}
