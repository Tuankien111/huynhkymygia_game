import { beforeEach, describe, expect, it } from 'vitest'
import { pourDuration, useCooking } from './cooking'
import { doneness, noodlesAfter } from './doneness'
import { noodles, type Noodle } from './menu'
import { cook, resetKitchen } from './testKitchen'

const get = useCooking.getState
beforeEach(() => {
  resetKitchen()
  get().practice()
})

describe('cooking', () => {
  it('lifts noodles at any point along the bar', () => {
    const { ready, perfectFrom, perfectUntil, mushy, limit } = doneness
    for (const [after, cooked] of [
      [0, 'raw'], [ready - 1, 'raw'], [ready, 'good'], [perfectFrom, 'perfect'], [perfectUntil, 'perfect'],
      [perfectUntil + 1, 'good'], [mushy, 'good'], [mushy + 1, 'mushy'], [limit * 9, 'mushy'],
    ] as const) {
      expect(noodlesAfter(after, doneness)).toBe(cooked)
      get().choose('mi', 1000)
      get().tick(1000 + after)
      expect(get().step).toBe('boiling')
      get().act(1000 + after)
      expect(get()).toMatchObject({ step: 'drained', cooked })
      get().restart()
    }
  })

  it.each(Object.keys(noodles) as Noodle[])('serves %s with any mix of ingredients', noodle => {
    const now = cook(0, { noodle })
    expect(get()).toMatchObject({ step: 'garnish', cooked: 'perfect', noodle })
    for (const item of ['chili', 'chili', 'egg'] as const) get().add(item)
    expect(get().added).toEqual(['chili', 'chili', 'egg'])
    get().pack('noodles', now)
    expect(get().packed).toEqual([])
    get().act(now)
    expect(get()).toMatchObject({ step: 'served', served: 1, results: [], sealed: [] })
    get().act(now)
    expect(get()).toMatchObject({ step: 'menu', noodle: null, added: [], served: 1 })
  })

  it('pours before garnishing and ignores ingredients until then', () => {
    get().choose('mi', 0)
    get().add('egg')
    get().act(4000)
    get().act(4200)
    get().tick(4200 + pourDuration - 1)
    expect(get()).toMatchObject({ step: 'pouring', added: [] })
    get().tick(4200 + pourDuration)
    expect(get().step).toBe('garnish')
  })

  it('stops at six portions and lets the cook take one back', () => {
    cook(0)
    for (let i = 0; i < 7; i++) get().add(i % 2 ? 'egg' : 'shrimp')
    expect(get().added).toHaveLength(6)
    expect(get().hint).toContain('Tô đầy')
    get().remove(1)
    expect(get().added).toEqual(['shrimp', 'shrimp', 'egg', 'shrimp', 'egg'])
    get().remove(9)
    expect(get().added).toHaveLength(5)
  })

  it('cuts one slice into the bowl for each tap of the knife', () => {
    cook(0)
    get().cut()
    expect(get()).toMatchObject({ slices: {}, hint: 'Đặt xá xíu hoặc thịt heo lên thớt trước.' })
    get().add('pork')
    expect(get().added).toEqual([])
    get().place('pork')
    for (let i = 0; i < 4; i++) get().cut()
    get().place('loin')
    get().cut()
    expect(get()).toMatchObject({ slices: { pork: 4, loin: 1 }, added: [] })
    for (let i = 0; i < 40; i++) get().cut()
    expect(get().slices.loin).toBe(12)
  })

  it('adds and takes back sauces without filling the bowl', () => {
    cook(0)
    get().season('satay')
    get().season('fish')
    get().season('satay')
    expect(get()).toMatchObject({ sauces: ['fish'], added: [] })
  })
})
