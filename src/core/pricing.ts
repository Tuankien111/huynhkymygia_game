import type { Noodle, Topping } from './menu'

// Playtest balance, in whole Vietnamese đồng.
export const startingCash = 500_000
export const rescueCash = 100_000
export const dailyOverhead = 30_000
export const perfectTip = 5_000
export const bowlBase = { price: 18_000, cost: 7_000 }
export const toppingPrices: Record<Topping, { price: number; cost: number }> = {
  egg: { price: 7_000, cost: 3_000 },
  pork: { price: 17_000, cost: 9_000 },
  mince: { price: 13_000, cost: 6_000 },
  shrimp: { price: 16_000, cost: 8_000 },
  squid: { price: 16_000, cost: 8_000 },
  wonton: { price: 15_000, cost: 7_000 },
  greens: { price: 5_000, cost: 2_000 },
  chives: { price: 3_000, cost: 1_000 },
  sprouts: { price: 3_000, cost: 1_000 },
  shallots: { price: 3_000, cost: 1_000 },
  chili: { price: 2_000, cost: 1_000 },
  lime: { price: 2_000, cost: 1_000 },
}

export function bowlCost(noodle: Noodle | null, added: readonly Topping[]) {
  if (!noodle) return 0
  return added.reduce((total, item) => total + toppingPrices[item].cost, bowlBase.cost)
}

const currency = new Intl.NumberFormat('vi-VN')
export const money = (amount: number) => currency.format(amount) + '₫'
