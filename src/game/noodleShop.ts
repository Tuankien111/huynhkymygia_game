import Phaser from 'phaser'
import { drawLantern, drawShop, drawSteam, SHOP_HEIGHT, SHOP_WIDTH } from './shopArt'

export { SHOP_HEIGHT, SHOP_WIDTH } from './shopArt'

const STEAM_SOURCES = [
  { x: 126, y: 434, rise: 77 },
  { x: 290, y: 445, rise: 54 },
]

export class NoodleShop extends Phaser.Scene {
  constructor(private readonly reduceMotion: boolean) {
    super('noodle-shop')
  }

  create() {
    this.paintTexture('shop', SHOP_WIDTH, SHOP_HEIGHT, drawShop)
    this.paintTexture('lantern', 64, 100, drawLantern)
    this.paintTexture('steam', 48, 48, drawSteam)

    this.add.image(0, 0, 'shop').setOrigin(0)

    for (const [index, x] of [76, 404].entries()) {
      const angle = index === 0 ? -2 : 2
      const lantern = this.add.image(x, 184, 'lantern').setOrigin(0.5, 0).setAngle(angle)
      if (!this.reduceMotion) {
        this.tweens.add({
          targets: lantern,
          angle: -angle,
          ease: 'Sine.inOut',
          duration: 2000 + index * 320,
          yoyo: true,
          repeat: -1,
        })
      }
    }

    for (const { x, y, rise } of STEAM_SOURCES) {
      for (let index = 0; index < 4; index++) {
        const puff = this.add.image(x, y, 'steam')
        const phase = index / 4
        const positionSteam = (progress: number) => {
          puff
            .setPosition(x + Math.sin(progress * 5 + index) * progress * 18, y - progress * rise)
            .setScale(0.32 + progress * 0.58, 0.39 + progress * 0.65)
            .setAlpha(Math.sin(Math.PI * progress) * 0.56)
        }
        positionSteam(this.reduceMotion ? phase + 0.12 : phase)

        if (!this.reduceMotion) {
          // Offset each cycle so the steam rises continuously from the broth.
          this.tweens.addCounter({
            from: 0,
            to: 1,
            duration: 3200,
            repeat: -1,
            onUpdate: (tween) => positionSteam(((tween.getValue() ?? 0) + phase) % 1),
          })
        }
      }
    }
  }

  private paintTexture(
    key: string,
    width: number,
    height: number,
    paint: (context: CanvasRenderingContext2D) => void,
  ) {
    const texture = this.textures.createCanvas(key, width, height)
    if (!texture) throw new Error(`Unable to create shop texture "${key}"`)
    paint(texture.getContext())
    texture.refresh()
  }
}
