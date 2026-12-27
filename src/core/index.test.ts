import { afterEach, describe, expect, it } from 'vitest'
import { useGameStore } from './index'

describe('useGameStore', () => {
  afterEach(() => {
    useGameStore.setState(useGameStore.getInitialState(), true)
  })

  it('starts on day 1', () => {
    expect(useGameStore.getState().day).toBe(1)
  })

  it('advances one day at a time', () => {
    const { advanceDay } = useGameStore.getState()

    advanceDay()
    expect(useGameStore.getState().day).toBe(2)

    advanceDay()
    expect(useGameStore.getState().day).toBe(3)
  })

  it('resets to day 1 and can advance again', () => {
    const { advanceDay, reset } = useGameStore.getState()

    advanceDay()
    advanceDay()
    reset()
    expect(useGameStore.getState().day).toBe(1)

    advanceDay()
    expect(useGameStore.getState().day).toBe(2)
  })
})
