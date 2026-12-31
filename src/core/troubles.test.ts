import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { totalDebt } from './accounts'
import { pourDuration, troubleContext, useCooking } from './cooking'
import { guestById, type Guest } from './customers'
import { doneness } from './doneness'
import { patienceFor } from './levels'
import type { Order } from './orders'
import { orderPrice, perfectTip } from './pricing'
import { addPortion, cook, handOver, neededItems, resetKitchen, serve } from './testKitchen'
import { describeTrouble, extraTimeMs, haggle, isTroublemaker, repayBonus, repayChance, troublemakers, viralBonus, type ChoiceId } from './troubles'

const get = useCooking.getState
const last = () => get().results[get().results.length - 1]
const visit = (guestId: Guest['id']): Order =>
  ({ guestId, dish: 'Mì trứng', request: '', noodle: 'mi', needs: { egg: 1, greens: 1 }, without: [], trouble: isTroublemaker(guestId) })
const price = orderPrice(visit('teo'))
const cost = 9_000
const patience = (id: Guest['id']) => patienceFor(guestById(id), 1)

function welcome(...ids: Guest['id'][]) {
  resetKitchen()
  useCooking.setState({ orders: ids.map(visit) })
}
// 0 is the kindest roll for the owner and .99 the harshest.
const roll = (value: number) => vi.spyOn(Math, 'random').mockReturnValue(value)

beforeEach(resetKitchen)
afterEach(() => vi.restoreAllMocks())

describe('scenes after the meal', () => {
  it.each<[Guest['id'], ChoiceId, number, object]>([
    ['teo', 'teo-book', .99, { sale: 0, tip: 0, owed: price, cost }],
    ['teo', 'teo-claim', 0, { sale: price, tip: 0, owed: 0, cost }],
    ['teo', 'teo-claim', .99, { sale: 0, tip: 0, owed: 0, cost }],
    ['tien', 'tien-argue', 0, { sale: price, tip: perfectTip, cost }],
    ['tien', 'tien-argue', .99, { sale: price / 2, tip: 0, cost }],
    ['loan', 'loan-discount', .99, { sale: price - haggle, tip: 0, cost }],
    ['loan', 'loan-gift', .99, { sale: price, tip: 0, cost: cost + 3_000 }],
    ['loan', 'loan-refuse', .99, { sale: price, tip: 0, cost }],
    ['khoa', 'khoa-treat', 0, { sale: 0, tip: viralBonus, cost }],
    ['khoa', 'khoa-treat', .99, { sale: 0, tip: 0, cost }],
    ['khoa', 'khoa-charge', .99, { sale: price, tip: 0, cost }],
  ])('%s: %s with luck %d', (guest, choice, luck, books) => {
    welcome(guest)
    const now = serve(0)
    expect(get()).toMatchObject({ phase: 'trouble', deadline: null, results: [], served: 0 })
    get().act(now)
    get().tick(now + 900_000)
    get().restart()
    get().nextGuest()
    get().choose('mi', now)
    get().decide(guest === 'na' ? 'teo-book' : 'na-coax', now)
    expect(get()).toMatchObject({ phase: 'trouble', step: 'served', results: [] })

    roll(luck)
    get().decide(choice, now)
    get().decide(choice, now)
    expect(get().results).toHaveLength(1)
    expect(last()).toMatchObject({ outcome: 'perfect', choice, repaid: 0, ...books })
    expect(last().net).toBe(last().sale + last().tip - last().cost)
    expect(get()).toMatchObject({ phase: 'reaction', served: 1 })
    expect(get().parting).not.toBe('')
  })

  it('remakes a bowl for Tiến on a fresh clock and charges for both', () => {
    welcome('tien')
    const now = serve(0) + 40_000
    get().decide('tien-remake', now)
    expect(get()).toMatchObject({ phase: 'cooking', step: 'menu', wasted: cost, deadline: now + patience('tien') })
    serve(now)
    expect(last()).toMatchObject({ outcome: 'perfect', choice: 'tien-remake', sale: price, tip: perfectTip, cost: 2 * cost })
    expect(get()).toMatchObject({ phase: 'reaction', served: 1 })
  })

  it('has no scene to make when the bowl really is wrong', () => {
    welcome('tien')
    serve(0, ['shrimp'])
    expect(get()).toMatchObject({ phase: 'wrong', troubled: false })
    get().decide('tien-remake', 0)
    expect(get().phase).toBe('wrong')
  })

  it('lets a guest who behaves pay normally', () => {
    welcome('teo')
    useCooking.setState({ orders: [{ ...visit('teo'), trouble: false }] })
    serve(0)
    expect(last()).toMatchObject({ outcome: 'perfect', sale: price, tip: perfectTip, owed: 0 })
  })
})

describe('the debt book', () => {
  it('grows with each bowl and empties when Tèo settles', () => {
    welcome('teo', 'mai', 'teo', 'mai', 'teo')
    const random = roll(.99)
    let now = serve(0)
    get().decide('teo-book', now)
    get().nextGuest()
    now = serve(now)
    get().nextGuest()
    now = serve(now)
    get().decide('teo-book', now)
    expect(get().debts).toEqual([1, 1].map(day => ({ day, dish: 'Mì trứng', amount: price })))
    get().nextGuest()
    now = serve(now)
    get().nextGuest()

    random.mockReturnValue(0)
    serve(now)
    expect(last()).toMatchObject({ sale: price, tip: perfectTip + repayBonus, repaid: 2 * price, owed: 0, choice: null })
    expect(get()).toMatchObject({ phase: 'reaction', debts: [] })
  })

  it('carries debts into the next day', () => {
    const saved = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => saved.set(key, value) })
    try {
      welcome('teo')
      roll(.99)
      get().decide('teo-book', serve(0))
      get().nextGuest()
      get().closeDay()
      expect(get()).toMatchObject({ day: 2, phase: 'ordering' })
      expect(totalDebt(get().debts)).toBe(price)
      expect(JSON.parse([...saved.values()].find(value => value.includes('debts'))!).debts).toEqual(get().debts)
      get().practice()
      get().startShift()
      expect(totalDebt(get().debts)).toBe(price)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('guarantees repayment before the page runs out', () => {
    expect(repayChance(0)).toBe(0)
    expect(repayChance(4)).toBe(1)
  })
})

describe('Bé Na', () => {
  const ready = doneness.perfectFrom + pourDuration
  const left = patience('na') - ready

  it('stops the clock and keeps the pot when she changes her mind', () => {
    welcome('na')
    cook(0)
    const { wish } = get()
    expect(get()).toMatchObject({ phase: 'trouble', step: 'garnish', deadline: null, pausedMs: left })
    get().add('egg')
    get().act(ready)
    get().tick(500_000)
    expect(get()).toMatchObject({ phase: 'trouble', added: [] })

    get().decide('na-change', 500_000)
    expect(get()).toMatchObject({ phase: 'cooking', step: 'garnish', noodle: 'mi', deadline: 500_000 + left + extraTimeMs })
    expect(get().orders[0]).toBe(wish)
    for (const item of neededItems(wish!)) addPortion(item)
    handOver(500_001)
    expect(last()).toMatchObject({ outcome: 'perfect', dish: wish!.dish, choice: 'na-change', sale: orderPrice(wish!) })
  })

  it.each([[0, 'Mì trứng'], [.99, 'Mì hải sản']])('may or may not be coaxed (%d)', (luck, dish) => {
    welcome('na')
    roll(.99)
    cook(0)
    roll(luck)
    get().decide('na-coax', 10_000)
    expect(get()).toMatchObject({ phase: 'cooking', deadline: 10_000 + left })
    expect(get().orders[0].dish).toBe(dish)
  })

  it('acts up once, even if the bowl is thrown away', () => {
    welcome('na')
    cook(0)
    get().decide('na-change', ready)
    get().restart()
    cook(ready)
    expect(get()).toMatchObject({ phase: 'cooking', step: 'garnish' })
  })
})

it('offers every troublemaker two or three choices of their own', () => {
  for (const id of troublemakers) {
    welcome(id)
    const { choices } = describeTrouble(id, troubleContext({ ...get(), noodle: 'mi', added: ['egg', 'greens'], cooked: 'perfect' }))
    expect(choices.length).toBeGreaterThan(1)
    expect(choices.length).toBeLessThan(4)
    for (const choice of choices) expect(choice.id.startsWith(id + '-')).toBe(true)
  }
})
