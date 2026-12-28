import type { Recipe } from './cooking'
import type { Outcome } from './customers'

// Playtest balance, in whole Vietnamese đồng.
export const startingCash = 100_000
export const dailyOverhead = 20_000
export const perfectTip = 5_000
export const prices = {
  egg: { price: 30_000, cost: 12_000 },
  pork: { price: 40_000, cost: 18_000 },
  special: { price: 50_000, cost: 23_000 },
} as const satisfies Record<Recipe, { price: number; cost: number }>

const currency = new Intl.NumberFormat('vi-VN')
export const money = (amount: number) => currency.format(amount) + '₫'

export type OrderLine = {
  recipe: Recipe
  outcome: Outcome
  sale: number
  tip: number
  cost: number
  net: number
}

export type Statement = {
  opening: number
  lines: OrderLine[]
  sales: number
  tips: number
  ingredients: number
  overhead: number
  profit: number
  closing: number
}
