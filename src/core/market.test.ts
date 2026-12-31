import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadOpening } from './accounts'
import { useCooking } from './cooking'
import { guestById } from './customers'
import { guestCount, lineup } from './levels'
import { adjust, available, items, marketOrders, odds, plan, price, type Stock } from './market'
import type { Topping } from './menu'
import { rescueCash, startingCash } from './pricing'
import { serve } from './testKitchen'

const get = useCooking.getState
const fill = (count: number): Stock => Object.fromEntries(items.map(item => [item, count]))
beforeEach(() => {
  useCooking.setState(useCooking.getInitialState(), true)
  const saved = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    setItem: (key: string, value: string) => saved.set(key, value), getItem: (key: string) => saved.get(key),
  })
})
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

describe('shopping', () => {
  it('fits five of everything at 75% into the starting money, as the owner worked out', () => {
    const bargained = items.reduce((total, item) => total + 5 * price(item) * .75, 0)
    expect(bargained).toBe(285_000)
    expect(startingCash).toBe(300_000)
    expect(plan(fill(5)).menu.length).toBeGreaterThanOrEqual(guestCount(1))
  })

  it('applies the cutoff to the whole lot, with payment only on acceptance', () => {
    expect([7499, 7500, 9999, 10000].map(v => odds(10000, v))).toEqual([0, .5, .5, 1])
    const roll = vi.spyOn(Math, 'random').mockReturnValue(0)
    expect(get().buy('mi', 2, 7499)).toBe(false)
    roll.mockReturnValue(.5)
    expect(get().buy('mi', 2, 7500)).toBe(false)
    roll.mockReturnValue(.499)
    expect(get().buy('mi', 2, 7500)).toBe(true)
    expect(loadOpening()).toMatchObject({ cash: 292_500, stock: { mi: 2 }, spent: 7_500 })
    // The whole till comes along, and nothing beyond it.
    expect(get().buy('mi', 59, 295_000)).toBe(false)
    expect(get().buy('mi', 58, 290_000)).toBe(true)
    get().undoShopping()
    expect(get()).toMatchObject({ cash: 300_000, spent: 0, stock: {} })
  })

  it('carries leftovers and charges the market once', () => {
    get().buy('mi', 1, 5_000)
    get().buy('egg', 2, 6_000)
    get().openShop(0)
    expect(get().shopping).toBe(true)
    get().buy('greens', 1, 1_000)
    get().openShop(0)
    expect(get()).toMatchObject({ shopping: false })
    expect(get().buy('egg', 1, 3_000)).toBe(false)
    serve(0)
    expect(get().results[0].cost).toBe(0)
    while (get().phase !== 'summary') {
      get().nextGuest()
      get().soldOut()
    }
    const { sale, tip } = get().results[0]
    get().closeDay()
    const cash = 300_000 - 12_000 - 30_000 + sale + tip
    expect(get()).toMatchObject({ shopping: true, day: 2, cash, spent: 0, stock: { egg: 1, mi: 0, greens: 0 } })
    expect(loadOpening()).toMatchObject({ day: 2, cash, stock: { egg: 1 } })
  })

  it('rescues a shop that cannot afford a single bowl', () => {
    useCooking.setState({ day: 4, cash: -30_000 })
    get().undoShopping()
    expect(get().cash).toBe(rescueCash - 30_000)
    get().undoShopping()
    expect(get().cash).toBe(rescueCash - 30_000)
  })
})

describe('guests of the day', () => {
  it('sends the same number of guests however much was bought', () => {
    for (const stock of [{ mi: 1, egg: 1, greens: 1 }, fill(5), fill(60)]) {
      useCooking.setState({ ...useCooking.getInitialState(), stock }, true)
      get().openShop(0)
      expect(get().orders).toHaveLength(10)
    }
  })

  it('serves planned dishes first and lets the rest ask for something sold out', () => {
    for (let i = 0; i < 30; i++) {
      let stock: Stock = { mi: 6, egg: 5, greens: 6, pork: 2, hutieu: 2, shrimp: 2, squid: 3, chives: 3 }
      const count = plan(stock).menu.length
      const orders = marketOrders(stock, 1, lineup(1))
      expect(orders).toHaveLength(10)
      for (const [index, order] of orders.entries()) {
        expect(available(stock, order)).toBe(index < count)
        if (index >= count) continue
        stock = adjust(stock, order.noodle, -1)
        for (const key of Object.keys(order.needs) as Topping[]) stock = adjust(stock, key, -order.needs[key]!)
      }
    }
  })

  it('varies the dishes when there is more than enough', () => {
    const orders = marketOrders(fill(40), 1, lineup(1))
    expect(new Set(orders.map(({ dish }) => dish)).size).toBeGreaterThan(3)
  })

  it('sends a guest away hungry when the pantry is empty', () => {
    useCooking.setState({ stock: { mi: 1, egg: 1, greens: 1 } })
    get().openShop(0)
    get().soldOut()
    expect(get().phase).toBe('ordering')
    serve(0)
    get().nextGuest()
    get().soldOut()
    expect(get().results[1]).toMatchObject({ outcome: 'missed', sale: 0, lost: 0 })
    expect(get().orders).toHaveLength(10)
  })

  it('lets the queue pick again after ingredients are wasted, without changing who waits', () => {
    useCooking.setState({ stock: { ...fill(0), mi: 10, egg: 10, greens: 10 } })
    get().openShop(0)
    const guests = get().orders.map(({ guestId }) => guestId)
    serve(0, ['egg', 'egg', 'egg', 'egg', 'egg'])
    get().amend('leave', 0)
    const { orders, stock } = get()
    expect(orders.map(({ guestId }) => guestId)).toEqual(guests)
    let left = stock!
    const cookable = orders.slice(1).filter(order => {
      if (!available(left, order)) return false
      for (const key of ['mi', ...Object.keys(order.needs)] as Topping[]) left = adjust(left, key, -(order.needs[key] ?? 1))
      return true
    })
    expect(cookable).toHaveLength(5)
    expect(guestById(orders[1].guestId)).toBeDefined()
  })
})
