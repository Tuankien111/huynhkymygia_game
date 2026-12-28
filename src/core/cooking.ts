import { create } from 'zustand'
import { loadOpening, saveOpening, statement } from './accounts'
import { guests, type Outcome, type Service } from './customers'
import { isDelivery, loadReviews, recordReview, replyLimit, type Review } from './reviews'

export const toppings = {
  egg: 'Trứng',
  pork: 'Xá xíu',
  greens: 'Cải thìa',
}

export type Topping = keyof typeof toppings
export const recipes = {
  egg: { name: 'Mì trứng', needs: ['egg', 'greens'] },
  pork: { name: 'Mì xá xíu', needs: ['pork', 'greens'] },
  special: { name: 'Mì đặc biệt', needs: ['pork', 'egg', 'greens'] },
} as const satisfies Record<string, { name: string; needs: readonly Topping[] }>
export type Recipe = keyof typeof recipes

export const blanch = { ready: 3000, perfectFrom: 3600, perfectUntil: 4800, limit: 5500 }
export const pourDuration = 900

type Step = 'menu' | 'ready' | 'boiling' | 'overdone' | 'drained' | 'pouring' | 'garnish' | 'packing' | 'served'
type PackingItem = 'noodles' | 'broth'
type Bowl = {
  recipe: Recipe
  step: Step
  startedAt: number
  perfect: boolean
  added: Topping[]
  packed: PackingItem[]
  hint: string
}

const fresh: Bowl = {
  recipe: 'egg', step: 'menu', startedAt: 0, perfect: false, added: [], packed: [], hint: '',
}

type Cooking = Bowl & Service & {
  day: number
  cash: number
  reviews: Review[]
  archiveAvailable: boolean
  respond: (id: number, text: string | null) => void
  closeDay: () => void
  served: number
  choose: (recipe: Recipe, now?: number) => void
  act: (now: number) => void
  tick: (now: number) => void
  add: (item: Topping) => void
  pack: (item: PackingItem, now: number) => void
  menu: () => void
}

const freshShift = {
  ...fresh,
  mode: 'shift' as const,
  phase: 'ordering' as const,
  guestIndex: 0,
  deadline: null,
  results: [],
  served: 0,
}

export function allAdded(bowl: Bowl) {
  return recipes[bowl.recipe].needs.every(item => bowl.added.includes(item))
}

function finishOrder(state: Cooking, outcome: Outcome): Partial<Cooking> {
  const bowl = outcome === 'missed'
    ? { ...fresh, recipe: state.recipe }
    : { step: 'served' as const, served: state.served + 1, hint: '' }

  return {
    ...bowl,
    phase: 'reaction',
    deadline: null,
    results: [...state.results, outcome],
    reviews: recordReview(state.reviews, guests[state.guestIndex], outcome, state.day),
  }
}

export const useCooking = create<Cooking>()((set, get) => ({
  ...freshShift,
  ...loadOpening(),
  reviews: loadReviews(),
  archiveAvailable: true,
  respond: (id, text) => set(s => {
    const reply = text?.trim() ?? ''
    if (text !== null && (!reply || reply.length > replyLimit)) return s
    const current = s.reviews.find(review => review.id === id)
    if (!current || current.reply === reply) return s
    return { reviews: s.reviews.map(review => review.id === id ? { ...review, reply } : review) }
  }),
  closeDay: () => {
    const s = get()
    if (s.mode !== 'shift' || s.phase !== 'summary' || s.results.length !== guests.length) return

    const day = s.day + 1
    const cash = statement(s.results, s.cash).closing
    set({ ...freshShift, day, cash })
    if (get().day === day) saveOpening(day, cash)
  },
  startShift: () => set(s => s.mode === 'practice' ? freshShift : s),
  practice: () => set(s => {
    if (s.mode !== 'shift' || s.phase !== 'ordering' || s.guestIndex !== 0 || s.results.length > 0) return s
    return { ...freshShift, mode: 'practice' }
  }),
  nextGuest: () => set(s => {
    if (s.mode !== 'shift' || s.phase !== 'reaction') return s
    const guestIndex = s.guestIndex + 1
    if (guestIndex === guests.length) return { ...fresh, phase: 'summary' }
    return { ...fresh, guestIndex, phase: 'ordering' }
  }),
  menu: () => set(s => {
    if (s.mode === 'practice') return fresh
    if (s.phase === 'cooking') return { ...fresh, recipe: s.recipe, step: 'ready' }
    return s
  }),
  choose: (recipe, now = performance.now()) => set(s => {
    if (s.step !== 'menu') return s
    if (s.mode === 'practice') return { ...fresh, recipe, step: 'ready' }
    if (s.phase !== 'ordering') return s

    const guest = guests[s.guestIndex]
    if (recipe !== guest.recipe) {
      return { hint: `${guest.name} gọi ${recipes[guest.recipe].name.toLowerCase()}.` }
    }
    return { ...fresh, recipe, step: 'ready', phase: 'cooking', deadline: now + guest.patienceMs }
  }),
  act: now => set(s => {
    if (s.deadline !== null && now >= s.deadline) return finishOrder(s, 'missed')

    switch (s.step) {
      case 'ready':
      case 'overdone':
        return { step: 'boiling', startedAt: now, hint: '' }
      case 'boiling': {
        const elapsed = now - s.startedAt
        if (elapsed >= blanch.limit) return { step: 'overdone', hint: '' }
        if (elapsed < blanch.ready) return { hint: 'Mì còn cứng, chờ thêm chút!' }
        return {
          step: 'drained',
          perfect: elapsed >= blanch.perfectFrom && elapsed <= blanch.perfectUntil,
          hint: '',
        }
      }
      case 'drained':
        return { step: 'pouring', startedAt: now }
      case 'garnish':
        if (!allAdded(s)) return s
        if (s.mode === 'practice') return { step: 'served', served: s.served + 1, hint: '' }
        if (isDelivery(guests[s.guestIndex])) return { step: 'packing', hint: '' }
        return finishOrder(s, s.perfect ? 'perfect' : 'served')
      case 'packing':
        if (s.packed.length !== 2) return s
        return finishOrder(s, s.perfect ? 'perfect' : 'served')
      case 'served':
        return s.mode === 'practice' ? fresh : s
      default:
        return s
    }
  }),
  tick: now => set(s => {
    if (s.deadline !== null && now >= s.deadline) return finishOrder(s, 'missed')

    const elapsed = now - s.startedAt
    if (s.step === 'boiling' && elapsed >= blanch.limit) return { step: 'overdone', hint: '' }
    if (s.step === 'pouring' && elapsed >= pourDuration) return { step: 'garnish' }
    return s
  }),
  add: item => set(s => {
    if (s.step !== 'garnish' || s.added.includes(item)) return s
    if (!recipes[s.recipe].needs.some(required => required === item)) {
      return { hint: 'Món này không cần ' + toppings[item].toLowerCase() + '.' }
    }
    return { added: [...s.added, item], hint: '' }
  }),
  pack: (item, now) => set(s => {
    if (s.step !== 'packing') return s
    if (s.deadline !== null && now >= s.deadline) return finishOrder(s, 'missed')
    if (s.packed.includes(item)) return s
    return { packed: [...s.packed, item] }
  }),
}))
