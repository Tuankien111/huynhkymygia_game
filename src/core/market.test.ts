import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import { useCooking } from './cooking'
import { loadOpening } from './accounts'
import { odds, plan, marketOrders, available, adjust, type Stock } from './market'
import { serve } from './testKitchen'
import type { Topping } from './menu'

const get = useCooking.getState
beforeEach(() => {
  useCooking.setState(useCooking.getInitialState(),true)
  const saved = new Map<string,string>()
  vi.stubGlobal('localStorage',savedStorage(saved))
})
function savedStorage(saved: Map<string,string>) {
  return { setItem: (k:string,v:string) => saved.set(k,v), getItem: (k:string) => saved.get(k) }
}
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

it('applies the cutoff to the whole lot, with payment only on acceptance', () => {
  expect([7499,7500,9999,10000].map(v => odds(10000,v))).toEqual([0,.5,.5,1])
  const roll = vi.spyOn(Math,'random').mockReturnValue(0)
  expect(get().buy('mi',2,10499)).toBe(false)
  roll.mockReturnValue(.5)
  expect(get().buy('mi',2,10500)).toBe(false)
  roll.mockReturnValue(.499)
  expect(get().buy('mi',2,10500)).toBe(true)
  expect(get().buy('mi',100,700000)).toBe(false)
  expect(loadOpening()).toMatchObject({cash:89500,stock:{mi:2},spent:10500})
  get().undoShopping()
  expect(get().cash).toBe(100000)
  expect(get().stock).toEqual({})
})

it('reserves each portion once even beyond the original five visitors', () => {
  let stock: Stock = { mi:10, egg:9, greens:9, bun:3, shrimp:2, squid:3, chives:3 }
  expect(plan(stock).menu).toHaveLength(11)
  for (const order of marketOrders(stock,1)) {
    expect(available(stock,order)).toBe(true)
    stock = adjust(stock,order.noodle,-1)
    for (const key of Object.keys(order.needs) as Topping[]) stock = adjust(stock,key,-order.needs[key]!)
  }
  expect(plan(stock).menu).toHaveLength(0)
})

it('carries leftovers and charges the market once, including after one guest', () => {
  get().buy('mi',1,7000)
  get().buy('egg',2,6000)
  get().openShop()
  expect(get().shopping).toBe(true)
  get().buy('greens',1,2000)
  get().openShop()
  expect(get().orders).toHaveLength(1)
  expect(get().buy('egg',1,3000)).toBe(false)
  serve(0)
  expect(get().results[0].cost).toBe(0)
  get().nextGuest()
  get().closeDay()
  expect(get()).toMatchObject({shopping:true,day:2,cash:90000,spent:0,stock:{egg:1,mi:0,greens:0}})
  expect(loadOpening()).toMatchObject({day:2,cash:90000,stock:{egg:1}})
})
