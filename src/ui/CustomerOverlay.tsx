import { useEffect, useState } from 'react'
import { troubleContext, useCooking } from '../core/cooking'
import { guestById, type Guest, type GuestMood } from '../core/customers'
import { ingredientNames } from '../core/menu'
import { ticket, type Order, type TicketLine } from '../core/orders'
import { farewells } from '../core/reviewComments'
import { describeTrouble, isTroublemaker } from '../core/troubles'
import { CustomerPortrait } from './CustomerPortrait'
import { FoodIcon } from './FoodArt'

function lineLabel({ item, count, state }: TicketLine) {
  const name = ingredientNames[item]
  if (state === 'avoid') return 'Không ' + name.toLowerCase()
  if (state === 'broken') return `Không ${name.toLowerCase()}, nhưng tô đang có`
  return name + (count > 1 ? ' gấp đôi' : '') + (state === 'done' ? ', đã có' : '')
}

function Ticket({ order }: { order: Order }) {
  const noodle = useCooking(s => s.noodle)
  const added = useCooking(s => s.added)
  return <ul className="ticket" role="list" aria-label="Phiếu gọi món">
    {ticket(order, { noodle, added }).map(line => <li key={line.item} role="img" aria-label={lineLabel(line)}
      data-item={line.item} data-count={line.count} data-state={line.state}>
      <FoodIcon item={line.item} />
      {line.count === 0 && <svg className="ticket__cross" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 4 20 20" stroke="#fff" strokeWidth="6"/><path d="M3 3 21 21" stroke="#c22f50" strokeWidth="3.4"/>
      </svg>}
      {line.count > 1 && <b>×{line.count}</b>}
      {line.state === 'done' && <svg className="ticket__check" viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="8" fill="#167060"/><path d="M4 8.3 7 11l5-5.6" fill="none" stroke="#fff" strokeWidth="2.2"/>
      </svg>}
    </li>)}
  </ul>
}

type CustomerCardProps = {
  guest: Guest
  mood: GuestMood
  message: string
  order?: Order
  remaining?: number
}

function CustomerCard({ guest, mood, message, order, remaining }: CustomerCardProps) {
  const guestIndex = useCooking(s => s.guestIndex)
  const total = useCooking(s => s.orders.length)
  return <div className="customer-overlay" data-mood={mood} data-testid="guest" data-guest={guest.id}>
    <div className="customer-overlay__portrait" aria-hidden="true">
      <CustomerPortrait guest={guest} mood={mood} />
    </div>
    <div className="customer-bubble" data-mood={mood}>
      <div className="customer-bubble__heading">
        <strong>{guest.name}</strong>
        <span>{guestIndex + 1}/{total}</span>
      </div>
      <p role="status">{message}</p>
      {order && <Ticket order={order} />}
      {remaining !== undefined && <div className="customer-patience">
        <meter aria-label="Thời gian khách còn chờ" min={0} max={guest.patienceMs / 1000} value={remaining} />
        <span>{remaining} giây</span>
      </div>}
    </div>
  </div>
}

const secondsLeft = (deadline: number) => Math.max(0, Math.ceil((deadline - performance.now()) / 1000))

function WaitingCustomer({ guest, order, deadline }: { guest: Guest; order: Order; deadline: number }) {
  const [remaining, setRemaining] = useState(() => secondsLeft(deadline))

  useEffect(() => {
    const timer = window.setInterval(() => setRemaining(secondsLeft(deadline)), 200)
    return () => window.clearInterval(timer)
  }, [deadline])

  const mood = remaining * 1000 <= guest.patienceMs / 4 ? 'impatient' : 'waiting'
  return <CustomerCard guest={guest} mood={mood} message={order.dish} order={order} remaining={remaining} />
}

const greetings: Record<Guest['id'], (order: string) => string> = {
  mai: order => `Cho cô ${order} nha!`,
  tu: order => `Giao cho chú ${order} nhé!`,
  minh: order => `Cho mình ${order}.`,
  teo: order => `Ê, cho đại ca ${order}!`,
  tien: order => `Dạ, em cần ${order} ạ.`,
  loan: order => `Làm dì ${order}, lẹ nha con!`,
  na: order => `Con muốn ăn ${order} á!`,
  khoa: order => `Chào cả nhà! Cho mình ${order}.`,
}

function Troublemaker({ guest }: { guest: Guest }) {
  const s = useCooking()
  if (!isTroublemaker(guest.id)) return null
  const { line, mood } = describeTrouble(guest.id, troubleContext(s))
  return <CustomerCard guest={guest} mood={mood} message={line} />
}

export function CustomerOverlay() {
  const mode = useCooking(s => s.mode)
  const phase = useCooking(s => s.phase)
  const deadline = useCooking(s => s.deadline)
  const order = useCooking(s => s.orders[s.guestIndex])
  const day = useCooking(s => s.day)
  const guestIndex = useCooking(s => s.guestIndex)
  const parting = useCooking(s => s.parting)
  const outcome = useCooking(s => s.results[s.results.length - 1]?.outcome)

  if (mode === 'practice' || phase === 'summary') return null
  const guest = guestById(order.guestId)

  if (phase === 'cooking' && deadline !== null) {
    return <WaitingCustomer key={deadline} guest={guest} order={order} deadline={deadline} />
  }
  if (phase === 'trouble') return <Troublemaker guest={guest} />
  if (phase === 'reaction') {
    const lines = farewells[guest.id]
    return outcome === 'missed'
      ? <CustomerCard guest={guest} mood="sad" message="Thôi, để bữa khác vậy." />
      : <CustomerCard guest={guest} mood="waiting" message={parting || lines[(day + guestIndex) % lines.length]} />
  }
  const request = [order.dish.toLowerCase(), order.request].filter(Boolean).join(', ')
  return <CustomerCard guest={guest} mood="waiting" message={greetings[guest.id](request)} order={order} />
}
