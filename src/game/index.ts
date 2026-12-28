import Phaser from 'phaser'
import { NoodleShop, SHOP_HEIGHT, SHOP_WIDTH } from './noodleShop'

export function mountGame(host: HTMLElement): () => void {
  const surface = host.ownerDocument.createElement('div')
  Object.assign(surface.style, {
    width: '100%',
    height: '100%',
    aspectRatio: `${SHOP_WIDTH} / ${SHOP_HEIGHT}`,
    overflow: 'hidden',
    background: '#ffeece',
  })
  host.appendChild(surface)

  const canvas = host.ownerDocument.createElement('canvas')
  canvas.style.display = 'block'
  canvas.setAttribute('role', 'img')
  canvas.setAttribute('aria-label', 'Tiệm mì Huỳnh Ký Mỳ Gia')
  const reduceMotion = host.ownerDocument.defaultView
    ?.matchMedia('(prefers-reduced-motion: reduce)').matches ?? false
  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    parent: surface,
    canvas,
    width: SHOP_WIDTH,
    height: SHOP_HEIGHT,
    backgroundColor: '#ffeece',
    audio: { noAudio: true },
    // Steam and sparkles look the same at 30 fps, leaving slower phones time for input.
    fps: { limit: 30 },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      expandParent: false,
    },
    scene: new NoodleShop(reduceMotion),
  })

  // On rotation Phaser may have read the new bounds but still use the old canvas size.
  const observer = new ResizeObserver(() => {
    if (!game.isBooted) return
    game.scale.getParentBounds()
    game.scale.refresh()
  })
  observer.observe(surface)

  let disposed = false
  return () => {
    if (disposed) return
    disposed = true
    observer.disconnect()
    game.destroy(true)
    // Phaser completes destruction on its next frame.
    surface.remove()
  }
}
