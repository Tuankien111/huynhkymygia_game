import { useState } from 'react'
import { useGameStore } from '../core'
import { statement } from '../core/accounts'
import { recipes, useCooking } from '../core/cooking'
import { guests, type Outcome } from '../core/customers'
import { money, type OrderLine } from '../core/pricing'
import { averageStars, isDelivery } from '../core/reviews'
import { ReviewButton } from './ReviewBook'
import './daily-report.css'

const outcomeLabels: Record<Outcome, string> = {
  perfect: 'Mì chín tới',
  served: 'Đã phục vụ',
  missed: 'Lỡ đơn',
}

const signedMoney = (amount: number) => (amount > 0 ? '+' : '') + money(amount)

const ratingFormat = new Intl.NumberFormat('vi-VN', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

const reportViews = [
  { id: 'summary', label: 'Tổng kết' },
  { id: 'guests', label: 'Theo khách' },
  { id: 'reviews', label: 'Đánh giá' },
] as const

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

function GuestReviews({ results }: { results: readonly Outcome[] }) {
  const reviews = useCooking(s => s.reviews).slice(0, results.length).reverse()
  return <div className="daily-report__reviews">
    <p className="daily-report__rating">
      <span>Điểm trung bình</span>
      <span className="daily-report__average">
        <span aria-hidden="true">★</span>
        {' '}<b data-testid="average-stars">{ratingFormat.format(averageStars(results))}</b> / 5
      </span>
    </p>
    <ul className="daily-report__review-list" role="list">
      {reviews.map((review, index) => {
        const guest = guests[index]
        const { stars, comment } = review

        return <li className="daily-report__review" key={guest.id}>
          <div className="daily-report__review-guest">
            <h3>{guest.name}</h3>
            {isDelivery(guest) && <span className="daily-report__delivery">Giao hàng</span>}
          </div>
          <span className="daily-report__stars" role="img" aria-label={`${stars} trên 5 sao`}>
            {'★'.repeat(stars)}{'☆'.repeat(5 - stars)}
          </span>
          <p>{comment}</p>
          <ReviewButton review={review} />
        </li>
      })}
    </ul>
  </div>
}

export function DailyReport() {
  const [view, setView] = useState<(typeof reportViews)[number]['id']>('summary')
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

    {view === 'guests' && <GuestOrders lines={report.lines} />}
    {view === 'reviews' && <GuestReviews results={results} />}
    {view === 'summary' && <dl className="daily-report__ledger">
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
