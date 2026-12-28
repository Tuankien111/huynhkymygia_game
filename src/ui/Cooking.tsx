import { useEffect, useState } from 'react'
import { allAdded, blanch, pourDuration, recipes, toppings, useCooking, type Recipe, type Topping } from '../core/cooking'
import { Bowl, Garnish } from './FoodArt'

const act = () => useCooking.getState().act(performance.now())
const recipeKeys = Object.keys(recipes) as Recipe[]
const toppingKeys = Object.keys(toppings) as Topping[]
const percent = (ms: number) => (ms / blanch.limit) * 100 + '%'

export function Station() {
  const step = useCooking(s => s.step)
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

function Menu() {
  const choose = useCooking(s => s.choose)
  return <>
    <div className="section-label">Thực đơn</div>
    <h2>Chọn món mì</h2>
    <div className="recipes">
      {recipeKeys.map(id => <button className="recipe" key={id} onClick={() => choose(id)}>
        <Bowl recipe={id}/>
        <span><strong>{recipes[id].name}</strong>
        <small>{recipes[id].needs.map(item => toppings[item]).join(' · ')}</small></span>
        <span className="arrow" aria-hidden="true">›</span>
      </button>)}
    </div>
  </>
}

export function Cooking() {
  const s = useCooking()
  const { step, startedAt } = s
  const recipe = recipes[s.recipe]
  const done = allAdded(s)
  useEffect(() => {
    if (step !== 'boiling' && step !== 'pouring') return
    const deadline = startedAt + (step === 'boiling' ? blanch.limit : pourDuration)
    const timer = window.setTimeout(() => useCooking.getState().tick(Math.max(deadline, performance.now())),
      Math.max(0, deadline - performance.now()))
    return () => window.clearTimeout(timer)
  }, [step, startedAt])

  if (step === 'menu') return <section className="cookbook"><Menu /></section>
  if (step === 'served') return <section className="cookbook result" role="status">
    <div className="section-label">Đã hoàn thành</div>
    <Bowl recipe={s.recipe}/>
    <h2>{recipe.name}</h2>
    <p>{s.perfect ? 'Mì vừa chín tới, dai ngon!' : 'Tô mì nóng hổi đã sẵn sàng!'}</p>
    <button className="primary" onClick={act}>Nấu tô tiếp theo</button>
  </section>

  const part = step === 'garnish' ? 2 : step === 'drained' || step === 'pouring' ? 1 : 0
  const labels = {
    ready: 'Trụng mì', boiling: 'Vớt mì', overdone: 'Trụng lại',
    drained: 'Chan nước dùng', pouring: 'Đang chan nước…', garnish: 'Hoàn thành',
  }

  return <section className="cookbook cooking">
    <div className="cook-heading">
      <h2>{recipe.name}</h2>
      <button className="restart" onClick={s.menu}>Đổi món</button>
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
      {step === 'overdone' && <p role="alert"><b>Mì đã quá mềm!</b><br/>Thử lại và vớt khi kim vào vùng xanh.</p>}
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
