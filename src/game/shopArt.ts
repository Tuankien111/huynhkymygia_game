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

function counterCurve(
  ctx: CanvasRenderingContext2D,
  color: string,
  width: number,
  points: [Point, Point, Point, Point],
) {
  const [start, first, second, end] = points
  ctx.beginPath()
  ctx.moveTo(...start)
  ctx.bezierCurveTo(...first, ...second, ...end)
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.stroke()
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

  polygon(ctx, vertical(ctx, 477, 526, '#edb17a', '#b87851'), [[67, 477], [413, 477], [441, 526], [39, 526]])
  for (const [x, y] of [[58, 493], [49, 509]]) {
    line(ctx, '#79433291', 1.5, [[x, y], [480 - x, y]])
    line(ctx, '#ffd19786', 1, [[x, y + 2], [480 - x, y + 2]])
  }
  for (const [x, y, length] of [[82, 486, 109], [200, 484, 93], [306, 488, 95], [62, 503, 114], [195, 501, 103], [301, 504, 109], [57, 519, 147], [215, 518, 97], [328, 519, 96]]) {
    counterCurve(ctx, '#84453170', 1.2, [[x, y], [x + length / 3, y + 4], [x + length / 2, y - 3], [x + length, y]])
  }
  counterCurve(ctx, '#f5bc827a', 1.3, [[64, 522], [114, 526], [135, 516], [189, 521]])
  counterCurve(ctx, '#8c4a3599', 1.3, [[369, 517], [384, 512], [391, 520], [411, 517]])
  oval(ctx, '#8c4a3599', 384, 516.5, 5, 1)

  box(ctx, vertical(ctx, 526, 549, '#ab6849', '#62392e'), 39, 526, 402, 23)
  box(ctx, '#f4b177', 39, 526, 402, 3)
  counterCurve(ctx, '#d28b5a85', 1.5, [[49, 533], [129, 540], [195, 530], [272, 534]])
  counterCurve(ctx, '#e5a46d72', 1.2, [[250, 539], [302, 538], [374, 533], [431, 537]])
  line(ctx, '#593128', 2, [[43, 546], [437, 546]])
  for (const x of [56, 424]) {
    oval(ctx, '#633c2e', x, 539, 3.5, 3.5)
    oval(ctx, '#eeb184', x - 0.5, 538, 2.2, 2.2)
  }
}

function drawStockpot(ctx: CanvasRenderingContext2D) {
  oval(ctx, '#63372c76', 126, 501, 62, 8)
  polygon(ctx, '#2d3030', [[86, 483], [165, 483], [174, 495], [168, 501], [84, 501], [78, 495]])
  line(ctx, '#957358', 1.5, [[83, 491], [91, 487], [161, 487], [169, 491]])
  box(ctx, '#221f20', 96, 490, 60, 9)
  for (const x of [90, 162]) line(ctx, '#776356', 2, [[x, 495], [x, 498]])

  for (const side of [-1, 1]) {
    const inner = 126 + side * 39
    const outer = 126 + side * 54
    const handle: Point[] = [[inner, 446], [outer - side * 2, 441], [outer, 451], [inner, 460]]
    line(ctx, '#3e3330', 6, handle)
    line(ctx, '#c99765', 1.5, [[inner, 445], [outer - side * 2, 440], [outer, 450]])
  }

  const enamel = ctx.createLinearGradient(81, 441, 168, 484)
  enamel.addColorStop(0, '#38524d')
  enamel.addColorStop(0.32, '#709084')
  enamel.addColorStop(0.63, '#416460')
  enamel.addColorStop(1, '#243e3e')
  ctx.beginPath()
  ctx.moveTo(81, 441)
  ctx.bezierCurveTo(83, 481, 86, 488, 126, 489)
  ctx.bezierCurveTo(166, 488, 169, 481, 171, 441)
  ctx.fillStyle = enamel
  ctx.fill()
  counterCurve(ctx, '#c9be8e9c', 2.5, [[91, 454], [91, 465], [96, 474], [103, 477]])
  counterCurve(ctx, '#c4b99273', 1.3, [[98, 458], [98, 465], [102, 469], [104, 471]])
  counterCurve(ctx, '#283f3d', 2.5, [[93, 479], [108, 490], [146, 490], [160, 479]])
  counterCurve(ctx, '#aab59899', 1.3, [[111, 483], [124, 486], [141, 485], [150, 482]])

  oval(ctx, '#283d3a', 126, 442, 46, 16)
  oval(ctx, vertical(ctx, 425, 455, '#ffdfa4', '#a88766'), 126, 440, 45, 15)
  oval(ctx, '#553b2d', 126, 439, 41, 11)
  oval(ctx, vertical(ctx, 432, 451, '#9e5838', '#dfa15a'), 126, 441, 38, 9)
  counterCurve(ctx, '#f5c27aa8', 1.6, [[96, 441], [106, 447], [126, 436], [145, 442]])
  counterCurve(ctx, '#ffe3aa', 1.5, [[91, 437], [96, 431], [111, 429], [120, 429]])
  counterCurve(ctx, '#f9d5a0', 1.5, [[121, 454], [138, 455], [157, 452], [165, 447]])
  for (const [x, y, radius] of [[103, 441, 1.2], [116, 445, 1.7], [149, 440, 1.3], [157, 443, 1]]) {
    oval(ctx, '#f9ce8a', x, y, radius, radius * 0.65)
  }
}

function drawNoodles(ctx: CanvasRenderingContext2D) {
  oval(ctx, '#643b2f77', 292, 509, 77, 11)
  oval(ctx, '#784931', 292, 510, 31, 4)
  line(ctx, '#713d2c', 4, [[316, 474], [387, 419]])
  line(ctx, '#d69b6c', 1, [[320, 471], [387, 418]])
  line(ctx, '#8e4f34', 4, [[323, 479], [396, 433]])
  line(ctx, '#e4aa73', 1, [[326, 476], [396, 432]])

  ctx.beginPath()
  ctx.moveTo(225, 462)
  ctx.bezierCurveTo(231, 492, 255, 510, 292, 510)
  ctx.bezierCurveTo(330, 510, 351, 492, 359, 462)
  ctx.fillStyle = vertical(ctx, 465, 510, '#ffe2b0', '#ae8e6d')
  ctx.fill()
  counterCurve(ctx, '#37665f', 3, [[232, 478], [259, 496], [327, 496], [352, 478]])
  counterCurve(ctx, '#659083', 1.4, [[244, 490], [270, 503], [315, 503], [340, 490]])
  counterCurve(ctx, '#ffedc38f', 2, [[239, 480], [248, 493], [265, 499], [277, 500]])

  oval(ctx, vertical(ctx, 440, 486, '#fff2c8', '#f8d099'), 292, 463, 68, 23)
  oval(ctx, '#4c766d', 292, 462, 64, 19)
  oval(ctx, '#764637', 292, 462, 60, 17)
  oval(ctx, vertical(ctx, 448, 480, '#aa5e39', '#df9a52'), 292, 464, 58, 16)
  counterCurve(ctx, '#f7b96e', 1.2, [[244, 466], [251, 471], [265, 473], [273, 474]])
  counterCurve(ctx, '#f7b96e', 1.2, [[318, 475], [330, 473], [338, 471], [343, 468]])

  const strands: Point[][] = [
    [[253, 461], [262, 460], [258, 450], [277, 452], [293, 453], [290, 466], [315, 461]],
    [[255, 466], [271, 467], [259, 454], [278, 456], [294, 457], [293, 473], [319, 465]],
    [[268, 472], [284, 471], [268, 461], [282, 461], [294, 463], [292, 476], [322, 469]],
    [[280, 473], [291, 469], [279, 466], [288, 464], [301, 460], [307, 472], [332, 464]],
    [[285, 453], [299, 447], [301, 459], [312, 458], [320, 456], [321, 453], [330, 457]],
  ]
  for (const [index, [start, c1, c2, middle, c3, c4, end]] of strands.entries()) {
    ctx.beginPath()
    ctx.moveTo(...start)
    ctx.bezierCurveTo(...c1, ...c2, ...middle)
    ctx.bezierCurveTo(...c3, ...c4, ...end)
    ctx.lineWidth = 4.5
    ctx.strokeStyle = '#925633'
    ctx.stroke()
    ctx.lineWidth = 2.8
    ctx.strokeStyle = index % 2 ? '#f7c577' : '#ffe2a5'
    ctx.stroke()
  }

  for (const [x, y, dx, dy] of [[252, 459, 5, -2], [261, 464, 2, 3], [271, 451, 4, 1], [294, 471, 5, -1], [329, 467, 4, 2], [338, 462, 5, -2]]) {
    line(ctx, '#426b49', 3.2, [[x, y], [x + dx, y + dy]])
    line(ctx, '#91a862', 1.2, [[x, y - 0.7], [x + dx, y + dy - 0.7]])
  }
  ctx.save()
  ctx.translate(312, 455)
  ctx.rotate(-0.22)
  oval(ctx, '#955732', 0, 1, 13.5, 7.5)
  oval(ctx, '#fff0c8', 0, 0, 13, 7)
  oval(ctx, '#e8a24b', 2, 0, 6, 4.5)
  oval(ctx, '#fbd384', 3, -1, 2.7, 2)
  ctx.restore()
  oval(ctx, '#a54f38', 277, 471, 5, 2)
  oval(ctx, '#cf704c', 283, 470, 4, 2)
}

function drawDetails(ctx: CanvasRenderingContext2D) {
  // A saucer of fresh herbs and chiles sits between the burner and bowl.
  oval(ctx, '#65392f80', 198, 505, 24, 6)
  oval(ctx, '#47675a', 198, 501, 23, 9)
  oval(ctx, '#e4bd88', 198, 499, 23, 8)
  oval(ctx, '#a68357', 198, 499, 19, 5.5)
  polygon(ctx, '#405d3f', [[182, 499], [183, 494], [190, 493], [188, 488], [195, 490], [199, 495], [199, 501], [191, 504]])
  polygon(ctx, '#719256', [[185, 495], [192, 491], [198, 495], [194, 499], [187, 500]])
  line(ctx, '#b3b472', 1, [[187, 498], [193, 496], [196, 494]])
  counterCurve(ctx, '#993f34', 4, [[200, 501], [205, 497], [209, 505], [215, 500]])
  counterCurve(ctx, '#d27450', 2.5, [[201, 498], [206, 492], [210, 500], [215, 495]])
  line(ctx, '#506744', 1.5, [[201, 498], [199, 496]])

  oval(ctx, '#633f348a', 389, 507, 16, 4)
  polygon(ctx, vertical(ctx, 485, 506, '#779084', '#3b5e55'), [[374, 485], [401, 485], [397, 505], [391, 507], [380, 505]])
  oval(ctx, '#edc58c', 387, 485, 14, 4)
  oval(ctx, '#654532', 387, 485, 11, 2.5)
  line(ctx, '#6e422d', 3, [[387, 486], [394, 470]])
  line(ctx, '#cd9b6b', 1, [[388, 482], [393, 471]])
  counterCurve(ctx, '#b6bc92', 1.3, [[377, 491], [383, 493], [393, 493], [398, 491]])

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
