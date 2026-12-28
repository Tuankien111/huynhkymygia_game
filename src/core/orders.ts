import { guestById, guests, type Guest, type Outcome } from './customers'
import { dishes, ingredientNames, shelves, type Ingredient, type Noodle, type Topping } from './menu'
import { isTroublemaker, troubleChance } from './troubles'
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
  // The guest will make a scene during this visit.
  trouble?: boolean
}

type Random = () => number
type Bowl = { noodle: Noodle | null; added: readonly Topping[] }

const pick = <T>(items: readonly T[], random: Random) => items[Math.floor(random() * items.length)]
const isMain = (item: Topping) => [...shelves.meat.items, ...shelves.sea.items].some(main => main === item)

export function placeOrder(guest: Guest, dish: typeof dishes[number], random: Random, plain: boolean): Order {
  return { ...placeDish(guest, dish, random, plain), trouble: isTroublemaker(guest.id) && random() >= 1 - troubleChance }
}

function placeDish(guest: Guest, dish: typeof dishes[number], random: Random, plain: boolean): Order {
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

// Another dish on the same noodles, so a change of mind never wastes the pot.
export function changeOfMind(order: Order, random: Random = Math.random): Order {
  const dish = pick(dishes.filter(({ name, noodle }) => name !== order.dish && noodle === order.noodle), random)
  return { ...placeDish(guestById(order.guestId), dish, random, true), trouble: order.trouble }
}

// Five different guests and dishes. The shop's first visit is a calm one.
export function dayOrders(day: number, random: Random = Math.random): Order[] {
  const menu = [...dishes]
  let waiting: Guest[] = [...guests]
  return Array.from({ length: ordersPerDay }, (_, index) => {
    const first = day === 1 && index === 0
    const guest = pick(first ? waiting.filter(({ id }) => !isTroublemaker(id)) : waiting, random)
    waiting = waiting.filter(({ id }) => id !== guest.id)
    const [dish] = menu.splice(Math.floor(random() * menu.length), 1)
    return placeOrder(guest, dish, random, first)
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
