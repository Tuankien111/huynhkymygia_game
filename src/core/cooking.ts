import { adjust, available, fitsBudget, items, marketOrders, odds, plan, price, type Stock } from './market'
import type { Ingredient } from './menu'
import { create } from 'zustand'
import { loadOpening, saveOpening, statement, totalDebt, type Debt } from './accounts'
import { guestById, isDelivery, type OrderResult } from './customers'
import { bowlSlots, toppings, type Noodle, type Shelf, type Topping } from './menu'
import { changeOfMind, dayOrders, matches, payment, type Order } from './orders'
import { bowlCost, rescueCash } from './pricing'
import { archive, loadReviews, replyLimit, writeReview, type Review } from './reviews'
import {
  decideTrouble, giftFor, isTroublemaker, repayBonus, repayChance,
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
  before: Stock
  shopping: boolean
  stock?: Stock
  spent: number
  // Money taken to the market today. Undefined until the owner decides.
  budget?: number
  setBudget: (amount: number) => boolean
  buy: (item: Ingredient, qty: number, bid: number) => boolean
  openShop: () => void
  undoShopping: () => void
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

function updateQueue(s: Cooking, stock: Stock) {
  const next = s.guestIndex + 1
  const left = { ...stock }
  for (let index = next; index < s.orders.length; index++) {
    const order = s.orders[index]
    if (!available(left,order)) {
      return [...s.orders.slice(0,index), ...marketOrders(left,s.day,index)]
    }
    left[order.noodle]!--
    for (const key of Object.keys(order.needs) as Topping[]) left[key]! -= order.needs[key]!
  }
  return s.orders
}

// The guest leaves and the visit goes into the books.
function settle(s: Cooking, outcome: OrderResult['outcome'], terms: Terms): Partial<Cooking> {
  const order = s.orders[s.guestIndex]
  const late = outcome === 'missed'
  const { sale, tip, owed = 0, repaid = 0, extraCost = 0 } = terms
  const stock = s.stock && extraCost ? adjust(s.stock, giftFor(order), -1) : s.stock
  const cost = s.stock ? 0 : s.wasted + bowlCost(s.noodle, s.added) + extraCost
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
    stock,
    orders: stock ? updateQueue(s, stock) : s.orders,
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

export function blockedChoice(s: Cooking, choice: ChoiceId) {
  const order = s.orders[s.guestIndex]
  return !!s.stock && ((choice === 'loan-gift' && !s.stock[giftFor(order)]) ||
    (choice === 'tien-remake' && !available(s.stock,order)))
}

// The first morning takes everything along, and an empty till leaves nothing to decide.
function defaultBudget(day: number, owned: number) {
  return day === 1 || owned <= 0 ? Math.max(owned, 0) : undefined
}

const opening = loadOpening()

export const useCooking = create<Cooking>()((set, get) => ({
  ...freshShift,
  ...opening,
  before: opening.before ?? opening.stock ?? {},
  stock: opening.stock ?? {},
  spent: opening.spent ?? 0,
  budget: opening.budget ?? defaultBudget(opening.day, opening.cash + (opening.spent ?? 0)),
  shopping: true,
  setBudget: amount => {
    const s = get()
    if (!s.shopping || !fitsBudget(amount, s.cash + s.spent, s.spent)) return false
    set({ budget: amount })
    saveOpening({ ...s, budget: amount })
    return true
  },
  buy: (item, qty, bid) => {
    const s = get()
    if (!s.shopping || !s.stock || !items.includes(item) || !Number.isSafeInteger(qty) || qty < 1 ||
      qty + (s.stock[item] ?? 0) > 999 || !Number.isSafeInteger(bid) || bid > (s.budget ?? 0) - s.spent || bid < 1 ||
      bid > qty * price(item) || Math.random() >= odds(qty * price(item), bid)) return false
    const stock = adjust(s.stock, item, qty)
    const bought = { stock, cash: s.cash - bid, spent: s.spent + bid }
    set(bought)
    saveOpening({ ...s, ...bought })
    return true
  },
  undoShopping: () => {
    const s = get()
    if (!s.shopping || !s.stock || (!s.spent && (s.cash >= 12000 || plan(s.stock).menu.length))) return
    const cash = s.cash + (s.spent || rescueCash)
    const returned = { cash, spent: 0, stock: s.before, budget: s.spent ? s.budget : Math.max(cash, 0) }
    set(returned)
    saveOpening({ ...s, ...returned })
  },
  openShop: () => set(s => {
    if (!s.shopping || !s.stock) return s
    const orders = marketOrders(s.stock,s.day)
    return orders.length ? { shopping: false, orders } : s
  }),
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
    const cash = statement(s.results, s.cash + s.spent, s.orders.length, s.stock ? s.spent : undefined).closing
    const budget = s.stock && defaultBudget(day, cash)
    set({ ...freshShift, before: s.stock ?? {}, shopping: !!s.stock, spent: 0, budget, day, cash, orders: dayOrders(day) })
    if (get().day === day) saveOpening({ day, cash, debts: s.debts, stock: s.stock, spent: s.stock && 0, budget })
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
    if (s.stock && !available(s.stock,s.orders[s.guestIndex])) return miss(s)
    return { ...fresh, wasted: s.wasted + bowlCost(s.noodle, s.added) }
  }),
  choose: (noodle, now) => set(s => {
    if (s.step !== 'menu' || s.phase === 'trouble' || s.phase === 'reaction' || s.phase === 'summary') return s
    if (s.deadline !== null && now >= s.deadline) return miss(s)

    const limited = s.mode === 'shift' && s.stock
    if (limited && (s.shopping || !limited[noodle])) return s
    const bowl = { ...fresh, stock: limited ? adjust(limited, noodle, -1) : s.stock, noodle, step: 'boiling' as const, startedAt: now }
    if (s.mode === 'practice' || s.phase === 'cooking') return bowl
    const { patienceMs } = guestById(s.orders[s.guestIndex].guestId)
    return { ...bowl, phase: 'cooking', deadline: now + patienceMs }
  }),
  decide: (choice, now) => set(s => {
    const { guestId } = s.orders[s.guestIndex]
    if (s.phase !== 'trouble' || !isTroublemaker(guestId) || !choice.startsWith(guestId + '-')) return s
    if (blockedChoice(s, choice)) return s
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
      const wish = changeOfMind(order)
      if (s.stock && (!available(s.stock,wish,false) || wish.noodle !== s.noodle)) return { step: 'garnish' }
      return {
        step: 'garnish', phase: 'trouble', troubled: true, wish,
        deadline: null, pausedMs: s.deadline! - now,
      }
    }
    return s
  }),
  browse: shelf => set(s => s.step === 'garnish' && s.phase !== 'trouble' ? { shelf, hint: '' } : s),
  add: item => set(s => {
    if (s.step !== 'garnish' || s.phase === 'trouble') return s
    if (s.added.length >= bowlSlots) return { hint: 'Tô đầy rồi! Bớt một món trước nhé.' }
    const limited = s.mode === 'shift' && s.stock
    if (limited && !limited[item]) return s
    return { stock: limited ? adjust(limited,item,-1) : s.stock, added: [...s.added, item], hint: `Đã thêm ${toppings[item].toLowerCase()}.` }
  }),
  remove: index => set(s => {
    const item = s.added[index]
    if (s.step !== 'garnish' || s.phase === 'trouble' || !item) return s
    return { stock: s.mode === 'shift' && s.stock ? adjust(s.stock,item,1) : s.stock, added: s.added.filter((_, i) => i !== index), hint: `Đã bớt ${toppings[item].toLowerCase()}.` }
  }),
  pack: (item, now) => set(s => {
    if (s.step !== 'packing') return s
    if (s.deadline !== null && now >= s.deadline) return miss(s)
    if (s.packed.includes(item)) return s
    return { packed: [...s.packed, item] }
  }),
}))
