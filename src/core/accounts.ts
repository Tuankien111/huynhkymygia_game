import { items, stockLimit, type Stock } from './market'
import type { OrderResult } from './customers'
import { dishes } from './menu'
import { dailyOverhead, priceStep, startingCash, type Prices } from './pricing'
import { staffIds, upgradeIds, type Staff, type UpgradeId } from './shop'

export type Statement = {
  opening: number
  sales: number
  tips: number
  repaid: number
  ingredients: number
  invested: number
  wages: number
  overhead: number
  profit: number
  closing: number
}

type Costs = {
  // Orders in the whole day. The overhead is charged with the last one.
  count: number
  // Paid at the market. Without it, each order carries the cost of its own ingredients.
  spent?: number
  // Paid for equipment and for hiring staff.
  invested?: number
  wages?: number
}

export function statement(
  results: readonly OrderResult[], opening: number, { count, spent, invested = 0, wages = 0 }: Costs,
): Statement {
  const sum = (key: 'sale' | 'tip' | 'repaid' | 'cost') => results.reduce((total, line) => total + line[key], 0)
  const sales = sum('sale')
  const tips = sum('tip')
  const repaid = sum('repaid')
  const ingredients = spent ?? sum('cost')
  const overhead = results.length === count ? dailyOverhead : 0
  const profit = sales + tips + repaid - ingredients - invested - wages - overhead
  return { opening, sales, tips, repaid, ingredients, invested, wages, overhead, profit, closing: opening + profit }
}

const checkpointKey = 'huynh-ky-my-gia:daily-accounts'
const checkpointVersion = 1

// One bowl Tèo has eaten but not paid for.
export type Debt = { day: number; dish: string; amount: number }
export const totalDebt = (debts: readonly Debt[]) => debts.reduce((total, { amount }) => total + amount, 0)

export type Opening = {
  day: number
  cash: number
  debts: Debt[]
  before?: Stock
  stock?: Stock
  spent?: number
  invested?: number
  prices?: Prices
  upgrades?: UpgradeId[]
  staff?: Staff
}
type Checkpoint = Pick<Opening, 'day' | 'cash'> & Record<string, unknown>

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

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const isAmount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0

function readStock(stock: unknown): Stock | undefined {
  if (!isRecord(stock)) return
  // Older shops kept chili and lime apart. They now share one jar.
  const saved: Record<string, unknown> = { ...stock }
  if (isAmount(saved.lime) && isAmount(saved.chili ?? 0)) {
    saved.chili = Math.min(stockLimit, ((saved.chili as number | undefined) ?? 0) + saved.lime)
  }
  const clean: Stock = {}
  for (const item of items) {
    const n = saved[item] ?? 0
    if (!isAmount(n) || n > stockLimit) return
    clean[item] = n
  }
  return clean
}

function readPrices(value: unknown): Prices {
  if (!isRecord(value)) return {}
  return Object.fromEntries(dishes.flatMap(({ name }) => {
    const amount = value[name]
    return isAmount(amount) && amount >= priceStep && amount <= 1_000_000 ? [[name, amount]] : []
  }))
}

const readUpgrades = (value: unknown) => Array.isArray(value) ? upgradeIds.filter(id => value.includes(id)) : []

function readStaff(value: unknown, day: number): Staff {
  if (!isRecord(value)) return {}
  return Object.fromEntries(staffIds.flatMap(id => {
    const hired = value[id]
    return isAmount(hired) && hired >= 1 && hired <= day ? [[id, hired]] : []
  }))
}

export function loadOpening(): Opening {
  try {
    const raw = globalThis.localStorage?.getItem(checkpointKey)
    const checkpoint: unknown = raw ? JSON.parse(raw) : null
    if (isCheckpoint(checkpoint)) {
      const { day, cash, spent, invested } = checkpoint
      const stock = readStock(checkpoint.stock)
      return {
        day, cash, debts: readDebts(checkpoint.debts),
        ...(stock && { before: readStock(checkpoint.before), stock, spent: isAmount(spent) ? spent : 0 }),
        invested: isAmount(invested) ? invested : 0,
        prices: readPrices(checkpoint.prices),
        upgrades: readUpgrades(checkpoint.upgrades),
        staff: readStaff(checkpoint.staff, day),
      }
    }
  } catch {
    // The game can start without a readable checkpoint.
  }
  return { day: 1, cash: startingCash, debts: [] }
}

export function saveOpening(
  { day, cash, debts, before, stock, spent, invested, prices, upgrades, staff }: Opening,
): void {
  const checkpoint = {
    version: checkpointVersion, day, cash, debts, before, stock, spent, invested, prices, upgrades, staff,
  }
  if (!isCheckpoint(checkpoint)) return

  try {
    globalThis.localStorage?.setItem(checkpointKey, JSON.stringify(checkpoint))
  } catch {
    // The current opening balance remains available in memory.
  }
}
