import type { OrderResult } from './customers'
import { ordersPerDay } from './orders'
import { dailyOverhead, startingCash } from './pricing'

export type Statement = {
  opening: number
  sales: number
  tips: number
  ingredients: number
  overhead: number
  profit: number
  closing: number
}

export function statement(results: readonly OrderResult[], opening: number): Statement {
  const sum = (key: 'sale' | 'tip' | 'cost') => results.reduce((total, line) => total + line[key], 0)
  const sales = sum('sale')
  const tips = sum('tip')
  const ingredients = sum('cost')
  const overhead = results.length === ordersPerDay ? dailyOverhead : 0
  const profit = sales + tips - ingredients - overhead
  return { opening, sales, tips, ingredients, overhead, profit, closing: opening + profit }
}

const checkpointKey = 'huynh-ky-my-gia:daily-accounts'
const checkpointVersion = 1

type Opening = { day: number; cash: number }
type Checkpoint = Opening & { version: typeof checkpointVersion }

function isCheckpoint(value: unknown): value is Checkpoint {
  return typeof value === 'object' && value !== null &&
    'version' in value && value.version === checkpointVersion &&
    'day' in value && typeof value.day === 'number' && Number.isSafeInteger(value.day) && value.day >= 1 &&
    'cash' in value && typeof value.cash === 'number' && Number.isSafeInteger(value.cash)
}

export function loadOpening(): Opening {
  try {
    const raw = globalThis.localStorage?.getItem(checkpointKey)
    const checkpoint: unknown = raw ? JSON.parse(raw) : null
    if (isCheckpoint(checkpoint)) return { day: checkpoint.day, cash: checkpoint.cash }
  } catch {
    // The game can start without a readable checkpoint.
  }
  return { day: 1, cash: startingCash }
}

export function saveOpening(day: number, cash: number): void {
  const checkpoint = { version: checkpointVersion, day, cash }
  if (!isCheckpoint(checkpoint)) return

  try {
    globalThis.localStorage?.setItem(checkpointKey, JSON.stringify(checkpoint))
  } catch {
    // The current opening balance remains available in memory.
  }
}
