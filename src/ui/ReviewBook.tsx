import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useCooking } from '../core/cooking'
import { guestById, isDelivery } from '../core/customers'
import { quickReplies } from '../core/comebacks'
import { canReply, replyLimit, type Review } from '../core/reviews'
import { CustomerPortrait } from './CustomerPortrait'
import './review-book.css'

export const moodFor = (stars: number) => stars < 3 ? 'sad' : stars > 3 ? 'happy' : 'waiting'

const typingMs = 900

export function ReviewThread({ review }: { review: Review }) {
  const guest = guestById(review.guestId)
  const { respond, revise } = useCooking.getState()
  const { thread } = review
  // Writing a new reply, or changing the last one.
  const [writing, setWriting] = useState<'new' | 'edit' | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [typing, setTyping] = useState(false)
  const [draft, setDraft] = useState('')
  const editor = useRef<HTMLTextAreaElement>(null)
  const lastOwner = thread.map(({ from }) => from).lastIndexOf('owner')

  useEffect(() => {
    if (!typing) return
    const timer = window.setTimeout(() => setTyping(false), typingMs)
    return () => window.clearTimeout(timer)
  }, [typing])

  function write(mode: 'new' | 'edit') {
    setDraft(mode === 'edit' ? thread[lastOwner].text : '')
    setWriting(mode)
    requestAnimationFrame(() => editor.current?.focus())
  }

  function send() {
    if (!draft.trim()) return
    if (writing === 'edit') revise(review.id, draft)
    else respond(review.id, draft)
    setWriting(null)
    setTyping(true)
  }

  // Each tap on a suggestion offers the next line of that kind.
  function suggest(lines: readonly string[]) {
    setDraft(lines[(lines.indexOf(draft) + 1 || review.id % lines.length + 1) % lines.length])
  }

  return <article className="review-thread" data-review={review.id}>
    <header>
      <div className="review-face" aria-hidden="true">
        <CustomerPortrait guest={guest} mood={moodFor(review.stars)} />
      </div>
      <div>
        <h3>{guest.name}</h3>
        <small>Ngày {review.day} · {review.dish} · {isDelivery(guest) ? 'Giao hàng' : 'Tại quán'}</small>
      </div>
      <div className="review-stars" aria-label={review.stars + ' trên 5 sao'} role="img">
        {'★'.repeat(review.stars)}{'☆'.repeat(5 - review.stars)}
      </div>
    </header>
    <p className="review-comment">{review.comment}</p>
    {thread.map((message, i) => writing === 'edit' && i >= lastOwner ? null
      : message.from === 'owner' ? <div key={i} className="owner-reply">
        <strong>Huỳnh Ký Mỳ Gia · Chủ quán</strong>
        <p>{message.text}</p>
      </div>
      : <div key={i} className="guest-reply" role="status">
        <strong>{guest.name}</strong>
        <p>{typing && i === thread.length - 1 ? 'đang gõ…' : message.text}</p>
      </div>)}
    {writing ? <form className="owner-reply" onSubmit={event => {
      event.preventDefault()
      send()
    }}>
      <div className="quick-replies" role="group" aria-label="Gợi ý trả lời">
        {Object.values(quickReplies).map(({ label, lines }) =>
          <button type="button" key={label} onClick={() => suggest(lines)}>{label}</button>)}
      </div>
      <label>Huỳnh Ký Mỳ Gia · Chủ quán
        <textarea ref={editor} rows={3} maxLength={replyLimit} value={draft}
          placeholder={'Trả lời ' + guest.name + '…'} onChange={event => setDraft(event.target.value)} />
      </label>
      <div className="reply-actions">
        <small>{draft.length}/{replyLimit}</small>
        <button type="button" onClick={() => setWriting(null)}>Hủy</button>
        <button className="reply-submit" disabled={!draft.trim()} type="submit">
          {writing === 'edit' ? 'Lưu thay đổi' : 'Gửi trả lời'}
        </button>
      </div>
    </form> : deleting ? <div className="reply-actions">
      <small>Xóa câu trả lời cuối?</small>
      <button type="button" onClick={() => setDeleting(false)}>Giữ lại</button>
      <button type="button" onClick={() => {
        revise(review.id, null)
        setDeleting(false)
      }}>Xác nhận xóa</button>
    </div> : <div className="reply-actions">
      {thread.length > 0 && <>
        <button type="button" onClick={() => write('edit')}>Sửa</button>
        <button type="button" onClick={() => setDeleting(true)}>Xóa</button>
      </>}
      {canReply(review)
        ? <button className="reply-link" type="button" onClick={() => write('new')}>{thread.length ? 'Trả lời tiếp' : 'Trả lời'}</button>
        : <small>Khách đi ngủ rồi, mai cãi tiếp.</small>}
    </div>}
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

export function ReviewButton() {
  const [open, setOpen] = useState(false)
  const reviews = useCooking(s => s.reviews)
  const available = useCooking(s => s.archiveAvailable)
  return <>
    <button className="restart service-switch book-link" type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
      <span aria-hidden="true">★ </span>Sổ đánh giá
    </button>
    {open && <BookDialog title="Sổ đánh giá" close={() => setOpen(false)}
      note={available ? 'Chỉ lưu trên trình duyệt này' : 'Không thể lưu, chỉ giữ trong phiên này'}>
      {reviews.map(review => <ReviewThread key={review.id} review={review} />)}
    </BookDialog>}
  </>
}
