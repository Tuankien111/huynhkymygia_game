import type { Noodle, Topping } from './menu'
import type { ChoiceId } from './troubles'

export const guests = [
  { id: 'mai', name: 'Cô Mai', patienceMs: 75000 },
  { id: 'tu', name: 'Chú Tư', patienceMs: 65000 },
  { id: 'minh', name: 'Anh Minh', patienceMs: 60000 },
  { id: 'teo', name: 'Đại ca Tèo', patienceMs: 60000 },
  { id: 'tien', name: 'Tiến mọt sách', patienceMs: 70000 },
  { id: 'loan', name: 'Dì Loan', patienceMs: 65000 },
  { id: 'na', name: 'Bé Na', patienceMs: 65000 },
  { id: 'khoa', name: 'Reviewer Khoa', patienceMs: 60000 },
] as const satisfies ReadonlyArray<{ id: string; name: string; patienceMs: number }>

export type Guest = typeof guests[number]
export type GuestMood = 'waiting' | 'impatient' | 'happy' | 'sad'
export type Outcome = 'perfect' | 'served' | 'wrong' | 'missed'

export function guestById(id: Guest['id']) {
  return guests.find(guest => guest.id === id)!
}

export function isDelivery(guest: Pick<Guest, 'id'>) {
  return guest.id === 'tu'
}

export type OrderResult = {
  guestId: Guest['id']
  dish: string
  noodle: Noodle | null
  added: readonly Topping[]
  outcome: Outcome
  // What the owner chose when the guest made trouble.
  choice: ChoiceId | null
  sale: number
  tip: number
  // Written in the debt book instead of being paid.
  owed: number
  // Old debts settled during this visit.
  repaid: number
  cost: number
  net: number
}
