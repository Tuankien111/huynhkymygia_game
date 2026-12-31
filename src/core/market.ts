import { dishes, ingredientNames, noodles, type Ingredient, type Topping } from './menu'
import { guests, type Guest } from './customers'
import { placeOrder, type Order } from './orders'
import { bowlBase, toppingPrices } from './pricing'
import { isTroublemaker } from './troubles'

export type Stock = Partial<Record<Ingredient, number>>
export const items = Object.keys(ingredientNames) as Ingredient[]
export const price = (item: Ingredient) => item in noodles ? bowlBase.cost : toppingPrices[item as Topping].cost
// The shop cannot send more to the market than it owns, or less than it has already spent there.
export const fitsBudget = (amount: number, owned: number, spent: number) =>
  Number.isSafeInteger(amount) && amount >= spent && amount <= Math.max(owned, 0)
export const odds = (total: number, bid: number) => bid >= total ? 1 : bid * 4 >= total * 3 ? .5 : 0
export function adjust(stock: Stock, item: Ingredient, delta: number): Stock {
  return { ...stock, [item]: (stock[item] ?? 0) + delta }
}
export function available(stock: Stock, order: Order, includeBase = true) {
  return (!includeBase || !!stock[order.noodle]) &&
    Object.entries(order.needs).every(([key, n]) => (stock[key as Topping] ?? 0) >= n)
}

// Reserve complete recipes first. Custom requests can only use surplus.
export function plan(stock: Stock) {
  const left = { ...stock }
  const menu: typeof dishes[number][] = []
  const recipes = [...dishes].sort((a,b) => a.needs.length - b.needs.length)
  for (;;) {
    let found = false
    let size = Infinity
    for (const dish of recipes) {
      if (dish.needs.length > size) break
      const parts = [dish.noodle, ...dish.needs]
      if (!parts.every(i => left[i])) continue
      for (const i of parts) left[i]!--
      menu.push(dish)
      size = dish.needs.length
      found = true
    }
    if (!found) return { menu, left }
  }
}

export function marketOrders(stock: Stock, day: number, offset = 0) {
  const { menu, left } = plan(stock)
  let pool: Guest[] = []
  return menu.map((dish, index) => {
    if (!pool.length) pool = [...guests]
    const first = day === 1 && !index && !offset
    const candidates = first ? pool.filter(g => !isTroublemaker(g.id)) : pool
    const guest = candidates[Math.floor(Math.random() * candidates.length)]
    pool = pool.filter(g => g !== guest)
    const order = placeOrder(guest, dish, Math.random, first)
    const extra = (Object.keys(order.needs) as Topping[]).find(i =>
      order.needs[i]! > (dish.needs.some(t => t === i) ? 1 : 0))
    if (extra && !left[extra]) return { ...placeOrder(guest, dish, Math.random, true), trouble: order.trouble }
    if (extra) left[extra]!--
    return order
  })
}
