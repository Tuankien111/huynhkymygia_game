import { Market } from './Market'
import { useEffect, useRef, useState } from 'react'
import { mountGame } from '../game'
import { statement } from '../core/accounts'
import { useCooking } from '../core/cooking'
import { averageStars } from '../core/reviews'
import { money } from '../core/pricing'
import { CustomerOverlay } from './CustomerOverlay'
import { Cooking, Station } from './Cooking'
import { Counter } from './Counter'

function DayHud() {
  const day = useCooking(state => state.day)
  const cash = useCooking(state => state.cash)
  const served = useCooking(state => state.served)
  const results = useCooking(state => state.results)
  const reviews = useCooking(state => state.reviews)
  // The score stays hidden until the day closes.
  const revealed = useCooking(state => state.phase === 'summary')
  const score = revealed ? averageStars(reviews.slice(0, results.length)) : 0
  const { closing } = statement(results, cash, { count: useCooking(s => s.orders.length), spent: useCooking(s => s.stock ? 0 : undefined) })

  return (
    <div className="day-hud">
      <div className="day-info">
        <span>Ngày <b className="day-hud__value">{day}</b></span>
        <small>{served} tô</small>
      </div>
      <div className="shop-name">
        <h1>Huỳnh Ký Mỳ Gia</h1>
        <span className="day-hud__cash" data-negative={closing < 0}>
          <svg viewBox="0 0 30 30" aria-hidden="true">
            <circle cx="15" cy="15" r="13" fill="#ffd858" stroke="#9d5226" strokeWidth="2"/>
            <circle cx="15" cy="15" r="9" fill="#ffba37" stroke="#fff18d" strokeWidth="2"/>
            <path d="M15 8l5 7-5 7-5-7Z" fill="#fffaad"/>
          </svg>
          <b data-testid="cash">{money(closing)}</b>
        </span>
      </div>
      <div className="day-score">
        <span aria-hidden="true">{revealed ? '★'.repeat(Math.round(score)) + '☆'.repeat(5 - Math.round(score)) : '? ? ?'}</span>
        <small>{revealed ? score.toFixed(1).replace('.', ',') + ' / 5' : 'Sao bí mật'}</small>
      </div>
    </div>
  )
}

const quips = [
  'Meo! Trả lương bằng xá xíu nha!',
  'Tui canh nồi. Bạn canh tui.',
  'Mì thì dai, còn tui thì đẹp!',
  'Vuốt đầu nữa là tính thêm tiền boa!',
  'Ai kêu mì không hành? Tui cũng không làm!',
]

function CatChef() {
  const [index, setIndex] = useState(-1)
  const [talking, setTalking] = useState(false)
  useEffect(() => {
    if (!talking) return
    const timer = window.setTimeout(() => setTalking(false), 2800)
    return () => window.clearTimeout(timer)
  }, [index, talking])
  return <button type="button" className="cat-chef" aria-label="Chọc mèo phụ bếp" onClick={() => {
    setIndex(i => (i + 1) % quips.length)
    setTalking(true)
  }}>
    {talking && <span key={index} role="status">{quips[index]}</span>}
  </button>
}

function GameStage() {
  const ordering = useCooking(s => s.phase === 'ordering' && s.step === 'menu')
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = hostRef.current

    if (host) {
      return mountGame(host)
    }
  }, [])

  return (
    <section className="game-stage" aria-label="Khu vực chơi">
      <div className="game-stage__scene">
        <div className="game-stage__host" ref={hostRef} />
        {ordering && <CatChef />}
        <Station />
      </div>
      <CustomerOverlay />
    </section>
  )
}

export function GameShell() {
  // Decisions and results take over the counter's place.
  const working = useCooking(s => s.mode === 'practice' ? s.step !== 'served'
    : (s.phase === 'ordering' || s.phase === 'cooking') && s.step !== 'packing')
  if (useCooking(s => s.shopping)) return <Market />
  return (
    <main className="game-shell" data-working={working}>
      <header className="game-header">
        <DayHud />
      </header>
      <GameStage />
      {working && <Counter />}
      <Cooking />
    </main>
  )
}
