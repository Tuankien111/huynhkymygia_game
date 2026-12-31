import { pourDuration, useCooking } from './cooking'
import { doneness } from './doneness'
import { dishes, isMeat, slicesPerPortion, type Topping } from './menu'
import type { Order } from './orders'

const get = useCooking.getState

export const testOrders: Order[] = [
  { guestId: 'mai', dish: 'Mì trứng', request: '', noodle: 'mi', needs: { egg: 1, greens: 1 }, without: [] },
  { guestId: 'tu', dish: 'Mì xá xíu', request: '', noodle: 'mi', needs: { pork: 1, greens: 1 }, without: [] },
  { guestId: 'minh', dish: 'Hủ tiếu tôm mực', request: 'không hẹ', noodle: 'hutieu', needs: { shrimp: 1, squid: 1 }, without: ['chives'] },
  { guestId: 'mai', dish: 'Hủ tiếu thịt bằm', request: 'gấp đôi thịt bằm', noodle: 'hutieu', needs: { mince: 2, sprouts: 1, shallots: 1 }, without: [] },
  { guestId: 'minh', dish: 'Mì hoành thánh', request: 'thêm ớt chanh', noodle: 'mi', needs: { wonton: 1, chives: 1, chili: 1 }, without: [] },
]
export const dishNamed = (name: string) => dishes.find(dish => dish.name === name)!

// A shop without a pantry charges each bowl for its ingredients. It never runs out of clean bowls.
export function resetKitchen() {
  useCooking.setState({
    ...useCooking.getInitialState(), shopping: false, stock: undefined, day: 1, cash: 100_000, clean: 99,
    orders: testOrders, reviews: [], debts: [],
  }, true)
}

export function neededItems(order: Order) {
  return Object.entries(order.needs).flatMap(([item, count]) => Array<Topping>(count).fill(item as Topping))
}

// Puts one portion in the bowl, on the board first if it has to be sliced.
export function addPortion(item: Topping, slices = slicesPerPortion) {
  if (!isMeat(item)) return get().add(item)
  get().place(item)
  for (let i = 0; i < slices; i++) get().cut()
}

// Cooks the current order up to the garnish step and returns the time.
export function cook(start: number, { noodle = get().orders[get().guestIndex].noodle, boilFor = doneness.perfectFrom } = {}) {
  get().choose(noodle, start)
  const lifted = start + boilFor
  get().act(lifted)
  get().act(lifted)
  get().tick(lifted + pourDuration)
  return lifted + pourDuration
}

export function handOver(now: number) {
  get().act(now)
  if (get().step === 'packing') {
    get().pack('broth', now)
    get().pack('noodles', now)
    get().act(now)
  }
}

export function serve(start: number, items = neededItems(get().orders[get().guestIndex])) {
  const now = cook(start)
  for (const item of items) addPortion(item)
  const { sauce } = get().orders[get().guestIndex]
  if (sauce) get().season(sauce)
  handOver(now)
  return now
}

export function missOrder(start: number) {
  get().choose('mi', start)
  const { deadline } = get()
  get().tick(deadline!)
  return deadline!
}
