import { create } from 'zustand'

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

type Step = 'menu' | 'ready' | 'boiling' | 'overdone' | 'drained' | 'pouring' | 'garnish' | 'served'
type Bowl = {
  recipe: Recipe
  step: Step
  startedAt: number
  perfect: boolean
  added: Topping[]
  hint: string
}

const fresh: Bowl = {
  recipe: 'egg', step: 'menu', startedAt: 0, perfect: false, added: [], hint: '',
}

type Cooking = Bowl & {
  served: number
  choose: (recipe: Recipe) => void
  act: (now: number) => void
  tick: (now: number) => void
  add: (item: Topping) => void
  menu: () => void
}

export function allAdded(bowl: Bowl) {
  return recipes[bowl.recipe].needs.every(item => bowl.added.includes(item))
}

export const useCooking = create<Cooking>()(set => ({
  ...fresh,
  served: 0,
  menu: () => set(fresh),
  choose: recipe => set(s => s.step === 'menu' ? { ...fresh, recipe, step: 'ready' } : s),
  act: now => set(s => {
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
        if (allAdded(s)) return { step: 'served', served: s.served + 1, hint: '' }
        return s
      case 'served':
        return fresh
      default:
        return s
    }
  }),
  tick: now => set(s => {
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
}))
