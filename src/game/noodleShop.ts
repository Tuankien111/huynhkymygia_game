import Phaser from 'phaser'
import { drawBurnerGlow, drawSteamWisp } from './kitchenEffects'
import { drawLantern, drawShop, SHOP_HEIGHT, SHOP_WIDTH } from './shopArt'

export { SHOP_HEIGHT, SHOP_WIDTH } from './shopArt'

const STEAM_SOURCES = [
  { x: 126, y: 434, rise: 57, scale: 1 },
  { x: 290, y: 445, rise: 39, scale: 0.78 },
]
const STEAM_PHASES = [0.14, 0.42, 0.7]

export class NoodleShop extends Phaser.Scene {
  constructor(private readonly reduceMotion: boolean) {
    super('noodle-shop')
  }

  create() {
    this.paintTexture('shop', SHOP_WIDTH, SHOP_HEIGHT, drawShop)
    this.paintTexture('lantern', 64, 100, drawLantern)
    this.paintTexture('burner-glow', 144, 48, drawBurnerGlow)
    this.paintTexture('steam-wisp', 56, 84, drawSteamWisp)

    this.add.image(0, 0, 'shop').setOrigin(0)
    const burnerGlow = this.add.image(126, 494, 'burner-glow')
    if (!this.reduceMotion) {
      this.tweens.add({
        targets: burnerGlow,
        alpha: 0.84,
        ease: 'Sine.inOut',
        duration: 1450,
        yoyo: true,
        repeat: -1,
      })
    }

    for (const [index, x] of [76, 404].entries()) {
      const lantern = this.add.image(x, 184, 'lantern').setOrigin(0.5, 0)
      if (!this.reduceMotion) {
        const angle = index === 0 ? -2 : 2
        lantern.setAngle(angle)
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

    for (const { x, y, rise, scale } of STEAM_SOURCES) {
      for (const [index, phase] of STEAM_PHASES.entries()) {
        const direction = index === 1 ? -1 : 1
        const wisp = this.add.image(x, y, 'steam-wisp').setOrigin(0.5, 0.95)
        wisp.setFlipX(direction < 0)

        const positionSteam = (progress: number) => {
          // The hot plume fans outward and dissipates as it rises.
          const drift = direction * progress * (9 + index * 4)
          wisp
            .setPosition(x + drift + Math.sin(progress * Math.PI) * (index - 1) * 5, y - progress * rise)
            .setScale(scale * (0.42 + progress * 0.67), scale * (0.34 + progress * 0.29))
            .setAlpha(Math.sin(Math.PI * progress) * (0.88 - progress * 0.38))
        }
        positionSteam(phase)

        if (!this.reduceMotion) {
          this.tweens.addCounter({
            from: 0,
            to: 1,
            duration: 3400 + rise * 9,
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
    if (this.textures.exists(key)) return
    const texture = this.textures.createCanvas(key, width, height)
    if (!texture) throw new Error(`Unable to create shop texture "${key}"`)
    paint(texture.getContext())
    texture.refresh()
  }
}
