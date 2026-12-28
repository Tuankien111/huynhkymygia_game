import { useState } from 'react'
import { useGameStore } from '../core'
import { statement } from '../core/accounts'
import { recipes, useCooking } from '../core/cooking'
import { guests, type Outcome } from '../core/customers'
import { money, type OrderLine } from '../core/pricing'
import './daily-report.css'

const outcomeLabels: Record<Outcome, string> = {
  perfect: 'Mì chín tới',
  served: 'Đã phục vụ',
  missed: 'Lỡ đơn',
}

const signedMoney = (amount: number) => (amount > 0 ? '+' : '') + money(amount)

function GuestOrders({ lines }: { lines: readonly OrderLine[] }) {
  const [selected, setSelected] = useState(0)
  const line = lines[selected]
  if (!line) return null

  return <div className="daily-report__guest-orders">
    <div className="daily-report__guest-picker" role="group" aria-label="Chọn khách">
      {lines.map((_, index) => <button
        type="button"
        key={guests[index].id}
        aria-pressed={selected === index}
        onClick={() => setSelected(index)}
      >
        {guests[index].name}
      </button>)}
    </div>
    <div className="daily-report__order" aria-live="polite">
      <div className="daily-report__order-heading">
        <h3>{recipes[line.recipe].name}</h3>
        <span className={line.outcome === 'missed' ? 'daily-report__loss' : 'daily-report__gain'}>
          {outcomeLabels[line.outcome]}
        </span>
      </div>
      <dl className="daily-report__order-totals">
        <div><dt>Tiền món</dt><dd>{money(line.sale)}</dd></div>
        <div><dt>Tiền boa</dt><dd>{money(line.tip)}</dd></div>
        <div><dt>Nguyên liệu</dt><dd className="daily-report__loss">{money(-line.cost)}</dd></div>
        <div><dt>Lãi / lỗ</dt><dd>{signedMoney(line.net)}</dd></div>
      </dl>
    </div>
  </div>
}

export function DailyReport() {
  const [showGuests, setShowGuests] = useState(false)
  const day = useGameStore(s => s.day)
  const cash = useGameStore(s => s.cash)
  const closeDay = useGameStore(s => s.closeDay)
  const results = useCooking(s => s.results)
  const report = statement(results, cash)
  const missed = report.lines.filter(line => line.outcome === 'missed').length
  const profitLabel = report.profit < 0 ? 'Lỗ ròng' : report.profit > 0 ? 'Lãi ròng' : 'Hòa vốn'
  const profitColor = report.profit < 0 ? 'daily-report__loss' : 'daily-report__gain'

  return <section className="daily-report" aria-labelledby="daily-report-title">
    <header className="daily-report__heading">
      <div className="daily-report__identity">
        <h2 id="daily-report-title">Chốt sổ</h2>
        <p className="daily-report__day">Ngày {day}</p>
      </div>
      <p className="daily-report__counts">
        <span>Phục vụ <b>{report.lines.length - missed}</b></span>
        <span className="daily-report__loss">Lỡ <b>{missed}</b></span>
      </p>
      <div className="daily-report__view-picker" role="group" aria-label="Nội dung chốt sổ">
        <button type="button" aria-pressed={!showGuests} onClick={() => setShowGuests(false)}>Tổng kết</button>
        <button type="button" aria-pressed={showGuests} onClick={() => setShowGuests(true)}>Theo khách</button>
      </div>
    </header>

    {showGuests ? <GuestOrders lines={report.lines} /> : <dl className="daily-report__ledger">
      <div className="daily-report__opening"><dt>Tiền đầu ngày</dt><dd>{money(report.opening)}</dd></div>
      <div><dt>Tiền bán mì</dt><dd className="daily-report__gain">{signedMoney(report.sales)}</dd></div>
      <div><dt>Tiền boa</dt><dd className="daily-report__gain">{signedMoney(report.tips)}</dd></div>
      <div><dt>Nguyên liệu</dt><dd className="daily-report__loss">{signedMoney(-report.ingredients)}</dd></div>
      <div><dt>Phí cố định</dt><dd className="daily-report__loss">{signedMoney(-report.overhead)}</dd></div>
    </dl>}

    <footer className="daily-report__footer">
      <dl className="daily-report__balance">
        <div className="daily-report__closing">
          <dt>Tiền cuối ngày</dt>
          <dd data-testid="closing">{money(report.closing)}</dd>
        </div>
        <div className={'daily-report__profit ' + profitColor}>
          <dt>{profitLabel}</dt>
          <dd>{signedMoney(report.profit)}</dd>
        </div>
      </dl>
      <button type="button" className="daily-report__advance" onClick={closeDay}>Sang ngày mới</button>
    </footer>
  </section>
}
