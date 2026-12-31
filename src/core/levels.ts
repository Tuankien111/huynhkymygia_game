import { guests, regulars, type Guest } from './customers'
import { isTroublemaker } from './troubles'

// One level is one day. The first ten are for getting to know the kitchen.
export const calmDays = 10
export const guestLimit = 40
export const isCalm = (day: number) => day <= calmDays

// The number is known before shopping, so the owner can work out what to buy.
export function guestCount(day: number) {
  if (day <= 1) return 10
  if (day <= calmDays) return 14 + Math.floor((day - 2) / 2)
  return Math.min(guestLimit, 18 + day - calmDays)
}

export const rushPatience = .75
export function patienceScale(day: number) {
  return isCalm(day) ? 1.3 : Math.max(.6, 1 - .01 * (day - calmDays))
}
export const patienceFor = (guest: Pick<Guest, 'patienceMs'>, day: number, rush = false) =>
  Math.round(guest.patienceMs * patienceScale(day) * (rush ? rushPatience : 1))

export const rushChance = (day: number) => isCalm(day) ? 0 : Math.min(.5, .15 + .01 * (day - calmDays))
export const troubleChance = (day: number) => isCalm(day) ? .5 : .8

// A celebrity drops by on day 11 and every third day after that, halfway through the shift.
export const hasStar = (day: number) => !isCalm(day) && (day - calmDays - 1) % 3 === 0

export function lineup(day: number, random: () => number = Math.random): Guest[] {
  const count = guestCount(day)
  const famous = hasStar(day) ? Math.floor(count / 2) : -1
  let pool: Guest[] = []
  return Array.from({ length: count }, (_, index) => {
    if (index === famous) return guests.find(({ id }) => id === 'star')!
    if (!pool.length) pool = [...regulars]
    // The shop's first visit is a calm one.
    const candidates = day === 1 && !index ? pool.filter(({ id }) => !isTroublemaker(id)) : pool
    const guest = candidates[Math.floor(random() * candidates.length)]
    pool = pool.filter(other => other !== guest)
    return guest
  })
}
