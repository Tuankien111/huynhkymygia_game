import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadOpening } from './accounts'
import { closing, useCooking } from './cooking'
import { guestById } from './customers'
import { calmDays, guestCount, hasStar, lineup, patienceFor, rushChance } from './levels'
import { items } from './market'
import { listPrice, menuPrice, orderPrice, priceRange } from './pricing'
import { bowlCount, nextPayday, payroll, potDoneness, staffRoles, upgrades } from './shop'
import { cook, dishNamed, handOver, resetKitchen, serve, testOrders } from './testKitchen'

const get = useCooking.getState
const pantry = (count = 9) => Object.fromEntries(items.map(item => [item, count]))
const saved = new Map<string, string>()

// A stocked shop halfway through the given day, serving the usual test orders.
function open(day: number, extra: Partial<ReturnType<typeof get>> = {}) {
  useCooking.setState({
    ...useCooking.getInitialState(), day, stock: pantry(), shopping: false, orders: testOrders, cash: 100_000_000, ...extra,
  }, true)
}

beforeEach(() => {
  saved.clear()
  vi.stubGlobal('localStorage', {
    setItem: (key: string, value: string) => saved.set(key, value), getItem: (key: string) => saved.get(key) ?? null,
  })
  open(1)
})
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

describe('levels', () => {
  it('starts with 10 and 14 guests and keeps growing to a limit', () => {
    expect([1, 2].map(guestCount)).toEqual([10, 14])
    for (let day = 2; day < 90; day++) expect(guestCount(day)).toBeGreaterThanOrEqual(guestCount(day - 1))
    expect(guestCount(11) - guestCount(10)).toBe(1)
    expect(guestCount(90)).toBe(40)
  })

  it('stays calm for ten days and then hurries', () => {
    const mai = guestById('mai')
    expect(rushChance(calmDays)).toBe(0)
    expect(hasStar(calmDays)).toBe(false)
    expect(patienceFor(mai, calmDays)).toBeGreaterThan(mai.patienceMs)
    expect(patienceFor(mai, 11)).toBeLessThan(mai.patienceMs)
    expect(patienceFor(mai, 50)).toBeLessThan(patienceFor(mai, 20))
    expect(patienceFor(mai, 50, true)).toBeLessThan(patienceFor(mai, 50))
    expect(lineup(11).filter(({ id }) => id === 'star')).toHaveLength(1)
    expect(lineup(12).filter(({ id }) => id === 'star')).toHaveLength(0)
  })

  it('starts the clock on arrival only after the calm days', () => {
    open(10, { shopping: true })
    get().openShop(1_000)
    expect(get()).toMatchObject({ phase: 'ordering', deadline: null })
    open(11, { shopping: true })
    get().openShop(1_000)
    const { deadline, patience } = get()
    expect(deadline).toBe(1_000 + patience)
    get().practice()
    expect(get().mode).toBe('shift')
    get().choose(get().orders[0].noodle, 2_000)
    expect(get()).toMatchObject({ phase: 'cooking', deadline })
    get().tick(deadline!)
    expect(get().results[0]).toMatchObject({ outcome: 'missed' })
    get().nextGuest(90_000)
    expect(get().deadline).toBe(90_000 + get().patience)
  })
})

describe('the sink', () => {
  it('asks for clean bowls once every bowl has been eaten from', () => {
    open(1, { orders: Array(6).fill(testOrders[0]) })
    let now = 0
    for (let i = 0; i < 4; i++) {
      expect(get()).toMatchObject({ clean: 4 - i, dirty: i })
      now = serve(now)
      get().nextGuest()
    }
    get().choose('mi', now)
    expect(get()).toMatchObject({ step: 'menu', phase: 'ordering', clean: 0, dirty: 4, stock: { mi: 5 } })
    expect(get().hint).toContain('Hết tô sạch')
    get().wash()
    expect(get()).toMatchObject({ clean: 1, dirty: 3 })
    get().choose('mi', now)
    expect(get()).toMatchObject({ step: 'boiling', clean: 0 })
    get().wash()
    expect(get()).toMatchObject({ clean: 1, dirty: 2 })
  })

  it('sends deliveries out in a box and discarded bowls to the sink', () => {
    open(1, { orders: [testOrders[1]] })
    cook(0)
    get().restart()
    expect(get()).toMatchObject({ clean: 3, dirty: 1, messy: true })
    get().wipe()
    expect(get().messy).toBe(false)
    serve(0)
    expect(get().results[0].outcome).toBe('perfect')
    expect(get()).toMatchObject({ clean: 3, dirty: 1 })
    // Noodles thrown away in the pot never dirty a bowl.
    get().nextGuest()
    open(1)
    get().choose('mi', 0)
    get().restart()
    expect(get()).toMatchObject({ clean: 4, dirty: 0, messy: false })
  })
})

describe('the cutting board', () => {
  it('uses up a portion every three slices and loses money on extra ones', () => {
    open(1, { orders: [testOrders[1], testOrders[1]] })
    const now = cook(0)
    get().add('greens')
    get().place('pork')
    for (const [stock, open] of [[8, 2], [8, 1], [8, 0], [7, 2]]) {
      get().cut()
      expect(get()).toMatchObject({ stock: { pork: stock }, open: { pork: open } })
    }
    handOver(now)
    // One slice of an 8,000₫ portion.
    expect(get().results[0]).toMatchObject({ outcome: 'perfect', lost: 3_000, slices: { pork: 4 } })
    get().nextGuest()
    cook(now)
    get().cut()
    expect(get()).toMatchObject({ slices: { pork: 1 }, stock: { pork: 7 }, open: { pork: 1 } })
  })

  it('stops when the meat runs out', () => {
    open(1, { stock: { ...pantry(), loin: 0 } })
    cook(0)
    get().place('loin')
    get().cut()
    expect(get().slices).toEqual({})
    expect(get().hint).toContain('Hết thịt heo')
  })
})

describe('the price board', () => {
  const dish = dishNamed('Mì trứng')

  it('keeps listed prices for three days and then lets the owner change them', () => {
    open(3, { shopping: true })
    get().setPrice(dish.name, 35_000)
    expect(get().prices).toEqual({})
    open(4, { shopping: true })
    const { min, max } = priceRange(dish)
    for (const bad of [min - 1_000, max + 1_000, 35_500, NaN]) get().setPrice(dish.name, bad)
    get().setPrice('Phở', 35_000)
    expect(get().prices).toEqual({})
    get().setPrice(dish.name, 35_000)
    expect(loadOpening().prices).toEqual({ [dish.name]: 35_000 })
    get().setPrice(dish.name, listPrice(dish))
    expect(loadOpening().prices).toEqual({})
  })

  it('charges the board price and adds the usual amount for extras', () => {
    const book = { prices: { 'Hủ tiếu thịt bằm': 45_000 } }
    expect(orderPrice(testOrders[3], book)).toBe(45_000 + 13_000)
    open(4, { prices: { [dish.name]: 40_000 } })
    vi.spyOn(Math, 'random').mockReturnValue(.5)
    serve(0)
    expect(get().results[0].sale).toBe(40_000)
  })
})

describe('better equipment', () => {
  it('costs money once and raises listed prices, bowls and the starred zone', () => {
    open(1, { shopping: true, cash: 700_000 })
    get().upgrade('bowls')
    get().upgrade('bowls')
    get().upgrade('pot')
    expect(get()).toMatchObject({ upgrades: ['bowls'], cash: 100_000, invested: upgrades.bowls.cost, clean: 6 })
    expect(loadOpening()).toMatchObject({ upgrades: ['bowls'], cash: 100_000, invested: 600_000 })
    expect(bowlCount(['bowls'])).toBe(6)
    expect(menuPrice(dishNamed('Mì trứng'), { bonus: upgrades.bowls.bonus })).toBe(33_000)
    const [plain, wide] = [potDoneness([]), potDoneness(['pot'])]
    expect(wide.perfectUntil - wide.perfectFrom).toBeGreaterThan(plain.perfectUntil - plain.perfectFrom)
    // The day's books show where the money went.
    expect(closing(get()).report).toMatchObject({ opening: 700_000, invested: 600_000, closing: 100_000 })
  })
})

describe('staff', () => {
  it('can be hired from day 50 and is paid every thirty days', () => {
    open(49, { shopping: true })
    get().hire('boiler')
    expect(get().staff).toEqual({})
    open(50, { shopping: true, cash: 4_000_000 })
    get().hire('boiler')
    get().hire('slicer')
    expect(get()).toMatchObject({ staff: { boiler: 50 }, cash: 1_000_000, invested: 3_000_000 })
    expect(loadOpening().staff).toEqual({ boiler: 50 })

    expect(nextPayday(50, 50)).toBe(80)
    expect(payroll({ boiler: 50 }, 78, 9e6)).toMatchObject({ wages: 0, quit: [] })
    expect(payroll({ boiler: 50, washer: 50 }, 79, 9e6)).toMatchObject({
      wages: staffRoles.boiler.wage + staffRoles.washer.wage, staff: { boiler: 50, washer: 50 },
    })
    expect(payroll({ boiler: 50 }, 109, 9e6).wages).toBe(staffRoles.boiler.wage)
    expect(payroll({ boiler: 50, washer: 50 }, 79, 2_500_000)).toEqual({
      staff: { washer: 50 }, wages: staffRoles.washer.wage, quit: ['boiler'],
    })
    get().dismiss('boiler')
    expect(loadOpening().staff).toEqual({})
  })

  it('takes wages out of the till when the month ends', () => {
    open(79, { staff: { washer: 50 }, cash: 5_000_000, spent: 0, results: [], phase: 'summary', orders: [testOrders[0]] })
    get().closeDay()
    expect(get()).toMatchObject({ day: 80, cash: 3_000_000, staff: { washer: 50 } })
  })

  it('boils, washes and adds food without a single tap', () => {
    open(50, { staff: { boiler: 50, washer: 50, slicer: 50 }, dirty: 2, clean: 2, orders: [testOrders[1]] })
    let now = 5_000
    for (; now < 12_000; now += 300) get().assist(now)
    expect(get()).toMatchObject({ step: 'drained', cooked: 'perfect', clean: 3, dirty: 0 })
    get().act(now)
    get().tick(now + 900)
    for (let i = 0; i < 8; i++) get().assist(now + 1_000 + i * 300)
    expect(get()).toMatchObject({ step: 'garnish', added: ['greens'], slices: { pork: 3 } })
    handOver(now + 4_000)
    expect(get().results[0]).toMatchObject({ outcome: 'perfect', lost: 0 })
  })

  it('does nothing for a shop without staff', () => {
    resetKitchen()
    get().assist(1)
    expect(get().step).toBe('menu')
  })
})
