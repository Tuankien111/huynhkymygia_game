export function drawBurnerGlow(ctx: CanvasRenderingContext2D) {
  ctx.save()
  ctx.translate(72, 24)
  ctx.scale(3, 1)
  const spill = ctx.createRadialGradient(0, 0, 0, 0, 0, 24)
  spill.addColorStop(0, '#ffb45883')
  spill.addColorStop(0.38, '#f69b414d')
  spill.addColorStop(0.72, '#ef91321b')
  spill.addColorStop(1, '#ef913200')
  ctx.fillStyle = spill
  ctx.fillRect(-24, -24, 48, 48)
  ctx.restore()

  ctx.save()
  ctx.translate(72, 24)
  ctx.scale(7, 1)
  const heat = ctx.createRadialGradient(0, 0, 0, 0, 0, 5)
  heat.addColorStop(0, '#ffe2a4e0')
  heat.addColorStop(0.38, '#ffc475b8')
  heat.addColorStop(0.72, '#ff9f4160')
  heat.addColorStop(1, '#ff9f4100')
  ctx.fillStyle = heat
  ctx.fillRect(-5, -5, 10, 10)
  ctx.restore()
}

export function drawSteamWisp(ctx: CanvasRenderingContext2D) {
  const mist = ctx.createLinearGradient(0, 4, 0, 80)
  mist.addColorStop(0, '#fff1ce00')
  mist.addColorStop(0.28, '#fff1ce62')
  mist.addColorStop(0.64, '#fff1ceb8')
  mist.addColorStop(0.88, '#fff1ce81')
  mist.addColorStop(1, '#fff1ce00')
  ctx.fillStyle = mist

  ctx.beginPath()
  ctx.moveTo(28, 80)
  ctx.bezierCurveTo(10, 67, 18, 56, 26, 49)
  ctx.bezierCurveTo(36, 39, 13, 36, 14, 22)
  ctx.bezierCurveTo(15, 13, 24, 8, 37, 4)
  ctx.bezierCurveTo(23, 12, 22, 21, 27, 26)
  ctx.bezierCurveTo(36, 35, 50, 42, 37, 55)
  ctx.bezierCurveTo(30, 62, 24, 69, 28, 80)
  ctx.fill()
}
