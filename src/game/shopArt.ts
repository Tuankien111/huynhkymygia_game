import type { Meat, Noodle, Sauce, Slices, Topping } from '../core/menu'
import type { UpgradeId } from '../core/shop'
import { box, cocoa, drawDrizzle, drawFood, drawSlice, noodleNest, oval, path, type Context } from './foodArt'

export const SHOP_WIDTH = 960
export const SHOP_HEIGHT = 1200
// Middle of the pot and the bowl on the 480 x 600 counter.
export const pot = { x: 124, y: 418 }
export const dish = { x: 352, y: 462 }

type BowlArt = 'empty' | 'dry' | 'soup'
export type BowlContents = { added: readonly Topping[]; slices?: Slices; sauces?: readonly Sauce[] }

const steel = '#6d7a86'

function across(c: Context, from: number, to: number, stops: ReadonlyArray<readonly [number, string]>) {
  const gradient = c.createLinearGradient(from, 0, to, 0)
  for (const [at, color] of stops) gradient.addColorStop(at, color)
  return gradient
}

// All drawing coordinates use a 480 x 600 counter, rendered at double resolution.
export function drawShop(c: Context, owned: readonly UpgradeId[] = []) {
  c.save()
  c.scale(2, 2)
  c.lineCap = c.lineJoin = 'round'
  if (owned.includes('sign')) drawSign(c)
  drawPot(c, owned.includes('pot'))
  c.restore()
}

// A big plain stainless stockpot.
function drawPot(c: Context, fancy: boolean) {
  const { x, y } = pot
  oval(c, x, y + 142, 108, 17, '#7d3f2444')
  for (const side of [-1, 1]) {
    path(c, `M${x + side * 98} ${y + 30}q${side * 24} 2 ${side * 22} 19t${side * -22} 17`, '', cocoa, 11)
    path(c, `M${x + side * 98} ${y + 30}q${side * 24} 2 ${side * 22} 19t${side * -22} 17`, '', fancy ? '#e9b949' : '#c3ccd4', 6)
  }
  const body = across(c, x - 100, x + 100, [
    [0, '#8b98a4'], [.14, '#dfe5ea'], [.3, '#ffffff'], [.46, '#c7d0d8'], [.72, '#a4b0bb'], [.88, '#e4e9ed'], [1, '#7f8c98'],
  ])
  path(c, `M${x - 100} ${y}V${y + 122}Q${x - 100} ${y + 146} ${x} ${y + 146}Q${x + 100} ${y + 146} ${x + 100} ${y + 122}V${y}Z`, body)
  path(c, `M${x - 98} ${y + 112}Q${x - 90} ${y + 131} ${x} ${y + 131}Q${x + 90} ${y + 131} ${x + 98} ${y + 112}`, '', fancy ? '#d98d4a' : '#8492a0', fancy ? 8 : 2.5)
  oval(c, x, y, 104, 33, across(c, x - 104, x + 104, [[0, '#97a4b0'], [.3, '#f7f9fb'], [.7, '#b9c4cd'], [1, '#8a97a4']]), cocoa)
  oval(c, x, y + 2, 93, 26, '#e8a13c', steel, 2.5)
  oval(c, x, y + 4, 82, 20, '#ffc65c')
  for (let i = 0; i < 13; i++) {
    oval(c, x + Math.cos(i * 2.4) * 68, y + 3 + Math.sin(i * 2.4) * 16, (i % 3) + 2, 1.8, '#fff3b0')
  }
}

function drawSign(c: Context) {
  path(c, 'M20 78Q130 118 240 84T460 78', '', '#6b4128', 2.4)
  for (let i = 0; i < 12; i++) {
    const t = i / 11
    const x = 30 + t * 420
    const y = 88 + Math.sin(t * Math.PI * 2) * 13
    oval(c, x, y + 7, 9, 11, '#ffd95a55')
    oval(c, x, y + 6, 4.6, 6.4, '#ffe88a', '#a8661c', 1.6)
  }
  box(c, 172, 4, 136, 38, 10, '#8f1f2b')
  box(c, 177, 9, 126, 28, 7, '#b52b3a', '#ffcf55')
  c.fillStyle = '#ffe08a'
  c.font = '900 17px "Nunito Variable", system-ui, sans-serif'
  c.textAlign = 'center'
  c.fillText('Huỳnh Ký', 240, 29)
}

// A plain white porcelain bowl. The hand-painted set adds blue waves and a gold rim.
function drawBowl(c: Context, fancy: boolean) {
  oval(c, 0, 76, 74, 12, '#7d3f2444')
  box(c, -38, 58, 76, 18, 7, '#e9edf0')
  path(c, 'M-108 0Q-102 64-34 68H34Q102 64 108 0Z', across(c, -108, 108, [
    [0, '#dfe4e8'], [.25, '#ffffff'], [.7, '#f7f7f4'], [1, '#d3dade'],
  ]))
  if (fancy) {
    for (let i = -3; i <= 3; i++) {
      path(c, `M${i * 25 - 12} ${44 - Math.abs(i) * 5}q12 -18 24 0m-19 1q7 -10 14 0`, '', '#2f62b0', 2.4)
    }
  } else path(c, 'M-101 17Q-88 40 0 41Q88 40 101 17', '', '#8fb3cf', 2.6)
  oval(c, 0, 0, 108, 36, '#ffffff', cocoa)
  oval(c, 0, 0, 101, 31, '#f1f3f2', fancy ? '#e0a526' : '#c3d0d8', fancy ? 4 : 2)
}

const portionSpots = [[-52, -10], [44, -12], [-6, -20], [18, 6], [-32, 10], [60, 8]]

function drawContents(c: Context, { added, slices = {}, sauces = [] }: BowlContents, fancy: boolean) {
  const cut = (Object.entries(slices) as Array<[Meat, number]>).flatMap(([meat, n]) => Array<Meat>(n).fill(meat))
  for (const [i, sauce] of sauces.entries()) {
    c.save()
    c.translate(-66 + i * 33, i % 2 ? 17 : 21)
    drawDrizzle(c, sauce)
    c.restore()
  }
  for (const [i, item] of added.entries()) {
    c.save()
    c.translate(portionSpots[i][0], portionSpots[i][1])
    c.scale(.96, .96)
    drawFood(c, item)
    c.restore()
  }
  // Slices lie fanned out along the front of the bowl.
  const gap = Math.min(17, 128 / Math.max(1, cut.length - 1))
  for (const [i, meat] of cut.entries()) {
    const x = (i - (cut.length - 1) / 2) * gap
    c.save()
    c.translate(x, 17 - x * x / 900)
    c.rotate(-.35)
    c.scale(1.15, 1.15)
    drawSlice(c, meat)
    c.restore()
  }
  if (fancy) {
    c.save()
    c.translate(72, -6)
    for (let i = 0; i < 5; i++) {
      c.rotate(Math.PI * 2 / 5)
      oval(c, 0, -8, 5.5, 7, '#ff8a2a', '#a8480f', 1.6)
    }
    oval(c, 0, 0, 4, 4, '#ffd65a', '#a8480f', 1.4)
    c.restore()
    for (const [x, y] of [[-78, -12], [30, -26], [84, 14]]) path(c, `M${x} ${y - 6}l2 4 4 2-4 2-2 4-2-4-4-2 4-2Z`, '#ffe06b', '#c98a16', 1)
  }
}

export function drawNoodles(
  c: Context, bowl: BowlArt, noodle: Noodle, contents: BowlContents, owned: readonly UpgradeId[] = [],
) {
  c.save()
  c.scale(2, 2)
  c.lineJoin = c.lineCap = 'round'
  c.translate(dish.x, dish.y)
  drawBowl(c, owned.includes('bowls'))
  if (bowl === 'soup') oval(c, 0, 3, 95, 27, '#e0893a')
  if (bowl !== 'empty') {
    path(c, 'M34 0L88-78M48 3L112-62', '', cocoa, 7)
    path(c, 'M34 0L88-78M48 3L112-62', '', '#e0a25c', 3.6)
    c.save()
    c.scale(1.3, 1.15)
    noodleNest(c, 0, 2, noodle)
    c.restore()
    drawContents(c, contents, owned.includes('toppings') && bowl === 'soup')
  }
  c.restore()
}

export function drawBlanching(c: Context, noodle: Noodle) {
  c.save()
  c.scale(2, 2)
  c.lineJoin = c.lineCap = 'round'
  // The wire strainer sits in the broth with its handle resting on the rim.
  path(c, `M${pot.x + 50} ${pot.y - 8}L${pot.x + 128} ${pot.y - 74}`, '', cocoa, 11)
  path(c, `M${pot.x + 50} ${pot.y - 8}L${pot.x + 128} ${pot.y - 74}`, '', '#c98a52', 6)
  oval(c, pot.x, pot.y, 72, 21, '#f0b04d', steel, 4)
  noodleNest(c, pot.x, pot.y, noodle)
  c.restore()
}

export function drawPour(c: Context) {
  c.save()
  c.scale(2, 2)
  c.lineCap = 'round'
  path(c, 'M318 372Q352 384 346 452', '', '#b8702f', 13)
  path(c, 'M318 372Q352 384 346 452', '', '#ffbe4d', 9)
  path(c, 'M300 352L236 292', '', cocoa, 13)
  path(c, 'M300 352L236 292', '', '#c3ccd4', 7)
  oval(c, 292, 358, 35, 22, '#a4b0bb', cocoa)
  oval(c, 292, 353, 31, 14, '#ffbe4d', steel, 2.5)
  c.restore()
}
