import { beforeEach, describe, expect, it } from 'vitest'
import { blanch, pourDuration, recipes, useCooking } from './cooking'
import { guests } from './customers'

const get = useCooking.getState

beforeEach(() => useCooking.setState(useCooking.getInitialState(), true))

function finishGarnish(start: number, blanchTime = blanch.perfectFrom) {
  const { act, tick, add, recipe } = get()
  act(start)
  act(start + blanchTime)
  act(start + blanchTime)
  const readyAt = start + blanchTime + pourDuration
  tick(readyAt)
  for (const topping of recipes[recipe].needs) add(topping)
  return readyAt
}

function startDelivery() {
  get().choose('egg', 0)
  get().act(finishGarnish(0))
  get().nextGuest()
  const start = 10_000
  get().choose('pork', start)
  return start
}

describe('customer shift', () => {
  it('waits for the ordered dish before starting patience', () => {
    expect(get()).toMatchObject({ mode: 'shift', phase: 'ordering', step: 'menu', guestIndex: 0 })

    get().choose('pork', 100)
    expect(get()).toMatchObject({ phase: 'ordering', step: 'menu', deadline: null, results: [] })
    expect(get().hint).toContain('mì trứng')

    get().tick(100 + guests[0].patienceMs)
    get().choose('egg', 100_000)
    expect(get()).toMatchObject({
      phase: 'cooking', step: 'ready', hint: '', deadline: 100_000 + guests[0].patienceMs,
    })
  })

  it('restarts the same dish without extending patience', () => {
    get().choose('egg', 100)
    const deadline = 100 + guests[0].patienceMs
    const readyAt = finishGarnish(100)
    expect(get()).toMatchObject({ step: 'garnish', deadline, perfect: true })

    get().startShift()
    get().practice()
    expect(get()).toMatchObject({ mode: 'shift', step: 'garnish', deadline, perfect: true })

    get().menu()
    get().choose('pork', readyAt)
    get().tick(readyAt)
    expect(get()).toMatchObject({
      phase: 'cooking', recipe: 'egg', step: 'ready', deadline, added: [], perfect: false, startedAt: 0,
    })

    get().tick(deadline - 1)
    expect(get().step).toBe('ready')
    get().tick(deadline)
    expect(get()).toMatchObject({ phase: 'reaction', step: 'menu', deadline: null, results: ['missed'], served: 0 })
  })

  it('allows an overdone blanch to be retried within the original deadline', () => {
    get().choose('egg', 100)
    get().act(100)
    const retryAt = 100 + blanch.limit
    get().tick(retryAt)
    expect(get().step).toBe('overdone')

    const readyAt = finishGarnish(retryAt, blanch.ready)
    expect(get().deadline).toBe(100 + guests[0].patienceMs)
    get().act(readyAt)
    expect(get()).toMatchObject({ phase: 'reaction', step: 'served', results: ['served'], served: 1 })
  })

  it('records a late serving attempt once even before the timeout tick', () => {
    get().choose('egg', 100)
    finishGarnish(100)
    const deadline = 100 + guests[0].patienceMs
    get().act(deadline)
    get().act(deadline + 1)
    get().tick(deadline + 1)
    get().choose('egg', deadline + 1)
    expect(get()).toMatchObject({ phase: 'reaction', step: 'menu', deadline: null, results: ['missed'], served: 0 })
  })

  it('serves once per guest, keeps the running count, and recaps the shift', () => {
    get().nextGuest()
    expect(get().guestIndex).toBe(0)
    get().choose('egg', 0)
    const firstReadyAt = finishGarnish(0)
    get().act(firstReadyAt)
    get().act(firstReadyAt + 1)
    get().tick(guests[0].patienceMs)
    get().menu()
    expect(get()).toMatchObject({ phase: 'reaction', step: 'served', results: ['perfect'], served: 1 })

    get().nextGuest()
    expect(get()).toMatchObject({ phase: 'ordering', step: 'menu', guestIndex: 1, served: 1 })
    get().startShift()
    get().practice()
    expect(get()).toMatchObject({ mode: 'shift', phase: 'ordering', guestIndex: 1, results: ['perfect'], served: 1 })

    get().choose('pork', 10_000)
    const deliveryReadyAt = finishGarnish(10_000, blanch.ready)
    get().act(deliveryReadyAt)
    get().pack('noodles', deliveryReadyAt)
    get().pack('broth', deliveryReadyAt)
    get().act(deliveryReadyAt)
    get().nextGuest()
    expect(get()).toMatchObject({ phase: 'ordering', step: 'menu', guestIndex: 2, served: 2 })

    get().choose('special', 20_000)
    get().tick(20_000 + guests[2].patienceMs)
    get().nextGuest()
    get().nextGuest()
    expect(get()).toMatchObject({ phase: 'summary', results: ['perfect', 'served', 'missed'], served: 2 })

    get().startShift()
    get().practice()
    expect(get()).toMatchObject({
      mode: 'shift', phase: 'summary', results: ['perfect', 'served', 'missed'], served: 2,
    })
  })

  it.each(['noodles', 'broth'] as const)('settles delivery once after packing %s first', first => {
    const start = startDelivery()
    const deadline = start + guests[1].patienceMs
    const second = first === 'noodles' ? 'broth' : 'noodles'
    get().pack(first, start)
    expect(get()).toMatchObject({ step: 'ready', packed: [] })

    const readyAt = finishGarnish(start)
    get().pack(first, readyAt)
    expect(get()).toMatchObject({ step: 'garnish', packed: [] })
    get().act(readyAt)
    get().act(readyAt)
    expect(get()).toMatchObject({
      phase: 'cooking', step: 'packing', deadline, packed: [], results: ['perfect'], served: 1,
    })

    get().pack(first, readyAt)
    get().pack(first, readyAt)
    get().act(readyAt)
    get().nextGuest()
    get().choose('special', readyAt)
    expect(get()).toMatchObject({
      phase: 'cooking', step: 'packing', guestIndex: 1, recipe: 'pork',
      deadline, packed: [first], results: ['perfect'], served: 1,
    })

    get().pack(second, deadline - 1)
    expect(get()).toMatchObject({
      phase: 'cooking', step: 'packing', deadline, packed: [first, second], results: ['perfect'], served: 1,
    })
    get().act(deadline - 1)
    get().act(deadline)
    get().pack(second, deadline)
    get().tick(deadline)
    expect(get()).toMatchObject({
      phase: 'reaction', step: 'served', deadline: null, results: ['perfect', 'perfect'], served: 2,
    })

    get().nextGuest()
    get().pack(second, deadline + 1)
    expect(get()).toMatchObject({
      phase: 'ordering', step: 'menu', guestIndex: 2, packed: [], results: ['perfect', 'perfect'], served: 2,
    })
  })

  it.each(['tick', 'pack', 'act'] as const)('misses delivery once when %s reaches the deadline', action => {
    const start = startDelivery()
    const deadline = start + guests[1].patienceMs
    const readyAt = finishGarnish(start)
    get().act(readyAt)
    get().pack('noodles', readyAt)
    if (action === 'act') get().pack('broth', deadline - 1)

    if (action === 'pack') get().pack('broth', deadline)
    else get()[action](deadline)

    get().act(deadline + 1)
    get().pack('broth', deadline + 1)
    get().tick(deadline + 1)
    expect(get()).toMatchObject({
      phase: 'reaction', step: 'menu', deadline: null, packed: [], results: ['perfect', 'missed'], served: 1,
    })
  })

  it('clears packing progress on retry and keeps the same deadline', () => {
    const start = startDelivery()
    const deadline = start + guests[1].patienceMs
    const readyAt = finishGarnish(start)
    get().act(readyAt)
    get().pack('broth', readyAt)
    get().menu()
    expect(get()).toMatchObject({
      phase: 'cooking', step: 'ready', guestIndex: 1, recipe: 'pork', deadline, packed: [], added: [],
    })

    const retryReadyAt = finishGarnish(readyAt + 1)
    get().act(retryReadyAt)
    get().pack('noodles', retryReadyAt)
    get().act(retryReadyAt)
    expect(get()).toMatchObject({
      phase: 'cooking', step: 'packing', deadline, packed: ['noodles'], results: ['perfect'], served: 1,
    })
  })
})
