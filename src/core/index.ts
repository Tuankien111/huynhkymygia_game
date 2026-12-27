import { create } from 'zustand'

type GameState = {
  day: number
  advanceDay: () => void
  reset: () => void
}

const initialDay = 1

export const useGameStore = create<GameState>()((set) => ({
  day: initialDay,
  advanceDay: () => set(({ day }) => ({ day: day + 1 })),
  reset: () => set({ day: initialDay }),
}))
