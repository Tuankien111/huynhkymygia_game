import { describe, expect, it } from 'vitest'
import { guests } from './customers'
import { averageStars, isDelivery, reviewFor } from './reviews'

describe('customer reviews', () => {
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
