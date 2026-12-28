import { guests, type Guest, type Outcome } from './customers'
import { reviewComments } from './reviewComments'

export function isDelivery(guest: Guest) {
  return guest.id === 'tu'
}

const stars = { perfect: 5, served: 4, missed: 1 } as const
export const replyLimit = 300
const archiveKey = 'huynh-ky-my-gia:reviews:v1'
const historyLimit = 90

export type Review = {
  id: number
  day: number
  guestId: Guest['id']
  stars: number
  comment: string
  reply: string
}

export function reviewFor(guest: Guest, outcome: Outcome, history: readonly Review[] = []) {
  const pool = reviewComments[guest.id][outcome]
  const recent = history.filter(r => r.guestId === guest.id).slice(0, 5)
  const options = pool.filter(comment => !recent.some(r => r.comment === comment))
  const comment = options[Math.floor(Math.random() * options.length)]
  return { stars: stars[outcome], comment }
}

export function recordReview(history: Review[], guest: Guest, outcome: Outcome, day: number): Review[] {
  const review = {
    ...reviewFor(guest, outcome, history),
    guestId: guest.id, day, id: (history[0]?.id ?? 0) + 1, reply: '',
  }
  return [review, ...history.slice(0, historyLimit - 1)]
}

export function averageStars(results: readonly Outcome[]) {
  if (!results.length) return 0
  return results.reduce((total, result) => total + stars[result], 0) / results.length
}

function validReview(r: Partial<Review> | null): r is Review {
  return !!r && typeof r.id === 'number' && Number.isSafeInteger(r.id) && r.id > 0 &&
    typeof r.day === 'number' && Number.isSafeInteger(r.day) && r.day > 0 &&
    guests.some(guest => guest.id === r.guestId) &&
    typeof r.stars === 'number' && [1, 4, 5].includes(r.stars) &&
    typeof r.comment === 'string' && r.comment.length > 0 && r.comment.length <= 200 &&
    typeof r.reply === 'string' && r.reply.length <= replyLimit
}

export function loadReviews(): Review[] {
  try {
    const data: unknown = JSON.parse(globalThis.localStorage?.getItem(archiveKey) ?? '[]')
    if (Array.isArray(data) && data.length <= historyLimit && data.every(validReview) &&
        data.every((r, i) => !i || data[i - 1].id > r.id)) return data
  } catch {
    // A damaged or inaccessible archive must not block a new shift.
  }
  return []
}

export function saveReviews(reviews: Review[]) {
  try {
    globalThis.localStorage.setItem(archiveKey, JSON.stringify(reviews))
    return true
  } catch {
    return false
  }
}
