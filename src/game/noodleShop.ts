import Phaser from 'phaser'
import { useCooking } from '../core/cooking'
import { drawSteamWisp } from './kitchenEffects'
import { dish, drawBlanching, drawNoodles, drawPour, drawShop, pot, SHOP_HEIGHT, SHOP_WIDTH } from './shopArt'
import stall from './noodle-stall.webp'

export { SHOP_HEIGHT, SHOP_WIDTH } from './shopArt'

export class NoodleShop extends Phaser.Scene {
  constructor(private readonly reduceMotion: boolean) {
    super('noodle-shop')
  }

  preload() {
    this.load.image('stall', stall)
  }

  create() {
    const counter = this.textures.createCanvas('counter', SHOP_WIDTH, SHOP_HEIGHT)!
    const counterCtx = counter.getContext()
    counterCtx.drawImage(this.textures.get('stall').getSourceImage() as HTMLImageElement, 0, 0, SHOP_WIDTH, SHOP_HEIGHT)
    // Upgrades are bought at the market, so they cannot change while the scene is up.
    const { upgrades } = useCooking.getState()
    drawShop(counterCtx, upgrades)
    // One opaque layer holds the stall, counter and dish. Copying three full-size layers
    // on every frame stalls browsers without canvas acceleration.
    const view = this.textures.createCanvas('view', SHOP_WIDTH, SHOP_HEIGHT)!
    this.add.image(0, 0, 'view').setOrigin(0)
    const bowlSteam = this.add.container()
    const paintDish = (s: ReturnType<typeof useCooking.getState>) => {
      const ctx = view.getContext()
      ctx.drawImage(counter.getSourceImage() as HTMLCanvasElement, 0, 0)
      const blanching = s.step === 'boiling'
      const empty = s.step === 'menu' || blanching
      const dry = s.step === 'drained' || s.step === 'pouring'
      const noodle = s.noodle ?? 'mi'
      drawNoodles(ctx, empty ? 'empty' : dry ? 'dry' : 'soup', noodle, s, upgrades)
      if (blanching) drawBlanching(ctx, noodle)
      if (s.step === 'pouring') drawPour(ctx)
      view.refresh()
      bowlSteam.setVisible(!empty && !dry)
    }
    paintDish(useCooking.getState())
    const unsubscribe = useCooking.subscribe((state, prev) => {
      if (state.step !== prev.step || state.added !== prev.added || state.noodle !== prev.noodle ||
          state.slices !== prev.slices || state.sauces !== prev.sauces) paintDish(state)
    })
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, unsubscribe)
    this.events.once(Phaser.Scenes.Events.DESTROY, unsubscribe)

    const steam = this.textures.createCanvas('steam', 56, 84)!
    drawSteamWisp(steam.getContext())
    steam.refresh()
    for (const [index, x] of [pot.x * 2, dish.x * 2].entries()) {
      for (const [i, phase] of [.14, .42, .7].entries()) {
        const wisp = this.add.image(x, 0, 'steam').setOrigin(.5, .95)
        if (index === 1) bowlSteam.add(wisp)
        wisp.setFlipX(i === 1)
        const position = (p: number) => {
          wisp.setPosition(x + (i - 1) * (24 + p * 24) + 6 * Math.sin(p * 6),
            ((index ? dish.y : pot.y) * 2 - 20) - p * 112)
            .setScale(.6 + p * .6, .68 + p * .55)
            .setAlpha(Math.sin(Math.PI * p) * .98)
        }
        position(phase)
        if (!this.reduceMotion) this.tweens.addCounter({
          from: 0, to: 1, duration: 2800 + index * 300, repeat: -1,
          onUpdate: tween => position(((tween.getValue() ?? 0) + phase) % 1),
        })
      }
    }
    // Small highlights over the broth and the cat's bell-like exclamation marks.
    for (const [x, y] of [[190, 846], [300, 830], [660, 460], [623, 496]]) {
      const star = this.add.star(x, y, 4, 5, 15, 0xfff997).setStrokeStyle(2, 0xff9e45)
      if (!this.reduceMotion) this.tweens.add({
        targets: star, scale: .4, alpha: .1, duration: 580 + x % 350,
        yoyo: true, repeat: -1, ease: 'Sine.inOut',
      })
    }
  }
}
