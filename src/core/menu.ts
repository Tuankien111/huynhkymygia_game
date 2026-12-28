export const noodles = {
  mi: 'Sợi mì',
  hutieu: 'Hủ tiếu',
  bun: 'Bún',
}
export type Noodle = keyof typeof noodles

export const toppings = {
  egg: 'Trứng',
  pork: 'Xá xíu',
  mince: 'Thịt bằm',
  shrimp: 'Tôm',
  squid: 'Mực',
  wonton: 'Hoành thánh',
  greens: 'Cải thìa',
  chives: 'Hẹ',
  sprouts: 'Giá',
  shallots: 'Hành phi',
  chili: 'Ớt',
  lime: 'Chanh',
}
export type Topping = keyof typeof toppings
export type Ingredient = Noodle | Topping
export const ingredientNames: Record<Ingredient, string> = { ...noodles, ...toppings }

// The counter shows one shelf of three trays at a time.
export const shelves = {
  meat: { name: 'Thịt trứng', icon: 'pork', items: ['egg', 'pork', 'mince'] },
  sea: { name: 'Hải sản', icon: 'shrimp', items: ['shrimp', 'squid', 'wonton'] },
  veg: { name: 'Rau', icon: 'greens', items: ['greens', 'chives', 'sprouts'] },
  spice: { name: 'Gia vị', icon: 'chili', items: ['shallots', 'chili', 'lime'] },
} as const satisfies Record<string, { name: string; icon: Topping; items: readonly Topping[] }>
export type Shelf = keyof typeof shelves

export const bowlSlots = 6

export const dishes = [
  { name: 'Bún thịt bằm', noodle: 'bun', needs: ['mince', 'sprouts', 'shallots'] },
  { name: 'Bún hải sản', noodle: 'bun', needs: ['shrimp', 'squid', 'chives'] },
  { name: 'Mì trứng', noodle: 'mi', needs: ['egg', 'greens'] },
  { name: 'Mì xá xíu', noodle: 'mi', needs: ['pork', 'greens'] },
  { name: 'Mì đặc biệt', noodle: 'mi', needs: ['pork', 'egg', 'greens'] },
  { name: 'Mì hoành thánh', noodle: 'mi', needs: ['wonton', 'chives'] },
  { name: 'Mì hải sản', noodle: 'mi', needs: ['shrimp', 'squid', 'greens'] },
  { name: 'Hủ tiếu tôm mực', noodle: 'hutieu', needs: ['shrimp', 'squid', 'chives'] },
  { name: 'Hủ tiếu thịt bằm', noodle: 'hutieu', needs: ['mince', 'sprouts', 'shallots'] },
  { name: 'Hủ tiếu hoành thánh', noodle: 'hutieu', needs: ['wonton', 'shrimp', 'sprouts'] },
] as const satisfies ReadonlyArray<{ name: string; noodle: Noodle; needs: readonly Topping[] }>
