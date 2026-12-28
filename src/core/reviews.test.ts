import { describe, expect, it, vi } from 'vitest'
import { guests } from './customers'
import { useCooking } from './cooking'
import { reviewComments } from './reviewComments'
import { averageStars, isDelivery, loadReviews, recordReview, replyLimit, reviewFor, saveReviews, type Review } from './reviews'

describe('customer reviews', () => {
  it('has more than 100 distinct reviews and never reuses a recent comment for that guest', () => {
    const all = Object.values(reviewComments).flatMap(group => Object.values(group).flat())
    expect(all.length).toBeGreaterThan(100)
    expect(new Set(all).size).toBe(all.length)
    let history: Review[] = []
    for (let day = 1; day <= 40; day++) {
      for (const guest of guests) {
        const recent = history.filter(r => r.guestId === guest.id).slice(0, 5)
        history = recordReview(history, guest, 'missed', day)
        expect(reviewComments[guest.id].missed).toContain(history[0].comment)
        expect(recent.map(r => r.comment)).not.toContain(history[0].comment)
      }
    }
    expect(history).toHaveLength(90)
    expect(history[0].day).toBe(40)
  })

  it('stores one reply per review without changing the guest, score or service outcome', () => {
    const get = useCooking.getState
    useCooking.setState(useCooking.getInitialState(), true)
    get().choose('egg', 0)
    get().tick(60000)
    const [first] = get().reviews
    get().nextGuest()
    get().choose('pork', 61000)
    get().tick(120000)
    const [second] = get().reviews
    get().respond(first.id, '  Xin lỗi cô!  ')
    get().respond(first.id, '  ')
    get().respond(first.id, 'x'.repeat(replyLimit + 1))
    expect(get().reviews).toEqual([second, { ...first, reply: 'Xin lỗi cô!' }])
    get().respond(first.id, 'Lần tới cô ghé lại nhé!')
    expect(get().reviews[1].reply).toBe('Lần tới cô ghé lại nhé!')
    get().respond(first.id, null)
    expect(get().reviews).toEqual([second, first])
    expect(get().results).toEqual(['missed', 'missed'])
    useCooking.setState(useCooking.getInitialState(), true)
  })

  it('loads only valid local threads and tolerates blocked storage', () => {
    const reviews = recordReview([], guests[1], 'perfect', 1)
    let raw = ''
    vi.stubGlobal('localStorage', {
      getItem: () => raw,
      setItem: (_: string, value: string) => { raw = value },
    })
    try {
      expect(saveReviews(reviews)).toBe(true)
      expect(loadReviews()).toEqual(reviews)
      raw = JSON.stringify([{ ...reviews[0], guestId: 'unknown' }])
      expect(loadReviews()).toEqual([])
      raw = '{'
      expect(loadReviews()).toEqual([])
      vi.stubGlobal('localStorage', undefined)
      expect(saveReviews(reviews)).toBe(false)
      expect(loadReviews()).toEqual([])
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('assigns the delivery to Chú Tư and rates each resolved order', () => {
    expect(guests.filter(isDelivery).map(guest => guest.name)).toEqual(['Chú Tư'])
    for (const guest of guests) {
      const perfect = reviewFor(guest, 'perfect')
      const served = reviewFor(guest, 'served')
      const missed = reviewFor(guest, 'missed')
      expect([perfect.stars, served.stars, missed.stars]).toEqual([5, 4, 1])
      expect(new Set([perfect.comment, served.comment, missed.comment]).size).toBe(3)
    }
  })

  it('includes timeouts in the average and leaves rounding to the report', () => {
    expect(averageStars([])).toBe(0)
    expect(averageStars(['perfect', 'missed', 'perfect'])).toBeCloseTo(11 / 3)
    expect(averageStars(['served', 'perfect'])).toBe(4.5)
  })
})
