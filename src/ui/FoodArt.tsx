import {
  ingredientNames, sauces, type Ingredient, type Meat, type Noodle, type Sauce,
} from '../core/menu'
import { useCooking } from '../core/cooking'
import { drawBlock, drawFood, drawSauce, type Context } from '../game/foodArt'
import { dish, drawNoodles, type BowlContents } from '../game/shopArt'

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

const isSauce = (item: Ingredient | Sauce): item is Sauce => item in sauces
export const itemName = (item: Ingredient | Sauce) => isSauce(item) ? sauces[item] : ingredientNames[item]

export function FoodIcon({ item }: { item: Ingredient | Sauce }) {
  const src = picture(item, 128, 128, c => {
    c.translate(64, 64)
    c.scale(2, 2)
    c.lineCap = c.lineJoin = 'round'
    if (isSauce(item)) drawSauce(c, item)
    else drawFood(c, item)
  })
  return <img className="food-icon" src={src} alt="" draggable={false} data-food={itemName(item)} />
}

export function MeatBlock({ meat, left }: { meat: Meat; left: number }) {
  const src = picture(`block ${meat} ${left}`, 260, 100, c => {
    c.translate(120, 50)
    c.scale(2, 2)
    c.lineCap = c.lineJoin = 'round'
    drawBlock(c, meat, left)
  })
  return <img src={src} alt="" draggable={false} />
}

export function Bowl({ noodle, ...contents }: { noodle: Noodle } & BowlContents) {
  const owned = useCooking(s => s.upgrades)
  // Crop the 960 x 1200 counter to its bowl.
  const src = picture(JSON.stringify([noodle, contents, owned]), 480, 360, c => {
    c.translate(240 - dish.x * 2, 185 - dish.y * 2)
    drawNoodles(c, 'soup', noodle, contents, owned)
  })
  return <img className="bowl" src={src} alt="" />
}
