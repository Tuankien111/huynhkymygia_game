import { create } from 'zustand'
import { loadOpening, saveOpening, statement } from './accounts'
import { guestById, isDelivery, type OrderResult } from './customers'
import { bowlSlots, toppings, type Noodle, type Shelf, type Topping } from './menu'
import { dayOrders, matches, payment, type Order } from './orders'
import { bowlCost } from './pricing'
import { archive, loadReviews, replyLimit, writeReview, type Review } from './reviews'

export const blanch = { ready: 3000, perfectFrom: 3600, perfectUntil: 4800, limit: 5500 }
export const pourDuration = 900
// Shelf counters point at missing ingredients while a new owner learns the kitchen.
export const hintDays = 3

type Step = 'menu' | 'boiling' | 'overdone' | 'drained' | 'pouring' | 'garnish' | 'packing' | 'served'
type PackingItem = 'noodles' | 'broth'
type Bowl = {
  noodle: Noodle | null
  step: Step
  startedAt: number
  perfect: boolean
  added: Topping[]
  shelf: Shelf
  packed: PackingItem[]
  hint: string
}

const fresh: Bowl = {
  noodle: null, step: 'menu', startedAt: 0, perfect: false, added: [], shelf: 'meat', packed: [], hint: '',
}

type Cooking = Bowl & {
  mode: 'shift' | 'practice'
  phase: 'ordering' | 'cooking' | 'reaction' | 'summary'
  day: number
  cash: number
  orders: Order[]
  guestIndex: number
  deadline: number | null
  // Cost of bowls thrown away during the current order.
  wasted: number
  results: OrderResult[]
  served: number
  reviews: Review[]
  // Written during the day, newest first, and kept from the player until it closes.
  sealed: Review[]
  opened: number
  archiveAvailable: boolean
  respond: (id: number, text: string | null) => void
  openReview: () => void
  closeDay: () => void
  startShift: () => void
  practice: () => void
  nextGuest: () => void
  choose: (noodle: Noodle, now: number) => void
  act: (now: number) => void
  tick: (now: number) => void
  browse: (shelf: Shelf) => void
  add: (item: Topping) => void
  remove: (index: number) => void
  pack: (item: PackingItem, now: number) => void
  restart: () => void
}

const freshShift = {
  ...fresh,
  mode: 'shift' as const,
  phase: 'ordering' as const,
  guestIndex: 0,
  deadline: null,
  wasted: 0,
  results: [],
  served: 0,
  sealed: [],
  opened: 0,
}

function finishOrder(s: Cooking, late: boolean): Partial<Cooking> {
  const order = s.orders[s.guestIndex]
  const outcome = late ? 'missed' : !matches(order, s) ? 'wrong' : s.perfect ? 'perfect' : 'served'
  const { sale, tip } = payment(order, outcome)
  const cost = s.wasted + bowlCost(s.noodle, s.added)
  const result = {
    guestId: order.guestId, dish: order.dish, noodle: s.noodle, added: s.added,
    outcome, sale, tip, cost, net: sale + tip - cost,
  } satisfies OrderResult
  const contents = late
    ? [order.noodle, ...Object.keys(order.needs) as Topping[]]
    : [s.noodle!, ...s.added]
  const review = writeReview([...s.sealed, ...s.reviews], { ...result, contents }, s.day)

  return {
    ...(late ? fresh : { step: 'served' as const, served: s.served + 1, hint: '' }),
    phase: 'reaction',
    deadline: null,
    results: [...s.results, result],
    sealed: [review, ...s.sealed],
  }
}

const opening = loadOpening()

export const useCooking = create<Cooking>()((set, get) => ({
  ...freshShift,
  ...opening,
  orders: dayOrders(opening.day),
  reviews: loadReviews(),
  archiveAvailable: true,
  respond: (id, text) => set(s => {
    const reply = text?.trim() ?? ''
    if (text !== null && (!reply || reply.length > replyLimit)) return s
    const current = s.reviews.find(review => review.id === id)
    if (!current || current.reply === reply) return s
    return { reviews: s.reviews.map(review => review.id === id ? { ...review, reply } : review) }
  }),
  openReview: () => set(s =>
    s.phase === 'summary' && s.opened < s.results.length ? { opened: s.opened + 1 } : s),
  closeDay: () => {
    const s = get()
    if (s.mode !== 'shift' || s.phase !== 'summary') return

    const day = s.day + 1
    const cash = statement(s.results, s.cash).closing
    set({ ...freshShift, day, cash, orders: dayOrders(day) })
    if (get().day === day) saveOpening(day, cash)
  },
  startShift: () => set(s => s.mode === 'practice' ? freshShift : s),
  practice: () => set(s => {
    if (s.mode !== 'shift' || s.phase !== 'ordering' || s.guestIndex !== 0) return s
    return { ...freshShift, mode: 'practice' }
  }),
  nextGuest: () => set(s => {
    if (s.mode !== 'shift' || s.phase !== 'reaction') return s
    const guestIndex = s.guestIndex + 1
    if (guestIndex === s.orders.length) {
      return { ...fresh, wasted: 0, phase: 'summary', reviews: archive(s.sealed, s.reviews), sealed: [] }
    }
    return { ...fresh, wasted: 0, guestIndex, phase: 'ordering' }
  }),
  restart: () => set(s => {
    if (s.mode === 'practice') return fresh
    if (s.phase !== 'cooking') return s
    return { ...fresh, wasted: s.wasted + bowlCost(s.noodle, s.added) }
  }),
  choose: (noodle, now) => set(s => {
    if (s.step !== 'menu' || s.phase === 'reaction' || s.phase === 'summary') return s
    if (s.deadline !== null && now >= s.deadline) return finishOrder(s, true)

    const bowl = { ...fresh, noodle, step: 'boiling' as const, startedAt: now }
    if (s.mode === 'practice' || s.phase === 'cooking') return bowl
    const { patienceMs } = guestById(s.orders[s.guestIndex].guestId)
    return { ...bowl, phase: 'cooking', deadline: now + patienceMs }
  }),
  act: now => set(s => {
    if (s.deadline !== null && now >= s.deadline) return finishOrder(s, true)

    switch (s.step) {
      case 'overdone':
        return { step: 'boiling', startedAt: now, hint: '' }
      case 'boiling': {
        const elapsed = now - s.startedAt
        if (elapsed >= blanch.limit) return { step: 'overdone', hint: '' }
        if (elapsed < blanch.ready) return { hint: 'Sợi còn cứng, chờ thêm chút!' }
        return {
          step: 'drained',
          perfect: elapsed >= blanch.perfectFrom && elapsed <= blanch.perfectUntil,
          hint: '',
        }
      }
      case 'drained':
        return { step: 'pouring', startedAt: now }
      case 'garnish':
        if (s.mode === 'practice') return { step: 'served', served: s.served + 1, hint: '' }
        if (isDelivery({ id: s.orders[s.guestIndex].guestId })) return { step: 'packing', hint: '' }
        return finishOrder(s, false)
      case 'packing':
        return s.packed.length === 2 ? finishOrder(s, false) : s
      case 'served':
        return s.mode === 'practice' ? fresh : s
      default:
        return s
    }
  }),
  tick: now => set(s => {
    if (s.deadline !== null && now >= s.deadline) return finishOrder(s, true)

    const elapsed = now - s.startedAt
    if (s.step === 'boiling' && elapsed >= blanch.limit) return { step: 'overdone', hint: '' }
    if (s.step === 'pouring' && elapsed >= pourDuration) return { step: 'garnish' }
    return s
  }),
  browse: shelf => set(s => s.step === 'garnish' ? { shelf, hint: '' } : s),
  add: item => set(s => {
    if (s.step !== 'garnish') return s
    if (s.added.length >= bowlSlots) return { hint: 'Tô đầy rồi! Bớt một món trước nhé.' }
    return { added: [...s.added, item], hint: `Đã thêm ${toppings[item].toLowerCase()}.` }
  }),
  remove: index => set(s => {
    const item = s.added[index]
    if (s.step !== 'garnish' || !item) return s
    return { added: s.added.filter((_, i) => i !== index), hint: `Đã bớt ${toppings[item].toLowerCase()}.` }
  }),
  pack: (item, now) => set(s => {
    if (s.step !== 'packing') return s
    if (s.deadline !== null && now >= s.deadline) return finishOrder(s, true)
    if (s.packed.includes(item)) return s
    return { packed: [...s.packed, item] }
  }),
}))
