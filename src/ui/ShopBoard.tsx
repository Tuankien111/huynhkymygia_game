import { useCooking } from '../core/cooking'
import { money } from '../core/pricing'
import { nextPayday, staffDay, staffIds, staffRoles, upgradeIds, upgrades } from '../core/shop'

export function ShopBoard({ close }: { close: () => void }) {
  const { day, cash, upgrades: owned, staff, upgrade, hire, dismiss } = useCooking()
  const unlocked = day >= staffDay
  return <div className="market-shade" onClick={close}>
    <section role="dialog" aria-modal="true" aria-label="Nâng cấp & nhân viên" onClick={e => e.stopPropagation()}>
      <header><h2>Nâng cấp quán</h2><button aria-label="Đóng" onClick={close}>×</button></header>
      <div className="market-row"><b>Còn {money(Math.max(cash, 0))}</b><b>Màn {day}</b></div>
      <small>Đồ xịn hơn thì giá niêm yết tăng theo, khách vẫn vui vẻ trả.</small>
      <ul className="shop-list">{upgradeIds.map(id => {
        const { name, detail, cost, bonus } = upgrades[id]
        const have = owned.includes(id)
        return <li key={id} data-owned={have}>
          <div><b>{name}</b><p>{detail} · Giá bán +{Math.round(bonus * 100)}%</p></div>
          {have ? <span>✓ Đã có</span>
            : <button aria-label={'Mua ' + name} disabled={cash < cost} onClick={() => upgrade(id)}>{money(cost)}</button>}
        </li>
      })}</ul>
      <h3>Nhân viên</h3>
      <small>{unlocked ? 'Trả trước một tháng, sau đó cứ 30 ngày trừ lương vào vốn.' : `Mở khóa ở màn ${staffDay}. Nhân viên tự làm, không cần bấm.`}</small>
      <ul className="shop-list">{staffIds.map(id => {
        const { name, job, wage } = staffRoles[id]
        const hired = staff[id]
        return <li key={id} data-owned={hired !== undefined}>
          <div><b>{name}</b><p>{job} · {money(wage)}/tháng{hired !== undefined && ` · Kỳ lương tới: ngày ${nextPayday(hired, day)}`}</p></div>
          {hired !== undefined ? <button aria-label={'Cho nghỉ ' + name} onClick={() => dismiss(id)}>Cho nghỉ</button>
            : unlocked ? <button aria-label={'Thuê ' + name} disabled={cash < wage} onClick={() => hire(id)}>Thuê</button>
            : <span>🔒 Màn {staffDay}</span>}
        </li>
      })}</ul>
    </section>
  </div>
}
