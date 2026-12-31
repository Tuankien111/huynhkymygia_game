import { guestById, type Guest, type Outcome } from './customers'
import { lineup, rushChance, troubleChance } from './levels'
import {
  dishes, ingredientNames, isMain, isMeat, sauces, slicesPerPortion, spices,
  type Dish, type Ingredient, type Noodle, type Sauce, type Slices, type Topping,
} from './menu'
import { orderPrice, perfectTip, starTip, type PriceBook } from './pricing'
import { isTroublemaker } from './troubles'

export type Order = {
  guestId: Guest['id']
  dish: string
  // A special request in words, or an empty string.
  request: string
  noodle: Noodle
  needs: Partial<Record<Topping, number>>
  without: Topping[]
  sauce?: Sauce
  // The guest will make a scene during this visit.
  trouble?: boolean
  // The guest is in a hurry and waits for less time.
  rush?: boolean
}

type Random = () => number
type Bowl = {
  noodle: Noodle | null
  added: readonly Topping[]
  slices?: Slices
  sauces?: readonly Sauce[]
}

const pick = <T>(items: readonly T[], random: Random) => items[Math.floor(random() * items.length)]

export function placeOrder(guest: Guest, dish: Dish, random: Random, plain: boolean, day: number): Order {
  return {
    ...placeDish(guest, dish, random, plain),
    trouble: isTroublemaker(guest.id) && random() >= 1 - troubleChance(day),
    ...(rushChance(day) && guest.id !== 'star' ? { rush: random() >= 1 - rushChance(day) } : {}),
  }
}

function placeDish(guest: Guest, dish: Dish, random: Random, plain: boolean): Order {
  const needs: Order['needs'] = Object.fromEntries(dish.needs.map(item => [item, 1]))
  const order: Order = { guestId: guest.id, dish: dish.name, noodle: dish.noodle, needs, without: [], request: '' }
  if (plain || random() < .35) return order

  const items: readonly Topping[] = dish.needs
  const kind = pick(['double', 'add', 'without', 'sauce'] as const, random)
  if (kind === 'double') {
    const item = pick(items.filter(isMain), random)
    needs[item] = 2
    order.request = 'gấp đôi ' + ingredientNames[item].toLowerCase()
  } else if (kind === 'add') {
    const item = pick(spices.filter(spice => !items.includes(spice)), random)
    needs[item] = 1
    order.request = 'thêm ' + ingredientNames[item].toLowerCase()
  } else if (kind === 'without') {
    const item = pick(items.filter(item => !isMain(item)), random)
    delete needs[item]
    order.without = [item]
    order.request = 'không ' + ingredientNames[item].toLowerCase()
  } else {
    order.sauce = pick(Object.keys(sauces) as Sauce[], random)
    order.request = 'thêm ' + sauces[order.sauce].toLowerCase()
  }
  return order
}

// Another dish on the same noodles, so a change of mind never wastes the pot.
export function changeOfMind(order: Order, random: Random = Math.random): Order {
  const dish = pick(dishes.filter(({ name, noodle }) => name !== order.dish && noodle === order.noodle), random)
  return { ...placeDish(guestById(order.guestId), dish, random, true), trouble: order.trouble, rush: order.rush }
}

// A day's guests ordering freely, before the shop has any stock to cook from.
export function dayOrders(day: number, random: Random = Math.random): Order[] {
  return lineup(day, random).map((guest, index) =>
    placeOrder(guest, pick(dishes, random), random, day === 1 && !index, day))
}

export const countOf = (added: readonly Topping[], item: Topping) => added.filter(other => other === item).length

export type TicketLine = {
  item: Ingredient | Sauce
  // Portions, or slices for meat cut on the board.
  count: number
  state: 'open' | 'done' | 'avoid' | 'broken'
}

export function ticket(order: Order, bowl: Bowl): TicketLine[] {
  const needs = Object.entries(order.needs) as Array<[Topping, number]>
  return [
    { item: order.noodle, count: 1, state: bowl.noodle === order.noodle ? 'done' : 'open' },
    ...needs.map(([item, portions]): TicketLine => {
      const count = isMeat(item) ? portions * slicesPerPortion : portions
      const present = isMeat(item) ? bowl.slices?.[item] ?? 0 : countOf(bowl.added, item)
      return { item, count, state: present >= count ? 'done' : 'open' }
    }),
    ...(order.sauce ? [{
      item: order.sauce, count: 1, state: bowl.sauces?.includes(order.sauce) ? 'done' : 'open',
    } as const] : []),
    ...order.without.map((item): TicketLine =>
      ({ item, count: 0, state: bowl.added.includes(item) ? 'broken' : 'avoid' })),
  ]
}

// Extra ingredients are a gift from the owner unless the guest refused them.
export function matches(order: Order, bowl: Bowl) {
  return ticket(order, bowl).every(({ state }) => state === 'done' || state === 'avoid')
}

export function payment(order: Order, outcome: Outcome, book: PriceBook = {}) {
  // A guest with the wrong bowl pays nothing. The owner may still cook another.
  if (outcome === 'missed' || outcome === 'wrong') return { sale: 0, tip: 0 }
  const tips = order.guestId === 'star' ? starTip : { perfect: perfectTip, served: 0 }
  return {
    sale: orderPrice(order, book),
    tip: outcome === 'perfect' ? tips.perfect : outcome === 'served' ? tips.served : 0,
  }
}
