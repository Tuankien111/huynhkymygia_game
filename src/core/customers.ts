import type { Recipe } from './cooking'

export const guests = [
  { id: 'mai', name: 'Cô Mai', recipe: 'egg', patienceMs: 60000 },
  { id: 'tu', name: 'Chú Tư', recipe: 'pork', patienceMs: 50000 },
  { id: 'minh', name: 'Anh Minh', recipe: 'special', patienceMs: 45000 },
] as const satisfies ReadonlyArray<{ id: string; name: string; recipe: Recipe; patienceMs: number }>

export type Guest = typeof guests[number]
export type GuestMood = 'waiting' | 'impatient' | 'happy' | 'sad'
export type Outcome = 'perfect' | 'served' | 'missed'
export type Service = {
  mode: 'shift' | 'practice'
  phase: 'ordering' | 'cooking' | 'reaction' | 'summary'
  guestIndex: number
  deadline: number | null
  results: Outcome[]
  nextGuest: () => void
  startShift: () => void
  practice: () => void
}
