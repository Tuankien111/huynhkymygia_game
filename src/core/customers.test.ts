import { beforeEach, describe, expect, it } from 'vitest'
import { blanch, useCooking } from './cooking'
import { guestById } from './customers'
import { bowlCost } from './pricing'
import { cook, missOrder, neededItems, resetKitchen, serve, testOrders } from './testKitchen'

const get = useCooking.getState
const outcomes = () => get().results.map(result => result.outcome)
beforeEach(resetKitchen)

function startDelivery() {
  serve(0)
  get().nextGuest()
  const start = 10_000
  const readyAt = cook(start)
  for (const item of neededItems(testOrders[1])) get().add(item)
  get().act(readyAt)
  return { readyAt, deadline: start + guestById('tu').patienceMs }
}

describe('customer shift', () => {
  it('starts patience with the first noodles and keeps it through a discarded bowl', () => {
    get().tick(500_000)
    expect(get()).toMatchObject({ phase: 'ordering', step: 'menu', deadline: null })
    cook(1000, { noodle: 'hutieu' })
    get().add('shrimp')
    const deadline = 1000 + guestById('mai').patienceMs
    expect(get()).toMatchObject({ phase: 'cooking', deadline })

    get().restart()
    expect(get()).toMatchObject({ phase: 'cooking', step: 'menu', noodle: null, added: [], deadline, wasted: 15_000 })
    serve(10_000)
    expect(get().results[0]).toMatchObject({ outcome: 'perfect', sale: 30_000, tip: 5_000, cost: 27_000, net: 8_000 })
    get().nextGuest()
    expect(get().wasted).toBe(0)
  })

  it('serves a wrong bowl for half price instead of blocking it', () => {
    serve(0, ['shrimp'])
    expect(get()).toMatchObject({ phase: 'reaction', step: 'served', served: 1 })
    expect(get().results[0]).toMatchObject({ outcome: 'wrong', sale: 15_000, tip: 0, cost: 15_000 })
  })

  it('separates well-timed noodles from merely cooked ones', () => {
    const now = cook(0, { blanchTime: blanch.ready })
    for (const item of neededItems(testOrders[0])) get().add(item)
    get().act(now)
    expect(get().results[0]).toMatchObject({ outcome: 'served', tip: 0 })
  })

  it.each(['tick', 'act', 'choose'] as const)('misses an order once when %s reaches the deadline', action => {
    get().choose('mi', 0)
    const deadline = get().deadline!
    get().restart()
    if (action === 'choose') get().choose('mi', deadline)
    else get()[action](deadline)
    get().act(deadline + 1)
    get().tick(deadline + 1)
    get().choose('mi', deadline + 1)
    expect(outcomes()).toEqual(['missed'])
    expect(get()).toMatchObject({ phase: 'reaction', step: 'menu', deadline: null, served: 0 })
    expect(get().results[0].cost).toBe(bowlCost('mi', []))
  })

  it.each(['noodles', 'broth'] as const)('settles delivery once after packing %s first', first => {
    const { deadline } = startDelivery()
    const second = first === 'noodles' ? 'broth' : 'noodles'
    expect(get()).toMatchObject({ step: 'packing', packed: [], deadline })
    get().pack(first, deadline - 2)
    get().pack(first, deadline - 2)
    get().act(deadline - 2)
    get().nextGuest()
    expect(get()).toMatchObject({ phase: 'cooking', step: 'packing', packed: [first], served: 1 })
    get().pack(second, deadline - 1)
    get().act(deadline - 1)
    get().act(deadline)
    get().tick(deadline)
    expect(outcomes()).toEqual(['perfect', 'perfect'])
    expect(get().served).toBe(2)
  })

  it.each(['tick', 'pack', 'act'] as const)('misses delivery once when %s reaches the deadline', action => {
    const { readyAt, deadline } = startDelivery()
    get().pack('noodles', readyAt)
    if (action === 'act') get().pack('broth', deadline - 1)
    if (action === 'pack') get().pack('broth', deadline)
    else get()[action](deadline)
    get().pack('broth', deadline + 1)
    expect(outcomes()).toEqual(['perfect', 'missed'])
    expect(get()).toMatchObject({ packed: [], served: 1 })
  })

  it('locks practice during a shift and closes after five orders', () => {
    let now = serve(0)
    get().practice()
    expect(get().mode).toBe('shift')
    get().nextGuest()
    get().practice()
    expect(get()).toMatchObject({ mode: 'shift', guestIndex: 1 })
    for (let i = 1; i < 5; i++) {
      now = i === 2 ? missOrder(now + 1) : serve(now + 1)
      get().nextGuest()
    }
    get().nextGuest()
    expect(get()).toMatchObject({ phase: 'summary', served: 4 })
    expect(outcomes()).toEqual(['perfect', 'perfect', 'missed', 'perfect', 'perfect'])
  })
})
