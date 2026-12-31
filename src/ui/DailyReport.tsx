import { useState } from 'react'
import { totalDebt } from '../core/accounts'
import { closing, useCooking } from '../core/cooking'
import { guestById, isLost, type OrderResult } from '../core/customers'
import { money } from '../core/pricing'
import { averageStars } from '../core/reviews'
import { staffRoles } from '../core/shop'
import { outcomeLabels } from './Cooking'
import { ReviewThread } from './ReviewBook'
import './daily-report.css'

const signedMoney = (amount: number) => (amount > 0 ? '+' : '') + money(amount || 0)

const ratingFormat = new Intl.NumberFormat('vi-VN', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

const reportViews = [
  { id: 'summary', label: 'Tổng kết' },
  { id: 'guests', label: 'Theo khách' },
  { id: 'reviews', label: 'Đánh giá' },
] as const

function GuestOrders({ lines }: { lines: readonly OrderResult[] }) {
  const [selected, setSelected] = useState(0)
  const line = lines[selected]
  if (!line) return null

  return <div className="daily-report__guest-orders">
    <div className="daily-report__guest-picker" role="group" aria-label="Chọn khách">
      {lines.map((item, index) => <button
        type="button"
        key={index}
        aria-pressed={selected === index}
        onClick={() => setSelected(index)}
      >
        {guestById(item.guestId).name}
      </button>)}
    </div>
    <div className="daily-report__order" aria-live="polite">
      <div className="daily-report__order-heading">
        <h3>{line.dish}</h3>
        <span className={isLost(line.outcome) ? 'daily-report__loss' : 'daily-report__gain'}>
          {outcomeLabels[line.outcome]}
        </span>
      </div>
      <dl className="daily-report__order-totals">
        {line.owed > 0
          ? <div><dt>Ghi nợ</dt><dd>{money(line.owed)}</dd></div>
          : <div><dt>Tiền món</dt><dd>{money(line.sale)}</dd></div>}
        {line.repaid > 0 && <div><dt>Thu nợ</dt><dd>{money(line.repaid)}</dd></div>}
        <div><dt>Tiền boa</dt><dd>{money(line.tip)}</dd></div>
        <div><dt>Lỗ nguyên liệu</dt><dd className={line.lost ? 'daily-report__loss' : ''}>{money(line.lost)}</dd></div>
        <div><dt>Thực thu</dt><dd>{signedMoney(line.net)}</dd></div>
      </dl>
    </div>
  </div>
}

// Every review is on show as soon as the tab opens.
function TodayReviews({ count }: { count: number }) {
  const archived = useCooking(s => s.reviews)
  // Stored newest first, read in the order the guests came.
  const reviews = archived.slice(0, count).reverse()
  return <div className="daily-report__reviews">
    <p className="daily-report__rating">
      <span>Điểm trung bình</span>
      <span className="daily-report__average">
        <span aria-hidden="true">★</span>
        {' '}<b data-testid="average-stars">{ratingFormat.format(averageStars(reviews))}</b> / 5
      </span>
    </p>
    <div className="daily-report__feed" tabIndex={0} role="group" aria-label="Đánh giá hôm nay">
      {reviews.map(review => <ReviewThread key={review.id} review={review} />)}
    </div>
  </div>
}

export function DailyReport() {
  const [view, setView] = useState<(typeof reportViews)[number]['id']>('summary')
  const day = useCooking(s => s.day)
  const state = useCooking()
  const closeDay = useCooking(s => s.closeDay)
  const results = useCooking(s => s.results)
  const owed = totalDebt(useCooking(s => s.debts))
  const { report, quit } = closing(state)
  const missed = results.filter(line => isLost(line.outcome)).length
  const profitLabel = report.profit < 0 ? 'Lỗ ròng' : report.profit > 0 ? 'Lãi ròng' : 'Hòa vốn'
  const profitColor = report.profit < 0 ? 'daily-report__loss' : 'daily-report__gain'

  return <section className="daily-report" aria-labelledby="daily-report-title">
    <header className="daily-report__heading">
      <div className="daily-report__identity">
        <h2 id="daily-report-title">Chốt sổ</h2>
        <p className="daily-report__day">Ngày {day}</p>
      </div>
      <p className="daily-report__counts">
        <span>Phục vụ <b>{results.length - missed}</b></span>
        <span className="daily-report__loss">Mất khách <b>{missed}</b></span>
      </p>
      <div className="daily-report__view-picker" role="group" aria-label="Nội dung chốt sổ">
        {reportViews.map(({ id, label }) => <button
          type="button"
          key={id}
          aria-pressed={view === id}
          onClick={() => setView(id)}
        >
          {label}
        </button>)}
      </div>
    </header>

    {view === 'guests' && <GuestOrders lines={results} />}
    {view === 'reviews' && <TodayReviews count={results.length} />}
    {view === 'summary' && <dl className="daily-report__ledger">
      <div className="daily-report__opening"><dt>Tiền đầu ngày</dt><dd>{money(report.opening)}</dd></div>
      <div><dt>Tiền bán</dt><dd className="daily-report__gain">{signedMoney(report.sales)}</dd></div>
      <div><dt>Tiền boa</dt><dd className="daily-report__gain">{signedMoney(report.tips)}</dd></div>
      <div><dt>Nguyên liệu</dt><dd className="daily-report__loss">{signedMoney(-report.ingredients)}</dd></div>
      <div><dt>Phí cố định</dt><dd className="daily-report__loss">{signedMoney(-report.overhead)}</dd></div>
      {report.invested > 0 && <div><dt>Đầu tư quán</dt><dd className="daily-report__loss">{signedMoney(-report.invested)}</dd></div>}
      {report.wages > 0 && <div><dt>Lương tháng</dt><dd className="daily-report__loss" data-testid="wages">{signedMoney(-report.wages)}</dd></div>}
      {quit.length > 0 && <div className="daily-report__debt"><dt>Không đủ lương</dt><dd>{quit.map(id => staffRoles[id].name).join(', ')} nghỉ</dd></div>}
      {report.repaid > 0 && <div><dt>Thu nợ cũ</dt><dd className="daily-report__gain">{signedMoney(report.repaid)}</dd></div>}
      {owed > 0 && <div className="daily-report__debt"><dt>Tèo còn nợ</dt><dd data-testid="debt">{money(owed)}</dd></div>}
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
