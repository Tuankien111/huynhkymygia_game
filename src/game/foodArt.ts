import type { Ingredient, Noodle } from '../core/menu'

export type Context = CanvasRenderingContext2D
export const cocoa = '#612f26'

function paint(c: Context, fill: string, stroke: string, width: number) {
  if (fill) { c.fillStyle = fill; c.fill() }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke() }
}

export function path(c: Context, d: string, fill: string, stroke = cocoa, width = 3) {
  const p = new Path2D(d)
  if (fill) { c.fillStyle = fill; c.fill(p) }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(p) }
}

export function oval(c: Context, x: number, y: number, rx: number, ry: number, fill: string, stroke = '', width = 3) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  paint(c, fill, stroke, width)
}

export function box(c: Context, x: number, y: number, w: number, h: number, r: number, fill: string, stroke = cocoa) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  paint(c, fill, stroke, 3)
}


function outlined(c: Context, d: string, outline: string, outer: number, fill: string, inner: number) {
  path(c, d, '', outline, outer)
  path(c, d, '', fill, inner)
}

const noodleColors: Record<Noodle, readonly [string, string]> = {
  mi: ['#c96a21', '#ffe080'],
  bun: ['#ad907b', '#fff9db'],
  hutieu: ['#a98b6c', '#fffdf2'],
}

// The flat nest in the pot or bowl.
export function noodleNest(c: Context, x: number, y: number, noodle: Noodle) {
  const [outline, fill] = noodleColors[noodle]
  c.save()
  c.translate(x, y)
  for (let i = 0; i < 6; i++) {
    c.save()
    c.translate(0, i * 4 - 12)
    c.scale(1 - Math.abs(3 - i) * .07, 1)
    outlined(c, 'M-60 0q8 -7 16 0t16 0t16 0t16 0t16 0t16 0t16 0t12 0', outline, 6, fill, 3.6)
    c.restore()
  }
  c.restore()
}

function noodleBundle(c: Context, noodle: Noodle) {
  const [outline, fill] = noodleColors[noodle]
  for (const [y, w] of [[12, 24], [5, 27], [-2, 25], [-9, 19]]) {
    outlined(c, `M${-w} ${y}q${w / 4} -8 ${w / 2} 0t${w / 2} 0t${w / 2} 0t${w / 2} 0`, outline, 7, fill, 4.2)
  }
  outlined(c, 'M-14-14Q0-24 13-14', outline, 6.6, fill, 4)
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
    path(c, 'M-22-13Q-8-19 5-7Q19 6 26 20Q7 20-8 10Q-22 1-22-13Z', '#f1433d', cocoa, 2.4)
    path(c, 'M-15-9Q-4-10 8 3', '', '#ffaaa0', 3)
    path(c, 'M-19-17Q-24-14-24-9L-15-8Q-12-13-14-17Z', '#62ab43', cocoa, 2.2)
    outlined(c, 'M-21-15Q-27-19-26-25', cocoa, 5, '#8ccb55', 2.4)
    oval(c, -14, 15, 7, 5.4, '#f1433d', cocoa, 2)
    oval(c, -14, 15, 3.4, 2.4, '#ffe6b0')
  },
  lime(c) {
    path(c, 'M-27-6Q-24 21 0 21Q24 21 27-6Z', '#6bb63f', cocoa, 2.4)
    path(c, 'M-22-5Q-19 15 0 15Q19 15 22-5Z', '#e9f7a6', '')
    path(c, 'M0-5L0 13M0-5L-14 9M0-5L14 9', '', '#a9d45c', 2.6)
    path(c, 'M-27-6L27-6', '', cocoa, 2.6)
    oval(c, -9, 1, 2, 3, '#fffde0')
    oval(c, 8, 2, 2, 3, '#fffde0')
  },
}

export function drawFood(c: Context, item: Ingredient) {
  c.save()
  c.lineCap = c.lineJoin = 'round'
  portions[item](c)
  c.restore()
}

export function drawTray(c: Context, item: Ingredient) {
  box(c, -68, -43, 136, 93, 15, '#c88860')
  box(c, -68, -48, 136, 92, 15, '#fff9e2')
  box(c, -60, -40, 120, 76, 11, '#dfad80', '#a26142')
  box(c, -58, -31, 116, 65, 9, '#f5d4a8', '')
  for (const [x, y, turn, size] of [
    [-34, -16, -.2, .8], [0, -18, .15, .8], [34, -16, .1, .8], [-19, 8, .12, .86], [19, 8, -.15, .86],
  ]) {
    c.save()
    c.translate(x, y)
    c.rotate(turn)
    c.scale(size, size)
    drawFood(c, item)
    c.restore()
  }
}
