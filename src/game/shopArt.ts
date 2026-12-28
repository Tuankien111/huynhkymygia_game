import type { Topping } from '../core/cooking'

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

function drawStreetWindow(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, light: string) {
  box(ctx, '#101f2c', x - 3, y - 3, width + 6, height + 7)
  box(ctx, vertical(ctx, y, y + height, light, '#886455'), x, y, width, height)
  box(ctx, '#273943', x + width / 2 - 1, y, 2, height)
  box(ctx, '#293b44', x, y + height * 0.58, width, 2)
  box(ctx, '#60757a', x - 4, y + height + 2, width + 8, 2)
}

function drawStreet(ctx: CanvasRenderingContext2D) {
  box(ctx, vertical(ctx, 0, 610, '#122434', '#506f76'), 0, 0, SHOP_WIDTH, SHOP_HEIGHT)
  halo(ctx, 318, 66, 68, '#edc69438')
  oval(ctx, '#f5d193', 318, 66, 22, 22)
  line(ctx, '#8fa8a67d', 2, [[262, 79], [296, 79], [304, 85], [348, 85]])
  line(ctx, '#79989e70', 2, [[123, 66], [159, 66], [166, 71], [190, 71]])
  for (const [x, y] of [[58, 53], [104, 94], [232, 49], [363, 43], [405, 91], [441, 56]]) {
    oval(ctx, '#c5bf9daa', x, y, 1.5, 1.5)
  }

  // Stepped silhouettes and return walls frame the shop from opposite sides.
  polygon(ctx, '#263e50', [[0, 135], [29, 135], [29, 118], [71, 118], [86, 129], [86, 154], [112, 154], [112, 596], [0, 614]])
  polygon(ctx, '#304959', [[378, 171], [392, 171], [392, 139], [419, 139], [419, 118], [454, 118], [480, 134], [480, 615], [378, 593]])
  box(ctx, '#4c6470', 29, 117, 42, 3)
  box(ctx, '#526b73', 416, 117, 39, 3)
  drawStreetWindow(ctx, 42, 134, 15, 22, '#bc9a6e')
  drawStreetWindow(ctx, 430, 133, 14, 23, '#c7a37a')

  polygon(ctx, '#223742', [[0, 183], [57, 169], [78, 193], [78, 580], [39, 608], [0, 615]])
  polygon(ctx, vertical(ctx, 165, 616, '#3b5665', '#1b303b'), [[0, 187], [56, 174], [56, 587], [0, 608]])
  polygon(ctx, '#253e49', [[411, 185], [457, 163], [480, 171], [480, 617], [429, 592], [411, 568]])
  polygon(ctx, vertical(ctx, 169, 616, '#355460', '#1c323e'), [[434, 187], [457, 170], [480, 178], [480, 608], [434, 587]])
  line(ctx, '#71888a', 2, [[0, 185], [56, 172], [74, 191]])
  line(ctx, '#6b8588', 2, [[420, 190], [457, 167], [480, 175]])
  for (const y of [275, 378, 546]) {
    line(ctx, '#78919b57', 2, [[0, y + 9], [54, y], [72, y + 7]])
    line(ctx, '#78919b57', 2, [[428, y + 4], [455, y], [480, y + 7]])
  }

  drawStreetWindow(ctx, 12, 220, 19, 39, '#cfaa78')
  drawStreetWindow(ctx, 451, 209, 17, 45, '#a8b6a3')
  drawStreetWindow(ctx, 13, 311, 19, 51, '#a6b5a6')
  drawStreetWindow(ctx, 448, 298, 20, 57, '#d3ac74')
  box(ctx, '#111f2a', 8, 406, 27, 151)
  box(ctx, '#283f4a', 11, 412, 21, 141)
  box(ctx, '#142630', 443, 397, 32, 162)
  box(ctx, '#2c4651', 447, 405, 24, 150)
  for (let y = 421; y < 550; y += 13) {
    line(ctx, '#56717c7d', 1, [[11, y], [32, y]])
    line(ctx, '#65808a7d', 1, [[447, y - 7], [471, y - 7]])
  }
  line(ctx, '#141f28', 4, [[0, 400], [35, 395]])
  line(ctx, '#17242e', 4, [[440, 388], [480, 394]])

  polygon(ctx, vertical(ctx, 581, 720, '#3d4e58', '#202f3b'), [[0, 607], [225, 580], [480, 609], [480, 720], [0, 720]])
  polygon(ctx, '#455a65', [[0, 609], [56, 594], [56, 618], [0, 638]])
  polygon(ctx, '#485e67', [[424, 594], [480, 608], [480, 637], [424, 618]])
  line(ctx, '#69839094', 2, [[0, 637], [56, 617]])
  line(ctx, '#69839094', 2, [[424, 617], [480, 636]])

  ctx.save()
  ctx.translate(239, 650)
  ctx.scale(1, 0.24)
  halo(ctx, 0, 0, 213, '#f3b7753d')
  ctx.restore()
  for (const y of [644, 668, 700]) {
    line(ctx, '#17283382', 2, [[0, y - 3], [240, y], [480, y - 3]])
    line(ctx, '#8293982d', 1, [[0, y - 1], [240, y + 2], [480, y - 1]])
  }
  for (const [x, y, endX, endY] of [[103, 643, 91, 667], [290, 644, 296, 667], [176, 669, 169, 700], [379, 667, 403, 698], [69, 698, 53, 720], [257, 700, 258, 720]]) {
    line(ctx, '#1a2b36a6', 1.5, [[x, y], [endX, endY]])
  }

  // Short strokes break up the light on the wet paving.
  for (const [x, y, rx, ry, color] of [
    [24, 652, 22, 2, '#80b4c43f'], [44, 677, 34, 2.5, '#7f9ba63a'],
    [101, 637, 28, 2, '#edbd7d40'], [132, 662, 24, 1.5, '#d196584d'],
    [176, 650, 29, 2.5, '#eeaf6947'], [218, 676, 40, 2, '#c7986540'],
    [275, 653, 31, 2.5, '#eab87c56'], [315, 660, 21, 1.5, '#cda47842'],
    [357, 642, 31, 2, '#e5ad7745'], [434, 652, 23, 2, '#caba8243'],
    [458, 678, 27, 2, '#84b3c442'], [359, 694, 27, 2, '#99a9aa32'],
  ] as const) {
    oval(ctx, color, x, y, rx, ry)
  }
}

function drawRoof(ctx: CanvasRenderingContext2D) {
  polygon(ctx, '#142731', [[16, 176], [74, 141], [108, 99], [133, 112], [347, 112], [370, 100], [406, 141], [464, 176], [449, 198], [31, 198]])

  ctx.save()
  ctx.beginPath()
  ctx.moveTo(22, 174)
  ctx.lineTo(77, 141)
  ctx.lineTo(110, 103)
  ctx.quadraticCurveTo(129, 118, 150, 118)
  ctx.lineTo(331, 118)
  ctx.quadraticCurveTo(352, 118, 369, 104)
  ctx.lineTo(402, 141)
  ctx.lineTo(458, 174)
  ctx.closePath()
  ctx.clip()
  box(ctx, vertical(ctx, 104, 174, '#57847c', '#253f46'), 16, 103, 448, 73)

  for (const [top, bottom, shadow] of [[112, 131, '#273f474d'], [131, 144, '#253c4659'], [144, 158, '#22374066'], [158, 174, '#162a3694']] as const) {
    box(ctx, vertical(ctx, top, bottom, '#8bba9a27', shadow), 16, top, 448, bottom - top)
    line(ctx, '#162c36a6', 2, [[17, bottom], [463, bottom]])
  }

  for (let tile = 0; tile < 18; tile++) {
    const ridge = 109 + tile * (262 / 17)
    const eave = 25 + tile * (430 / 17)
    const middle = (ridge + eave) / 2
    ctx.beginPath()
    ctx.moveTo(ridge, 106)
    ctx.quadraticCurveTo(middle, 152, eave, 174)
    ctx.strokeStyle = '#152c36b8'
    ctx.lineWidth = 3
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(ridge + 4, 108)
    ctx.quadraticCurveTo(middle + 3, 150, eave + 5, 172)
    ctx.strokeStyle = '#8fb09a82'
    ctx.lineWidth = 2
    ctx.stroke()
  }
  ctx.restore()

  ctx.beginPath()
  ctx.moveTo(19, 174)
  ctx.lineTo(75, 141)
  ctx.lineTo(110, 102)
  ctx.quadraticCurveTo(128, 116, 153, 116)
  ctx.lineTo(327, 116)
  ctx.quadraticCurveTo(352, 116, 370, 103)
  ctx.lineTo(405, 141)
  ctx.lineTo(461, 174)
  ctx.strokeStyle = '#83a394'
  ctx.lineWidth = 2
  ctx.stroke()
  for (let tile = 0; tile < 18; tile++) {
    const x = 25 + tile * (430 / 17)
    oval(ctx, '#152d35', x, 176, 10, 6)
    oval(ctx, vertical(ctx, 170, 179, '#608d7f', '#365651'), x, 174, 9, 4)
    line(ctx, '#97af8f8c', 1, [[x - 4, 173], [x + 4, 173]])
  }
  box(ctx, vertical(ctx, 189, 203, '#654436', '#382825'), 35, 189, 410, 14)
  line(ctx, '#a66b49', 5, [[29, 187], [451, 187]])
  line(ctx, '#edb872', 2, [[31, 183], [449, 183]])
  line(ctx, '#ddb27560', 1, [[38, 193], [442, 193]])
}

function drawSign(ctx: CanvasRenderingContext2D) {
  box(ctx, '#2d2628', 115, 170, 250, 81)
  box(ctx, vertical(ctx, 166, 245, '#b77b55', '#794236'), 118, 166, 244, 79)
  box(ctx, '#4d2e2c', 123, 171, 234, 69)
  box(ctx, '#b67d50', 127, 175, 226, 61)
  box(ctx, vertical(ctx, 177, 234, '#ffe4ae', '#e5aa68'), 130, 177, 220, 57)
  line(ctx, '#fff0c294', 1, [[132, 179], [348, 179]])
  for (const x of [141, 339]) {
    polygon(ctx, '#9a5644', [[x, 199], [x + 5, 205], [x, 211], [x - 5, 205]])
    oval(ctx, '#f2ca83', x, 205, 1.5, 1.5)
  }
  ctx.fillStyle = '#492422'
  ctx.font = 'bold 24px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('Huỳnh Ký Mỳ Gia', 240, 204, 186)
  line(ctx, '#ac6d47', 1, [[173, 223], [225, 223]])
  line(ctx, '#ac6d47', 1, [[255, 223], [307, 223]])
  polygon(ctx, '#a66142', [[240, 220], [245, 223], [240, 226], [235, 223]])
}

function drawKitchen(ctx: CanvasRenderingContext2D) {
  box(ctx, '#533232', 41, 199, 398, 389)
  box(ctx, vertical(ctx, 235, 510, '#95624e', '#be885f'), 88, 226, 304, 288)
  halo(ctx, 237, 361, 178, '#ffd99b8c')
  for (let row = 0; row < 7; row++) {
    const y = 278 + row * 31
    line(ctx, '#804f3d62', 1, [[88, y], [392, y]])
    line(ctx, '#f0c49240', 1, [[88, y + 1.5], [392, y + 1.5]])
    for (let x = 100 + (row % 2) * 19; x < 391; x += 38) {
      line(ctx, '#804f3d62', 1, [[x, y], [x, y + 31]])
    }
  }
  polygon(ctx, vertical(ctx, 230, 510, '#643f38', '#b67a55'), [[66, 226], [88, 259], [88, 509], [66, 526]])
  polygon(ctx, vertical(ctx, 230, 510, '#674239', '#a76c4f'), [[392, 259], [414, 226], [414, 526], [392, 509]])
  for (let y = 309; y <= 464; y += 31) {
    const offset = (y - 390) / 7
    line(ctx, '#643d39a6', 1, [[66, y + offset], [88, y]])
    line(ctx, '#623d37a6', 1, [[392, y], [414, y + offset]])
  }
  line(ctx, '#613d365f', 2, [[88, 283], [88, 509]])
  line(ctx, '#613d3670', 2, [[392, 283], [392, 509]])
  box(ctx, vertical(ctx, 299, 326, '#4d2c2964', '#4d2c2900'), 88, 299, 304, 27)

  // A set-back moon window and shelf shadows add depth behind the counter.
  oval(ctx, '#694439', 239, 357, 61, 61)
  oval(ctx, vertical(ctx, 294, 410, '#f6d396', '#a16e4e'), 239, 353, 58, 58)
  oval(ctx, '#754b38', 239, 353, 52, 52)
  oval(ctx, vertical(ctx, 302, 402, '#244550', '#51746d'), 239, 353, 50, 50)
  ctx.save()
  ctx.beginPath()
  ctx.arc(239, 353, 50, 0, Math.PI * 2)
  ctx.clip()
  polygon(ctx, '#5d8178', [[185, 394], [217, 350], [241, 378], [283, 337], [298, 357], [298, 408], [185, 408]])
  polygon(ctx, '#355861', [[185, 395], [218, 374], [236, 389], [268, 366], [298, 383], [298, 408], [185, 408]])
  oval(ctx, '#e9bd84', 228, 335, 10, 10)
  line(ctx, '#754b38', 5, [[188, 353], [290, 353]])
  line(ctx, '#754b38', 5, [[239, 301], [239, 406]])
  line(ctx, '#d0a16c', 1.5, [[188, 352], [290, 352]])
  line(ctx, '#d0a16c', 1.5, [[238, 301], [238, 406]])
  ctx.restore()

  polygon(ctx, '#69433848', [[75, 378], [163, 378], [153, 398], [82, 392]])
  polygon(ctx, '#69433848', [[319, 377], [407, 377], [395, 394], [326, 398]])
  box(ctx, '#653e34', 77, 376, 81, 11)
  box(ctx, '#d29a65', 75, 374, 88, 5)
  for (const [x, color] of [[94, '#7c856a'], [123, '#a9624e'], [147, '#5b7769']] as const) {
    oval(ctx, '#673e34', x, 374, 12, 3)
    oval(ctx, color, x, 363, 11, 12)
    box(ctx, '#e3bb83', x - 7, 350, 14, 4)
    line(ctx, '#f7ce9280', 1, [[x - 6, 358], [x - 7, 366]])
  }
  box(ctx, '#654037', 324, 375, 80, 11)
  box(ctx, '#d29a65', 319, 372, 88, 5)
  for (let y = 352; y <= 368; y += 5) {
    oval(ctx, '#755349', 364, y + 1, 24, 4)
    oval(ctx, '#dbc28f', 364, y, 24, 3)
  }

  for (const x of [43, 414]) {
    box(ctx, vertical(ctx, 199, 582, '#95533e', '#733e34'), x, 199, 23, 383)
    box(ctx, '#bf7956', x + 3, 203, 3, 372)
    box(ctx, '#522f2a', x + 18, 200, 5, 380)
    box(ctx, '#a96544', x - 3, 547, 29, 16)
    line(ctx, '#e6af774f', 1, [[x + 10, 304], [x + 10, 440]])
  }
  box(ctx, '#6a3a32', 66, 252, 348, 8)
  line(ctx, '#cc8558', 1.5, [[66, 255], [414, 255]])
  for (const [x, w] of [[66, 106], [174, 65], [241, 65], [308, 106]]) {
    polygon(ctx, vertical(ctx, 260, 307, '#b45f4b', '#783e3a'), [[x, 260], [x + w, 260], [x + w - 2, 298], [x + w / 2, 304], [x + 2, 298]])
    line(ctx, '#df966b', 1.5, [[x + 5, 293], [x + w / 2, 299], [x + w - 5, 293]])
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

export type BowlArt = 'empty' | 'dry' | 'soup'

export function drawNoodles(ctx: CanvasRenderingContext2D, bowl: BowlArt, toppings: Topping[]) {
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
  oval(ctx, vertical(ctx, 445, 479, '#977457', '#ffedbd'), 292, 462, 60, 17)
  if (bowl === 'empty') return
  if (bowl === 'soup') {
    oval(ctx, '#764637', 292, 462, 60, 17)
    oval(ctx, vertical(ctx, 448, 480, '#aa5e39', '#df9a52'), 292, 464, 58, 16)
    counterCurve(ctx, '#f7b96e', 1.2, [[244, 466], [251, 471], [265, 473], [273, 474]])
    counterCurve(ctx, '#f7b96e', 1.2, [[318, 475], [330, 473], [338, 471], [343, 468]])
  }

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

  if (toppings.includes('pork')) {
    for (const [x, y] of [[275, 451], [282, 456], [289, 461]]) {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(-0.27)
      oval(ctx, '#913729', 0, 0, 16, 7)
      oval(ctx, '#e38967', 0, -1, 14, 5)
      counterCurve(ctx, '#ffd5a1', 1.8, [[-11, 0], [-5, 3], [5, -4], [10, -1]])
      ctx.restore()
    }
  }
  if (toppings.includes('greens')) {
    for (const [x, y, tilt] of [[248, 453, -0.7], [257, 447, -0.15], [265, 453, 0.45]]) {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(tilt)
      oval(ctx, '#30623b', 0, 0, 6, 10)
      oval(ctx, '#85ad50', -1, 0, 4, 8)
      line(ctx, '#deeb92', 2.5, [[0, 0], [1, 9], [3, 15]])
      ctx.restore()
    }
  }
  if (toppings.includes('egg')) {
    ctx.save()
    ctx.translate(317, 454)
    ctx.rotate(-0.22)
    oval(ctx, '#955732', 0, 2, 17, 10)
    oval(ctx, '#fff0c8', 0, 0, 17, 10)
    oval(ctx, '#ee962d', 2, 0, 8, 6.5)
    oval(ctx, '#fbd384', 3, -1, 3, 2)
    ctx.restore()
  }
  if (bowl !== 'soup') return
  for (const [x, y, dx, dy] of [[252, 459, 5, -2], [261, 464, 2, 3], [271, 451, 4, 1], [294, 471, 5, -1], [329, 467, 4, 2], [338, 462, 5, -2]]) {
    line(ctx, '#426b49', 3.2, [[x, y], [x + dx, y + dy]])
    line(ctx, '#91a862', 1.2, [[x, y - 0.7], [x + dx, y + dy - 0.7]])
  }
  oval(ctx, '#a54f38', 277, 471, 5, 2)
  oval(ctx, '#cf704c', 283, 470, 4, 2)
}

export function drawBlanching(ctx: CanvasRenderingContext2D) {
  for (let i = 0; i < 5; i++) {
    const y = 434 + i * 2.5
    counterCurve(ctx, '#ffe290', 2, [[102, y], [120, y + 8], [139, y - 7], [149, y + 1]])
  }
  for (const [x, y, r] of [[99, 432, 3], [110, 425, 4], [145, 432, 2], [134, 421, 2]]) {
    oval(ctx, '#fff4c9bf', x, y, r, r)
  }
}

export function drawPour(ctx: CanvasRenderingContext2D) {
  line(ctx, '#833b21', 9, [[297, 381], [294, 394], [294, 453]])
  line(ctx, '#ffc265', 6, [[297, 381], [294, 394], [294, 453]])
  line(ctx, '#ffedba', 2, [[293, 396], [293, 450]])
  line(ctx, '#534032', 9, [[264, 377], [200, 320]])
  line(ctx, '#d69b6c', 5, [[264, 373], [200, 318]])
  oval(ctx, '#304945', 277, 380, 25, 13)
  oval(ctx, '#ffdb97', 277, 376, 25, 8)
  oval(ctx, '#dc8638', 277, 376, 21, 6)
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
