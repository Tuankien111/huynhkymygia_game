import type { Guest } from './customers'
import { dishes, ingredientNames, noodles, type Dish, type Ingredient, type Topping } from './menu'
import { placeOrder, type Order } from './orders'
import { bowlBase, toppingPrices } from './pricing'

export type Stock = Partial<Record<Ingredient, number>>
export const items = Object.keys(ingredientNames) as Ingredient[]
export const stockLimit = 999
export const price = (item: Ingredient) => item in noodles ? bowlBase.cost : toppingPrices[item as Topping].cost
export const odds = (total: number, bid: number) => bid >= total ? 1 : bid * 4 >= total * 3 ? .5 : 0
const costOf = (dish: Dish) => [dish.noodle, ...dish.needs].reduce((total, item) => total + price(item), 0)
export const cheapestBowl = Math.min(...dishes.map(costOf))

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
  const menu: Dish[] = []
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

const drawOne = <T>(from: T[], random: () => number) => from.splice(Math.floor(random() * from.length), 1)[0]

// Guests order what the pantry can still cook. Once it runs dry the rest order something that is sold out.
export function marketOrders(
  stock: Stock, day: number, guests: readonly Guest[], first = true, random: () => number = Math.random,
): Order[] {
  const { menu, left } = plan(stock)
  const cooked = guests.slice(0, menu.length).map(() => drawOne(menu, random))
  // What nobody ordered is free for special requests.
  for (const dish of menu) for (const item of [dish.noodle, ...dish.needs]) left[item] = (left[item] ?? 0) + 1

  return guests.map((guest, index) => {
    const dish = cooked[index]
    if (!dish) return placeOrder(guest, dishes[Math.floor(random() * dishes.length)], random, true, day)
    const order = placeOrder(guest, dish, random, first && day === 1 && !index, day)
    const extra = (Object.keys(order.needs) as Topping[]).find(i =>
      order.needs[i]! > (dish.needs.some(t => t === i) ? 1 : 0))
    if (extra && !left[extra]) {
      return { ...placeOrder(guest, dish, random, true, day), trouble: order.trouble, rush: order.rush }
    }
    if (extra) left[extra]!--
    return order
  })
}
