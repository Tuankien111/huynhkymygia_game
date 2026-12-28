import type { Ingredient, Noodle, Topping } from '../core/menu'
import { box, cocoa, drawFood, drawTray, noodleNest, oval, path, type Context } from './foodArt'

export const SHOP_WIDTH = 960
export const SHOP_HEIGHT = 1200
type BowlArt = 'empty' | 'dry' | 'soup'
function face(c: Context, x: number, y: number, wide = false) {
  c.save()
  c.translate(x, y)
  for (const sign of [-1, 1]) {
    oval(c, sign * 32, 4, 8, 4, '#fc8e85')
    oval(c, sign * 21, 0, 3.5, 5, '#522720')
    oval(c, sign * 21 - 1, -2, 1.2, 1.4, '#fff')
  }
  path(c, wide ? 'M-8 1Q0 5 8 1Q7 13 0 13Q-7 13-8 1Z' : 'M-9 2 Q-5 9 0 3 Q5 9 9 2', wide ? '#f27d78' : '', cocoa, 2.6)
  c.restore()
}

// All drawing coordinates use a 480 x 600 counter, rendered at double resolution.
export function drawShop(c: Context) {
  c.scale(2, 2)
  c.lineCap = c.lineJoin = 'round'
  oval(c, 116, 472, 96, 16, '#b0433152')
  box(c, 34, 430, 165, 51, 15, '#ce4844')
  box(c, 34, 424, 165, 42, 14, '#fc7563')
  box(c, 41, 449, 53, 15, 7, '#803337')
  for (let i = 0; i < 4; i++) oval(c, 51 + i * 11, 456, 3, 4, '#ffd36e')
  oval(c, 170, 458, 12, 12, '#fff0bd', cocoa)
  path(c, 'M170 459L175 452', '', cocoa, 4)
  oval(c, 116, 425, 83, 23, '#413342', cocoa)
  oval(c, 116, 425, 69, 19, '#ffad32', '#ea7646', 3)
  // Cream enamel stockpot, tomato handles and a striped ladle.
  for (const x of [16, 176]) box(c, x, 391, 40, 18, 8, '#fa6756')
  path(c, 'M40 376L47 426C51 457 178 457 185 426L192 376Z', '#ffd692')
  path(c, 'M44 388L50 418Q62 447 179 429L188 391Z', '#fff3cc', '')
  path(c, 'M56 395L59 415', '', '#fffef7', 7)
  oval(c, 116, 378, 78, 28, '#fa725d', cocoa)
  oval(c, 116, 378, 70, 22, '#fff5cc', cocoa, 2)
  oval(c, 116, 381, 67, 18, '#f29938')
  oval(c, 116, 383, 59, 14, '#ffbe46')
  for (let i = 0; i < 13; i++) {
    oval(c, 116 + Math.cos(i * 2.4) * 52, 382 + Math.sin(i * 2.4) * 12, (i % 3) + 2, 1.8, '#fff8a2')
  }
  path(c, 'M70 386L42 328', '', cocoa, 14)
  path(c, 'M70 386L42 328', '', '#fee1a5', 9)
  path(c, 'M55 353L42 328', '', '#f67660', 9)
  oval(c, 72, 386, 14, 6, '#ffcf63', '#b96a30', 1.8)
  face(c, 116, 422)
  // Cutting board and decorative linen.
  oval(c, 345, 465, 103, 19, '#a1453550')
  box(c, 244, 412, 202, 64, 17, '#cd774a')
  box(c, 244, 403, 202, 65, 17, '#ffdc99')
  path(c, 'M257 417h18M424 456h10M258 449h22', '', '#df9059', 3)
}

const trayCenters = { 2: [158, 322], 3: [91, 240, 389] }

export function drawTrays(c: Context, items: readonly Ingredient[]) {
  c.save()
  c.scale(2, 2)
  c.lineCap = c.lineJoin = 'round'
  const centers = trayCenters[items.length as 2 | 3] ?? []
  for (const [i, x] of centers.entries()) {
    c.save()
    c.translate(x, 541)
    drawTray(c, items[i])
    c.restore()
  }
  c.restore()
}

// Six portions sit on the noodles in the order they were added.
const portionSpots = [[-46, -12], [38, -14], [-6, -20], [14, 2], [-28, 6], [50, 4]]

export function drawNoodles(c: Context, bowl: BowlArt, noodle: Noodle, toppings: readonly Topping[]) {
  c.save()
  c.scale(2, 2)
  c.lineJoin = c.lineCap = 'round'
  c.translate(345, 400)
  oval(c, 0, 53, 68, 10, '#be7055')
  box(c, -34, 36, 68, 22, 10, '#5bbdb2')
  path(c, 'M-87 1Q-79 51 0 52Q79 51 87 1Z', '#52b5a9')
  path(c, 'M-79 10Q-63 44-4 46Q65 43 80 9', '#a9e9ce', '')
  oval(c, 0, 0, 88, 31, '#fff3c6', cocoa)
  oval(c, 0, 0, 80, 25, '#ffdda8', '#419d98', 3)
  if (bowl === 'soup') oval(c, 0, 3, 77, 22, '#df752c')
  if (bowl !== 'empty') {
    path(c, 'M25 0L72-69M38 3L94-55', '', cocoa, 7)
    path(c, 'M25 0L72-69M38 3L94-55', '', '#fc9071', 3)
    noodleNest(c, 0, 2, noodle)
    for (let i = 0; i < 10; i++) {
      oval(c, Math.cos(i * 2.3) * 44, 8 + Math.sin(i * 2.7) * 8, 3, 2, '#c4e667', '#4d862e', 1.2)
    }
    for (const [i, item] of toppings.entries()) {
      c.save()
      c.translate(portionSpots[i][0], portionSpots[i][1])
      c.scale(.94, .94)
      drawFood(c, item)
      c.restore()
    }
  }
  c.translate(0, 37)
  c.scale(.86, .8)
  face(c, 0, 0, true)
  c.restore()
}

export function drawBlanching(c: Context, noodle: Noodle) {
  c.save()
  c.scale(2, 2)
  noodleNest(c, 116, 376, noodle)
  c.restore()
}

export function drawPour(c: Context) {
  c.save()
  c.scale(2, 2)
  c.lineCap = 'round'
  path(c, 'M314 324Q350 334 340 404', '', '#b8502f', 13)
  path(c, 'M314 324Q350 334 340 404', '', '#ffb739', 9)
  path(c, 'M300 306L233 252', '', cocoa, 14)
  path(c, 'M300 306L233 252', '', '#ef785a', 8)
  oval(c, 290, 309, 33, 21, '#72c8b5', cocoa)
  oval(c, 290, 305, 29, 14, '#ffb739', cocoa)
  c.restore()
}
