import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useGameStore } from './index'
import { loadOpening, statement } from './accounts'
import { blanch, pourDuration, recipes, useCooking } from './cooking'
import { guests } from './customers'
import { startingCash } from './pricing'

const game = useGameStore.getState
const cooking = useCooking.getState

beforeEach(() => {
  useGameStore.setState(useGameStore.getInitialState(), true)
  vi.stubGlobal('localStorage', undefined)
})

afterEach(() => vi.unstubAllGlobals())

function missAllGuests(start: number) {
  for (const [index, guest] of guests.entries()) {
    cooking().choose(guest.recipe, start)
    start += guest.patienceMs
    cooking().tick(start)
    if (index < guests.length - 1) cooking().nextGuest()
  }
  return start
}

describe('useGameStore', () => {
  it('starts on day 1 with the opening cash and does not close early', () => {
    expect(game()).toMatchObject({ day: 1, cash: startingCash })
    game().closeDay()
    cooking().choose('egg', 0)
    game().closeDay()
    expect(game()).toMatchObject({ day: 1, cash: startingCash })
    expect(cooking()).toMatchObject({ phase: 'cooking', deadline: guests[0].patienceMs, results: [] })
  })

  it('posts only at summary and starts a clean day even if close and tick are repeated', () => {
    const saved = new Map<string, string>()
    const setItem = vi.fn((key: string, value: string) => saved.set(key, value))
    vi.stubGlobal('localStorage', { getItem: (key: string) => saved.get(key) ?? null, setItem })
    const { closeDay } = game()
    const lastDeadline = missAllGuests(0)
    closeDay()
    expect(game()).toMatchObject({ day: 1, cash: startingCash })
    expect(setItem).not.toHaveBeenCalled()

    cooking().nextGuest()
    closeDay()
    closeDay()
    cooking().tick(lastDeadline + 1)

    expect(game()).toMatchObject({ day: 2, cash: 27_000 })
    expect(cooking()).toMatchObject({
      mode: 'shift', phase: 'ordering', step: 'menu', guestIndex: 0,
      deadline: null, startedAt: 0, results: [], added: [], served: 0,
    })
    expect(setItem).toHaveBeenCalledTimes(1)
    expect(JSON.parse(setItem.mock.calls[0][1])).toEqual({ version: 1, day: 2, cash: 27_000 })
    expect(loadOpening()).toEqual({ day: 2, cash: 27_000 })

    cooking().choose('egg', lastDeadline + 2)
    expect(setItem).toHaveBeenCalledTimes(1)
    expect(loadOpening()).toEqual({ day: 2, cash: 27_000 })
  })

  it('keeps negative balances and continues when storage writes are blocked', () => {
    vi.stubGlobal('localStorage', { setItem: () => { throw new Error('Storage blocked') } })
    const lastDeadline = missAllGuests(0)
    cooking().nextGuest()
    game().closeDay()
    missAllGuests(lastDeadline + 1)
    cooking().nextGuest()
    game().closeDay()
    expect(game()).toMatchObject({ day: 3, cash: -46_000 })
  })

  it('lets practice return to the same day without adding any ledger entries', () => {
    missAllGuests(0)
    cooking().nextGuest()
    game().closeDay()

    const { practice, choose, act, tick, add, startShift } = cooking()
    practice()
    choose('pork', 0)
    act(0)
    act(blanch.perfectFrom)
    act(blanch.perfectFrom)
    const readyAt = blanch.perfectFrom + pourDuration
    tick(readyAt)
    for (const topping of recipes.pork.needs) add(topping)
    act(readyAt)
    game().closeDay()
    expect(cooking()).toMatchObject({ mode: 'practice', step: 'served', results: [], served: 1 })
    expect(statement(cooking().results, game().cash).closing).toBe(27_000)

    startShift()
    expect(game()).toMatchObject({ day: 2, cash: 27_000 })
    expect(cooking()).toMatchObject({ mode: 'shift', phase: 'ordering', guestIndex: 0, results: [], served: 0 })
  })
})

describe('opening checkpoint', () => {
  it('defaults when storage is absent or cannot be read', () => {
    expect(loadOpening()).toEqual({ day: 1, cash: startingCash })
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('Storage blocked') } })
    expect(loadOpening()).toEqual({ day: 1, cash: startingCash })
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
    expect(loadOpening()).toEqual({ day: 1, cash: startingCash })
  })

  it('restores a valid negative balance', () => {
    vi.stubGlobal('localStorage', { getItem: () => '{"version":1,"day":3,"cash":-46000}' })
    expect(loadOpening()).toEqual({ day: 3, cash: -46_000 })
  })
})
