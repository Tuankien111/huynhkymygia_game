import { beforeEach, describe, expect, it } from 'vitest'
import { blanch, pourDuration, useCooking } from './cooking'
import { noodles, type Noodle } from './menu'
import { cook, resetKitchen } from './testKitchen'

const get = useCooking.getState
beforeEach(() => {
  resetKitchen()
  get().practice()
})

describe('cooking', () => {
  it('rejects early lifts and allows retry after late lifts', () => {
    get().choose('mi', 0)
    get().act(blanch.ready - 1)
    expect(get()).toMatchObject({ step: 'boiling', hint: 'Sợi còn cứng, chờ thêm chút!' })
    get().tick(blanch.limit)
    expect(get().step).toBe('overdone')
    get().act(6000)
    get().act(6000 + blanch.limit)
    expect(get().step).toBe('overdone')
    get().act(12000)
    get().act(12000 + blanch.ready)
    expect(get()).toMatchObject({ step: 'drained', perfect: false })
  })

  it.each(Object.keys(noodles) as Noodle[])('serves %s with any mix of ingredients', noodle => {
    const now = cook(0, { noodle })
    expect(get()).toMatchObject({ step: 'garnish', perfect: true, noodle })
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
    get().browse('spice')
    expect(get()).toMatchObject({ shelf: 'spice', hint: '' })
  })
})
