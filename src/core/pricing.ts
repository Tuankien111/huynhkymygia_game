import { dishes, slicesPerPortion, type Dish, type Noodle, type Slices, type Topping } from './menu'

// Playtest balance, in whole Vietnamese đồng.
export const startingCash = 300_000
export const rescueCash = 100_000
export const dailyOverhead = 30_000
export const perfectTip = 5_000
export const starTip = { perfect: 50_000, served: 20_000 }
// One portion of everything costs 76,000₫, so five of each bargained to 75% come to 285,000₫.
export const bowlBase = { price: 18_000, cost: 5_000 }
export const toppingPrices: Record<Topping, { price: number; cost: number }> = {
  egg: { price: 7_000, cost: 3_000 },
  pork: { price: 17_000, cost: 8_000 },
  loin: { price: 13_000, cost: 6_000 },
  mince: { price: 13_000, cost: 5_000 },
  shrimp: { price: 16_000, cost: 6_000 },
  squid: { price: 16_000, cost: 6_000 },
  kidney: { price: 15_000, cost: 6_000 },
  fishball: { price: 11_000, cost: 4_000 },
  wonton: { price: 15_000, cost: 5_000 },
  wontonPork: { price: 13_000, cost: 4_000 },
  greens: { price: 5_000, cost: 1_000 },
  chives: { price: 3_000, cost: 1_000 },
  sprouts: { price: 3_000, cost: 1_000 },
  scallion: { price: 2_000, cost: 1_000 },
  shallots: { price: 3_000, cost: 1_000 },
  chili: { price: 2_000, cost: 2_000 },
  pepper: { price: 2_000, cost: 1_000 },
}

// Slices split a portion's price, so amounts are rounded to whole thousands.
export const thousands = (amount: number) => Math.round(amount / 1000) * 1000

export function bowlCost(noodle: Noodle | null, added: readonly Topping[], slices: Slices = {}) {
  if (!noodle) return 0
  const cut = Object.entries(slices).reduce((total, [meat, n]) =>
    total + toppingPrices[meat as Topping].cost * n / slicesPerPortion, 0)
  return added.reduce((total, item) => total + toppingPrices[item].cost, bowlBase.cost) + thousands(cut)
}

// The menu keeps its listed prices while the shop is new.
export const fixedPriceDays = 3
export const priceStep = 1_000
export type Prices = Record<string, number>

const partsPrice = ({ needs }: Dish) =>
  (needs as readonly Topping[]).reduce((total, item) => total + toppingPrices[item].price, bowlBase.price)

// bonus is what better equipment adds to the listed price, such as .1.
export const listPrice = (dish: Dish, bonus = 0) => thousands(partsPrice(dish) * (1 + bonus))
export function priceRange(dish: Dish, bonus = 0) {
  const listed = listPrice(dish, bonus)
  return { min: thousands(listed / 2), max: listed * 2 }
}

export type PriceBook = { prices?: Prices; bonus?: number }
export const menuPrice = (dish: Dish, { prices = {}, bonus = 0 }: PriceBook = {}) =>
  prices[dish.name] ?? listPrice(dish, bonus)

// The board price, plus or minus whatever the guest asked to change.
export function orderPrice(
  order: { dish: string; needs: Partial<Record<Topping, number>> }, book: PriceBook = {},
) {
  const parts = (Object.entries(order.needs) as Array<[Topping, number]>)
    .reduce((total, [item, count]) => total + toppingPrices[item].price * count, bowlBase.price)
  const dish = dishes.find(({ name }) => name === order.dish)
  return dish ? menuPrice(dish, book) + parts - partsPrice(dish) : parts
}

// How far the board price sits above or below the listed one. 1 is the listed price.
export function priceRatio(dishName: string, book: PriceBook) {
  const dish = dishes.find(({ name }) => name === dishName)
  return dish ? menuPrice(dish, book) / listPrice(dish, book.bonus) : 1
}

const currency = new Intl.NumberFormat('vi-VN')
export const money = (amount: number) => currency.format(amount) + '₫'
