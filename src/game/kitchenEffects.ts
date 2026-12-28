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
