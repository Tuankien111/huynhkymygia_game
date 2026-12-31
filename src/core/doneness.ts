// Milliseconds in the pot. The cook may lift the noodles at any point along the bar.
export type Doneness = { ready: number; perfectFrom: number; perfectUntil: number; mushy: number; limit: number }
export const doneness: Doneness = { ready: 3000, perfectFrom: 3600, perfectUntil: 4800, mushy: 5700, limit: 7200 }

export type Noodles = 'raw' | 'good' | 'perfect' | 'mushy'

export function noodlesAfter(elapsed: number, { ready, perfectFrom, perfectUntil, mushy }: Doneness): Noodles {
  if (elapsed < ready) return 'raw'
  if (elapsed > mushy) return 'mushy'
  return elapsed >= perfectFrom && elapsed <= perfectUntil ? 'perfect' : 'good'
}
