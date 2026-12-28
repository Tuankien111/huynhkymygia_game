import { guests, type Guest, type Outcome } from './customers'
import { dishes, ingredientNames, shelves, type Ingredient, type Noodle, type Topping } from './menu'
import { bowlBase, perfectTip, toppingPrices } from './pricing'

export const ordersPerDay = 5

export type Order = {
  guestId: Guest['id']
  dish: string
  // A special request in words, or an empty string.
  request: string
  noodle: Noodle
  needs: Partial<Record<Topping, number>>
  without: Topping[]
}

type Random = () => number
type Bowl = { noodle: Noodle | null; added: readonly Topping[] }

const pick = <T>(items: readonly T[], random: Random) => items[Math.floor(random() * items.length)]
const isMain = (item: Topping) => [...shelves.meat.items, ...shelves.sea.items].some(main => main === item)

function placeOrder(guest: Guest, dish: typeof dishes[number], random: Random, plain: boolean): Order {
  const needs: Order['needs'] = Object.fromEntries(dish.needs.map(item => [item, 1]))
  const order: Order = { guestId: guest.id, dish: dish.name, noodle: dish.noodle, needs, without: [], request: '' }
  if (plain || random() < .35) return order

  const items: readonly Topping[] = dish.needs
  const kind = pick(['double', 'add', 'without'] as const, random)
  if (kind === 'double') {
    const item = pick(items.filter(isMain), random)
    needs[item] = 2
    order.request = 'gấp đôi ' + ingredientNames[item].toLowerCase()
  } else if (kind === 'add') {
    const item = pick(shelves.spice.items.filter(spice => !items.includes(spice)), random)
    needs[item] = 1
    order.request = 'thêm ' + ingredientNames[item].toLowerCase()
  } else {
    const item = pick(items.filter(item => !isMain(item)), random)
    delete needs[item]
    order.without = [item]
    order.request = 'không ' + ingredientNames[item].toLowerCase()
  }
  return order
}

// Five visits with no dish repeated and no guest twice in a row.
export function dayOrders(day: number, random: Random = Math.random): Order[] {
  const menu = [...dishes]
  let previous: Guest['id'] | null = null
  return Array.from({ length: ordersPerDay }, (_, index) => {
    const guest = pick(guests.filter(({ id }) => id !== previous), random)
    previous = guest.id
    const [dish] = menu.splice(Math.floor(random() * menu.length), 1)
    return placeOrder(guest, dish, random, day === 1 && index === 0)
  })
}

export const countOf = (added: readonly Topping[], item: Topping) => added.filter(other => other === item).length

export type TicketLine = {
  item: Ingredient
  count: number
  state: 'open' | 'done' | 'avoid' | 'broken'
}

export function ticket(order: Order, bowl: Bowl): TicketLine[] {
  const needs = Object.entries(order.needs) as Array<[Topping, number]>
  return [
    { item: order.noodle, count: 1, state: bowl.noodle === order.noodle ? 'done' : 'open' },
    ...needs.map(([item, count]): TicketLine =>
      ({ item, count, state: countOf(bowl.added, item) >= count ? 'done' : 'open' })),
    ...order.without.map((item): TicketLine =>
      ({ item, count: 0, state: bowl.added.includes(item) ? 'broken' : 'avoid' })),
  ]
}

// Extra ingredients are a gift from the owner unless the guest refused them.
export function matches(order: Order, bowl: Bowl) {
  return ticket(order, bowl).every(({ state }) => state === 'done' || state === 'avoid')
}

export function orderPrice(order: Order) {
  const needs = Object.entries(order.needs) as Array<[Topping, number]>
  return needs.reduce((total, [item, count]) => total + toppingPrices[item].price * count, bowlBase.price)
}

export function payment(order: Order, outcome: Outcome) {
  const price = orderPrice(order)
  if (outcome === 'missed') return { sale: 0, tip: 0 }
  // A guest with the wrong bowl pays half, rounded to a thousand.
  if (outcome === 'wrong') return { sale: Math.round(price / 2000) * 1000, tip: 0 }
  return { sale: price, tip: outcome === 'perfect' ? perfectTip : 0 }
}
