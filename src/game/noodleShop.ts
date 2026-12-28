import Phaser from 'phaser'
import { recipes, useCooking } from '../core/cooking'
import { drawSteamWisp } from './kitchenEffects'
import { drawBlanching, drawNoodles, drawPour, drawShop, SHOP_HEIGHT, SHOP_WIDTH } from './shopArt'
import { guests } from '../core/customers'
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
    drawShop(counterCtx)
    // One opaque layer holds the stall, counter and dish. Copying three full-size layers
    // on every frame stalls browsers without canvas acceleration.
    const view = this.textures.createCanvas('view', SHOP_WIDTH, SHOP_HEIGHT)!
    this.add.image(0, 0, 'view').setOrigin(0)
    const bowlSteam = this.add.container()
    const paintDish = (s: ReturnType<typeof useCooking.getState>) => {
      const ctx = view.getContext()
      ctx.drawImage(counter.getSourceImage() as HTMLCanvasElement, 0, 0)
      const preview = s.step === 'menu' && s.phase === 'ordering'
      const recipe = s.mode === 'practice' ? 'special' : guests[s.guestIndex].recipe
      const empty = (s.step === 'menu' && !preview) || ['ready', 'boiling', 'overdone'].includes(s.step)
      const dry = s.step === 'drained' || s.step === 'pouring'
      drawNoodles(ctx, empty ? 'empty' : dry ? 'dry' : 'soup', preview ? recipes[recipe].needs : s.added)
      if (s.step === 'boiling' || s.step === 'overdone') drawBlanching(ctx)
      if (s.step === 'pouring') drawPour(ctx)
      view.refresh()
      bowlSteam.setVisible(!empty && !dry)
    }
    paintDish(useCooking.getState())
    const unsubscribe = useCooking.subscribe((state, prev) => {
      if (state.step !== prev.step || state.added !== prev.added || state.mode !== prev.mode ||
          state.phase !== prev.phase || state.guestIndex !== prev.guestIndex) paintDish(state)
    })
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, unsubscribe)
    this.events.once(Phaser.Scenes.Events.DESTROY, unsubscribe)

    const steam = this.textures.createCanvas('steam', 56, 84)!
    drawSteamWisp(steam.getContext())
    steam.refresh()
    for (const [index, x] of [232, 690].entries()) {
      for (const [i, phase] of [.14, .42, .7].entries()) {
        const wisp = this.add.image(x, 0, 'steam').setOrigin(.5, .95)
        if (index === 1) bowlSteam.add(wisp)
        wisp.setFlipX(i === 1)
        const position = (p: number) => {
          wisp.setPosition(x + (i - 1) * (24 + p * 24) + 6 * Math.sin(p * 6),
            (index ? 785 : 750) - p * 112)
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
    for (const [x, y] of [[179, 743], [257, 724], [660, 460], [623, 496]]) {
      const star = this.add.star(x, y, 4, 5, 15, 0xfff997).setStrokeStyle(2, 0xff9e45)
      if (!this.reduceMotion) this.tweens.add({
        targets: star, scale: .4, alpha: .1, duration: 580 + x % 350,
        yoyo: true, repeat: -1, ease: 'Sine.inOut',
      })
    }
  }
}
