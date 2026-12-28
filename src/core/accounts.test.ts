import { describe, expect, it } from 'vitest'
import { statement } from './accounts'
import { startingCash } from './pricing'

describe('daily statement', () => {
  it('credits all-perfect orders and charges overhead once', () => {
    expect(statement(['perfect', 'perfect', 'perfect'], startingCash)).toMatchObject({
      opening: 100_000, sales: 120_000, tips: 15_000, ingredients: 53_000,
      overhead: 20_000, profit: 62_000, closing: 162_000,
    })
  })

  it('charges ingredients for all missed orders without sales or tips', () => {
    expect(statement(['missed', 'missed', 'missed'], startingCash)).toMatchObject({
      sales: 0, tips: 0, ingredients: 53_000, overhead: 20_000,
      profit: -73_000, closing: 27_000,
    })
  })

  it('reports only resolved guests in order and adds overhead with the last result', () => {
    expect(statement(['perfect', 'served'], startingCash)).toEqual({
      opening: 100_000,
      lines: [
        { recipe: 'egg', outcome: 'perfect', sale: 30_000, tip: 5_000, cost: 12_000, net: 23_000 },
        { recipe: 'pork', outcome: 'served', sale: 40_000, tip: 0, cost: 18_000, net: 22_000 },
      ],
      sales: 70_000, tips: 5_000, ingredients: 30_000, overhead: 0, profit: 45_000, closing: 145_000,
    })

    const report = statement(['perfect', 'served', 'missed'], startingCash)
    expect(report.lines[2]).toEqual({ recipe: 'special', outcome: 'missed', sale: 0, tip: 0, cost: 23_000, net: -23_000 })
    expect(report).toMatchObject({ overhead: 20_000, profit: 2_000, closing: 102_000 })
  })
})
