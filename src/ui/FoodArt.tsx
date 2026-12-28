import { ingredientNames, type Ingredient, type Noodle, type Topping } from '../core/menu'
import { drawFood, type Context } from '../game/foodArt'
import { drawNoodles } from '../game/shopArt'

const images = new Map<string, string>()

// The interface reuses the counter drawings, painted once per picture.
function picture(key: string, width: number, height: number, draw: (c: Context) => void) {
  let url = images.get(key)
  if (!url) {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    draw(canvas.getContext('2d')!)
    url = canvas.toDataURL()
    images.set(key, url)
  }
  return url
}

export function FoodIcon({ item }: { item: Ingredient }) {
  const src = picture(item, 128, 128, c => {
    c.translate(64, 64)
    c.scale(2, 2)
    drawFood(c, item)
  })
  return <img className="food-icon" src={src} alt="" draggable={false} data-food={ingredientNames[item]} />
}

export function Bowl({ noodle, added }: { noodle: Noodle; added: readonly Topping[] }) {
  // Crop the 960 x 1200 counter to its bowl.
  const src = picture([noodle, ...added].join(), 400, 280, c => {
    c.translate(-490, -650)
    drawNoodles(c, 'soup', noodle, added)
  })
  return <img className="bowl" src={src} alt="" />
}
