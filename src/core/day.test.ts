import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadOpening } from './accounts'
import { useCooking } from './cooking'
import { startingCash } from './pricing'
import { missOrder, resetKitchen } from './testKitchen'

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
    expect(game()).toMatchObject({ day: 1, cash: startingCash, phase: 'reaction' })
  })

  it('posts once at summary and starts a clean day with new orders', () => {
    const saved = new Map<string, string>()
    const setItem = vi.fn((key: string, value: string) => saved.set(key, value))
    vi.stubGlobal('localStorage', { getItem: (key: string) => saved.get(key) ?? null, setItem })
    const before = game().orders
    const end = missDay(0)
    expect(setItem).not.toHaveBeenCalled()
    game().openReview()
    game().closeDay()
    game().closeDay()
    game().tick(end)

    // Five pots of noodles and the overhead.
    expect(game()).toMatchObject({
      day: 2, cash: 35_000, mode: 'shift', phase: 'ordering', step: 'menu', guestIndex: 0,
      deadline: null, results: [], sealed: [], opened: 0, added: [], served: 0,
    })
    expect(game().orders).not.toBe(before)
    expect(game().orders).toHaveLength(5)
    expect(game().reviews).toHaveLength(5)
    expect(setItem).toHaveBeenCalledTimes(1)
    expect(JSON.parse(setItem.mock.calls[0][1])).toEqual({ version: 1, day: 2, cash: 35_000, debts: [] })
    expect(loadOpening()).toEqual({ day: 2, cash: 35_000, debts: [] })
  })

  it('keeps negative balances and continues when storage writes are blocked', () => {
    vi.stubGlobal('localStorage', { setItem: () => { throw new Error('Storage blocked') } })
    const now = missDay(0)
    game().closeDay()
    missDay(now)
    game().closeDay()
    expect(game()).toMatchObject({ day: 3, cash: -30_000 })
  })

  it('returns from practice to the same day and orders', () => {
    const { orders } = game()
    game().practice()
    game().choose('hutieu', 0)
    game().closeDay()
    game().startShift()
    expect(game()).toMatchObject({ day: 1, cash: startingCash, mode: 'shift', phase: 'ordering', results: [] })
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
    expect(loadOpening()).toEqual({ day: 3, cash: -46_000, debts: [] })
  })

  it('keeps the shop when the debt book is damaged', () => {
    let debts: unknown = [{ day: 2, dish: 'Mì trứng', amount: 30_000 }]
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ version: 1, day: 3, cash: 5_000, debts }) })
    expect(loadOpening()).toEqual({ day: 3, cash: 5_000, debts })
    for (debts of ['x', [null], [{ day: 2, dish: 'Mì trứng', amount: -1 }], [{ day: 0, dish: 'Mì trứng', amount: 1 }]]) {
      expect(loadOpening()).toEqual({ day: 3, cash: 5_000, debts: [] })
    }
  })
})
