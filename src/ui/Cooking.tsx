import { useEffect, useState } from 'react'
import { blockedChoice, canRemake, pourDuration, troubleContext, useCooking } from '../core/cooking'
import { isDelivery, isLost, type Outcome } from '../core/customers'
import { noodlesAfter, type Noodles } from '../core/doneness'
import { available } from '../core/market'
import { bowlSlots, toppings } from '../core/menu'
import { bowlCost, money } from '../core/pricing'
import { potDoneness, staffIds } from '../core/shop'
import { describeTrouble, isTroublemaker } from '../core/troubles'
import { DebtButton } from './DebtBook'
import { ReviewButton } from './ReviewBook'
import { DailyReport } from './DailyReport'
import { Bowl, FoodIcon } from './FoodArt'
import './delivery.css'
import './kitchen.css'
import './trouble.css'

const act = () => useCooking.getState().act(performance.now())
export const outcomeLabels: Record<Outcome, string> = {
  perfect: 'Đúng món, sợi chuẩn',
  served: 'Đúng món',
  raw: 'Đúng món, sợi còn sống',
  mushy: 'Đúng món, sợi bị nhão',
  wrong: 'Sai món, khách bỏ đi',
  missed: 'Lỡ đơn',
}

// The pot and the bowl in the scene answer to taps as well as the tools on the counter.
export function Station() {
  const step = useCooking(s => s.step)
  if (step !== 'boiling' && step !== 'drained') return null
  const pot = step === 'boiling'
  return <button type="button" className={`station ${pot ? 'pot' : 'dish'}`}
    aria-label={pot ? 'Vớt sợi khỏi nồi' : 'Chan nước vào tô'} onClick={act}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" /></svg>
  </button>
}

const boilingHints: Record<Noodles, string> = {
  raw: 'Sợi còn sống. Vớt lúc nào cũng được, khách sẽ đánh giá!',
  good: 'Sợi chín rồi, vớt được!',
  perfect: 'Vớt ngay để sợi dai ngon!',
  mushy: 'Sợi bắt đầu nhão, vớt lẹ lên!',
}
const liftedHints: Record<Noodles, string> = {
  raw: 'Lỡ tay rồi, sợi còn sống!',
  good: 'Đã vớt sợi ra tô.',
  perfect: 'Vớt chuẩn! Sợi vừa chín tới.',
  mushy: 'Vớt trễ, sợi bị nhão rồi!',
}

function BlanchMeter({ startedAt }: { startedAt: number }) {
  const upgrades = useCooking(s => s.upgrades)
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    let frame: number
    const animate = () => {
      setElapsed(Math.max(0, performance.now() - startedAt))
      frame = requestAnimationFrame(animate)
    }
    animate()
    return () => cancelAnimationFrame(frame)
  }, [startedAt])
  const zones = potDoneness(upgrades)
  const at = (ms: number) => (ms / zones.limit) * 100 + '%'
  const span = (from: number, until: number) => ({ left: at(from), width: at(until - from) })
  return <div className="timing">
    <p role="status">{boilingHints[noodlesAfter(elapsed, zones)]}</p>
    <div className="meter" aria-hidden="true">
      <div className="ready-zone" style={span(zones.ready, zones.mushy)} />
      <div className="sweet-spot" style={span(zones.perfectFrom, zones.perfectUntil)}>★</div>
      <div className="mushy-zone" style={span(zones.mushy, zones.limit)} />
      <div className="needle" style={{ left: at(Math.min(elapsed, zones.limit)) }} />
    </div>
    <div className="scale"><span>Còn sống</span><span>{(elapsed / 1000).toFixed(1).replace('.', ',')} giây</span><span>Nhão</span></div>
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

function NoodlePicker({ delivery }: { delivery: boolean }) {
  const { mode, phase, day, guestIndex, orders, stock, clean, deadline, practice, startShift, soldOut, reviews, debts, hint } = useCooking()
  const inShift = mode === 'shift'
  const canSwitch = !inShift || (phase === 'ordering' && guestIndex === 0 && deadline === null)
  const gone = inShift && phase === 'ordering' && !!stock && !available(stock, orders[guestIndex])
  return <section className="cookbook service-menu">
    <div className="service-menu__heading">
      <h2>{gone ? 'Hết nguyên liệu' : 'Chọn sợi'}</h2>
      {inShift && <OrderChannel delivery={delivery} />}
    </div>
    <p role="status">{hint || (gone ? 'Kho không đủ để nấu món khách gọi.'
      : inShift && !clean ? 'Hết tô sạch! Bấm bồn rửa chén trước đã.' : 'Chạm mì, hủ tiếu hoặc bún trên quầy để trụng.')}</p>
    {gone && <button type="button" className="primary" onClick={soldOut}>Báo khách hết món</button>}
    {canSwitch && <div className="practice-option">
      <button type="button" className="restart service-switch" onClick={inShift ? practice : startShift}>
        {inShift ? 'Nấu tự do' : 'Vào ca phục vụ'}
      </button>
      {inShift && reviews.length > 0 && <ReviewButton />}
      {inShift && debts.length > 0 && <DebtButton />}
      <p>{inShift ? `Ngày ${day} có ${orders.length} khách. Nấu thử không ảnh hưởng tiền quán.` : 'Nấu thử không ảnh hưởng tiền quán.'}</p>
    </div>}
  </section>
}

function Garnish({ delivery }: { delivery: boolean }) {
  const { mode, added, hint, messy, remove, restart } = useCooking()
  const inShift = mode === 'shift'
  return <section className="cookbook kitchen">
    <p role="status">{hint || (messy ? 'Quầy đang bẩn, lau đi kẻo khách chê.'
      : added.length ? 'Chạm món dưới đây để bớt.' : 'Chạm khay trên quầy để thêm vào tô.')}</p>
    <div className="bowl-slots" role="group" aria-label="Món trong tô">
      {Array.from({ length: bowlSlots }, (_, i) => {
        const item = added[i]
        return item
          ? <button type="button" key={i} aria-label={'Bớt ' + toppings[item].toLowerCase()} onClick={() => remove(i)}>
            <FoodIcon item={item} />
          </button>
          : <span key={i} />
      })}
    </div>
    <div className="kitchen__actions">
      <button type="button" className="discard" aria-label="Đổ bỏ, nấu lại" onClick={restart}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8a8 8 0 1 1-1 6M5 3v5h5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
      </button>
      <button type="button" className="primary" onClick={act}>
        {!inShift ? 'Hoàn thành' : delivery ? 'Đóng gói' : 'Phục vụ'}
      </button>
    </div>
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

// The clock stands still here, so the owner can read before choosing.
function TroubleChoices() {
  const s = useCooking()
  const { guestId } = s.orders[s.guestIndex]
  if (!isTroublemaker(guestId)) return null
  const { title, choices } = describeTrouble(guestId, troubleContext(s))
  return <section className="cookbook trouble" aria-labelledby="trouble-title">
    <h2 id="trouble-title">{title}</h2>
    {choices.map(({ id, label, detail }) => <button type="button" key={id} data-choice={id} disabled={blockedChoice(s,id)}
      onClick={() => s.decide(id, performance.now())}>
      <strong>{label}</strong>
      <span>{blockedChoice(s,id) ? 'Thiếu nguyên liệu' : detail}</span>
    </button>)}
  </section>
}

// A wrong bowl is lost either way. The owner decides whether the guest is lost too.
function WrongDish() {
  const s = useCooking()
  const waste = money(bowlCost(s.noodle, s.added, s.slices))
  const possible = canRemake(s)
  const amend = (choice: 'leave' | 'remake') => s.amend(choice, performance.now())
  return <section className="cookbook trouble" aria-labelledby="wrong-title">
    <h2 id="wrong-title">Sai món rồi!</h2>
    <button type="button" data-choice="leave" onClick={() => amend('leave')}>
      <strong>Để khách bỏ đi</strong>
      <span>Mất khách, mất sao, lỗ tô {waste}</span>
    </button>
    <button type="button" data-choice="remake" disabled={!possible} onClick={() => amend('remake')}>
      <strong>Làm lại tô mới</strong>
      <span>{possible ? `Lỗ tô sai ${waste}, khách vui vẻ, không mất sao` : 'Không đủ nguyên liệu để nấu lại'}</span>
    </button>
  </section>
}

function OrderSettled() {
  const { results, guestIndex, orders, nextGuest } = useCooking()
  const line = results[results.length - 1]
  return <section className="cookbook result service-result">
    {line.noodle && line.outcome !== 'missed' &&
      <Bowl noodle={line.noodle} added={line.added} slices={line.slices} sauces={line.sauces} />}
    <div>
      <h2 role="status" data-outcome={line.outcome} data-lost={isLost(line.outcome)}>{outcomeLabels[line.outcome]}</h2>
      <p>{line.dish}</p>
    </div>
    <dl className="order-settlement">
      {line.owed > 0
        ? <div><dt>Ghi sổ nợ</dt><dd>{money(line.owed)}</dd></div>
        : <div><dt>Tiền bán</dt><dd>{money(line.sale)}</dd></div>}
      {line.repaid > 0 && <div><dt>Thu nợ cũ</dt><dd>{money(line.repaid)}</dd></div>}
      {line.tip > 0 && <div><dt>Tiền boa</dt><dd>{money(line.tip)}</dd></div>}
      <div><dt>Nguyên liệu</dt><dd>Đã mua</dd></div>
      {line.lost > 0 && <div className="order-settlement__lost"><dt>Lỗ nguyên liệu (đã mua)</dt><dd data-testid="lost">{money(line.lost)}</dd></div>}
      <div className="order-settlement__net" data-negative={line.net < 0}>
        <dt>Thu tại quầy</dt><dd data-testid="order-net">{money(line.net)}</dd>
      </div>
    </dl>
    <button type="button" className="primary" onClick={() => nextGuest(performance.now())}>
      {guestIndex === orders.length - 1 ? 'Xem kết quả' : 'Khách tiếp theo'}
    </button>
  </section>
}

export function Cooking() {
  const s = useCooking()
  const { step, startedAt, mode, phase, deadline } = s
  const inShift = mode === 'shift'
  const delivery = inShift && isDelivery({ id: s.orders[s.guestIndex].guestId })
  const staffed = staffIds.some(id => s.staff[id] !== undefined)
  useEffect(() => {
    if (step !== 'pouring') return
    const end = startedAt + pourDuration
    const timer = window.setTimeout(() => useCooking.getState().tick(Math.max(end, performance.now())),
      Math.max(0, end - performance.now()))
    return () => window.clearTimeout(timer)
  }, [step, startedAt])

  useEffect(() => {
    if (mode !== 'shift' || deadline === null) return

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
  }, [mode, deadline])

  useEffect(() => {
    if (!staffed) return
    const timer = window.setInterval(() => useCooking.getState().assist(performance.now()), 300)
    return () => window.clearInterval(timer)
  }, [staffed])

  if (inShift && phase === 'summary') return <DailyReport />
  if (inShift && phase === 'trouble') return <TroubleChoices />
  if (inShift && phase === 'wrong') return <WrongDish />
  if (inShift && phase === 'reaction') return <OrderSettled />
  if (step === 'menu') return <NoodlePicker delivery={delivery} />
  if (step === 'garnish') return <Garnish delivery={delivery} />
  if (step === 'packing') return <Packing packed={s.packed} pack={s.pack} restart={s.restart} />
  if (step === 'served') return <section className="cookbook result" role="status">
    <Bowl noodle={s.noodle ?? 'mi'} added={s.added} slices={s.slices} sauces={s.sauces} />
    <h2>Món của bạn đây!</h2>
    <p>{s.cooked === 'perfect' ? 'Sợi vừa chín tới, dai ngon!' : liftedHints[s.cooked]}</p>
    <button type="button" className="primary" onClick={act}>Nấu tô tiếp theo</button>
  </section>

  return <section className="cookbook cooking">
    <div className="instruction">
      {step === 'boiling' && <BlanchMeter startedAt={startedAt} />}
      {(step === 'drained' || step === 'pouring') && <p role="status">
        {liftedHints[s.cooked]}<br/>
        {step === 'drained' ? 'Chạm vào tô hoặc vá múc canh để chan nước dùng.' : 'Nước dùng đang được chan vào tô.'}
      </p>}
    </div>
    <button type="button" className="primary" disabled={step === 'pouring'} onClick={act}>
      {step === 'boiling' ? 'Vớt sợi' : step === 'drained' ? 'Chan nước dùng' : 'Đang chan nước…'}
    </button>
  </section>
}
