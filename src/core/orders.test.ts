import { describe, expect, it } from 'vitest'
import { guestCount, hasStar } from './levels'
import { bowlSlots, dishes, isMain, meats, sauces, slicesPerPortion } from './menu'
import { guests, type Guest } from './customers'
import { isTroublemaker } from './troubles'
import { changeOfMind, dayOrders, matches, payment, ticket, type Order } from './orders'
import { orderPrice } from './pricing'
import { neededItems, testOrders } from './testKitchen'

const sliced = (order: Order) =>
  Object.fromEntries(meats.flatMap(meat => order.needs[meat] ? [[meat, order.needs[meat] * slicesPerPortion]] : []))
const bowlFor = (order: Order) =>
  ({ noodle: order.noodle, added: neededItems(order), slices: sliced(order), sauces: order.sauce ? [order.sauce] : [] })

describe('daily orders', () => {
  it('varies guests, dishes and requests while every order fits the bowl', () => {
    const seen = { dishes: new Set<string>(), guests: new Set<string>(), requests: new Set<string>() }
    for (let day = 2; day < 82; day++) {
      const orders = dayOrders(day)
      expect(orders).toHaveLength(guestCount(day))
      expect(orders.filter(({ guestId }) => guestId === 'star')).toHaveLength(hasStar(day) ? 1 : 0)
      // Regulars take turns, so nobody comes back before the others have had a visit.
      expect(new Set(orders.filter(({ guestId }) => guestId !== 'star').slice(0, 8).map(order => order.guestId)).size).toBe(8)
      expect(orders.some(order => isTroublemaker(order.guestId))).toBe(true)
      for (const order of orders) {
        if (order.trouble) expect(isTroublemaker(order.guestId)).toBe(true)
        expect(neededItems(order).length).toBeGreaterThan(0)
        expect(neededItems(order).length).toBeLessThanOrEqual(bowlSlots)
        expect(order.without.some(item => order.needs[item])).toBe(false)
        expect(ticket(order, { noodle: null, added: [] }).length).toBeLessThanOrEqual(5)
        expect(matches(order, bowlFor(order))).toBe(true)
        seen.dishes.add(order.dish)
        seen.guests.add(order.guestId)
        seen.requests.add(order.request.split(' ')[0])
      }
    }
    expect(seen.dishes.size).toBe(dishes.length)
    expect(seen.guests.size).toBe(guests.length)
    expect(seen.requests).toEqual(new Set(['', 'gấp', 'thêm', 'không']))
  })

  it('gives every dish something to feature and something to leave out', () => {
    for (const { needs } of dishes) {
      expect(needs.some(isMain)).toBe(true)
      expect(needs.every(isMain)).toBe(false)
    }
  })

  it('opens the first day with a plain order from a calm guest', () => {
    for (let i = 0; i < 50; i++) {
      const [first] = dayOrders(1)
      expect(first).toMatchObject({ request: '', trouble: false })
      expect(isTroublemaker(first.guestId)).toBe(false)
    }
  })

  it('changes a dish without changing the noodles in the pot', () => {
    for (const order of testOrders) for (let i = 0; i < 20; i++) {
      const wish = changeOfMind(order)
      expect(wish).toMatchObject({ guestId: order.guestId, noodle: order.noodle, request: '', without: [] })
      expect(wish.dish).not.toBe(order.dish)
    }
  })

  it('handles the ends of the random range', () => {
    for (const value of [0, 1 - Number.EPSILON]) expect(dayOrders(12, () => value)).toHaveLength(guestCount(12))
  })
})

describe('matching a bowl', () => {
  const [, , noChives, doubleMince] = testOrders

  it('accepts gifts but not missing, forbidden or wrong items', () => {
    expect(matches(noChives, { noodle: 'hutieu', added: ['shrimp', 'squid', 'egg'] })).toBe(true)
    expect(matches(noChives, { noodle: 'mi', added: ['shrimp', 'squid'] })).toBe(false)
    expect(matches(noChives, { noodle: 'hutieu', added: ['shrimp'] })).toBe(false)
    expect(matches(noChives, { noodle: 'hutieu', added: ['shrimp', 'squid', 'chives'] })).toBe(false)
    expect(ticket(noChives, { noodle: 'hutieu', added: ['chives'] }).map(line => line.state))
      .toEqual(['done', 'open', 'open', 'broken'])
  })

  it('requires both portions of a doubled ingredient', () => {
    expect(matches(doubleMince, { noodle: 'hutieu', added: ['mince', 'sprouts', 'shallots'] })).toBe(false)
    expect(matches(doubleMince, { noodle: 'hutieu', added: ['mince', 'sprouts', 'shallots', 'mince'] })).toBe(true)
  })

  it('counts sliced meat by the slice and forgives extra ones', () => {
    const pork = testOrders[1]
    const bowl = (slices: number) => ({ noodle: 'mi' as const, added: ['greens' as const], slices: { pork: slices } })
    expect(ticket(pork, bowl(0)).find(({ item }) => item === 'pork')).toMatchObject({ count: 3, state: 'open' })
    expect([0, 2, 3, 5].map(n => matches(pork, bowl(n)))).toEqual([false, false, true, true])
  })

  it('wants the sauce that was asked for', () => {
    const order: Order = { ...testOrders[0], sauce: 'satay' }
    const bowl = { noodle: 'mi' as const, added: ['egg', 'greens'] as const }
    expect(matches(order, bowl)).toBe(false)
    expect(matches(order, { ...bowl, sauces: ['fish'] })).toBe(false)
    expect(matches(order, { ...bowl, sauces: Object.keys(sauces) as Array<keyof typeof sauces> })).toBe(true)
  })

  it('pays in full for the right dish and nothing for a wrong or late one', () => {
    expect(orderPrice(doubleMince)).toBe(50_000)
    expect(payment(doubleMince, 'perfect')).toEqual({ sale: 50_000, tip: 5_000 })
    for (const outcome of ['served', 'raw', 'mushy'] as const) expect(payment(doubleMince, outcome)).toEqual({ sale: 50_000, tip: 0 })
    for (const outcome of ['wrong', 'missed'] as const) expect(payment(doubleMince, outcome)).toEqual({ sale: 0, tip: 0 })
    const star = { ...doubleMince, guestId: 'star' as Guest['id'] }
    expect(payment(star, 'perfect').tip).toBeGreaterThan(payment(star, 'served').tip)
  })
})
