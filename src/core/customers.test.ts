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
    get().act(finishGarnish(10_000, blanch.ready))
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
})
