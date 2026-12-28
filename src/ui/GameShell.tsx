import { useEffect, useRef } from 'react'
import { useGameStore } from '../core'
import { mountGame } from '../game'
import { statement } from '../core/accounts'
import { useCooking } from '../core/cooking'
import { money } from '../core/pricing'
import { CustomerOverlay } from './CustomerOverlay'
import { Cooking, Station } from './Cooking'

function DayHud() {
  const day = useGameStore(state => state.day)
  const cash = useGameStore(state => state.cash)
  const served = useCooking(state => state.served)
  const results = useCooking(state => state.results)
  const { closing } = statement(results, cash)

  return (
    <output className="day-hud">
      <span>Ngày <b className="day-hud__value">{day}</b></span>
      <span aria-label="Số tô đã nấu">
        <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 14h26c-1 7-6 11-13 11S5 21 3 14Zm8 14h10M10 10c-4-4 3-4 0-7m6 7c-4-4 3-4 0-7m6 7c-4-4 3-4 0-7" /></svg>
        {served} tô
      </span>
      <span className="day-hud__cash" role="group" aria-label="Tiền quán" data-negative={closing < 0}>
        <svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12" /><path d="m16 11 5 5-5 5-5-5Z" /></svg>
        <b data-testid="cash">{money(closing)}</b>
      </span>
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
      <CustomerOverlay />
      <Station />
    </section>
  )
}

export function GameShell() {
  return (
    <main className="game-shell">
      <header className="game-header">
        <svg className="seal" viewBox="0 0 52 52" aria-hidden="true">
          <circle cx="26" cy="26" r="25" fill="#ab3924" stroke="#edb569" strokeWidth="1.5"/>
          <circle cx="26" cy="26" r="21" fill="none" stroke="#ffc981"/>
          <path d="M12 25h28Q37 37 26 37T12 25M19 40h14M20 21q-4-3 0-6m6 6q-4-4 0-10m5 12 6-10m-2 10 6-7" stroke="#ffdaa0" strokeWidth="2.3" fill="none" strokeLinecap="round"/>
        </svg>
        <h1>Huỳnh Ký Mỳ Gia</h1>
        <DayHud />
      </header>
      <GameStage />
      <Cooking />
    </main>
  )
}
