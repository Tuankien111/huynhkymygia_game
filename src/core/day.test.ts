import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadOpening } from './accounts'
import { useCooking } from './cooking'
import { guestCount } from './levels'
import { startingCash } from './pricing'
import { missOrder, resetKitchen, testOrders } from './testKitchen'

const game = useCooking.getState

beforeEach(() => {
  resetKitchen()
  vi.stubGlobal('localStorage', undefined)
})

afterEach(() => vi.unstubAllGlobals())

function missDay(start: number) {
  for (let i = 0; i < 5; i++) {
    start = missOrder(start) + 1
    game().nextGuest()
  }
  return start
}

describe('closing the day', () => {
  it('does not close early', () => {
    game().closeDay()
    missOrder(0)
    game().closeDay()
    expect(game()).toMatchObject({ day: 1, cash: 100_000, phase: 'reaction' })
  })

  it('posts once at summary and starts a clean day with new orders', () => {
    const saved = new Map<string, string>()
    const setItem = vi.fn((key: string, value: string) => saved.set(key, value))
    vi.stubGlobal('localStorage', { getItem: (key: string) => saved.get(key) ?? null, setItem })
    const before = game().orders
    const end = missDay(0)
    expect(setItem).not.toHaveBeenCalled()
    game().closeDay()
    game().closeDay()
    game().tick(end)

    // Five pots of noodles and the overhead.
    expect(game()).toMatchObject({
      day: 2, cash: 45_000, mode: 'shift', phase: 'ordering', step: 'menu', guestIndex: 0,
      deadline: null, results: [], sealed: [], added: [], served: 0,
    })
    expect(game().orders).not.toBe(before)
    expect(game().orders).toHaveLength(guestCount(2))
    expect(game().reviews).toHaveLength(5)
    expect(setItem).toHaveBeenCalledTimes(1)
    expect(JSON.parse(setItem.mock.calls[0][1])).toMatchObject({ version: 1, day: 2, cash: 45_000, debts: [] })
    expect(loadOpening()).toMatchObject({ day: 2, cash: 45_000, debts: [] })
  })

  it('keeps negative balances and continues when storage writes are blocked', () => {
    vi.stubGlobal('localStorage', { setItem: () => { throw new Error('Storage blocked') } })
    const now = missDay(0)
    game().closeDay()
    useCooking.setState({ orders: testOrders, cash: 10_000 })
    missDay(now)
    game().closeDay()
    expect(game()).toMatchObject({ day: 3, cash: -45_000 })
  })

  it('returns from practice to the same day and orders', () => {
    const { orders } = game()
    game().practice()
    game().choose('hutieu', 0)
    game().closeDay()
    game().startShift()
    expect(game()).toMatchObject({ day: 1, cash: 100_000, mode: 'shift', phase: 'ordering', results: [] })
    expect(game().orders).toBe(orders)
  })
})

describe('opening checkpoint', () => {
  it('defaults when storage is absent or cannot be read', () => {
    expect(loadOpening()).toEqual({ day: 1, cash: startingCash, debts: [] })
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('Storage blocked') } })
    expect(loadOpening()).toEqual({ day: 1, cash: startingCash, debts: [] })
  })

  it.each([
    '{corrupt',
    'null',
    '{"version":2,"day":2,"cash":27000}',
    '{"version":1,"day":0,"cash":27000}',
    '{"version":1,"day":2.5,"cash":27000}',
    '{"version":1,"day":2,"cash":"27000"}',
    '{"version":1,"day":2,"cash":1e309}',
  ])('defaults for an invalid checkpoint %s', raw => {
    vi.stubGlobal('localStorage', { getItem: () => raw })
    expect(loadOpening()).toEqual({ day: 1, cash: startingCash, debts: [] })
  })

  it('restores a valid negative balance', () => {
    vi.stubGlobal('localStorage', { getItem: () => '{"version":1,"day":3,"cash":-46000}' })
    expect(loadOpening()).toMatchObject({ day: 3, cash: -46_000, debts: [] })
  })

  it('keeps the shop when the debt book is damaged', () => {
    let debts: unknown = [{ day: 2, dish: 'Mì trứng', amount: 30_000 }]
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ version: 1, day: 3, cash: 5_000, debts }) })
    expect(loadOpening()).toMatchObject({ day: 3, cash: 5_000, debts })
    for (debts of ['x', [null], [{ day: 2, dish: 'Mì trứng', amount: -1 }], [{ day: 0, dish: 'Mì trứng', amount: 1 }]]) {
      expect(loadOpening()).toMatchObject({ day: 3, cash: 5_000, debts: [] })
    }
  })

  it('keeps a shop saved before the new counter', () => {
    const raw = JSON.stringify({
      version: 1, day: 6, cash: 437_250, spent: 62_750, budget: 300_000, debts: [],
      before: {}, stock: { mi: 1, hutieu: 1, pork: 2, wonton: 1, chili: 2, lime: 3 },
    })
    vi.stubGlobal('localStorage', { getItem: () => raw })
    // Chili and lime now share a jar, so both portions are kept.
    expect(loadOpening()).toMatchObject({
      day: 6, cash: 437_250, spent: 62_750, invested: 0, prices: {}, upgrades: [], staff: {},
      stock: { mi: 1, hutieu: 1, pork: 2, wonton: 1, chili: 5, kidney: 0 },
    })
  })

  it('drops damaged prices, equipment and staff without losing the shop', () => {
    const raw = JSON.stringify({
      version: 1, day: 60, cash: 1, debts: [], stock: {}, invested: -4,
      prices: { 'Mì trứng': 32_000, 'Mì cật': -1, 'Phở': 5_000 }, upgrades: ['pot', 'rocket'], staff: { boiler: 50, washer: 61, cook: 50 },
    })
    vi.stubGlobal('localStorage', { getItem: () => raw })
    expect(loadOpening()).toMatchObject({ day: 60, invested: 0, prices: { 'Mì trứng': 32_000 }, upgrades: ['pot'], staff: { boiler: 50 } })
    expect(Object.keys(loadOpening().prices!)).toHaveLength(1)
    expect(Object.keys(loadOpening().staff!)).toHaveLength(1)
  })
})
