export const SHOP_WIDTH = 480
export const SHOP_HEIGHT = 720

type Color = string | CanvasGradient
type Point = [number, number]

function box(ctx: CanvasRenderingContext2D, color: Color, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, h)
}

function oval(ctx: CanvasRenderingContext2D, color: Color, x: number, y: number, rx: number, ry: number) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
}

function polygon(ctx: CanvasRenderingContext2D, color: Color, points: Point[]) {
  ctx.beginPath()
  ctx.moveTo(...points[0])
  for (const point of points.slice(1)) ctx.lineTo(...point)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
}

function line(ctx: CanvasRenderingContext2D, color: string, width: number, points: Point[]) {
  ctx.beginPath()
  ctx.moveTo(...points[0])
  for (const point of points.slice(1)) ctx.lineTo(...point)
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.stroke()
}

function vertical(ctx: CanvasRenderingContext2D, top: number, bottom: number, light: string, dark: string) {
  const color = ctx.createLinearGradient(0, top, 0, bottom)
  color.addColorStop(0, light)
  color.addColorStop(1, dark)
  return color
}

function halo(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius)
  gradient.addColorStop(0, color)
  gradient.addColorStop(1, '#f8a85000')
  oval(ctx, gradient, x, y, radius, radius)
}

function drawStreet(ctx: CanvasRenderingContext2D) {
  box(ctx, vertical(ctx, 0, 640, '#112c35', '#567373'), 0, 0, SHOP_WIDTH, SHOP_HEIGHT)
  halo(ctx, 318, 66, 66, '#f7bb7940')
  oval(ctx, '#f5d193', 318, 66, 22, 22)
  line(ctx, '#79938b', 2, [[262, 79], [296, 79], [304, 85], [348, 85]])
  line(ctx, '#607d77', 2, [[123, 66], [159, 66], [166, 71], [190, 71]])
  for (const [x, y] of [[58, 53], [104, 94], [232, 49], [363, 43], [405, 91], [441, 56]]) {
    line(ctx, '#d7b981', 1.5, [[x - 2, y], [x + 2, y]])
    line(ctx, '#d7b981', 1.5, [[x, y - 2], [x, y + 2]])
  }

  polygon(ctx, '#243e40', [[0, 193], [51, 177], [67, 199], [67, 609], [0, 631]])
  polygon(ctx, '#243e40', [[413, 233], [451, 200], [480, 214], [480, 629], [413, 608]])
  for (const x of [12, 449]) {
    box(ctx, '#172c31', x, 298, 19, 85)
    box(ctx, '#a47752', x + 3, 302, 13, 74)
    for (const y of [324, 350]) box(ctx, '#283d3c', x + 2, y, 15, 3)
  }

  polygon(ctx, vertical(ctx, 590, 720, '#595651', '#293c3e'), [[0, 615], [225, 580], [480, 612], [480, 720], [0, 720]])
  for (const y of [624, 653, 688]) line(ctx, '#293839', 2, [[0, y], [480, y]])
  for (const [x, y, endX] of [[56, 624, 34], [111, 653, 88], [357, 653, 378], [428, 688, 455], [222, 688, 220]]) {
    line(ctx, '#293839', 2, [[x, y], [endX, y + 35]])
  }
  ctx.save()
  ctx.translate(240, 652)
  ctx.scale(1, 0.22)
  halo(ctx, 0, 0, 209, '#ffc5774a')
  ctx.restore()
}

function drawRoof(ctx: CanvasRenderingContext2D) {
  polygon(ctx, '#192c30', [[16, 176], [74, 141], [108, 99], [133, 112], [347, 112], [370, 100], [406, 141], [464, 176], [449, 198], [31, 198]])
  polygon(ctx, vertical(ctx, 111, 175, '#43706a', '#243e40'), [[25, 170], [81, 142], [113, 107], [134, 120], [346, 120], [368, 107], [399, 142], [455, 170]])
  for (let tile = 0; tile <= 15; tile++) {
    const x = 36 + tile * 27.2
    const ridge = 115 + tile * (250 / 15)
    line(ctx, '#172e34', 3, [[ridge, 119], [(ridge + x) / 2, 147], [x, 171]])
    line(ctx, '#5f8474', 1.5, [[ridge + 4, 123], [(ridge + x) / 2 + 4, 148], [x + 5, 166]])
    oval(ctx, '#3d665e', x, 174, 12, 6)
    oval(ctx, '#52766a', x, 172, 8, 2)
  }
  line(ctx, '#c79559', 3, [[32, 182], [448, 182]])
  line(ctx, '#75503d', 5, [[29, 187], [451, 187]])
  box(ctx, '#3e2826', 35, 190, 410, 13)
}

function drawSign(ctx: CanvasRenderingContext2D) {
  box(ctx, '#382824', 118, 173, 244, 81)
  box(ctx, '#bd7250', 118, 166, 244, 79)
  box(ctx, '#583330', 124, 172, 232, 67)
  box(ctx, vertical(ctx, 177, 234, '#f8d08c', '#dca368'), 129, 177, 222, 57)
  for (const x of [141, 339]) {
    polygon(ctx, '#975447', [[x, 197], [x + 6, 205], [x, 213], [x - 6, 205]])
    oval(ctx, '#efc787', x, 205, 2, 2)
  }
  ctx.fillStyle = '#5d3029'
  ctx.font = 'bold 22px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('Huỳnh Ký Mỳ Gia', 240, 204, 185)
  line(ctx, '#b97d51', 1, [[176, 222], [223, 222]])
  line(ctx, '#b97d51', 1, [[257, 222], [304, 222]])
  oval(ctx, '#b06a45', 240, 222, 3, 2)
}

function drawKitchen(ctx: CanvasRenderingContext2D) {
  box(ctx, '#592f2a', 41, 199, 398, 389)
  box(ctx, vertical(ctx, 230, 510, '#9a5e49', '#e4ac72'), 66, 226, 348, 288)
  halo(ctx, 248, 390, 195, '#ffcf8159')
  for (let row = 0; row < 7; row++) {
    const y = 277 + row * 31
    line(ctx, '#76473355', 1.5, [[71, y], [409, y]])
    for (let x = 92 + (row % 2) * 19; x < 406; x += 38) {
      line(ctx, '#76473355', 1.5, [[x, y], [x, y + 31]])
    }
  }

  // A small moon window and shelves set the scale of the kitchen.
  oval(ctx, '#694439', 239, 357, 60, 60)
  oval(ctx, '#efc487', 239, 353, 57, 57)
  oval(ctx, '#2e5556', 239, 353, 50, 50)
  ctx.save()
  ctx.beginPath()
  ctx.arc(239, 353, 50, 0, Math.PI * 2)
  ctx.clip()
  polygon(ctx, '#456c64', [[185, 394], [217, 350], [241, 378], [283, 337], [298, 357], [298, 408], [185, 408]])
  oval(ctx, '#e9b97b', 228, 335, 10, 10)
  line(ctx, '#9a754e', 4, [[188, 353], [290, 353]])
  line(ctx, '#9a754e', 4, [[239, 301], [239, 406]])
  ctx.restore()
  box(ctx, '#5e3832', 77, 376, 81, 11)
  box(ctx, '#c68b58', 75, 374, 88, 5)
  for (const [x, color] of [[94, '#7c856a'], [123, '#a9624e'], [147, '#5b7769']] as const) {
    oval(ctx, '#673e34', x, 374, 12, 3)
    oval(ctx, color, x, 363, 11, 12)
    box(ctx, '#e3bb83', x - 7, 350, 14, 4)
    line(ctx, '#f7ce9266', 1, [[x - 6, 358], [x - 7, 366]])
  }
  box(ctx, '#654037', 324, 375, 80, 11)
  box(ctx, '#ca915e', 319, 372, 88, 5)
  for (let y = 352; y <= 368; y += 5) {
    oval(ctx, '#755349', 364, y + 1, 24, 4)
    oval(ctx, '#dbc28f', 364, y, 24, 3)
  }

  for (const x of [43, 414]) {
    box(ctx, '#824636', x, 199, 23, 383)
    box(ctx, '#ba7253', x + 3, 203, 4, 372)
    box(ctx, '#522f2a', x + 18, 200, 5, 380)
    box(ctx, '#a96544', x - 3, 547, 29, 16)
  }
  box(ctx, '#6a3a32', 66, 252, 348, 8)
  for (const [x, w] of [[66, 106], [174, 65], [241, 65], [308, 106]]) {
    polygon(ctx, vertical(ctx, 260, 307, '#a65141', '#753e38'), [[x, 260], [x + w, 260], [x + w - 2, 298], [x + w / 2, 304], [x + 2, 298]])
    line(ctx, '#d0825c', 1.5, [[x + 5, 293], [x + w / 2, 299], [x + w - 5, 293]])
    line(ctx, '#dfad75', 1, [[x + w / 2 - 4, 278], [x + w / 2, 274], [x + w / 2 + 4, 278], [x + w / 2, 282], [x + w / 2 - 4, 278]])
  }
}

function drawCounter(ctx: CanvasRenderingContext2D) {
  box(ctx, '#2c3531', 49, 537, 382, 89)
  box(ctx, vertical(ctx, 551, 612, '#537a6c', '#294b47'), 56, 551, 368, 61)
  for (let x = 62; x <= 408; x += 31) {
    box(ctx, '#294944', x + 27, 554, 3, 56)
    line(ctx, '#9c9a716b', 1, [[x + 2, 557], [x + 2, 604]])
    polygon(ctx, '#78907a', [[x + 15, 571], [x + 21, 580], [x + 15, 589], [x + 9, 580]])
    oval(ctx, '#405b50', x + 15, 580, 2, 2)
  }
  box(ctx, '#926750', 42, 612, 396, 12)
  box(ctx, '#50423b', 36, 624, 408, 11)
  box(ctx, '#a27b5a', 36, 624, 408, 3)

  polygon(ctx, vertical(ctx, 476, 532, '#e5a66c', '#b3714b'), [[67, 477], [413, 477], [441, 526], [39, 526]])
  line(ctx, '#9a563a77', 2, [[61, 493], [419, 493]])
  line(ctx, '#9a563a77', 2, [[51, 511], [429, 511]])
  box(ctx, '#704133', 39, 526, 402, 23)
  box(ctx, '#eca56b', 39, 526, 402, 5)
  box(ctx, '#98573d', 44, 536, 392, 4)
  for (const x of [56, 424]) oval(ctx, '#eeb184', x, 538, 3, 3)
}

function drawStockpot(ctx: CanvasRenderingContext2D) {
  oval(ctx, '#7d493b88', 126, 503, 59, 10)
  box(ctx, '#343b39', 83, 487, 86, 13)
  line(ctx, '#d0804d', 2, [[94, 493], [158, 493]])
  line(ctx, '#554438', 5, [[88, 445], [74, 440], [72, 453], [87, 461]])
  line(ctx, '#554438', 5, [[163, 445], [178, 440], [180, 453], [164, 461]])
  ctx.beginPath()
  ctx.moveTo(82, 441)
  ctx.bezierCurveTo(84, 479, 82, 488, 125, 489)
  ctx.bezierCurveTo(168, 488, 168, 480, 170, 441)
  ctx.fillStyle = vertical(ctx, 437, 487, '#a49579', '#5c5550')
  ctx.fill()
  oval(ctx, '#e6b789', 126, 441, 45, 15)
  oval(ctx, '#583d31', 126, 440, 41, 11)
  oval(ctx, '#b77745', 126, 442, 34, 7)
  line(ctx, '#ebbd85', 1.5, [[101, 443], [110, 440], [121, 440]])
  line(ctx, '#d5aa7c', 2, [[88, 453], [91, 471], [97, 478]])
  line(ctx, '#443d37', 2, [[97, 481], [112, 485], [141, 485], [155, 481]])
}

function drawNoodles(ctx: CanvasRenderingContext2D) {
  oval(ctx, '#77443189', 292, 510, 80, 12)
  line(ctx, '#713d2c', 4, [[316, 474], [387, 419]])
  line(ctx, '#d69b6c', 1, [[320, 471], [387, 418]])
  line(ctx, '#8e4f34', 4, [[323, 479], [396, 433]])
  line(ctx, '#e4aa73', 1, [[326, 476], [396, 432]])

  ctx.beginPath()
  ctx.moveTo(225, 462)
  ctx.bezierCurveTo(231, 492, 255, 510, 292, 510)
  ctx.bezierCurveTo(330, 510, 351, 492, 359, 462)
  ctx.fillStyle = vertical(ctx, 465, 510, '#f6d6a2', '#af8b67')
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(233, 478)
  ctx.bezierCurveTo(261, 494, 326, 494, 351, 478)
  ctx.lineWidth = 3
  ctx.strokeStyle = '#53786f'
  ctx.stroke()
  oval(ctx, '#fcdfac', 292, 463, 68, 23)
  oval(ctx, '#577b72', 292, 463, 63, 19)
  oval(ctx, '#ce864a', 292, 464, 59, 16)

  for (let i = 0; i < 5; i++) {
    const y = 457 + i * 4
    ctx.beginPath()
    ctx.moveTo(258 - i * 2, y)
    ctx.bezierCurveTo(276, y - 12, 284, y + 10, 303, y + 1)
    ctx.bezierCurveTo(317, y - 5, 324, y - 5, 332 - i, y - 2)
    ctx.lineWidth = 2.5
    ctx.strokeStyle = i % 2 ? '#f6c77d' : '#ffe0a3'
    ctx.stroke()
  }
  for (const [x, y] of [[257, 459], [264, 466], [275, 457], [299, 470], [330, 466], [338, 463]]) {
    line(ctx, '#446d4c', 3, [[x - 2, y + 2], [x + 3, y - 1]])
  }
  oval(ctx, '#fbe3bb', 308, 455, 13, 7)
  oval(ctx, '#e9a14e', 310, 455, 6, 4)
  oval(ctx, '#f7ca74', 312, 454, 2, 2)
  oval(ctx, '#a54f38', 279, 471, 5, 2)
  oval(ctx, '#b65a43', 285, 470, 4, 2)
}

function drawDetails(ctx: CanvasRenderingContext2D) {
  // An enamel condiment cup and the street-side plant frame the counter.
  oval(ctx, '#633f34', 389, 507, 16, 4)
  polygon(ctx, '#547569', [[374, 485], [401, 485], [397, 506], [379, 506]])
  oval(ctx, '#e4ba85', 387, 485, 14, 4)
  oval(ctx, '#7c482e', 387, 485, 11, 2.5)
  line(ctx, '#6e422d', 3, [[387, 486], [394, 470]])

  oval(ctx, '#222f30', 51, 653, 33, 7)
  polygon(ctx, '#a8654b', [[30, 621], [68, 621], [62, 650], [36, 650]])
  box(ctx, '#c38760', 29, 619, 40, 7)
  oval(ctx, '#61453b', 49, 619, 19, 4)
  for (const [x, y, color] of [[23, 584, '#65937a'], [35, 569, '#81a180'], [54, 572, '#65896d'], [72, 582, '#547c69'], [76, 601, '#8ca57d']] as const) {
    line(ctx, '#416557', 2, [[49, 618], [(49 + x) / 2, y + 16], [x, y]])
    polygon(ctx, color, [[x, y], [x + 8, y + 5], [x + 10, y + 14], [x + 3, y + 9]])
  }

  // Fixed grain keeps the illustration textured without animating the backdrop.
  let seed = 19
  for (let i = 0; i < 1800; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const x = seed % SHOP_WIDTH
    const y = (seed >>> 10) % SHOP_HEIGHT
    box(ctx, i % 2 ? '#ffe7b41a' : '#1727251a', x, y, 1.5, 1)
  }
}

export function drawShop(ctx: CanvasRenderingContext2D) {
  drawStreet(ctx)
  drawKitchen(ctx)
  drawRoof(ctx)
  drawSign(ctx)
  halo(ctx, 75, 257, 89, '#f29c4c43')
  halo(ctx, 405, 257, 89, '#f29c4c43')
  drawCounter(ctx)
  drawStockpot(ctx)
  drawNoodles(ctx)
  drawDetails(ctx)
}

export function drawLantern(ctx: CanvasRenderingContext2D) {
  line(ctx, '#53362d', 2, [[32, 0], [32, 26]])
  box(ctx, '#ad6e42', 22, 22, 20, 6)
  oval(ctx, '#6b392f', 32, 49, 27, 25)
  oval(ctx, vertical(ctx, 26, 73, '#f1a052', '#aa4a37'), 32, 48, 25, 23)
  oval(ctx, vertical(ctx, 26, 73, '#ffd181', '#d37044'), 32, 48, 13, 23)
  ctx.beginPath()
  ctx.ellipse(32, 48, 6, 22, 0, 0, Math.PI * 2)
  ctx.lineWidth = 1
  ctx.strokeStyle = '#b9683e'
  ctx.stroke()
  box(ctx, '#f2b967', 23, 70, 18, 4)
  line(ctx, '#b16941', 2, [[32, 73], [32, 92]])
  line(ctx, '#e5ac59', 2, [[32, 85], [28, 95]])
  line(ctx, '#e5ac59', 2, [[32, 85], [36, 95]])
}

export function drawSteam(ctx: CanvasRenderingContext2D) {
  const mist = ctx.createRadialGradient(24, 24, 0, 24, 24, 24)
  mist.addColorStop(0, '#fff1cebf')
  mist.addColorStop(0.5, '#fff1ce56')
  mist.addColorStop(1, '#fff1ce00')
  oval(ctx, mist, 24, 24, 24, 24)
}
