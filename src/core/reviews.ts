import { answer } from './comebacks'
import { guests, isLost, type Guest, type OrderResult, type Outcome } from './customers'
import type { Ingredient } from './menu'
import { aftermath, noodleComments, priceComments, reviewComments, type ReviewLine, type ReviewTone } from './reviewComments'
import type { Attitude } from './troubles'

export const replyLimit = 300
// How many times the owner may answer the same guest.
export const talkLimit = 4
const archiveKey = 'huynh-ky-my-gia:reviews:v1'
const historyLimit = 90

export type Message = { from: 'owner' | 'guest'; text: string }
export type Review = {
  id: number
  day: number
  guestId: Guest['id']
  dish: string
  stars: number
  comment: string
  // The owner's replies, each followed by the guest's answer.
  thread: Message[]
}

// Chance in percent of one to five stars. Skill shifts the odds but promises nothing,
// except that a guest who walks out over a wrong bowl always takes stars away.
export const starOdds: Record<Outcome, readonly [number, number, number, number, number]> = {
  perfect: [4, 6, 15, 30, 45],
  served: [8, 12, 25, 32, 23],
  raw: [40, 32, 18, 7, 3],
  mushy: [35, 33, 20, 8, 4],
  wrong: [80, 20, 0, 0, 0],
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
  if (outcome === 'wrong') return ['wrong']
  return [stars === 5 ? 'good' : stars > 2 ? 'mild' : 'bad']
}

const textOf = (line: ReviewLine) => typeof line === 'string' ? line : line[0]

function fits(line: ReviewLine, bowl: readonly Ingredient[]) {
  return typeof line === 'string' || (line.slice(1) as Ingredient[]).every(item => bowl.includes(item))
}

type Served = Pick<OrderResult, 'guestId' | 'dish' | 'outcome'> & Partial<Pick<OrderResult, 'choice'>> & {
  contents: readonly Ingredient[]
  attitude?: Attitude
  // A wrong bowl was replaced, so the guest forgives everything else.
  remade?: boolean
  // The board price upset the guest.
  steep?: boolean
}

export function writeReview(
  history: readonly Review[], served: Served, day: number, random = Math.random,
): Review {
  const { guestId, dish, outcome, contents, choice, attitude, remade, steep } = served
  const forgiven = remade && (outcome === 'perfect' || outcome === 'served')
  const stars = forgiven ? 5 : rollStars(outcome, random, isLost(outcome) ? 'plain' : attitude)
  const badNoodles = (outcome === 'raw' || outcome === 'mushy') && stars < 5
  const pool = badNoodles ? noodleComments[guestId][outcome] : tones(outcome, stars)
    .flatMap(tone => reviewComments[guestId][tone])
    .filter(line => fits(line, contents))
    .map(textOf)
  const recent = history.filter(r => r.guestId === guestId).slice(0, 5)
  const isNew = (comment: string) => !recent.some(r => r.comment === comment)
  const unused = pool.filter(isNew)
  const complaints = priceComments.filter(isNew)
  // Guests who made a scene often write about it.
  const scene = choice && !isLost(outcome) && !badNoodles && stars !== 3 && random() < .5
    ? aftermath[choice][stars > 3 ? 'good' : 'bad'] : null
  const options = steep && !badNoodles && stars < 4 && complaints.length ? complaints
    : scene && isNew(scene) ? [scene] : unused.length ? unused : pool
  const comment = options[Math.floor(random() * options.length)]
  return { id: (history[0]?.id ?? 0) + 1, day, guestId, dish, stars, comment, thread: [] }
}

const repliesIn = (thread: readonly Message[]) => thread.filter(({ from }) => from === 'owner').length
export const canReply = (review: Review) => repliesIn(review.thread) < talkLimit

// The guest always answers back, whatever the owner says.
export function reply(review: Review, text: string, random = Math.random): Review {
  const message = text.trim()
  if (!message || message.length > replyLimit || !canReply(review)) return review
  const said = review.thread.map(line => line.text)
  const comeback = answer(review.guestId, message, said, random)
  return { ...review, thread: [...review.thread, { from: 'owner', text: message }, { from: 'guest', text: comeback }] }
}

// Takes back the owner's last reply and the answer to it.
export function unsay(review: Review): Review {
  const last = review.thread.map(({ from }) => from).lastIndexOf('owner')
  return last < 0 ? review : { ...review, thread: review.thread.slice(0, last) }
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

function validMessage(message: Partial<Message> | null): message is Message {
  return !!message && (message.from === 'owner' || message.from === 'guest') &&
    typeof message.text === 'string' && message.text.length > 0 && message.text.length <= replyLimit
}

function validReview(r: Partial<Review> | null): r is Review {
  return !!r && typeof r.id === 'number' && Number.isSafeInteger(r.id) && r.id > 0 &&
    typeof r.day === 'number' && Number.isSafeInteger(r.day) && r.day > 0 &&
    guests.some(guest => guest.id === r.guestId) &&
    typeof r.dish === 'string' && r.dish.length > 0 && r.dish.length <= 60 &&
    typeof r.stars === 'number' && [1, 2, 3, 4, 5].includes(r.stars) &&
    typeof r.comment === 'string' && r.comment.length > 0 && r.comment.length <= 200 &&
    Array.isArray(r.thread) && r.thread.length <= talkLimit * 2 && r.thread.every(validMessage)
}

// Guests used to stay silent, so older reviews hold a single reply instead of a thread.
function upgrade({ reply: former, ...review }: Partial<Review> & { reply?: unknown }) {
  return {
    ...review,
    dish: review.dish ?? formerDishes[review.guestId!],
    thread: review.thread ?? (former ? [{ from: 'owner', text: former }] : []),
  } as Partial<Review>
}

export function loadReviews(): Review[] {
  try {
    const data: unknown = JSON.parse(globalThis.localStorage?.getItem(archiveKey) ?? '[]')
    if (!Array.isArray(data) || data.length > historyLimit) return []
    const reviews = data.map(r => r && upgrade(r))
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
