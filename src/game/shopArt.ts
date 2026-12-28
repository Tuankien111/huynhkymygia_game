import type { Topping } from '../core/cooking'

export const SHOP_WIDTH = 960
export const SHOP_HEIGHT = 1200
type Context = CanvasRenderingContext2D
type BowlArt = 'empty' | 'dry' | 'soup'
const cocoa = '#612f26'

function paint(c: Context, fill: string, stroke: string, width: number) {
  if (fill) { c.fillStyle = fill; c.fill() }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke() }
}

function path(c: Context, d: string, fill: string, stroke = cocoa, width = 3) {
  const p = new Path2D(d)
  if (fill) { c.fillStyle = fill; c.fill(p) }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(p) }
}

function oval(c: Context, x: number, y: number, rx: number, ry: number, fill: string, stroke = '', width = 3) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  paint(c, fill, stroke, width)
}

function box(c: Context, x: number, y: number, w: number, h: number, r: number, fill: string, stroke = cocoa) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  paint(c, fill, stroke, 3)
}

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

function topping(c: Context, kind: Topping, x: number, y: number, angle: number, scale = 1) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(scale, scale)
  if (kind === 'egg') {
    oval(c, 0, 3, 25, 19, '#e9ae6e', cocoa, 2.4)
    oval(c, 0, 0, 25, 18, '#fff9e3', cocoa, 2.4)
    oval(c, 2, 0, 14, 12, '#ffa71b', '#d96a28', 2)
    oval(c, 2, 3, 12, 8, '#ff8b13')
    oval(c, -3, -5, 5, 2.5, '#fff5a8')
    oval(c, 5, -6, 1.8, 1.8, '#fff9c5')
  } else if (kind === 'pork') {
    path(c, 'M-29 1Q-30-14-4-15Q25-18 29-4Q34 13 8 16Q-28 21-29 1Z', '#c04336', cocoa, 2.2)
    oval(c, 0, -1, 25, 12, '#ff9d79', '#f27154', 2)
    path(c, 'M-22 0Q-11 9 0 1T21-3M-18-6Q-9 0-4-6', '', '#ffe4b6', 3.3)
  } else {
    for (const a of [-.6, .6, 0]) {
      c.save()
      c.translate(0, 18)
      c.rotate(a)
      path(c, 'M-4 0Q-5-10-12-21C-28-46-3-56 7-44Q20-43 11-23L4 0Z', a ? '#6bb74a' : '#94d442', '#386036', 2.4)
      path(c, 'M0 -2L0-30 M0-17L-7-26M0-22L6-31', '', '#d7f077', 3.2)
      c.restore()
    }
    path(c, 'M-9 9Q0 14 9 9L5 23Q0 28-5 23Z', '#edffad', '#386036', 2)
  }
  c.restore()
}

function noodles(c: Context, x: number, y: number) {
  c.save()
  c.translate(x, y)
  for (let i = 0; i < 6; i++) {
    c.save()
    c.translate(0, i * 4 - 12)
    c.scale(1 - Math.abs(3 - i) * .07, 1)
    const strand = 'M-60 0q8 -7 16 0t16 0t16 0t16 0t16 0t16 0t16 0t12 0'
    path(c, strand, '', '#c96a21', 6)
    path(c, strand, '', '#ffe080', 3.6)
    c.restore()
  }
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
  // Three recessed serving trays.
  for (const [i, kind] of (['egg', 'pork', 'greens'] as const).entries()) {
    c.save()
    c.translate(91 + i * 149, 541)
    box(c, -68, -43, 136, 93, 15, '#c88860')
    box(c, -68, -48, 136, 92, 15, '#fff9e2')
    box(c, -60, -40, 120, 76, 11, '#dfad80', '#a26142')
    box(c, -58, -31, 116, 65, 9, '#f5d4a8', '')
    if (kind === 'egg') {
      for (const x of [-33, 0, 33]) topping(c, kind, x, -17, -.26, .9)
      for (const x of [-23, 20]) topping(c, kind, x, 11, .24)
    } else if (kind === 'pork') {
      for (const x of [-27, 22]) {
        for (let j = 0; j < 4; j++) topping(c, kind, x + j * 2, -23 + j * 13, -.22, .94)
      }
    } else {
      for (const x of [-30, 0, 31]) topping(c, kind, x, -7, .35, .88)
      for (const x of [-18, 23]) topping(c, kind, x, 13, -.45, .78)
    }
    c.restore()
  }
}

export function drawNoodles(c: Context, bowl: BowlArt, toppings: readonly Topping[]) {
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
    noodles(c, 0, 2)
    if (toppings.includes('greens')) topping(c, 'greens', -43, -7, -.5, .97)
    if (toppings.includes('pork')) {
      for (const x of [-12, 6, 21]) topping(c, 'pork', x, -14 + x * .28, -.35, .95)
    }
    if (toppings.includes('egg')) topping(c, 'egg', 43, -6, -.35, 1.07)
    for (let i = 0; i < 10; i++) {
      oval(c, Math.cos(i * 2.3) * 44, 8 + Math.sin(i * 2.7) * 8, 3, 2, '#c4e667', '#4d862e', 1.2)
    }
  }
  c.translate(0, 37)
  c.scale(.86, .8)
  face(c, 0, 0, true)
  c.restore()
}

export function drawBlanching(c: Context) {
  c.save()
  c.scale(2, 2)
  noodles(c, 116, 376)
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
