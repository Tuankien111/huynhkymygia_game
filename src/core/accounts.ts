import { guests, type Outcome } from './customers'
import { dailyOverhead, perfectTip, prices, startingCash, type OrderLine, type Statement } from './pricing'

export function statement(results: readonly Outcome[], opening: number): Statement {
  const lines: OrderLine[] = []
  let sales = 0
  let tips = 0
  let ingredients = 0

  for (const [index, { recipe }] of guests.entries()) {
    const outcome = results[index]
    if (outcome === undefined) continue

    const { price, cost } = prices[recipe]
    const sale = outcome === 'missed' ? 0 : price
    const tip = outcome === 'perfect' ? perfectTip : 0
    lines.push({ recipe, outcome, sale, tip, cost, net: sale + tip - cost })
    sales += sale
    tips += tip
    ingredients += cost
  }

  const overhead = lines.length === guests.length ? dailyOverhead : 0
  const profit = sales + tips - ingredients - overhead
  return { opening, lines, sales, tips, ingredients, overhead, profit, closing: opening + profit }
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
