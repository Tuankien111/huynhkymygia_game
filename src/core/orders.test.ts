import { describe, expect, it } from 'vitest'
import { bowlSlots, dishes, shelves, toppings } from './menu'
import { guests } from './customers'
import { isTroublemaker } from './troubles'
import { changeOfMind, dayOrders, matches, orderPrice, ordersPerDay, payment, ticket } from './orders'
import { neededItems, testOrders } from './testKitchen'

describe('daily orders', () => {
  it('varies guests, dishes and requests while every order fits the bowl', () => {
    const seen = { dishes: new Set<string>(), guests: new Set<string>(), requests: new Set<string>() }
    for (let day = 2; day < 402; day++) {
      const orders = dayOrders(day)
      expect(orders).toHaveLength(ordersPerDay)
      expect(new Set(orders.map(order => order.dish)).size).toBe(ordersPerDay)
      expect(new Set(orders.map(order => order.guestId)).size).toBe(ordersPerDay)
      expect(orders.some(order => isTroublemaker(order.guestId))).toBe(true)
      for (const order of orders) {
        if (order.trouble) expect(isTroublemaker(order.guestId)).toBe(true)
        expect(neededItems(order).length).toBeGreaterThan(0)
        expect(neededItems(order).length).toBeLessThanOrEqual(bowlSlots)
        expect(order.without.some(item => order.needs[item])).toBe(false)
        expect(ticket(order, { noodle: null, added: [] }).length).toBeLessThanOrEqual(5)
        expect(matches(order, { noodle: order.noodle, added: neededItems(order) })).toBe(true)
        seen.dishes.add(order.dish)
        seen.guests.add(order.guestId)
        seen.requests.add(order.request.split(' ')[0])
      }
    }
    expect(seen.dishes.size).toBe(dishes.length)
    expect(seen.guests.size).toBe(guests.length)
    expect(seen.requests).toEqual(new Set(['', 'gấp', 'thêm', 'không']))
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
    for (const value of [0, 1 - Number.EPSILON]) expect(dayOrders(2, () => value)).toHaveLength(ordersPerDay)
  })

  it('places every ingredient on exactly one shelf', () => {
    expect(Object.values(shelves).flatMap(shelf => [...shelf.items]).sort()).toEqual(Object.keys(toppings).sort())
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

  it('pays for skill: full price, half for a wrong bowl and nothing when late', () => {
    expect(orderPrice(doubleMince)).toBe(50_000)
    expect(payment(doubleMince, 'perfect')).toEqual({ sale: 50_000, tip: 5_000 })
    expect(payment(doubleMince, 'served')).toEqual({ sale: 50_000, tip: 0 })
    expect(payment(doubleMince, 'wrong')).toEqual({ sale: 25_000, tip: 0 })
    expect(payment(doubleMince, 'missed')).toEqual({ sale: 0, tip: 0 })
  })
})
