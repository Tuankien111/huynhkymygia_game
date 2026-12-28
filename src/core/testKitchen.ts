import { blanch, pourDuration, useCooking } from './cooking'
import type { Topping } from './menu'
import type { Order } from './orders'

const get = useCooking.getState

export const testOrders: Order[] = [
  { guestId: 'mai', dish: 'Mì trứng', request: '', noodle: 'mi', needs: { egg: 1, greens: 1 }, without: [] },
  { guestId: 'tu', dish: 'Mì xá xíu', request: '', noodle: 'mi', needs: { pork: 1, greens: 1 }, without: [] },
  { guestId: 'minh', dish: 'Hủ tiếu tôm mực', request: 'không hẹ', noodle: 'hutieu', needs: { shrimp: 1, squid: 1 }, without: ['chives'] },
  { guestId: 'mai', dish: 'Hủ tiếu thịt bằm', request: 'gấp đôi thịt bằm', noodle: 'hutieu', needs: { mince: 2, sprouts: 1, shallots: 1 }, without: [] },
  { guestId: 'minh', dish: 'Mì hoành thánh', request: 'thêm ớt', noodle: 'mi', needs: { wonton: 1, chives: 1, chili: 1 }, without: [] },
]

export function resetKitchen() {
  useCooking.setState({ ...useCooking.getInitialState(), shopping: false, stock: undefined, day: 1, cash: 100_000, orders: testOrders, reviews: [], debts: [] }, true)
}

export function neededItems(order: Order) {
  return Object.entries(order.needs).flatMap(([item, count]) => Array<Topping>(count).fill(item as Topping))
}

// Cooks the current order up to the garnish step and returns the time.
export function cook(start: number, { noodle = get().orders[get().guestIndex].noodle, blanchTime = blanch.perfectFrom } = {}) {
  get().choose(noodle, start)
  const lifted = start + blanchTime
  get().act(lifted)
  get().act(lifted)
  get().tick(lifted + pourDuration)
  return lifted + pourDuration
}

export function serve(start: number, items = neededItems(get().orders[get().guestIndex])) {
  const now = cook(start)
  for (const item of items) get().add(item)
  get().act(now)
  if (get().step === 'packing') {
    get().pack('broth', now)
    get().pack('noodles', now)
    get().act(now)
  }
  return now
}

export function missOrder(start: number) {
  get().choose('mi', start)
  const { deadline } = get()
  get().tick(deadline!)
  return deadline!
}
