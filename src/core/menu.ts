export const noodles = {
  mi: 'Sợi mì',
  hutieu: 'Hủ tiếu',
  bun: 'Bún',
}
export type Noodle = keyof typeof noodles

export const toppings = {
  egg: 'Trứng luộc',
  pork: 'Xá xíu',
  loin: 'Thịt heo',
  mince: 'Thịt bằm',
  shrimp: 'Tôm',
  squid: 'Mực',
  kidney: 'Cật',
  fishball: 'Cá viên',
  wonton: 'Hoành thánh tôm',
  wontonPork: 'Hoành thánh thịt',
  greens: 'Cải thìa',
  chives: 'Hẹ',
  sprouts: 'Giá',
  scallion: 'Hành ngò',
  shallots: 'Hành phi',
  chili: 'Ớt chanh',
  pepper: 'Tiêu',
}
export type Topping = keyof typeof toppings
export type Ingredient = Noodle | Topping
export const ingredientNames: Record<Ingredient, string> = { ...noodles, ...toppings }

export const mains = [
  'egg', 'pork', 'loin', 'mince', 'shrimp', 'squid', 'kidney', 'fishball', 'wonton', 'wontonPork',
] as const satisfies readonly Topping[]
export const spices = ['shallots', 'chili', 'pepper', 'scallion'] as const satisfies readonly Topping[]
export const isMain = (item: Topping) => mains.some(main => main === item)

// These arrive as a block. The cook slices them on the board, one tap of the knife per slice.
export const meats = ['pork', 'loin'] as const satisfies readonly Topping[]
export type Meat = typeof meats[number]
export type Slices = Partial<Record<Meat, number>>
export const isMeat = (item: Ingredient): item is Meat => meats.some(meat => meat === item)
export const slicesPerPortion = 3
export const sliceLimit = 12

// The shop always has these. They cost nothing and never take up room in the bowl.
export const sauces = {
  fish: 'Nước mắm',
  soy: 'Nước tương',
  hoisin: 'Tương đen',
  chiliSauce: 'Tương ớt',
  satay: 'Sa tế',
}
export type Sauce = keyof typeof sauces

export const bowlSlots = 6

export const dishes = [
  { name: 'Bún thịt bằm', noodle: 'bun', needs: ['mince', 'sprouts', 'shallots'] },
  { name: 'Bún hải sản', noodle: 'bun', needs: ['shrimp', 'squid', 'chives'] },
  { name: 'Bún cá viên', noodle: 'bun', needs: ['fishball', 'sprouts', 'scallion'] },
  { name: 'Mì trứng', noodle: 'mi', needs: ['egg', 'greens'] },
  { name: 'Mì xá xíu', noodle: 'mi', needs: ['pork', 'greens'] },
  { name: 'Mì đặc biệt', noodle: 'mi', needs: ['pork', 'egg', 'greens'] },
  { name: 'Mì hoành thánh', noodle: 'mi', needs: ['wonton', 'chives'] },
  { name: 'Mì hoành thánh thịt', noodle: 'mi', needs: ['wontonPork', 'greens', 'scallion'] },
  { name: 'Mì cật', noodle: 'mi', needs: ['kidney', 'greens', 'shallots'] },
  { name: 'Mì hải sản', noodle: 'mi', needs: ['shrimp', 'squid', 'greens'] },
  { name: 'Hủ tiếu tôm mực', noodle: 'hutieu', needs: ['shrimp', 'squid', 'chives'] },
  { name: 'Hủ tiếu thịt bằm', noodle: 'hutieu', needs: ['mince', 'sprouts', 'shallots'] },
  { name: 'Hủ tiếu thịt heo', noodle: 'hutieu', needs: ['loin', 'sprouts', 'scallion'] },
  { name: 'Hủ tiếu Nam Vang', noodle: 'hutieu', needs: ['loin', 'kidney', 'chives'] },
  { name: 'Hủ tiếu hoành thánh', noodle: 'hutieu', needs: ['wonton', 'shrimp', 'sprouts'] },
] as const satisfies ReadonlyArray<{ name: string; noodle: Noodle; needs: readonly Topping[] }>
export type Dish = typeof dishes[number]
