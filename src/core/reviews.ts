import { guests, type Guest, type OrderResult, type Outcome } from './customers'
import type { Ingredient } from './menu'
import { aftermath, reviewComments, type ReviewLine, type ReviewTone } from './reviewComments'
import type { Attitude } from './troubles'

export const replyLimit = 300
const archiveKey = 'huynh-ky-my-gia:reviews:v1'
const historyLimit = 90

export type Review = {
  id: number
  day: number
  guestId: Guest['id']
  dish: string
  stars: number
  comment: string
  reply: string
}

// Chance in percent of one to five stars. Skill shifts the odds but promises nothing.
export const starOdds: Record<Outcome, readonly [number, number, number, number, number]> = {
  perfect: [13, 12, 15, 25, 35],
  served: [15, 15, 20, 28, 22],
  wrong: [30, 25, 20, 13, 12],
  missed: [65, 20, 10, 3, 2],
}

export function rollStars(outcome: Outcome, random = Math.random, attitude: Attitude = 'plain'): number {
  // A pleased guest keeps the better of two rolls and a grumpy one the worse.
  if (attitude !== 'plain') {
    const rolls = [rollStars(outcome, random), rollStars(outcome, random)]
    return attitude === 'pleased' ? Math.max(...rolls) : Math.min(...rolls)
  }
  let roll = random() * 100
  const index = starOdds[outcome].findIndex(chance => (roll -= chance) < 0)
  return index < 0 ? 5 : index + 1
}

function tones(outcome: Outcome, stars: number): ReviewTone[] {
  if (outcome === 'missed') return [stars > 3 ? 'lucky' : 'missed']
  const tone = stars === 5 ? 'good' : stars > 2 ? 'mild' : 'bad'
  return outcome === 'wrong' && stars < 4 ? ['wrong', tone] : [tone]
}

const textOf = (line: ReviewLine) => typeof line === 'string' ? line : line[0]

function fits(line: ReviewLine, bowl: readonly Ingredient[]) {
  return typeof line === 'string' || (line.slice(1) as Ingredient[]).every(item => bowl.includes(item))
}

type Served = Pick<OrderResult, 'guestId' | 'dish' | 'outcome'> & Partial<Pick<OrderResult, 'choice'>> & {
  contents: readonly Ingredient[]
  attitude?: Attitude
}

export function writeReview(
  history: readonly Review[], served: Served, day: number, random = Math.random,
): Review {
  const { guestId, dish, outcome, contents, choice, attitude } = served
  const stars = outcome === 'missed' ? rollStars(outcome, random) : rollStars(outcome, random, attitude)
  const pool = tones(outcome, stars)
    .flatMap(tone => reviewComments[guestId][tone])
    .filter(line => fits(line, contents))
    .map(textOf)
  const recent = history.filter(r => r.guestId === guestId).slice(0, 5)
  const unused = pool.filter(comment => !recent.some(r => r.comment === comment))
  // Guests who made a scene often write about it.
  const scene = choice && outcome !== 'missed' && stars !== 3 && random() < .5
    ? aftermath[choice][stars > 3 ? 'good' : 'bad'] : null
  const options = scene && !recent.some(r => r.comment === scene) ? [scene] : unused.length ? unused : pool
  const comment = options[Math.floor(random() * options.length)]
  return { id: (history[0]?.id ?? 0) + 1, day, guestId, dish, stars, comment, reply: '' }
}

export function archive(today: readonly Review[], history: readonly Review[]) {
  return [...today, ...history].slice(0, Math.max(today.length, historyLimit))
}

export function averageStars(reviews: readonly Review[]) {
  if (!reviews.length) return 0
  return reviews.reduce((total, review) => total + review.stars, 0) / reviews.length
}

// Reviews saved before guests could order freely have no dish.
const formerDishes: Record<string, string> = { mai: 'Mì trứng', tu: 'Mì xá xíu', minh: 'Mì đặc biệt' }

function validReview(r: Partial<Review> | null): r is Review {
  return !!r && typeof r.id === 'number' && Number.isSafeInteger(r.id) && r.id > 0 &&
    typeof r.day === 'number' && Number.isSafeInteger(r.day) && r.day > 0 &&
    guests.some(guest => guest.id === r.guestId) &&
    typeof r.dish === 'string' && r.dish.length > 0 && r.dish.length <= 60 &&
    typeof r.stars === 'number' && [1, 2, 3, 4, 5].includes(r.stars) &&
    typeof r.comment === 'string' && r.comment.length > 0 && r.comment.length <= 200 &&
    typeof r.reply === 'string' && r.reply.length <= replyLimit
}

export function loadReviews(): Review[] {
  try {
    const data: unknown = JSON.parse(globalThis.localStorage?.getItem(archiveKey) ?? '[]')
    if (!Array.isArray(data) || data.length > historyLimit) return []
    const reviews = data.map(r => r && { ...r, dish: r.dish ?? formerDishes[r.guestId] })
    if (reviews.every(validReview) && reviews.every((r, i) => !i || reviews[i - 1].id > r.id)) return reviews
  } catch {
    // A damaged or inaccessible archive must not block a new shift.
  }
  return []
}

export function saveReviews(reviews: Review[]) {
  try {
    globalThis.localStorage.setItem(archiveKey, JSON.stringify(reviews.slice(0, historyLimit)))
    return true
  } catch {
    return false
  }
}
