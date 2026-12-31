import { create } from 'zustand'
import { loadOpening, saveOpening, statement, totalDebt, type Debt } from './accounts'
import { guestById, isDelivery, type Guest, type OrderResult } from './customers'
import { noodlesAfter, type Noodles } from './doneness'
import { isCalm, lineup, patienceFor } from './levels'
import { adjust, available, cheapestBowl, items, marketOrders, odds, plan, price, stockLimit, type Stock } from './market'
import {
  bowlSlots, dishes, isMeat, sliceLimit, slicesPerPortion, toppings,
  type Ingredient, type Meat, type Noodle, type Sauce, type Slices, type Topping,
} from './menu'
import { changeOfMind, countOf, dayOrders, matches, payment, type Order } from './orders'
import {
  bowlCost, fixedPriceDays, menuPrice, priceRange, priceRatio, priceStep, rescueCash, thousands, toppingPrices,
  type PriceBook, type Prices,
} from './pricing'
import { archive, loadReviews, reply, unsay, writeReview, type Review } from './reviews'
import {
  bowlCount, payroll, potDoneness, priceBonus, staffDay, staffRoles, upgrades,
  type Staff, type StaffId, type UpgradeId,
} from './shop'
import {
  decideTrouble, giftFor, isTroublemaker, repayBonus, repayChance,
  type Attitude, type ChoiceId, type TroubleContext,
} from './troubles'

export const pourDuration = 900
export const washInterval = 1000
// The counter points at missing ingredients while a new owner learns the kitchen.
export const hintDays = 3

type Step = 'menu' | 'boiling' | 'drained' | 'pouring' | 'garnish' | 'packing' | 'served'
type PackingItem = 'noodles' | 'broth'
type Bowl = {
  noodle: Noodle | null
  step: Step
  startedAt: number
  cooked: Noodles
  added: Topping[]
  slices: Slices
  sauces: Sauce[]
  packed: PackingItem[]
  hint: string
}

const fresh: Bowl = {
  noodle: null, step: 'menu', startedAt: 0, cooked: 'good', added: [], slices: {}, sauces: [], packed: [], hint: '',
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
  // Full patience on the current clock, for the meter.
  patience: number
  // The guest's last words, when a decision earned special ones.
  parting: string
  // A wrong bowl was replaced with a new one.
  remade: boolean
}

const freshVisit: Visit & Bowl = {
  ...fresh, wasted: 0, troubled: false, choice: null, attitude: 'plain', wish: null, pausedMs: 0, patience: 0,
  parting: '', remade: false,
}

// What stays on the counter from one guest to the next.
type Counter = {
  // The meat on the cutting board, and slices left from the portion already opened.
  board: Meat | null
  open: Slices
  clean: number
  dirty: number
  // Someone spilled a bowl. Guests mind until it is wiped.
  messy: boolean
  washedAt: number
}

const freshCounter = (owned: readonly UpgradeId[]): Counter =>
  ({ board: null, open: {}, clean: bowlCount(owned), dirty: 0, messy: false, washedAt: 0 })

export type Cooking = Bowl & Visit & Counter & {
  before: Stock
  shopping: boolean
  stock?: Stock
  spent: number
  invested: number
  prices: Prices
  upgrades: UpgradeId[]
  staff: Staff
  buy: (item: Ingredient, qty: number, bid: number) => boolean
  openShop: (now?: number) => void
  undoShopping: () => void
  setPrice: (dish: string, amount: number) => void
  upgrade: (id: UpgradeId) => void
  hire: (id: StaffId) => void
  dismiss: (id: StaffId) => void
  mode: 'shift' | 'practice'
  phase: 'ordering' | 'cooking' | 'trouble' | 'wrong' | 'reaction' | 'summary'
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
  archiveAvailable: boolean
  respond: (id: number, text: string) => void
  // Replaces the owner's last reply, or removes it when there is no text.
  revise: (id: number, text: string | null) => void
  closeDay: () => void
  startShift: () => void
  practice: () => void
  nextGuest: (now?: number) => void
  decide: (choice: ChoiceId, now: number) => void
  // The guest got the wrong bowl: let them leave, or cook another.
  amend: (choice: 'leave' | 'remake', now: number) => void
  soldOut: () => void
  choose: (noodle: Noodle, now: number) => void
  act: (now: number) => void
  tick: (now: number) => void
  // Staff do their share of the work.
  assist: (now: number) => void
  add: (item: Topping) => void
  remove: (index: number) => void
  place: (meat: Meat) => void
  cut: () => void
  season: (sauce: Sauce) => void
  wash: () => void
  wipe: () => void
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
}

type Terms = { sale: number; tip: number; owed?: number; repaid?: number; extraCost?: number }

export const priceBook = (s: Pick<Cooking, 'prices' | 'upgrades'>): PriceBook =>
  ({ prices: s.prices, bonus: priceBonus(s.upgrades) })

function judge(s: Cooking): OrderResult['outcome'] {
  if (!matches(s.orders[s.guestIndex], s)) return 'wrong'
  return s.cooked === 'good' ? 'served' : s.cooked
}

export function troubleContext(s: Cooking): TroubleContext {
  const order = s.orders[s.guestIndex]
  return { order, wish: s.wish, ...payment(order, judge(s), priceBook(s)) }
}

const patienceOf = (s: Cooking, order: Order) =>
  patienceFor(guestById(order.guestId), s.day, order.rush)

// After the calm days, guests are already in a hurry when they reach the counter.
function arrival(s: Cooking, order: Order, now: number) {
  const patience = patienceOf(s, order)
  return isCalm(s.day) ? { deadline: null, patience } : { deadline: now + patience, patience }
}

// Everyone still in the queue keeps their place but may have to pick another dish.
function updateQueue(s: Cooking, stock: Stock) {
  const next = s.guestIndex + 1
  const left = { ...stock }
  for (let index = next; index < s.orders.length; index++) {
    const order = s.orders[index]
    if (!available(left, order)) {
      const waiting: Guest[] = s.orders.slice(index).map(({ guestId }) => guestById(guestId))
      return [...s.orders.slice(0, index), ...marketOrders(left, s.day, waiting, false)]
    }
    left[order.noodle]!--
    for (const key of Object.keys(order.needs) as Topping[]) left[key]! -= order.needs[key]!
  }
  return s.orders
}

// Where the bowl in hand goes. Noodles still in the pot have not touched it yet.
function returnBowl(s: Cooking, boxed = false) {
  if (s.step === 'menu' || !s.noodle) return {}
  return s.step === 'boiling' || boxed ? { clean: s.clean + 1 } : { dirty: s.dirty + 1 }
}

const wasteOf = (s: Cooking) => bowlCost(s.noodle, s.added, s.slices)

// Slices beyond the order are given away.
function overcut(s: Cooking, order: Order) {
  return thousands((Object.entries(s.slices) as Array<[Meat, number]>).reduce((total, [meat, n]) =>
    total + Math.max(0, n - (order.needs[meat] ?? 0) * slicesPerPortion) * toppingPrices[meat].cost / slicesPerPortion, 0))
}

// Guests accept the listed price. The further above it, the likelier they mind.
function priceMood(ratio: number): Attitude {
  if (ratio > 1 && Math.random() < (ratio - 1) * 2) return 'grumpy'
  if (ratio < 1 && Math.random() < (1 - ratio) * 2) return 'pleased'
  return 'plain'
}

// The guest leaves and the visit goes into the books.
function settle(s: Cooking, outcome: OrderResult['outcome'], terms: Terms): Partial<Cooking> {
  const order = s.orders[s.guestIndex]
  const late = outcome === 'missed'
  const { sale, tip, owed = 0, repaid = 0, extraCost = 0 } = terms
  const stock = s.stock && extraCost ? adjust(s.stock, giftFor(order), -1) : s.stock
  const cost = s.stock ? 0 : s.wasted + wasteOf(s) + extraCost
  const result = {
    guestId: order.guestId, dish: order.dish, noodle: s.noodle, added: s.added, slices: s.slices, sauces: s.sauces,
    choice: s.choice, outcome, sale, tip, owed, repaid, cost,
    lost: s.wasted + (late || outcome === 'wrong' ? wasteOf(s) : overcut(s, order)),
    net: sale + tip + repaid - cost,
  } satisfies OrderResult
  const contents = late
    ? [order.noodle, ...Object.keys(order.needs) as Topping[]]
    : [s.noodle!, ...s.added, ...Object.keys(s.slices) as Meat[]]
  const ratio = late || !sale ? 1 : priceRatio(order.dish, priceBook(s))
  const mood = s.attitude !== 'plain' ? s.attitude : s.messy ? 'grumpy' : ratio === 1 ? 'plain' : priceMood(ratio)
  const review = writeReview([...s.sealed, ...s.reviews], {
    ...result, contents, attitude: mood, remade: s.remade, steep: ratio > 1 && mood === 'grumpy' && !s.messy,
  }, s.day)
  const debts = repaid ? [] : s.debts

  return {
    stock,
    orders: stock ? updateQueue(s, stock) : s.orders,
    ...returnBowl(s, !late && outcome !== 'wrong' && isDelivery({ id: order.guestId })),
    ...(late ? fresh : { step: 'served' as const, served: s.served + (outcome === 'wrong' ? 0 : 1), hint: '' }),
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
  if (outcome === 'wrong') return { phase: 'wrong', step: 'served', deadline: null, hint: '' }
  const { sale, tip } = payment(order, outcome, priceBook(s))
  if (guestId === 'teo' && Math.random() < repayChance(s.debts.length)) {
    const parting = 'Đại ca nói là làm! Trả hết nợ nè, khỏi thối.'
    return settle({ ...s, parting }, outcome, { sale, tip: tip + repayBonus, repaid: totalDebt(s.debts) })
  }
  // Bé Na acts up while the bowl is cooking instead.
  if (order.trouble && !s.troubled && guestId !== 'na') {
    return { phase: 'trouble', step: 'served', deadline: null, troubled: true, hint: '' }
  }
  return settle(s, outcome, { sale, tip })
}

// The bowl on the counter is lost and the guest waits for a new one on a full clock.
function remake(s: Cooking, now: number, hint: string): Partial<Cooking> {
  const patience = patienceOf(s, s.orders[s.guestIndex])
  return {
    ...fresh, ...returnBowl(s), phase: 'cooking', hint, wasted: s.wasted + wasteOf(s), deadline: now + patience, patience,
  }
}

export function canRemake(s: Cooking) {
  return !s.stock || available(s.stock, s.orders[s.guestIndex])
}

export function blockedChoice(s: Cooking, choice: ChoiceId) {
  const order = s.orders[s.guestIndex]
  return !!s.stock && ((choice === 'loan-gift' && !s.stock[giftFor(order)]) ||
    (choice === 'tien-remake' && !canRemake(s)))
}

const isBusy = (s: Cooking) => s.phase !== 'ordering' && s.phase !== 'cooking'
const limitedStock = (s: Cooking) => s.mode === 'shift' ? s.stock : undefined

const opening = loadOpening()

export const useCooking = create<Cooking>()((set, get) => {
  // Changes made at the market survive a reload.
  function commit(change: Partial<Cooking>) {
    set(change)
    saveOpening(get())
  }

  return {
    ...freshShift,
    ...freshCounter(opening.upgrades ?? []),
    day: opening.day,
    cash: opening.cash,
    debts: opening.debts,
    before: opening.before ?? opening.stock ?? {},
    stock: opening.stock ?? {},
    spent: opening.spent ?? 0,
    invested: opening.invested ?? 0,
    prices: opening.prices ?? {},
    upgrades: opening.upgrades ?? [],
    staff: opening.staff ?? {},
    shopping: true,
    orders: dayOrders(opening.day),
    reviews: loadReviews(),
    archiveAvailable: true,

    buy: (item, qty, bid) => {
      const s = get()
      if (!s.shopping || !s.stock || !items.includes(item) || !Number.isSafeInteger(qty) || qty < 1 ||
        qty + (s.stock[item] ?? 0) > stockLimit || !Number.isSafeInteger(bid) || bid > s.cash || bid < 1 ||
        bid > qty * price(item) || Math.random() >= odds(qty * price(item), bid)) return false
      commit({ stock: adjust(s.stock, item, qty), cash: s.cash - bid, spent: s.spent + bid })
      return true
    },
    undoShopping: () => {
      const s = get()
      if (!s.shopping || !s.stock || (!s.spent && (s.cash >= cheapestBowl || plan(s.stock).menu.length))) return
      commit({ cash: s.cash + (s.spent || rescueCash), spent: 0, stock: s.before })
    },
    setPrice: (name, amount) => {
      const s = get()
      const dish = dishes.find(other => other.name === name)
      if (!s.shopping || s.day <= fixedPriceDays || !dish || amount % priceStep) return
      const bonus = priceBonus(s.upgrades)
      const { min, max } = priceRange(dish, bonus)
      if (!(amount >= min && amount <= max)) return
      const others = { ...s.prices }
      delete others[name]
      // A price equal to the listed one follows later upgrades.
      commit({ prices: amount === menuPrice(dish, { bonus }) ? others : { ...others, [name]: amount } })
    },
    upgrade: id => {
      const s = get()
      const { cost } = upgrades[id]
      if (!s.shopping || s.upgrades.includes(id) || s.cash < cost) return
      const owned = [...s.upgrades, id]
      commit({ upgrades: owned, cash: s.cash - cost, invested: s.invested + cost, clean: bowlCount(owned) })
    },
    hire: id => {
      const s = get()
      const { wage } = staffRoles[id]
      if (!s.shopping || s.day < staffDay || s.staff[id] !== undefined || s.cash < wage) return
      commit({ staff: { ...s.staff, [id]: s.day }, cash: s.cash - wage, invested: s.invested + wage })
    },
    dismiss: id => {
      const s = get()
      if (!s.shopping || s.staff[id] === undefined) return
      const staff = { ...s.staff }
      delete staff[id]
      commit({ staff })
    },
    openShop: (now = performance.now()) => set(s => {
      if (!s.shopping || !s.stock || !plan(s.stock).menu.length) return s
      const orders = marketOrders(s.stock, s.day, lineup(s.day))
      return { shopping: false, orders, ...arrival(s, orders[0], now) }
    }),

    respond: (id, text) => set(s => {
      const reviews = s.reviews.map(review => review.id === id ? reply(review, text) : review)
      return reviews.every((review, i) => review === s.reviews[i]) ? s : { reviews }
    }),
    revise: (id, text) => set(s => ({
      reviews: s.reviews.map(review => {
        if (review.id !== id) return review
        if (text === null) return unsay(review)
        const base = unsay(review)
        const next = reply(base, text)
        return next === base ? review : next
      }),
    })),

    closeDay: () => {
      const s = get()
      if (s.mode !== 'shift' || s.phase !== 'summary') return
      const day = s.day + 1
      const { report, staff } = closing(s)
      set({
        ...freshShift, ...freshCounter(s.upgrades), before: s.stock ?? {}, shopping: !!s.stock,
        spent: 0, invested: 0, staff, day, cash: report.closing, orders: dayOrders(day),
      })
      // Subscribers may already have moved on.
      if (get().day === day) saveOpening({ ...get(), spent: s.stock && 0 })
    },
    startShift: () => set(s => s.mode === 'practice' ? { ...freshShift, ...freshCounter(s.upgrades) } : s),
    practice: () => set(s => {
      if (s.mode !== 'shift' || s.phase !== 'ordering' || s.guestIndex !== 0 || s.deadline !== null) return s
      return { ...freshShift, ...freshCounter(s.upgrades), mode: 'practice' }
    }),
    nextGuest: (now = performance.now()) => set(s => {
      if (s.mode !== 'shift' || s.phase !== 'reaction') return s
      const guestIndex = s.guestIndex + 1
      if (guestIndex === s.orders.length) {
        return { ...freshVisit, phase: 'summary', reviews: archive(s.sealed, s.reviews), sealed: [] }
      }
      return { ...freshVisit, guestIndex, phase: 'ordering', ...arrival(s, s.orders[guestIndex], now) }
    }),
    soldOut: () => set(s =>
      s.phase !== 'ordering' || !s.stock || s.shopping || s.mode !== 'shift' || available(s.stock, s.orders[s.guestIndex])
        ? s : miss(s)),

    restart: () => set(s => {
      if (s.mode === 'practice') return fresh
      if (s.phase !== 'cooking' || s.step === 'menu') return s
      if (!canRemake(s)) return miss(s)
      return { ...fresh, ...returnBowl(s), wasted: s.wasted + wasteOf(s), messy: s.messy || s.step !== 'boiling' }
    }),
    choose: (noodle, now) => set(s => {
      if (s.step !== 'menu' || isBusy(s)) return s
      if (s.deadline !== null && now >= s.deadline) return miss(s)

      const bowl = { ...fresh, noodle, step: 'boiling' as const, startedAt: now }
      if (s.mode === 'practice') return bowl
      if (s.stock && (s.shopping || !s.stock[noodle])) return s
      if (!s.clean) return { hint: 'Hết tô sạch! Bấm bồn rửa chén trước đã.' }
      const started = {
        ...bowl, clean: s.clean - 1, stock: s.stock && adjust(s.stock, noodle, -1), phase: 'cooking' as const,
      }
      if (s.deadline !== null) return started
      const patience = patienceOf(s, s.orders[s.guestIndex])
      return { ...started, deadline: now + patience, patience }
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
          return { ...visit, ...remake(s, now, line) }
        case 'change':
          return {
            ...visit, phase: 'cooking', hint: line, wish: null, deadline: now + s.pausedMs + decision.extraMs,
            orders: s.orders.map((order, i) => i === s.guestIndex && s.wish ? s.wish : order),
          }
        case 'resume':
          return { ...visit, phase: 'cooking', hint: line, wish: null, deadline: now + s.pausedMs }
      }
    }),
    amend: (choice, now) => set(s => {
      if (s.phase !== 'wrong') return s
      if (choice === 'leave') return settle({ ...s, parting: 'Thôi, trả lại tô này nha. Đi quán khác đây!' }, 'wrong', { sale: 0, tip: 0 })
      if (!canRemake(s)) return s
      return { ...remake(s, now, 'Khách vui vẻ chờ tô mới. Chọn sợi để nấu lại.'), remade: true }
    }),
    act: now => set(s => {
      if (isBusy(s)) return s
      if (s.deadline !== null && now >= s.deadline) return miss(s)

      switch (s.step) {
        case 'boiling':
          return { step: 'drained', cooked: noodlesAfter(now - s.startedAt, potDoneness(s.upgrades)), hint: '' }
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
      if (s.step !== 'pouring' || now - s.startedAt < pourDuration) return s

      const order = s.orders[s.guestIndex]
      if (s.mode === 'practice' || !order.trouble || s.troubled || order.guestId !== 'na') return { step: 'garnish' }
      const wish = changeOfMind(order)
      if (s.stock && (!available(s.stock, wish, false) || wish.noodle !== s.noodle)) return { step: 'garnish' }
      return {
        step: 'garnish', phase: 'trouble', troubled: true, wish,
        deadline: null, pausedMs: s.deadline! - now,
      }
    }),
    assist: now => {
      const s = get()
      const { boiler, washer, slicer } = s.staff
      if (s.mode !== 'shift' || s.shopping || isBusy(s)) return
      if (washer && s.dirty && now - s.washedAt >= washInterval) set({ dirty: s.dirty - 1, clean: s.clean + 1, washedAt: now })
      const order = s.orders[s.guestIndex]
      if (boiler) {
        if (s.step === 'menu' && s.clean && canRemake(s)) return s.choose(order.noodle, now)
        if (s.step === 'boiling' && noodlesAfter(now - s.startedAt, potDoneness(s.upgrades)) === 'perfect') return s.act(now)
      }
      if (slicer && s.step === 'garnish') {
        for (const [item, count] of Object.entries(order.needs) as Array<[Topping, number]>) {
          if (isMeat(item)) {
            if ((s.slices[item] ?? 0) >= count * slicesPerPortion) continue
            if (s.board !== item) s.place(item)
            return s.cut()
          }
          if (countOf(s.added, item) < count) return s.add(item)
        }
      }
    },

    add: item => set(s => {
      if (s.step !== 'garnish' || isBusy(s) || isMeat(item)) return s
      if (s.added.length >= bowlSlots) return { hint: 'Tô đầy rồi! Bớt một món trước nhé.' }
      const limited = limitedStock(s)
      if (limited && !limited[item]) return s
      return {
        stock: limited ? adjust(limited, item, -1) : s.stock, added: [...s.added, item],
        hint: `Đã thêm ${toppings[item].toLowerCase()}.`,
      }
    }),
    remove: index => set(s => {
      const item = s.added[index]
      if (s.step !== 'garnish' || isBusy(s) || !item) return s
      const limited = limitedStock(s)
      return {
        stock: limited ? adjust(limited, item, 1) : s.stock, added: s.added.filter((_, i) => i !== index),
        hint: `Đã bớt ${toppings[item].toLowerCase()}.`,
      }
    }),
    place: board => set(s => s.step !== 'garnish' || isBusy(s) ? s
      : { board, hint: `${toppings[board]} lên thớt. Bấm dao, mỗi lần một lát.` }),
    cut: () => set(s => {
      if (s.step !== 'garnish' || isBusy(s)) return s
      const { board } = s
      if (!board) return { hint: 'Đặt xá xíu hoặc thịt heo lên thớt trước.' }
      const cut = (s.slices[board] ?? 0) + 1
      if (cut > sliceLimit) return { hint: 'Tô đầy thịt rồi, không cắt thêm được.' }
      const limited = limitedStock(s)
      const left = s.open[board] ?? 0
      if (limited && !left && !limited[board]) return { hint: `Hết ${toppings[board].toLowerCase()} rồi!` }
      // The first slice opens a whole portion. The rest of it waits on the board.
      return {
        ...(limited && (left
          ? { open: { ...s.open, [board]: left - 1 } }
          : { open: { ...s.open, [board]: slicesPerPortion - 1 }, stock: adjust(limited, board, -1) })),
        slices: { ...s.slices, [board]: cut },
        hint: `Đã cắt ${cut} lát ${toppings[board].toLowerCase()} vào tô.`,
      }
    }),
    season: sauce => set(s => {
      if (s.step !== 'garnish' || isBusy(s)) return s
      return { sauces: s.sauces.includes(sauce) ? s.sauces.filter(other => other !== sauce) : [...s.sauces, sauce] }
    }),
    wash: () => set(s => isBusy(s) || !s.dirty ? s : { dirty: s.dirty - 1, clean: s.clean + 1, hint: '' }),
    wipe: () => set(s => isBusy(s) || !s.messy ? s : { messy: false, hint: 'Quầy sạch bong rồi!' }),
    pack: (item, now) => set(s => {
      if (s.step !== 'packing' || isBusy(s)) return s
      if (s.deadline !== null && now >= s.deadline) return miss(s)
      if (s.packed.includes(item)) return s
      return { packed: [...s.packed, item] }
    }),
  }
})

// The books for the day so far, with any wages that fall due tonight.
export function closing(s: Cooking) {
  const costs = { count: s.orders.length, spent: s.stock ? s.spent : undefined, invested: s.invested }
  const start = s.cash + s.spent + s.invested
  const { staff, wages, quit } = payroll(s.staff, s.day, statement(s.results, start, costs).closing)
  return { report: statement(s.results, start, { ...costs, wages }), staff, quit }
}
