import { describe, expect, it } from 'vitest'
import { statement } from './accounts'
import type { OrderResult } from './customers'

const line = (sale: number, tip: number, cost: number): OrderResult => ({
  guestId: 'mai', dish: 'Mì trứng', noodle: 'mi', added: [], outcome: 'served', sale, tip, cost, net: sale + tip - cost,
})

describe('daily statement', () => {
  it('adds resolved orders and charges overhead only with the last one', () => {
    const orders = [line(30_000, 5_000, 12_000), line(40_000, 0, 18_000), line(0, 0, 7_000), line(20_000, 0, 9_000)]
    expect(statement([], 100_000)).toMatchObject({ overhead: 0, profit: 0, closing: 100_000 })
    expect(statement(orders, 100_000)).toEqual({
      opening: 100_000, sales: 90_000, tips: 5_000, ingredients: 46_000,
      overhead: 0, profit: 49_000, closing: 149_000,
    })
    expect(statement([...orders, line(0, 0, 0)], 100_000)).toMatchObject({
      overhead: 30_000, profit: 19_000, closing: 119_000,
    })
  })
})
