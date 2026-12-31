import { doneness, type Doneness } from './doneness'

export type UpgradeId = 'pot' | 'bowls' | 'toppings' | 'sign'
// Better equipment looks richer and gives the owner a reason to charge more.
export const upgrades: Record<UpgradeId, { name: string; detail: string; cost: number; bonus: number }> = {
  pot: { name: 'Nồi inox hai đáy', detail: 'Vùng ngôi sao rộng hơn', cost: 400_000, bonus: .05 },
  bowls: { name: 'Tô sứ vẽ tay viền vàng', detail: 'Thêm 2 tô để xoay vòng', cost: 600_000, bonus: .1 },
  toppings: { name: 'Topping thượng hạng', detail: 'Tô nào cũng có hoa cà rốt', cost: 900_000, bonus: .15 },
  sign: { name: 'Quầy sang gắn đèn', detail: 'Bảng hiệu và dây đèn vàng', cost: 1_500_000, bonus: .1 },
}
export const upgradeIds = Object.keys(upgrades) as UpgradeId[]
export const priceBonus = (owned: readonly UpgradeId[]) => owned.reduce((total, id) => total + upgrades[id].bonus, 0)

const baseBowls = 4
export const bowlCount = (owned: readonly UpgradeId[]) => baseBowls + (owned.includes('bowls') ? 2 : 0)
export const potDoneness = (owned: readonly UpgradeId[]): Doneness => owned.includes('pot')
  ? { ...doneness, perfectFrom: doneness.perfectFrom - 300, perfectUntil: doneness.perfectUntil + 400 }
  : doneness

export type StaffId = 'boiler' | 'washer' | 'slicer'
export const staffDay = 50
export const payPeriod = 30
export const staffRoles: Record<StaffId, { name: string; job: string; wage: number }> = {
  boiler: { name: 'Nhân viên A', job: 'Trụng mì sẵn', wage: 3_000_000 },
  washer: { name: 'Nhân viên B', job: 'Rửa chén', wage: 2_000_000 },
  slicer: { name: 'Nhân viên C', job: 'Cắt đồ ăn bỏ tô', wage: 3_000_000 },
}
export const staffIds = Object.keys(staffRoles) as StaffId[]
// The day each person was hired. The first month is paid on that day.
export type Staff = Partial<Record<StaffId, number>>

export const nextPayday = (hired: number, day: number) =>
  hired + payPeriod * (Math.floor((day - hired) / payPeriod) + 1)

// Wages for the next month fall due when the last day of the current one closes.
// Someone the shop cannot afford leaves instead of pushing it into debt.
export function payroll(staff: Staff, day: number, cash: number) {
  const kept: Staff = {}
  const quit: StaffId[] = []
  let wages = 0
  for (const id of staffIds) {
    const hired = staff[id]
    if (hired === undefined) continue
    const { wage } = staffRoles[id]
    if (nextPayday(hired, day) !== day + 1) kept[id] = hired
    else if (cash - wages >= wage) {
      kept[id] = hired
      wages += wage
    } else quit.push(id)
  }
  return { staff: kept, wages, quit }
}
