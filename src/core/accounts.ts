import type { OrderResult } from './customers'
import { ordersPerDay } from './orders'
import { dailyOverhead, startingCash } from './pricing'

export type Statement = {
  opening: number
  sales: number
  tips: number
  repaid: number
  ingredients: number
  overhead: number
  profit: number
  closing: number
}

export function statement(results: readonly OrderResult[], opening: number): Statement {
  const sum = (key: 'sale' | 'tip' | 'repaid' | 'cost') => results.reduce((total, line) => total + line[key], 0)
  const sales = sum('sale')
  const tips = sum('tip')
  const repaid = sum('repaid')
  const ingredients = sum('cost')
  const overhead = results.length === ordersPerDay ? dailyOverhead : 0
  const profit = sales + tips + repaid - ingredients - overhead
  return { opening, sales, tips, repaid, ingredients, overhead, profit, closing: opening + profit }
}

const checkpointKey = 'huynh-ky-my-gia:daily-accounts'
const checkpointVersion = 1

// One bowl Tèo has eaten but not paid for.
export type Debt = { day: number; dish: string; amount: number }
export const totalDebt = (debts: readonly Debt[]) => debts.reduce((total, { amount }) => total + amount, 0)

type Opening = { day: number; cash: number; debts: Debt[] }
type Checkpoint = Omit<Opening, 'debts'> & { version: typeof checkpointVersion; debts?: unknown }

function isCheckpoint(value: unknown): value is Checkpoint {
  return typeof value === 'object' && value !== null &&
    'version' in value && value.version === checkpointVersion &&
    'day' in value && typeof value.day === 'number' && Number.isSafeInteger(value.day) && value.day >= 1 &&
    'cash' in value && typeof value.cash === 'number' && Number.isSafeInteger(value.cash)
}

function isDebt(value: Partial<Debt> | null): value is Debt {
  return !!value && typeof value.dish === 'string' && value.dish.length > 0 && value.dish.length <= 60 &&
    Number.isSafeInteger(value.day) && value.day! >= 1 &&
    Number.isSafeInteger(value.amount) && value.amount! > 0
}

// Checkpoints from before the debt book have no debts. A damaged list costs the debts, not the shop.
function readDebts(value: unknown): Debt[] {
  return Array.isArray(value) && value.length <= 20 && value.every(isDebt) ? value : []
}

export function loadOpening(): Opening {
  try {
    const raw = globalThis.localStorage?.getItem(checkpointKey)
    const checkpoint: unknown = raw ? JSON.parse(raw) : null
    if (isCheckpoint(checkpoint)) {
      return { day: checkpoint.day, cash: checkpoint.cash, debts: readDebts(checkpoint.debts) }
    }
  } catch {
    // The game can start without a readable checkpoint.
  }
  return { day: 1, cash: startingCash, debts: [] }
}

export function saveOpening(day: number, cash: number, debts: readonly Debt[]): void {
  const checkpoint = { version: checkpointVersion, day, cash, debts }
  if (!isCheckpoint(checkpoint)) return

  try {
    globalThis.localStorage?.setItem(checkpointKey, JSON.stringify(checkpoint))
  } catch {
    // The current opening balance remains available in memory.
  }
}
