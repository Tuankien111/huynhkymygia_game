import { create } from 'zustand'
import { loadOpening, saveOpening, statement, totalDebt, type Debt } from './accounts'
import { guestById, isDelivery, type OrderResult } from './customers'
import { bowlSlots, toppings, type Noodle, type Shelf, type Topping } from './menu'
import { changeOfMind, dayOrders, matches, payment, type Order } from './orders'
import { bowlCost } from './pricing'
import { archive, loadReviews, replyLimit, writeReview, type Review } from './reviews'
import {
  decideTrouble, isTroublemaker, repayBonus, repayChance,
  type Attitude, type ChoiceId, type TroubleContext,
} from './troubles'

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

// What is remembered about the current guest across the bowls cooked for them.
type Visit = {
  // Cost of bowls thrown away during the current order.
  wasted: number
  troubled: boolean
  choice: ChoiceId | null
  attitude: Attitude
  // The dish the guest suddenly prefers.
  wish: Order | null
  // Patience left while the clock stands still for a decision.
  pausedMs: number
  // The guest's last words, when a decision earned special ones.
  parting: string
}

const freshVisit: Visit & Bowl = {
  ...fresh, wasted: 0, troubled: false, choice: null, attitude: 'plain', wish: null, pausedMs: 0, parting: '',
}

type Cooking = Bowl & Visit & {
  mode: 'shift' | 'practice'
  phase: 'ordering' | 'cooking' | 'trouble' | 'reaction' | 'summary'
  day: number
  cash: number
  orders: Order[]
  guestIndex: number
  deadline: number | null
  debts: Debt[]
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
  decide: (choice: ChoiceId, now: number) => void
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
  ...freshVisit,
  mode: 'shift' as const,
  phase: 'ordering' as const,
  guestIndex: 0,
  deadline: null,
  results: [],
  served: 0,
  sealed: [],
  opened: 0,
}

type Terms = { sale: number; tip: number; owed?: number; repaid?: number; extraCost?: number }

function judge(s: Cooking) {
  return !matches(s.orders[s.guestIndex], s) ? 'wrong' : s.perfect ? 'perfect' : 'served'
}

export function troubleContext(s: Cooking): TroubleContext {
  const order = s.orders[s.guestIndex]
  return { order, wish: s.wish, ...payment(order, judge(s)) }
}

// The guest leaves and the visit goes into the books.
function settle(s: Cooking, outcome: OrderResult['outcome'], terms: Terms): Partial<Cooking> {
  const order = s.orders[s.guestIndex]
  const late = outcome === 'missed'
  const { sale, tip, owed = 0, repaid = 0, extraCost = 0 } = terms
  const cost = s.wasted + bowlCost(s.noodle, s.added) + extraCost
  const result = {
    guestId: order.guestId, dish: order.dish, noodle: s.noodle, added: s.added, choice: s.choice,
    outcome, sale, tip, owed, repaid, cost, net: sale + tip + repaid - cost,
  } satisfies OrderResult
  const contents = late
    ? [order.noodle, ...Object.keys(order.needs) as Topping[]]
    : [s.noodle!, ...s.added]
  const review = writeReview([...s.sealed, ...s.reviews], { ...result, contents, attitude: s.attitude }, s.day)
  const debts = repaid ? [] : s.debts

  return {
    ...(late ? fresh : { step: 'served' as const, served: s.served + 1, hint: '' }),
    phase: 'reaction',
    deadline: null,
    parting: s.parting,
    debts: owed ? [...debts, { day: s.day, dish: order.dish, amount: owed }] : debts,
    results: [...s.results, result],
    sealed: [review, ...s.sealed],
  }
}

const miss = (s: Cooking) => settle({ ...s, parting: '' }, 'missed', { sale: 0, tip: 0 })

function handOver(s: Cooking): Partial<Cooking> {
  const order = s.orders[s.guestIndex]
  const { guestId } = order
  const outcome = judge(s)
  const { sale, tip } = payment(order, outcome)
  if (guestId === 'teo' && Math.random() < repayChance(s.debts.length)) {
    const parting = 'Đại ca nói là làm! Trả hết nợ nè, khỏi thối.'
    return settle({ ...s, parting }, outcome, { sale, tip: tip + repayBonus, repaid: totalDebt(s.debts) })
  }
  // Bé Na acts up while the bowl is cooking, and Tiến has a point when it really is wrong.
  if (order.trouble && !s.troubled && guestId !== 'na' && (guestId !== 'tien' || outcome !== 'wrong')) {
    return { phase: 'trouble', step: 'served', deadline: null, troubled: true, hint: '' }
  }
  return settle(s, outcome, { sale, tip })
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
    if (get().day === day) saveOpening(day, cash, get().debts)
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
      return { ...freshVisit, phase: 'summary', reviews: archive(s.sealed, s.reviews), sealed: [] }
    }
    return { ...freshVisit, guestIndex, phase: 'ordering' }
  }),
  restart: () => set(s => {
    if (s.mode === 'practice') return fresh
    if (s.phase !== 'cooking') return s
    return { ...fresh, wasted: s.wasted + bowlCost(s.noodle, s.added) }
  }),
  choose: (noodle, now) => set(s => {
    if (s.step !== 'menu' || s.phase === 'trouble' || s.phase === 'reaction' || s.phase === 'summary') return s
    if (s.deadline !== null && now >= s.deadline) return miss(s)

    const bowl = { ...fresh, noodle, step: 'boiling' as const, startedAt: now }
    if (s.mode === 'practice' || s.phase === 'cooking') return bowl
    const { patienceMs } = guestById(s.orders[s.guestIndex].guestId)
    return { ...bowl, phase: 'cooking', deadline: now + patienceMs }
  }),
  decide: (choice, now) => set(s => {
    const { guestId } = s.orders[s.guestIndex]
    if (s.phase !== 'trouble' || !isTroublemaker(guestId) || !choice.startsWith(guestId + '-')) return s
    const decision = decideTrouble(choice, troubleContext(s), Math.random)
    const { attitude, line } = decision
    const visit = { choice, attitude }
    switch (decision.next) {
      case 'settle':
        return { ...visit, ...settle({ ...s, ...visit, parting: line }, judge(s), decision) }
      case 'remake':
        return {
          ...fresh, ...visit, phase: 'cooking', hint: line,
          wasted: s.wasted + bowlCost(s.noodle, s.added), deadline: now + guestById(guestId).patienceMs,
        }
      case 'change':
        return {
          ...visit, phase: 'cooking', hint: line, wish: null, deadline: now + s.pausedMs + decision.extraMs,
          orders: s.orders.map((order, i) => i === s.guestIndex && s.wish ? s.wish : order),
        }
      case 'resume':
        return { ...visit, phase: 'cooking', hint: line, wish: null, deadline: now + s.pausedMs }
    }
  }),
  act: now => set(s => {
    if (s.phase === 'trouble') return s
    if (s.deadline !== null && now >= s.deadline) return miss(s)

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
        return handOver(s)
      case 'packing':
        return s.packed.length === 2 ? handOver(s) : s
      case 'served':
        return s.mode === 'practice' ? fresh : s
      default:
        return s
    }
  }),
  tick: now => set(s => {
    if (s.deadline !== null && now >= s.deadline) return miss(s)

    const elapsed = now - s.startedAt
    if (s.step === 'boiling' && elapsed >= blanch.limit) return { step: 'overdone', hint: '' }
    if (s.step === 'pouring' && elapsed >= pourDuration) {
      const order = s.orders[s.guestIndex]
      if (s.mode === 'practice' || !order.trouble || s.troubled || order.guestId !== 'na') return { step: 'garnish' }
      return {
        step: 'garnish', phase: 'trouble', troubled: true, wish: changeOfMind(order),
        deadline: null, pausedMs: s.deadline! - now,
      }
    }
    return s
  }),
  browse: shelf => set(s => s.step === 'garnish' && s.phase !== 'trouble' ? { shelf, hint: '' } : s),
  add: item => set(s => {
    if (s.step !== 'garnish' || s.phase === 'trouble') return s
    if (s.added.length >= bowlSlots) return { hint: 'Tô đầy rồi! Bớt một món trước nhé.' }
    return { added: [...s.added, item], hint: `Đã thêm ${toppings[item].toLowerCase()}.` }
  }),
  remove: index => set(s => {
    const item = s.added[index]
    if (s.step !== 'garnish' || s.phase === 'trouble' || !item) return s
    return { added: s.added.filter((_, i) => i !== index), hint: `Đã bớt ${toppings[item].toLowerCase()}.` }
  }),
  pack: (item, now) => set(s => {
    if (s.step !== 'packing') return s
    if (s.deadline !== null && now >= s.deadline) return miss(s)
    if (s.packed.includes(item)) return s
    return { packed: [...s.packed, item] }
  }),
}))
