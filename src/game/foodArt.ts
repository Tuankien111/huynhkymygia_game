import type { Ingredient, Meat, Noodle, Sauce } from '../core/menu'

export type Context = CanvasRenderingContext2D
type Paint = string | CanvasGradient
export const cocoa = '#612f26'

function paint(c: Context, fill: Paint, stroke: string, width: number) {
  if (fill) { c.fillStyle = fill; c.fill() }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke() }
}

export function path(c: Context, d: string, fill: Paint, stroke = cocoa, width = 3) {
  const p = new Path2D(d)
  if (fill) { c.fillStyle = fill; c.fill(p) }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(p) }
}

export function oval(c: Context, x: number, y: number, rx: number, ry: number, fill: Paint, stroke = '', width = 3) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  paint(c, fill, stroke, width)
}

export function box(c: Context, x: number, y: number, w: number, h: number, r: number, fill: Paint, stroke = cocoa) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  paint(c, fill, stroke, 3)
}


function outlined(c: Context, d: string, outline: string, outer: number, fill: string, inner: number) {
  path(c, d, '', outline, outer)
  path(c, d, '', fill, inner)
}

// Egg noodles are golden and wavy, bún is fine and snow white, hủ tiếu is a broad tan ribbon.
const strands: Record<Noodle, { outline: string; fill: string; outer: number; inner: number; rows: number; wave: number }> = {
  mi: { outline: '#c96a21', fill: '#ffe080', outer: 6, inner: 3.6, rows: 6, wave: 7 },
  bun: { outline: '#8fa9bd', fill: '#ffffff', outer: 3, inner: 1.7, rows: 11, wave: 5 },
  hutieu: { outline: '#7a4f2c', fill: '#dcb981', outer: 9, inner: 6.4, rows: 4, wave: 3 },
}

// The flat nest in the pot or bowl.
export function noodleNest(c: Context, x: number, y: number, noodle: Noodle) {
  const { outline, fill, outer, inner, rows, wave } = strands[noodle]
  c.save()
  c.translate(x, y)
  for (let i = 0; i < rows; i++) {
    const p = i / (rows - 1)
    c.save()
    c.translate(0, p * 22 - 13)
    c.scale(1 - Math.abs(.5 - p) * .42, 1)
    outlined(c, `M-60 0q8 ${-wave} 16 0t16 0t16 0t16 0t16 0t16 0t16 0t12 0`, outline, outer, fill, inner)
    c.restore()
  }
  c.restore()
}

function noodleBundle(c: Context, noodle: Noodle) {
  const { outline, fill, outer, inner, rows, wave } = strands[noodle]
  for (let i = 0; i < rows; i++) {
    const p = i / (rows - 1)
    const w = 18 + 10 * Math.sin(Math.PI * (.2 + p * .65))
    outlined(c, `M${-w} ${16 - p * 34}q${w / 4} ${-wave - 1} ${w / 2} 0t${w / 2} 0t${w / 2} 0t${w / 2} 0`, outline, outer, fill, inner)
  }
}

// Each portion fits a 64 x 64 square around the origin.
const portions: Record<Ingredient, (c: Context) => void> = {
  mi: c => noodleBundle(c, 'mi'),
  bun: c => noodleBundle(c, 'bun'),
  hutieu: c => noodleBundle(c, 'hutieu'),
  egg(c) {
    c.rotate(-.2)
    oval(c, 0, 3, 25, 19, '#e9ae6e', cocoa, 2.4)
    oval(c, 0, 0, 25, 18, '#fff9e3', cocoa, 2.4)
    oval(c, 2, 0, 14, 12, '#ffa71b', '#d96a28', 2)
    oval(c, 2, 3, 12, 8, '#ff8b13')
    oval(c, -3, -5, 5, 2.5, '#fff5a8')
    oval(c, 5, -6, 1.8, 1.8, '#fff9c5')
  },
  pork(c) {
    c.rotate(-.2)
    path(c, 'M-29 1Q-30-14-4-15Q25-18 29-4Q34 13 8 16Q-28 21-29 1Z', '#c04336', cocoa, 2.2)
    oval(c, 0, -1, 25, 12, '#ff9d79', '#f27154', 2)
    path(c, 'M-22 0Q-11 9 0 1T21-3M-18-6Q-9 0-4-6', '', '#ffe4b6', 3.3)
  },
  mince(c) {
    const crumbs: Array<[number, number, number, string]> = [
      [-17, 6, 9, '#a9573b'], [16, 7, 9, '#a9573b'], [-6, -8, 9, '#c97a55'], [9, -6, 9, '#b8674a'],
      [0, 8, 10, '#d58c66'], [-20, -3, 6, '#d58c66'], [20, -3, 6, '#c97a55'],
    ]
    for (const [x, y, r, fill] of crumbs) {
      oval(c, x, y, r, r * .82, fill, cocoa, 2.2)
      oval(c, x - 2, y - 2.5, r * .4, r * .24, '#f2b690')
    }
  },
  shrimp(c) {
    path(c, 'M8 14L-3 9L-7 16L-3 20L-7 27L5 24Z', '#f4593f', cocoa, 2.2)
    outlined(c, 'M-13 13Q-24-7-5-15Q17-20 20-1Q20 12 7 14', cocoa, 17, '#ff9f72', 12.4)
    path(c, 'M-19-1L-12-3M-13-10L-8-5M-2-15L-1-8M10-15L7-8M19-7L13-4M19 5L13 3', '', '#e4573a', 2.6)
    path(c, 'M-14 4Q-14-6-4-10Q9-13 14-3', '', '#ffd9bd', 2.4)
  },
  squid(c) {
    for (const [x, y, s] of [[-9, -5, 1], [12, 8, .82]]) {
      oval(c, x, y, 18 * s, 14 * s, '#fff6f2', cocoa, 2.4)
      oval(c, x, y, 14 * s, 10.5 * s, '', '#f0a7b4', 2)
      oval(c, x, y + .5, 8 * s, 5.6 * s, '#dba07d', cocoa, 2)
      oval(c, x - 8 * s, y - 7 * s, 3.4 * s, 1.8 * s, '#fff')
    }
  },
  wonton(c) {
    path(c, 'M-28 3Q-22-13-9-10Q-13-23 0-25Q13-23 9-10Q22-13 28 3Q22 20 0 20Q-22 20-28 3Z', '#fff3d6', cocoa, 2.4)
    oval(c, 0, 6, 14, 9, '#ffb48f')
    oval(c, -4, 3, 4, 2.4, '#ffd6bd')
    path(c, 'M-9-10Q0-3 9-10M-4-19Q0-13 4-19M-22 3Q-17 7-16 12M22 3Q17 7 16 12', '', '#d8a26c', 2.4)
  },
  greens(c) {
    c.translate(0, 8)
    c.scale(.86, .86)
    for (const a of [-.6, .6, 0]) {
      c.save()
      c.translate(0, 18)
      c.rotate(a)
      path(c, 'M-4 0Q-5-10-12-21C-28-46-3-56 7-44Q20-43 11-23L4 0Z', a ? '#6bb74a' : '#94d442', '#386036', 2.4)
      path(c, 'M0 -2L0-30 M0-17L-7-26M0-22L6-31', '', '#d7f077', 3.2)
      c.restore()
    }
    path(c, 'M-9 9Q0 14 9 9L5 23Q0 28-5 23Z', '#edffad', '#386036', 2)
  },
  chives(c) {
    for (const [x, lean, fill] of [[-12, -6, '#5cae45'], [-5, -3, '#7ccf4f'], [3, 1, '#7ccf4f'], [10, 5, '#5cae45']] as const) {
      outlined(c, `M${x} 22Q${x + lean} 0 ${x + lean * 2} -24`, '#2f6232', 6.6, fill, 3.8)
    }
    path(c, 'M-16 5Q-1 11 14 5L14 12Q-1 18-16 12Z', '#ffdf8a', cocoa, 2)
  },
  sprouts(c) {
    for (const [stem, x, y] of [
      ['M-20 16Q-14-8-3-13', -3, -13], ['M-8 20Q0 2-9-15', -9, -15],
      ['M4 20Q0 0 13-12', 13, -12], ['M18 17Q8 6 21-5', 21, -5],
    ] as const) {
      outlined(c, stem, '#9c7a4c', 6.4, '#fffbea', 4)
      oval(c, x, y, 5, 4, '#ffd84d', cocoa, 1.8)
    }
  },
  shallots(c) {
    for (const [x, y, turn] of [[-15, 6, .2], [14, 7, 1.1], [-3, -9, 2], [2, 10, 2.6], [17, -7, .6], [-18, -8, 1.5]]) {
      c.save()
      c.translate(x, y)
      c.rotate(turn)
      outlined(c, 'M-8 3Q-7-7 2-6Q10-4 7 5', '#8f4a18', 7.4, '#f6b244', 4.4)
      path(c, 'M-5-2Q-2-5 2-4', '', '#ffe3a0', 1.8)
      c.restore()
    }
  },
  chili(c) {
    path(c, 'M-4 4Q-2 25 14 25Q29 24 30 4Z', '#6bb63f', cocoa, 2.2)
    path(c, 'M0 5Q3 20 14 20Q25 20 26 5Z', '#e9f7a6', '')
    path(c, 'M14 5V19M14 5L5 15M14 5L23 15', '', '#a9d45c', 2.2)
    path(c, 'M-4 4L30 4', '', cocoa, 2.4)
    path(c, 'M-24-15Q-10-21 3-9Q17 4 20 16Q3 16-11 6Q-24-3-24-15Z', '#f1433d', cocoa, 2.4)
    path(c, 'M-17-11Q-6-12 5 0', '', '#ffaaa0', 3)
    path(c, 'M-21-19Q-26-16-26-11L-17-10Q-14-15-16-19Z', '#62ab43', cocoa, 2.2)
    outlined(c, 'M-23-17Q-29-21-28-27', cocoa, 5, '#8ccb55', 2.4)
  },
  loin(c) {
    for (const [x, y, turn] of [[-9, -7, -.25], [8, 7, -.1]]) {
      c.save()
      c.translate(x, y)
      c.rotate(turn)
      path(c, 'M-20 3Q-23-10-7-12Q14-15 20-5Q23 9 6 12Q-16 14-20 3Z', '#f8e4d2', cocoa, 2.2)
      path(c, 'M-15 2Q-17-6-5-8Q11-10 15-3Q16 6 4 8Q-12 9-15 2Z', '#e9b39d', '')
      path(c, 'M-9-3Q-1-6 7-4M-9 3Q0 1 9 2', '', '#d3917c', 1.8)
      c.restore()
    }
  },
  kidney(c) {
    for (const [x, y, turn] of [[-10, -6, -.4], [10, 7, .2]]) {
      c.save()
      c.translate(x, y)
      c.rotate(turn)
      path(c, 'M-19 2Q-18-12-4-12Q0-6 5-12Q19-11 19 2Q17 13 0 12Q-18 13-19 2Z', '#9c4a45', cocoa, 2.2)
      path(c, 'M-13-6L10 9M-6-9L15 5M-16 1L2 11M-10 9L11-8M-15 3L-3-9M0 11L16-4', '', '#e2a79a', 1.7)
      c.restore()
    }
  },
  fishball(c) {
    for (const [x, y] of [[-12, 7], [13, 8], [1, -9]]) {
      oval(c, x, y, 14, 13, '#fff3d8', cocoa, 2.4)
      path(c, `M${x - 10} ${y + 4}Q${x} ${y + 13} ${x + 10} ${y + 3}`, '', '#eab766', 3)
      oval(c, x - 4, y - 5, 4, 2.6, '#fff')
    }
  },
  wontonPork(c) {
    path(c, 'M-28 14Q-20-3-4-22Q0-26 4-22Q20-3 28 14Q14 22 0 19Q-14 22-28 14Z', '#ffe9b8', cocoa, 2.4)
    path(c, 'M-14 11Q-10-3 0-7Q10-3 14 11Q0 17-14 11Z', '#b8674a', '#8d4632', 1.6)
    oval(c, -4, 4, 3, 2, '#e2a184')
    path(c, 'M-4-22Q0-13 4-22M-20 11Q-17 14-15 18M20 11Q17 14 15 18', '', '#cf9544', 2.2)
  },
  scallion(c) {
    path(c, 'M-2 24Q0 6-4-4M-3 10Q6 6 10-2M-3 14Q-12 12-15 6', '', '#3f7d35', 3)
    for (const [x, y] of [[-5, -13], [12, -8], [-18, 1]]) {
      path(c, `M${x} ${y + 9}Q${x - 13} ${y + 7} ${x - 9} ${y - 2}Q${x - 8} ${y - 10} ${x} ${y - 8}Q${x + 8} ${y - 11} ${x + 9} ${y - 2}Q${x + 13} ${y + 7} ${x} ${y + 9}Z`, '#7ecb52', '#2f6232', 2)
    }
    for (const [x, y] of [[14, 13], [-17, 19], [22, 21], [8, 22]]) {
      oval(c, x, y, 5.6, 4.6, '#a8e07a', '#2f6232', 2)
      oval(c, x, y, 2, 1.6, '#f4ffd8')
    }
  },
  pepper(c) {
    path(c, 'M-25-2Q-22 22 0 22Q22 22 25-2Z', '#f4efe6', cocoa, 2.4)
    oval(c, 0, -3, 25, 11, '#4a3b36', cocoa, 2.4)
    for (let i = 0; i < 22; i++) {
      oval(c, Math.cos(i * 2.4) * (4 + i * .75), -3 + Math.sin(i * 2.4) * (1.4 + i * .3), 2.2, 1.8, i % 3 ? '#8b786c' : '#1f1715')
    }
  },
}

export function drawFood(c: Context, item: Ingredient) {
  c.save()
  c.lineCap = c.lineJoin = 'round'
  portions[item](c)
  c.restore()
}

// One slice as it lies in the bowl.
export function drawSlice(c: Context, meat: Meat) {
  const [rim, flesh, grain] = meat === 'pork' ? ['#b8362c', '#ff9d79', '#ffe0b5'] : ['#f8e4d2', '#e9b39d', '#d3917c']
  path(c, 'M-15 2Q-17-9-4-10Q13-11 15-1Q15 9 2 10Q-14 11-15 2Z', rim, cocoa, 1.8)
  path(c, 'M-11 1Q-12-6-3-7Q9-7 11 0Q10 6 1 7Q-10 7-11 1Z', flesh, '')
  path(c, 'M-7-1Q0-4 7-1M-6 3Q1 1 6 3', '', grain, 1.7)
}

// The uncut piece on the board. It shrinks as slices come off.
export function drawBlock(c: Context, meat: Meat, left: number) {
  const [skin, light, face] = meat === 'pork' ? ['#a92f27', '#e8694f', '#ff9d79'] : ['#e3b59f', '#f8e4d2', '#efc3b0']
  const w = 18 + left * 12
  path(c, `M${-w} -14Q${-w - 10} 0 ${-w} 15L${w} 15Q${w + 12} 0 ${w} -14Z`, skin, cocoa, 2.4)
  path(c, `M${-w + 3} -8H${w - 6}`, '', light, 4)
  oval(c, w, 0, 9, 15, face, cocoa, 2.2)
  oval(c, w, 0, 4.5, 9, '', light, 2)
}

const sauceColors: Record<Sauce, readonly [string, string]> = {
  fish: ['#c9812b', '#f2bd62'],
  soy: ['#4a2015', '#8a4a31'],
  hoisin: ['#241417', '#5b3a3d'],
  chiliSauce: ['#d42a1e', '#ff8a6b'],
  satay: ['#b3400f', '#ff9d2e'],
}

export function drawSauce(c: Context, sauce: Sauce) {
  const [deep, shine] = sauceColors[sauce]
  path(c, 'M-27-3Q-23 21 0 21Q23 21 27-3Z', '#fffdf7', cocoa, 2.4)
  oval(c, 0, -3, 27, 13, '#fffdf7', cocoa, 2.4)
  oval(c, 0, -2, 22, 9.5, deep)
  oval(c, -8, -5, 6, 2, shine)
  if (sauce === 'satay' || sauce === 'fish') {
    for (let i = 0; i < 9; i++) oval(c, Math.cos(i * 2.4) * 14, -2 + Math.sin(i * 2.4) * 5, 1.9, 1.4, i % 2 ? '#ffd23f' : '#e8281c')
  }
}

export function drawDrizzle(c: Context, sauce: Sauce) {
  const [deep, shine] = sauceColors[sauce]
  path(c, 'M-13 1Q-12-6-3-5Q3-9 9-4Q16-1 11 4Q4 9-4 6Q-12 7-13 1Z', deep, '')
  oval(c, -4, -2, 3, 1.2, shine)
}
