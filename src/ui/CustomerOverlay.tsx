import { useEffect, useState } from 'react'
import { recipes, useCooking } from '../core/cooking'
import { guests, type Guest, type GuestMood, type Outcome } from '../core/customers'
import { isDelivery, type Review } from '../core/reviews'
import { ReviewButton } from './ReviewBook'
import { CustomerPortrait } from './CustomerPortrait'

const reactions: Record<Outcome, string> = {
  perfect: 'Hết sạch cả nước!',
  served: 'Cảm ơn, tô mì ngon lắm!',
  missed: 'Tôi phải đi rồi.',
}

type CustomerCardProps = {
  guest: Guest
  guestIndex: number
  mood: GuestMood
  message: string
  remaining?: number
  review?: Review
}

function CustomerCard({ guest, guestIndex, mood, message, remaining, review }: CustomerCardProps) {
  return <div className="customer-overlay" data-mood={mood} data-review={!!review}>
    <div className="customer-overlay__portrait" aria-hidden="true">
      <CustomerPortrait guest={guest} mood={mood} />
    </div>
    <div className="customer-bubble" data-mood={mood}>
      <div className="customer-bubble__heading">
        <strong>{guest.name}</strong>
        <span>{guestIndex + 1}/{guests.length}</span>
      </div>
      <div role="status">
        <p>{message}</p>
        {review && <div className="customer-review">
          <span className="customer-review__rating" role="img" aria-label={`${review.stars} trên 5 sao`}>
            <span aria-hidden="true">{'★'.repeat(review.stars)}</span>
            <span className="customer-review__empty" aria-hidden="true">{'☆'.repeat(5 - review.stars)}</span>
          </span>
          <p className="customer-review__comment">{review.comment}</p>
          <ReviewButton review={review} />
        </div>}
      </div>
      {remaining !== undefined && <div className="customer-patience">
        <meter aria-label="Thời gian khách còn chờ" min={0} max={guest.patienceMs / 1000} value={remaining} />
        <span>{remaining} giây</span>
      </div>}
    </div>
  </div>
}

const secondsLeft = (deadline: number) => Math.max(0, Math.ceil((deadline - performance.now()) / 1000))

function WaitingCustomer({ guest, guestIndex, deadline }: { guest: Guest; guestIndex: number; deadline: number }) {
  const [remaining, setRemaining] = useState(() => secondsLeft(deadline))

  useEffect(() => {
    const timer = window.setInterval(() => setRemaining(secondsLeft(deadline)), 200)
    return () => window.clearInterval(timer)
  }, [deadline])

  const mood = remaining * 1000 <= guest.patienceMs / 4 ? 'impatient' : 'waiting'
  return <CustomerCard guest={guest} guestIndex={guestIndex} mood={mood}
    message={recipes[guest.recipe].name} remaining={remaining} />
}

export function CustomerOverlay() {
  const mode = useCooking(s => s.mode)
  const phase = useCooking(s => s.phase)
  const guestIndex = useCooking(s => s.guestIndex)
  const deadline = useCooking(s => s.deadline)
  const latest = useCooking(s => s.reviews[0])
  const outcome = useCooking(s => s.results[s.results.length - 1])

  if (mode === 'practice' || phase === 'summary') return null
  const guest = guests[guestIndex]

  if (phase === 'cooking' && deadline !== null) {
    return <WaitingCustomer key={deadline} guest={guest} guestIndex={guestIndex} deadline={deadline} />
  }

  if (phase === 'reaction') {
    const deliveryMessage = outcome === 'missed' ? 'Đơn đã hủy.' : 'Mì tới rồi nè!'
    return <CustomerCard guest={guest} guestIndex={guestIndex} mood={outcome === 'missed' ? 'sad' : 'happy'}
      message={isDelivery(guest) ? deliveryMessage : reactions[outcome]} review={latest} />
  }

  return <CustomerCard guest={guest} guestIndex={guestIndex} mood="waiting"
    message={isDelivery(guest) ? 'Giao cho chú một tô mì xá xíu nhé!' : `Cho tôi một tô ${recipes[guest.recipe].name.toLowerCase()}.`} />
}
