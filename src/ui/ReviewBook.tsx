import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useCooking } from '../core/cooking'
import { guestById, isDelivery } from '../core/customers'
import { replyLimit, type Review } from '../core/reviews'
import { CustomerPortrait } from './CustomerPortrait'
import './review-book.css'

export const moodFor = (stars: number) => stars < 3 ? 'sad' : stars > 3 ? 'happy' : 'waiting'

function ReviewThread({ review, compose }: { review: Review; compose: boolean }) {
  const guest = guestById(review.guestId)
  const respond = useCooking(s => s.respond)
  const [editing, setEditing] = useState(compose && !review.reply)
  const [deleting, setDeleting] = useState(false)
  const [draft, setDraft] = useState(review.reply)
  const editor = useRef<HTMLTextAreaElement>(null)

  function edit() {
    setDraft(review.reply)
    setEditing(true)
    requestAnimationFrame(() => editor.current?.focus())
  }

  return <article className="review-thread">
    <header>
      <div className="review-face" aria-hidden="true">
        <CustomerPortrait guest={guest} mood={moodFor(review.stars)} />
      </div>
      <div>
        <h3>{guest.name}</h3>
        <small>Ngày {review.day} · {review.dish} · {isDelivery(guest) ? 'Giao hàng' : 'Tại quán'}</small>
      </div>
    </header>
    <div className="review-stars" aria-label={review.stars + ' trên 5 sao'} role="img">
      {'★'.repeat(review.stars)}{'☆'.repeat(5 - review.stars)}
    </div>
    <p>{review.comment}</p>
    {editing ? <form className="owner-reply" onSubmit={event => {
      event.preventDefault()
      if (!draft.trim()) return
      respond(review.id, draft)
      setEditing(false)
    }}>
      <label>Huỳnh Ký Mỳ Gia · Chủ quán
        <textarea ref={editor} rows={3} maxLength={replyLimit} value={draft}
          placeholder={'Trả lời ' + guest.name + '…'} onChange={event => setDraft(event.target.value)} />
      </label>
      <div className="reply-actions">
        <small>{draft.length}/{replyLimit}</small>
        <button type="button" onClick={() => setEditing(false)}>Hủy</button>
        <button className="reply-submit" disabled={!draft.trim()} type="submit">
          {review.reply ? 'Lưu thay đổi' : 'Gửi trả lời'}
        </button>
      </div>
    </form> : review.reply ? <div className="owner-reply">
      <strong>Huỳnh Ký Mỳ Gia · Chủ quán</strong>
      <p role="status">{review.reply}</p>
      {deleting ? <div className="reply-actions">
        <small>Xóa trả lời?</small>
        <button type="button" onClick={() => setDeleting(false)}>Giữ lại</button>
        <button type="button" onClick={() => {
          respond(review.id, null)
          setDeleting(false)
        }}>Xác nhận xóa</button>
      </div> : <div className="reply-actions">
        <button type="button" onClick={edit}>Sửa</button>
        <button type="button" onClick={() => setDeleting(true)}>Xóa</button>
      </div>}
    </div> : <button className="reply-link" type="button" onClick={edit}>Trả lời</button>}
  </article>
}

type BookDialogProps = { title: string; note: string; close: () => void; children: ReactNode }

export function BookDialog({ title, note, close, children }: BookDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [])

  return createPortal(<dialog className="review-book" ref={dialog} onClose={close} aria-label={title}>
    <header>
      <div>
        <h2>{title}</h2>
        <small>{note}</small>
      </div>
      <button type="button" aria-label="Đóng sổ" onClick={() => dialog.current?.close()}>×</button>
    </header>
    <div className="review-scroll">{children}</div>
  </dialog>, document.body)
}

function ReviewDialog({ id, close }: { id?: number; close: () => void }) {
  const reviews = useCooking(s => s.reviews)
  const available = useCooking(s => s.archiveAvailable)
  const displayed = id ? reviews.filter(r => r.id === id) : reviews

  return <BookDialog title="Sổ đánh giá" close={close}
    note={available ? 'Chỉ lưu trên trình duyệt này' : 'Không thể lưu, chỉ giữ trong phiên này'}>
    {displayed.map(review => <ReviewThread key={review.id} review={review} compose={!!id} />)}
  </BookDialog>
}

export function ReviewButton({ review }: { review?: Review }) {
  const [open, setOpen] = useState(false)
  const label = review ? (review.reply ? 'Đã trả lời' : 'Trả lời') : 'Sổ đánh giá'
  return <>
    <button className={review ? 'reply-link' : 'restart service-switch book-link'} type="button"
      aria-haspopup="dialog" onClick={() => setOpen(true)}>
      {!review && <span aria-hidden="true">★ </span>}{label}
    </button>
    {open && <ReviewDialog id={review?.id} close={() => setOpen(false)} />}
  </>
}
