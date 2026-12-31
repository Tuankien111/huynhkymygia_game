import type { ReactNode } from 'react'
import { hintDays, useCooking } from '../core/cooking'
import {
  ingredientNames, isMeat, noodles, sauces, slicesPerPortion,
  type Ingredient, type Meat, type Noodle, type Sauce, type Topping,
} from '../core/menu'
import { countOf } from '../core/orders'
import { FoodIcon, itemName, MeatBlock } from './FoodArt'
import './counter.css'

const noodleKeys = Object.keys(noodles) as Noodle[]
const sauceKeys = Object.keys(sauces) as Sauce[]
// The rows of trays, laid out like the owner's sketch of the cart.
const trays: Topping[] = ['egg', 'wonton', 'wontonPork', 'kidney', 'loin', 'fishball', 'shrimp', 'squid']
const vegetables: Topping[] = ['sprouts', 'chives', 'greens']
const seasonings: Topping[] = ['pepper', 'chili', 'scallion', 'shallots']

type CellProps = {
  item: Ingredient | Sauce
  label: string
  disabled: boolean
  onClick: () => void
  stock?: number
  used?: number
  // Points a new owner at something the order still lacks.
  needed?: boolean
  pressed?: boolean
}

function Cell({ item, label, disabled, onClick, stock, used = 0, needed, pressed }: CellProps) {
  return <button type="button" className="cell" data-item={item} data-needed={needed && !disabled} data-empty={stock === 0}
    aria-label={label} aria-pressed={pressed} disabled={disabled} onClick={onClick}>
    <FoodIcon item={item} />
    <span className="cell__name">{itemName(item)}</span>
    {stock !== undefined && <small className="cell__stock">{stock}</small>}
    {used > 0 && <b className="cell__used">{used}</b>}
  </button>
}

function Topper({ item }: { item: Topping }) {
  const { step, mode, phase, day, stock, orders, guestIndex, added, slices, board, open, add, place } = useCooking()
  const left = mode === 'shift' ? stock && (stock[item] ?? 0) : undefined
  const portions = orders[guestIndex]?.needs[item] ?? 0
  const meat = isMeat(item)
  const used = meat ? slices[item] ?? 0 : countOf(added, item)
  const spare = meat && !!open[item]
  const short = used < (meat ? portions * slicesPerPortion : portions)
  return <Cell item={item} stock={left} used={used}
    label={meat ? `Đặt ${ingredientNames[item].toLowerCase()} lên thớt` : 'Thêm ' + ingredientNames[item].toLowerCase()}
    disabled={step !== 'garnish' || phase === 'trouble' || (left === 0 && !spare)}
    needed={mode === 'shift' && day <= hintDays && short && !(meat && board === item)}
    pressed={meat ? board === item : undefined}
    onClick={() => meat ? place(item) : add(item)} />
}

function Tool({ name, label, active, onClick, children }: {
  name: string; label: string; active: boolean; onClick: () => void; children: ReactNode
}) {
  return <button type="button" className={'tool tool--' + name} aria-label={label} disabled={!active} onClick={onClick}>
    {children}
    <span className="cell__name">{label.split(':')[0]}</span>
  </button>
}

const outline = { stroke: '#612f26', strokeWidth: 3, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

const Strainer = () => <svg viewBox="0 0 44 120" aria-hidden="true" {...outline}>
  <path d="M22 6V72" strokeWidth="11"/><path d="M22 6V72" stroke="#c98a52" strokeWidth="5.5"/>
  <path d="M4 76Q4 114 22 114Q40 114 40 76Z" fill="#dfe5ea"/>
  <path d="M10 86H34M11 95H33M15 104H29M16 80V108M22 80V112M28 80V108" stroke="#8492a0" strokeWidth="1.8"/>
  <ellipse cx="22" cy="76" rx="18" ry="6" fill="#f7f9fb"/>
</svg>

const Ladle = () => <svg viewBox="0 0 44 120" aria-hidden="true" {...outline}>
  <path d="M22 14V76" strokeWidth="10"/><path d="M22 14V76" stroke="#c3ccd4" strokeWidth="5"/>
  <path d="M22 14Q22 5 31 7" fill="none" strokeWidth="5"/>
  <path d="M4 78Q4 114 22 114Q40 114 40 78Z" fill="#b9c4cd"/>
  <ellipse cx="22" cy="78" rx="18" ry="7" fill="#ffc65c"/>
</svg>

const Towel = () => <svg viewBox="0 0 80 64" aria-hidden="true" {...outline}>
  <path d="M8 16Q38 6 70 14L74 46Q42 58 10 50Z" fill="#fff"/>
  <path d="M9 26Q40 17 71 24M10 40Q40 48 73 37" fill="none" stroke="#e4577a" strokeWidth="5"/>
  <path d="M52 12L56 52" stroke="#e4577a" strokeWidth="4"/>
</svg>

function Knife() {
  return <svg className="board__knife" viewBox="0 0 110 46" aria-hidden="true" {...outline}>
    <path d="M6 10H70V34Q30 40 6 26Z" fill="#dfe5ea"/>
    <path d="M10 25Q34 34 67 29" fill="none" stroke="#fff" strokeWidth="3"/>
    <rect x="70" y="12" width="36" height="13" rx="6" fill="#8a4b2c"/>
    <path d="M79 18h.1M90 18h.1" stroke="#ffd98a" strokeWidth="4"/>
  </svg>
}

function Board() {
  const { step, phase, mode, board, open, stock, slices, cut } = useCooking()
  const active = step === 'garnish' && phase !== 'trouble'
  const total = Object.values(slices).reduce((sum, n) => sum + n, 0)
  const limited = mode === 'shift' && stock
  const left = board ? open[board] || (!limited || stock[board as Meat] ? slicesPerPortion : 0) : 0
  return <button type="button" className="board" aria-label="Bấm dao cắt một lát thịt" disabled={!active} data-ready={active && !!board} onClick={cut}>
    <span className="board__wood">
      {board && left > 0 && <span className="board__meat"><MeatBlock meat={board} left={left} /></span>}
      {/* A new key replays the chop on every slice. */}
      <span className="board__blade" key={total} data-chop={total > 0}><Knife /></span>
    </span>
    <span className="cell__name">{board ? `Bấm dao cắt ${ingredientNames[board].toLowerCase()}` : 'Thớt + Dao'}</span>
    {total > 0 && <b className="cell__used">{total} lát</b>}
  </button>
}

function BowlStack({ count, dirty }: { count: number; dirty?: boolean }) {
  return <svg className="bowl-stack" viewBox="0 0 90 90" preserveAspectRatio="xMidYMax meet" aria-hidden="true" {...outline}>
    {Array.from({ length: count }, (_, i) => {
      const y = 72 - i * 11
      return <g key={i} transform={dirty ? `rotate(${i % 2 ? 7 : -6} 45 ${y})` : undefined}>
        <path d={`M12 ${y - 12}Q14 ${y + 10} 34 ${y + 12}H56Q76 ${y + 10} 78 ${y - 12}Z`} fill={dirty ? '#f3e6cf' : '#fff'} strokeWidth="2.4"/>
        <ellipse cx="45" cy={y - 12} rx="33" ry="7" fill={dirty ? '#d9a35f' : '#f1f5f7'} strokeWidth="2.4"/>
        {dirty && <path d={`M24 ${y - 1}q4 5 8 1M52 ${y + 3}q5 3 9-3`} fill="none" stroke="#b8702f" strokeWidth="3"/>}
      </g>
    })}
  </svg>
}

// Clean bowls wait on the shelf above the sink, as in the sketch.
function Sink() {
  const { clean, dirty, mode, phase, wash } = useCooking()
  const active = mode === 'shift' && dirty > 0 && (phase === 'ordering' || phase === 'cooking')
  return <>
    <div className="rack" role="img" aria-label={mode === 'shift' ? `Còn ${clean} tô sạch` : 'Kệ tô sạch'} data-empty={mode === 'shift' && !clean}>
      <BowlStack count={mode === 'shift' ? Math.min(clean, 6) : 4} />
      <span className="cell__name">Tô sạch{mode === 'shift' && <b data-testid="clean"> {clean}</b>}</span>
    </div>
    <button type="button" className="sink" aria-label={dirty ? `Rửa chén, còn ${dirty} tô dơ` : 'Bồn rửa trống'}
      disabled={!active} data-urgent={active && !clean} onClick={wash}>
      <span className="sink__basin">
        <svg className="sink__tap" viewBox="0 0 60 50" aria-hidden="true" {...outline}>
          <path d="M8 -4V12H34V32" fill="none" strokeWidth="15"/>
          <path d="M8 -4V12H34V32" fill="none" stroke="#e4e9ed" strokeWidth="9"/>
          <path d="M22 6V-4" stroke="#d63c63" strokeWidth="8"/>
          {dirty > 0 && <path d="M34 38V50" stroke="#5ec3e2" strokeWidth="6"/>}
        </svg>
        <BowlStack count={Math.min(dirty, 6)} dirty />
        <span className="sink__water" />
      </span>
      <span className="cell__name">{dirty ? <>Bấm để rửa <b data-testid="dirty">{dirty}</b></> : 'Bồn rửa chén'}</span>
    </button>
  </>
}

export function Counter() {
  const { step, phase, mode, day, stock, orders, guestIndex, noodle, sauces: poured, messy, choose, act, season, wipe } = useCooking()
  const limited = mode === 'shift' ? stock : undefined
  const waiting = step === 'menu' && (phase === 'ordering' || phase === 'cooking')
  const garnishing = step === 'garnish' && phase !== 'trouble'
  const order = mode === 'shift' ? orders[guestIndex] : undefined
  const helping = day <= hintDays
  const now = () => performance.now()
  return <section className="counter" aria-label="Quầy hàng" data-messy={messy}>
    {noodleKeys.map(id => <div key={id} className="slot" style={{ gridArea: id }}>
      <Cell item={id} label={'Trụng ' + noodles[id].toLowerCase()} stock={limited && (limited[id] ?? 0)}
        disabled={!waiting || (!!limited && !limited[id])} needed={helping && !noodle && order?.noodle === id}
        used={noodle === id ? 1 : 0} onClick={() => choose(id, now())} />
    </div>)}
    <div className="slot slot--veg">{vegetables.map(item => <Topper key={item} item={item} />)}</div>
    <div className="slot slot--sauces" role="group" aria-label="Quầy nước chấm">
      {sauceKeys.map(id => <Cell key={id} item={id} label={(poured.includes(id) ? 'Bớt ' : 'Thêm ') + sauces[id].toLowerCase()}
        disabled={!garnishing} pressed={poured.includes(id)} needed={helping && order?.sauce === id && !poured.includes(id)}
        onClick={() => season(id)} />)}
    </div>
    <div className="slot slot--tools">
      <Tool name="towel" label={messy ? 'Khăn lau: quầy đang bẩn' : 'Khăn lau'} active={messy && (waiting || phase === 'cooking')} onClick={wipe}><Towel /></Tool>
      <Tool name="ladle" label="Vá múc canh: chan nước dùng" active={step === 'drained'} onClick={() => act(now())}><Ladle /></Tool>
      <Tool name="strainer" label="Vá trụng: vớt sợi" active={step === 'boiling'} onClick={() => act(now())}><Strainer /></Tool>
    </div>
    <div className="slot slot--trays">{trays.map(item => <Topper key={item} item={item} />)}</div>
    <div className="slot slot--cuts">
      <div className="cuts__meat"><Topper item="pork" /><Topper item="mince" /></div>
      <Board />
      <div className="cuts__spice">{seasonings.map(item => <Topper key={item} item={item} />)}</div>
    </div>
    <Sink />
  </section>
}
