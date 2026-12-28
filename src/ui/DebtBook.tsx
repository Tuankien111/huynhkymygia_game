import { useState } from 'react'
import { totalDebt } from '../core/accounts'
import { useCooking } from '../core/cooking'
import { money } from '../core/pricing'
import { BookDialog } from './ReviewBook'

export function DebtButton() {
  const [open, setOpen] = useState(false)
  const debts = useCooking(s => s.debts)
  const cash = money(totalDebt(debts))
  return <>
    <button type="button" className="restart service-switch debt-link" aria-haspopup="dialog" onClick={() => setOpen(true)}>
      Sổ nợ
    </button>
    {open && <BookDialog title="Sổ nợ" note="Đại ca Tèo" close={() => setOpen(false)}>
      <div className="debt-page">
        <table>
          <thead><tr><th scope="col">Ngày</th><th scope="col">Món</th><th scope="col">Thiếu</th></tr></thead>
          <tbody>
            {debts.map((debt, i) => <tr key={i}><td>{debt.day}</td><td>{debt.dish}</td><td>{money(debt.amount)}</td></tr>)}
          </tbody>
          <tfoot><tr><th scope="row" colSpan={2}>Tổng cộng</th><td data-testid="debt-total">{cash}</td></tr></tfoot>
        </table>
        <p>Sổ càng dài, Tèo càng dễ trả hết trong lần ghé tới.</p>
      </div>
    </BookDialog>}
  </>
}
