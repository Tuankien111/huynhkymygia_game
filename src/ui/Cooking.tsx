import { useEffect, useState } from 'react'
import { useGameStore } from '../core'
import { statement } from '../core/accounts'
import { allAdded, blanch, pourDuration, recipes, toppings, useCooking, type Recipe, type Topping } from '../core/cooking'
import { guests, type Outcome } from '../core/customers'
import { money, prices } from '../core/pricing'
import { isDelivery } from '../core/reviews'
import { ReviewButton } from './ReviewBook'
import { DailyReport } from './DailyReport'
import { Bowl, Garnish } from './FoodArt'
import './delivery.css'

const act = () => useCooking.getState().act(performance.now())
const recipeKeys = Object.keys(recipes) as Recipe[]
const toppingKeys = Object.keys(toppings) as Topping[]
const percent = (ms: number) => (ms / blanch.limit) * 100 + '%'
const outcomeLabels: Record<Outcome, string> = {
  perfect: 'Mì chín tới',
  served: 'Đã phục vụ',
  missed: 'Lỡ đơn',
}

export function Station() {
  const { step, added, add } = useCooking()
  if (step === 'garnish') return <div className="ingredient-trays">
    {toppingKeys.map(item => <button key={item} type="button" disabled={added.includes(item)}
      aria-label={'Thêm ' + toppings[item] + ' từ khay'} onClick={() => add(item)}>
      <span>{added.includes(item) ? '✓' : '+'}</span>
    </button>)}
  </div>
  const pot = step === 'ready' || step === 'boiling'
  if (!pot && step !== 'drained') return null
  return <button type="button" className={`station ${pot ? 'pot' : 'dish'}`}
    aria-label={pot ? 'Dùng nồi trụng mì' : 'Chan nước vào tô'} onClick={act}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" /></svg>
  </button>
}

function BlanchMeter({ startedAt, hint }: { startedAt: number; hint: string }) {
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    let frame: number
    const animate = () => {
      setElapsed(performance.now() - startedAt)
      frame = requestAnimationFrame(animate)
    }
    animate()
    return () => cancelAnimationFrame(frame)
  }, [startedAt])
  const ready = elapsed >= blanch.ready
  const perfect = elapsed >= blanch.perfectFrom && elapsed <= blanch.perfectUntil
  return <div className="timing">
    <p role="status">{perfect ? 'Vớt ngay để mì dai ngon!' : ready ? 'Mì chín rồi, vớt thôi!' : hint || 'Vớt mì khi kim vào vùng xanh.'}</p>
    <div className="meter" aria-hidden="true">
      <div className="ready-zone" style={{ left: percent(blanch.ready) }} />
      <div className="sweet-spot" style={{ left: percent(blanch.perfectFrom), width: percent(blanch.perfectUntil - blanch.perfectFrom) }}>★</div>
      <div className="needle" style={{ left: percent(Math.min(elapsed, blanch.limit)) }} />
    </div>
    <div className="scale"><span>Còn sống</span><span>{(elapsed / 1000).toFixed(1).replace('.', ',')} giây</span><span>Chín tới</span></div>
  </div>
}

function OrderChannel({ delivery }: { delivery: boolean }) {
  return <span className="order-channel" data-delivery={delivery}>
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {delivery
        ? <><path d="M2 4h10v10H2zM12 8h3l3 3v3h-6M5 7h4"/><circle cx="5.5" cy="15" r="1.5" fill="currentColor"/><circle cx="15" cy="15" r="1.5" fill="currentColor"/></>
        : <path d="M2 14h16M4 11a6 6 0 0 1 12 0H4ZM10 5V3M5 17h10"/>}
    </svg>
    {delivery ? 'Đơn giao hàng' : 'Tại quầy'}
  </span>
}

function Menu() {
  const { mode, phase, guestIndex, choose, hint, practice, startShift, reviews } = useCooking()
  const inShift = mode === 'shift'
  const canSwitch = !inShift || (phase === 'ordering' && guestIndex === 0)

  return <section className="cookbook service-menu">
    <div className="section-label">Thực đơn</div>
    {inShift ? <div className="service-menu__heading">
      <h2>Chọn món mì</h2>
      <OrderChannel delivery={isDelivery(guests[guestIndex])} />
    </div> : <h2>Chọn món mì</h2>}
    <div className="recipes">
      {recipeKeys.map(id => <button type="button" className="recipe" key={id} onClick={() => choose(id)}>
        <Bowl recipe={id}/>
        <span><strong>{recipes[id].name}</strong>
        <small>{recipes[id].needs.map(item => toppings[item]).join(' · ')}</small></span>
        <span className="recipe__price">{money(prices[id].price)}</span>
      </button>)}
    </div>
    {inShift && <p className="order-hint" role="status">{hint}</p>}
    {canSwitch && <div className="practice-option">
      <button type="button" className="restart service-switch" onClick={inShift ? practice : startShift}>
        {inShift ? 'Nấu tự do' : 'Vào ca phục vụ'}
      </button>
      {inShift && reviews.length > 0 && <ReviewButton />}
      {!hint && <p>Nấu thử không ảnh hưởng tiền quán.</p>}
    </div>}
  </section>
}


const packingItems = [
  { item: 'noodles', action: 'Gói mì', packedLabel: 'Mì đã gói' },
  { item: 'broth', action: 'Gói nước dùng', packedLabel: 'Nước dùng đã gói' },
] as const

type PackingItem = typeof packingItems[number]['item']

function TakeoutContainer({ item, packed }: { item: PackingItem; packed: boolean }) {
  return <svg className="packing-art" viewBox="0 0 104 70" aria-hidden="true">
    <ellipse cx="52" cy="63" rx="37" ry="4" fill="#744226" opacity=".2" />
    {item === 'noodles' ? <g stroke="#8b542f" strokeWidth="1.5" strokeLinejoin="round">
      {!packed && <>
        <path d="m17 37 1-14 15-7h39l15 7v14Z" fill="#c58b53" />
        <path d="M30 33c2-8 9-10 14-4 4-7 10-6 13-1 8-7 14-2 16 5" fill="none" stroke="#ffe199" strokeWidth="4" strokeLinecap="round" />
        <path d="m60 26 11-3 4 5-10 3Z" fill="#b14e32" />
        <path d="M40 30c-5-1-8-5-6-9 5 0 10 3 9 7" fill="#547844" />
      </>}
      <path d="m17 36 13 25q22 6 44 0l13-25Z" fill="#dbac6b" />
      <path d="m17 36 53 5 4 20q-22 6-44 0Z" fill="#f6d69b" />
      <path d={packed ? 'm17 36 12-17 57 4 1 13-17 5Z' : 'm17 36-9-10 13-4 12 9 38 3 14-13 11 8-9 7-17 5Z'} fill="#ffe7b5" />
      {packed && <path d="m46 20 11 1 1 19-2 13-10-1 2-13Z" fill="#466f50" stroke="#35563d" />}
      <path d="m32 53 7 2m19 2 7-1" fill="none" stroke="#bb834f" strokeLinecap="round" />
    </g> : <g stroke="#815033" strokeWidth="1.5">
      <path d="m23 28 7 29c3 10 41 10 44 0l7-29Z" fill="#e2b478" />
      <path d="M26 42c11 11 41 11 52 0l-4 12c-10 11-34 11-44 0Z" fill="#f8dc9f" stroke="#b47b45" />
      {packed ? <>
        <path d="M23 25v7c0 14 58 14 58 0v-7Z" fill="#467857" />
        <ellipse cx="52" cy="25" rx="31" ry="9" fill="#7fa374" stroke="#3a6247" />
        <ellipse cx="52" cy="25" rx="23" ry="5.5" fill="none" stroke="#b9c58b" />
        <path d="m49 24 3 2 6-4" fill="none" stroke="#fff0bd" strokeWidth="2" strokeLinecap="round" />
      </> : <>
        <ellipse cx="52" cy="28" rx="29" ry="10" fill="#ffc57a" stroke="#ffe3ad" strokeWidth="3" />
        <ellipse cx="52" cy="30" rx="22" ry="6" fill="#b56536" stroke="none" />
        <path d="m37 30 4-2m10 4 4 1m9-3 5-2" stroke="#e7be6c" strokeLinecap="round" />
        <path d="M44 22c5-5-6-6-1-11m13 11c5-5-5-6-1-12" fill="none" stroke="#b0734d" strokeLinecap="round" />
      </>}
    </g>}
  </svg>
}

function Packing({ packed, pack, restart }: {
  packed: readonly PackingItem[]
  pack: (item: PackingItem, now: number) => void
  restart: () => void
}) {
  const ready = packingItems.every(({ item }) => packed.includes(item))
  return <section className="cookbook cooking packing">
    <div className="cook-heading">
      <div className="cook-heading__order">
        <h2>Đóng gói</h2>
        <OrderChannel delivery />
      </div>
      <button type="button" className="restart" onClick={restart}>Làm lại</button>
    </div>
    <div className="packing__items">
      {packingItems.map(({ item, action, packedLabel }) => {
        const sealed = packed.includes(item)
        return <button type="button" key={item} className="packing__item" disabled={sealed}
          onClick={() => pack(item, performance.now())}>
          <TakeoutContainer item={item} packed={sealed} />
          <span>{sealed && <span aria-hidden="true">✓ </span>}{sealed ? packedLabel : action}</span>
        </button>
      })}
    </div>
    <p className="packing__status" role="status">
      {ready ? 'Đủ hai phần, sẵn sàng giao.' : `Đã gói ${packed.length}/2 phần.`}
    </p>
    <button type="button" className="primary" disabled={!ready} onClick={act}>Giao cho tài xế</button>
  </section>
}

export function Cooking() {
  const cash = useGameStore(state => state.cash)
  const s = useCooking()
  const { step, startedAt, mode, phase, deadline } = s
  const inShift = mode === 'shift'
  const delivery = inShift && isDelivery(guests[s.guestIndex])
  const recipe = recipes[s.recipe]
  const done = allAdded(s)
  useEffect(() => {
    if (step !== 'boiling' && step !== 'pouring') return
    const deadline = startedAt + (step === 'boiling' ? blanch.limit : pourDuration)
    const timer = window.setTimeout(() => useCooking.getState().tick(Math.max(deadline, performance.now())),
      Math.max(0, deadline - performance.now()))
    return () => window.clearTimeout(timer)
  }, [step, startedAt])

  useEffect(() => {
    if (mode !== 'shift' || phase !== 'cooking' || deadline === null) return

    let timer: number
    const expire = () => {
      const now = performance.now()
      if (now < deadline) {
        timer = window.setTimeout(expire, Math.ceil(deadline - now))
      } else {
        useCooking.getState().tick(now)
      }
    }
    timer = window.setTimeout(expire, Math.max(0, Math.ceil(deadline - performance.now())))
    return () => window.clearTimeout(timer)
  }, [mode, phase, deadline])

  if (inShift && phase === 'summary') return <DailyReport />
  if (inShift && phase === 'reaction') {
    const line = statement(s.results, cash).lines[s.guestIndex]
    return <section className="cookbook result service-result">
      <Bowl recipe={line.recipe} />
      <div>
        <h2 role="status">{outcomeLabels[line.outcome]}</h2>
        <p>{recipes[line.recipe].name}</p>
      </div>
      <dl className="order-settlement">
        <div><dt>Tiền bán</dt><dd>{money(line.sale)}</dd></div>
        {line.tip > 0 && <div><dt>Tiền boa</dt><dd>{money(line.tip)}</dd></div>}
        <div><dt>Nguyên liệu</dt><dd>{money(-line.cost)}</dd></div>
        <div className="order-settlement__net" data-negative={line.net < 0}>
          <dt>Lãi/lỗ món</dt><dd>{money(line.net)}</dd>
        </div>
      </dl>
      <button type="button" className="primary" onClick={s.nextGuest}>
        {s.guestIndex === guests.length - 1 ? 'Xem kết quả' : 'Khách tiếp theo'}
      </button>
    </section>
  }

  if (step === 'menu') return <Menu />
  if (step === 'packing') return <Packing packed={s.packed} pack={s.pack} restart={s.menu} />
  if (step === 'served') return <section className="cookbook result" role="status">
    <div className="section-label">Đã hoàn thành</div>
    <Bowl recipe={s.recipe}/>
    <h2>{recipe.name}</h2>
    <p>{s.perfect ? 'Mì vừa chín tới, dai ngon!' : 'Tô mì nóng hổi, mèo cũng thèm!'}</p>
    <button className="primary" onClick={act}>Nấu tô tiếp theo</button>
  </section>

  const part = step === 'garnish' ? 2 : step === 'drained' || step === 'pouring' ? 1 : 0
  const labels = {
    ready: 'Trụng mì', boiling: 'Vớt mì', overdone: 'Trụng lại',
    drained: 'Chan nước dùng', pouring: 'Đang chan nước…',
    garnish: inShift ? (delivery ? 'Đóng gói' : 'Phục vụ') : 'Hoàn thành',
  }

  return <section className="cookbook cooking">
    <div className="cook-heading">
      {inShift ? <div className="cook-heading__order">
        <h2>{recipe.name}</h2>
        <OrderChannel delivery={delivery} />
      </div> : <h2>{recipe.name}</h2>}
      <button type="button" className="restart" onClick={s.menu}>{inShift ? 'Làm lại' : 'Đổi món'}</button>
    </div>
    <ol className="steps">
      {['Trụng mì', 'Chan nước', 'Thêm nhân'].map((label, i) =>
        <li key={label} className={i <= part ? 'reached' : ''} aria-current={i === part ? 'step' : undefined}>
          <span>{i < part ? '✓' : i + 1}</span>{label}
        </li>)}
    </ol>
    <div className="instruction">
      {step === 'ready' && <>
        <Bowl recipe={s.recipe} />
        <p>Chạm vào nồi để trụng mì.<br/>Vớt khi kim vào vùng xanh. Canh giữa ngôi sao để mì ngon nhất.</p>
      </>}
      {step === 'boiling' && <BlanchMeter startedAt={startedAt} hint={s.hint} />}
      {step === 'overdone' && <p role="alert"><b>Ôi, mì thành cháo rồi!</b><br/>Thử lại và vớt khi kim vào vùng xanh.</p>}
      {(step === 'drained' || step === 'pouring') && <>
        <Bowl recipe={s.recipe} />
        <p role="status">{s.perfect ? 'Vớt chuẩn! Mì vừa chín tới.' : 'Đã vớt mì ra tô.'}<br/>{step === 'drained' ? 'Chạm vào tô để chan nước dùng.' : 'Nước dùng đang được chan vào tô.'}</p>
      </>}
      {step === 'garnish' && <>
        <p role="status">{done ? 'Đủ nguyên liệu rồi!' : s.hint || 'Thêm ' + recipe.needs
          .filter(i => !s.added.includes(i))
          .map(i => toppings[i].toLowerCase())
          .join(', ') + '.'}</p>
        <div className="toppings">
          {toppingKeys.map(item => <button key={item} disabled={s.added.includes(item)} onClick={() => s.add(item)}>
            <Garnish item={item}/><span>{s.added.includes(item) ? '✓ ' : ''}{toppings[item]}</span>
          </button>)}
        </div>
      </>}
    </div>
    <button className="primary" disabled={step === 'pouring' || (step === 'garnish' && !done)} onClick={act}>{labels[step]}</button>
  </section>
}
