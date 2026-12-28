import type { Noodle, Topping } from './menu'

export const guests = [
  { id: 'mai', name: 'Cô Mai', patienceMs: 75000 },
  { id: 'tu', name: 'Chú Tư', patienceMs: 65000 },
  { id: 'minh', name: 'Anh Minh', patienceMs: 60000 },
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
  sale: number
  tip: number
  cost: number
  net: number
}
