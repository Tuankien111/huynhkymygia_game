import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useCooking } from './cooking'
import { guests, type Outcome } from './customers'
import { dishes, type Ingredient } from './menu'
import { comebacks, quickReplies, toneOf, type ReplyTone } from './comebacks'
import { aftermath, noodleComments, priceComments, reviewComments, type ReviewLine } from './reviewComments'
import {
  archive, averageStars, canReply, loadReviews, replyLimit, rollStars, saveReviews, starOdds, talkLimit, writeReview, type Review,
} from './reviews'
import { missOrder, resetKitchen, serve } from './testKitchen'
import type { Attitude } from './troubles'

const get = useCooking.getState
const outcomes = Object.keys(starOdds) as Outcome[]
const text = (line: ReviewLine) => typeof line === 'string' ? line : line[0]
const review = (id: number, stars: number): Review =>
  ({ id, day: 1, guestId: 'mai', dish: 'Mì trứng', stars, comment: 'Ngon.', thread: [] })
beforeEach(resetKitchen)

describe('customer reviews', () => {
  it('keeps more than 150 distinct lines and enough general ones for any bowl', () => {
    const all = [
      ...Object.values(reviewComments).flatMap(group => Object.values(group).flat().map(text)),
      ...Object.values(aftermath).flatMap(({ good, bad }) => [good, bad]),
      ...Object.values(noodleComments).flatMap(({ raw, mushy }) => [...raw, ...mushy]),
      ...priceComments,
    ]
    expect(all.length).toBeGreaterThan(350)
    expect(new Set(all).size).toBe(all.length)
    for (const group of Object.values(reviewComments)) {
      for (const tone of ['good', 'mild', 'bad', 'missed'] as const) {
        expect(group[tone].filter(line => typeof line === 'string').length).toBeGreaterThan(5)
      }
    }
  })

  it('favours good cooking and never forgives a guest who walked out', () => {
    for (const outcome of outcomes) {
      expect(starOdds[outcome].reduce((a, b) => a + b)).toBe(100)
      const possible = starOdds[outcome].filter(chance => chance > 0).length
      expect(new Set(Array.from({ length: 100 }, (_, i) => rollStars(outcome, () => i / 100))).size).toBe(possible)
    }
    const mean = (outcome: Outcome) => starOdds[outcome].reduce((sum, chance, i) => sum + chance * (i + 1), 0)
    expect(mean('perfect')).toBeGreaterThan(mean('served'))
    for (const bad of ['raw', 'mushy', 'missed', 'wrong'] as const) expect(mean('served')).toBeGreaterThan(mean(bad))
    expect(starOdds.wrong.slice(2)).toEqual([0, 0, 0])
  })

  it('tilts the stars by attitude without removing any score', () => {
    const average = (attitude: Attitude) => {
      let total = 0
      const seen = new Set<number>()
      for (let a = 0; a < 50; a++) for (let b = 0; b < 50; b++) {
        const rolls = [a / 50, b / 50]
        const stars = rollStars('served', () => rolls.shift()!, attitude)
        seen.add(stars)
        total += stars
      }
      expect(seen.size).toBe(5)
      return total
    }
    expect(average('pleased')).toBeGreaterThan(average('plain'))
    expect(average('plain')).toBeGreaterThan(average('grumpy'))
  })

  it('may write about the scene, but never about one that ended without a bowl', () => {
    const served = { guestId: 'teo', dish: 'Mì trứng', choice: 'teo-book', contents: ['mi', 'egg', 'greens'] } as const
    const lines = Object.values(aftermath['teo-book'])
    const write = (outcome: Outcome) => Array.from({ length: 200 }, () => writeReview([], { ...served, outcome }, 1).comment)
    expect(write('perfect').some(comment => lines.includes(comment))).toBe(true)
    expect(write('missed').some(comment => lines.includes(comment))).toBe(false)
  })

  it('never praises an ingredient that was not in the bowl or repeats a recent line', () => {
    let history: Review[] = []
    for (let i = 0; i < 1500; i++) {
      const guest = guests[i % guests.length]
      const dish = dishes[i % 7]
      const outcome = (['perfect', 'served', 'missed'] as const)[i % 3]
      const contents: Ingredient[] = [dish.noodle, ...dish.needs]
      const recent = history.filter(r => r.guestId === guest.id).slice(0, 5).map(r => r.comment)
      const next = writeReview(history, { guestId: guest.id, dish: dish.name, outcome, contents }, 1)
      const line = Object.values(reviewComments[guest.id]).flat().find(item => text(item) === next.comment)!
      if (typeof line !== 'string') expect(contents).toEqual(expect.arrayContaining(line.slice(1)))
      if (!(outcome === 'missed' && next.stars > 3)) expect(recent).not.toContain(next.comment)
      history = archive([next], history)
    }
    expect(history).toHaveLength(90)
    expect(history[0].id).toBe(1500)
  })

  it('complains about the noodles or a steep price when that is what went wrong', () => {
    const served = { guestId: 'mai', dish: 'Mì trứng', contents: ['mi', 'egg', 'greens'] } as const
    const low = () => .01
    expect(noodleComments.mai.raw).toContain(writeReview([], { ...served, outcome: 'raw' }, 1, low).comment)
    expect(noodleComments.mai.mushy).toContain(writeReview([], { ...served, outcome: 'mushy' }, 1, low).comment)
    expect(priceComments).toContain(writeReview([], { ...served, outcome: 'served', steep: true }, 1, low).comment)
  })

  it('hides reviews during the day and shows all of them when it closes', () => {
    let now = serve(0)
    for (let i = 1; i < 5; i++) {
      expect(get().reviews).toEqual([])
      expect(get().sealed).toHaveLength(i)
      get().nextGuest()
      now = i === 3 ? missOrder(now + 1) : serve(now + 1)
    }
    get().nextGuest()
    expect(get()).toMatchObject({ phase: 'summary', sealed: [] })
    expect(get().reviews.map(r => r.id)).toEqual([5, 4, 3, 2, 1])
    expect(get().reviews.map(r => r.dish).reverse()).toEqual(get().orders.map(order => order.dish))
  })

  it('lets the guest answer back to every reply', () => {
    const [second, first] = [review(2, 1), review(1, 4)]
    useCooking.setState({ reviews: [second, first] })
    const thread = () => get().reviews[1].thread
    get().respond(1, '  Mắc gì chê?  ')
    get().respond(1, '  ')
    get().respond(1, 'x'.repeat(replyLimit + 1))
    expect(thread()).toHaveLength(2)
    expect(thread()[0]).toEqual({ from: 'owner', text: 'Mắc gì chê?' })
    expect(comebacks.mai.sassy).toContain(thread()[1].text)

    get().respond(1, 'Thì sao nè!')
    expect(new Set(thread().map(({ text }) => text)).size).toBe(4)
    get().revise(1, 'Dạ quán xin lỗi cô!')
    expect(thread()).toHaveLength(4)
    expect(comebacks.mai.sorry).toContain(thread()[3].text)
    get().revise(1, null)
    expect(thread()).toHaveLength(2)

    for (let i = 0; i < 9; i++) get().respond(1, 'Alo ' + i)
    expect(thread()).toHaveLength(talkLimit * 2)
    expect(canReply(get().reviews[1])).toBe(false)
    get().revise(1, 'Câu cuối nè')
    expect(thread()).toHaveLength(talkLimit * 2)
    expect(get().reviews[0]).toEqual(second)
    expect(get().reviews[1]).toMatchObject({ stars: 4, comment: 'Ngon.' })
  })

  it('hears the tone of every suggested reply', () => {
    for (const [tone, { lines }] of Object.entries(quickReplies)) for (const line of lines) expect(toneOf(line)).toBe(tone)
    expect(toneOf('Quán mở cửa lúc sáu giờ')).toBe('plain')
    for (const group of Object.values(comebacks)) for (const tone of ['sorry', 'thanks', 'sassy', 'plain'] as ReplyTone[]) {
      expect(group[tone].length).toBeGreaterThan(1)
    }
  })

  it('loads valid threads, keeps ones from the fixed menu and tolerates blocked storage', () => {
    const reviews = [review(2, 3), review(1, 2)]
    let raw = ''
    vi.stubGlobal('localStorage', { getItem: () => raw, setItem: (_: string, value: string) => { raw = value } })
    try {
      expect(saveReviews(reviews)).toBe(true)
      expect(loadReviews()).toEqual(reviews)
      raw = '[{"id":1,"day":1,"guestId":"tu","stars":4,"comment":"Giao ổn.","reply":"Cảm ơn chú"}]'
      expect(loadReviews()).toEqual([
        {
          id: 1, day: 1, guestId: 'tu', dish: 'Mì xá xíu', stars: 4, comment: 'Giao ổn.',
          thread: [{ from: 'owner', text: 'Cảm ơn chú' }],
        },
      ])
      for (const bad of [{ guestId: 'unknown' }, { stars: 2.5 }, { stars: 6 }, { comment: '' }, { thread: [{ from: 'cat', text: 'Meo' }] }]) {
        raw = JSON.stringify([{ ...review(1, 3), ...bad }])
        expect(loadReviews()).toEqual([])
      }
      for (raw of ['{', '{}', '[null]']) expect(loadReviews()).toEqual([])
      vi.stubGlobal('localStorage', undefined)
      expect(saveReviews(reviews)).toBe(false)
      expect(loadReviews()).toEqual([])
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('leaves rounding to the report', () => {
    expect(averageStars([])).toBe(0)
    expect(averageStars([review(3, 5), review(2, 1), review(1, 5)])).toBeCloseTo(11 / 3)
  })
})
