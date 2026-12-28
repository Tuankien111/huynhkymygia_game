import { beforeEach, describe, expect, it } from 'vitest'
import { useCooking, blanch, pourDuration, recipes, type Recipe } from './cooking'

const get = useCooking.getState
beforeEach(() => {
  useCooking.setState(useCooking.getInitialState(), true)
  get().practice()
})

describe('cooking', () => {
  it('rejects early lifts and allows retry after missed or late lifts', () => {
    get().choose('egg')
    get().act(0)
    get().act(blanch.ready - 1)
    expect(get().step).toBe('boiling')
    get().tick(blanch.limit)
    expect(get().step).toBe('overdone')
    get().act(6000)
    get().act(6000 + blanch.limit)
    expect(get().step).toBe('overdone')
    get().act(12000)
    get().act(12000 + blanch.ready)
    expect(get().step).toBe('drained')
    expect(get().perfect).toBe(false)
  })

  for (const id of Object.keys(recipes) as Recipe[]) {
    it('serves ' + id + ' once with only the required toppings', () => {
      const { choose, act, tick, add, pack } = get()
      choose(id)
      act(0)
      act(4000)
      expect(get().perfect).toBe(true)
      act(4200)
      tick(4200 + pourDuration - 1)
      expect(get().step).toBe('pouring')
      tick(4200 + pourDuration)
      act(5200)
      expect(get().step).toBe('garnish')
      for (const item of ['pork', 'egg', 'greens', 'greens'] as const) add(item)
      expect(get().added).toEqual(recipes[id].needs)
      pack('noodles', 5200)
      pack('broth', 5200)
      expect(get()).toMatchObject({ step: 'garnish', packed: [] })
      act(5300)
      expect(get().step).toBe('served')
      act(5400)
      expect(get().step).toBe('menu')
      expect(get().added).toEqual([])
      expect(get().served).toBe(1)
    })
  }
})
