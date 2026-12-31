import { useState } from 'react'
import { useCooking } from '../core/cooking'
import { dishes, ingredientNames, type Ingredient } from '../core/menu'
import { fitsBudget, items, odds, plan, price } from '../core/market'
import { money, rescueCash } from '../core/pricing'
import { FoodIcon } from './FoodArt'
import { ReviewButton } from './ReviewBook'
import { DebtButton } from './DebtBook'
import './market.css'

const stalls = [
  ['Chú Ba Mì', ['mi','hutieu','bun'], 'Sợi dài, tình nghĩa cũng dài. Mua mấy phần con?', 'Chốt! Chú bớt tiền chứ không bớt sợi nghen!', 'Giá đó chú kéo mì tới Tết cũng chưa đủ trả tiền bột!', 'Con mua sợi mì hay mua sợi dây thun?'],
  ['Dì Bảy Heo', ['pork','mince'], 'Xá xíu mới ra lò, thơm tới cuối hẻm!', 'Thôi lấy đi! Nay dì bán vì đam mê!', 'Bớt nữa là dì phải qua quán con ăn thiếu đó!', 'Giá đó dì cho con đứng ngắm con heo!'],
  ['Anh Tư Tôm', ['shrimp','squid'], 'Tôm mới đi tập gym về, chắc thịt lắm!', 'Chốt lẹ trước khi con tôm đổi ý!', 'Con mực nghe giá xong phun mực vô sổ anh rồi!', 'Giá này anh bán nước biển, em lấy mấy lít?'],
  ['Bà Sáu Rau', ['greens','chives','sprouts'], 'Cải mướt hơn tóc bà hồi mười tám!', 'Ừ, bà thương. Bữa sau nhớ thêm rau cho khách!', 'Bà đem về trồng lại coi bộ có lời hơn!', 'Con trả vậy cọng giá cũng thấy mất giá!'],
  ['Cu Tí', ['egg','wonton'], 'Hoành thánh em gói, má em kiểm hàng!', 'Chốt nghen, đừng méc má em!', 'Em vừa hỏi má. Má cầm chổi đi ra rồi kìa!', 'Giá đó chỉ còn vỏ trứng thôi à!'],
  ['Chị Chín Cay', ['shallots','chili','lime'], 'Chanh chua, ớt cay, chị thì ngọt!', 'Chị chịu! Miệng em ngọt hơn trà tắc!', 'Bớt nữa là chị phải khóc thay củ hành!', 'Ớt cay có một, nghe em trả chị cay tới mười!'],
] as const

// Asked at the start of each new day. Until it is answered the market stays closed.
function Purse({ close }: { close?: () => void }) {
  const { day, cash, spent, budget, setBudget } = useCooking()
  const owned = Math.max(cash + spent, 0)
  const [text, setText] = useState(String(budget ?? owned))
  const amount = Number(text)
  const valid = text !== '' && fitsBudget(amount, owned, spent)
  const note = text === '' ? 'Nhập số tiền muốn mang theo.'
    : amount > owned ? 'Quán chỉ có ' + money(owned) + ', không thể mang nhiều hơn.'
    : amount < spent ? 'Sáng nay đã chi ' + money(spent) + ', không thể mang ít hơn.'
    : 'Để lại quán ' + money(owned - amount) + '.'
  return <div className="market-shade" onClick={close}>
    <section role="dialog" aria-modal="true" aria-label="Tiền đi chợ" onClick={e => e.stopPropagation()}>
      <form onSubmit={e => { e.preventDefault(); if (valid && setBudget(amount)) close?.() }}>
        <header><h2>Tiền đi chợ ngày {day}</h2>
          {close && <button type="button" aria-label="Đóng" onClick={close}>×</button>}</header>
        <div className="market-row">Quán đang có<b data-testid="owned">{money(owned)}</b></div>
        <label className="market-row">Mang theo (đ)
          <input inputMode="numeric" autoComplete="off" value={text} aria-invalid={!valid} aria-describedby="purse-note"
            onFocus={e => e.target.select()} onChange={e => setText(e.target.value.replace(/\D/g,'').slice(0,12))}/></label>
        <div className="market-row">{([['Một phần tư',.25],['Một nửa',.5],['Mang hết',1]] as const).map(([label,part]) =>
          <button type="button" key={label} onClick={() => setText(String(Math.max(spent,Math.floor(owned*part))))}>{label}</button>)}</div>
        <p id="purse-note" role="status" data-invalid={!valid}>{note}</p>
        <button className="deal" disabled={!valid}>{valid ? 'Đi chợ với ' + money(amount) : 'Đi chợ'}</button>
      </form>
    </section>
  </div>
}

export function Market() {
  const { stock = {}, day, cash, budget, buy, openShop, spent, undoShopping } = useCooking()
  const reviews = useCooking(s => s.reviews.length)
  const debts = useCooking(s => s.debts.length)
  const [panel, show] = useState(-1)
  const [item, select] = useState<Ingredient>('mi')
  const [qty, setQty] = useState(1)
  const [offer, setOffer] = useState('')
  const [line, say] = useState('')
  const [at, move] = useState(-1)
  const stall = stalls[panel]
  const purse = (budget ?? 0) - spent
  const count = plan(stock).menu.length
  const total = qty * price(item)
  const bid = offer === '' ? total : Number(offer)
  const chance = odds(total,bid)
  const valid = bid > 0 && bid <= total && bid <= purse && (stock[item] ?? 0) + qty <= 999
  function choose(i: Ingredient) {
    select(i)
    setQty(1)
    setOffer('')
    say('')
  }
  function trade(value: number) {
    const ok = buy(item,qty,value)
    const response = ok ? stall[3] : odds(total,value) ? stall[4] : stall[5]
    say(response + (ok ? '  ✓ +' + qty + ' ' + ingredientNames[item].toLowerCase() + ' · −' + money(value) : '  ✗ Chưa mua'))
  }
  return <main className="market">
    <div className="market-head"><b>Ngày {day}</b><span>{count} tô · {count} khách</span></div>
    <div className="market-map">
      <strong>{money(purse)}</strong>
      <button aria-label="Đổi số tiền mang theo" style={{left:'33%',top:'8.6%',width:'34%',height:'6.6%'}} onClick={() => show(8)} />
      {stalls.map(([name,goods],i) => <button key={name} aria-label={name}
        style={{left: i%2 ? '53%' : '2%', top: 16 + Math.floor(i/2)*22 + '%'}}
        onClick={() => { choose(goods[0]); move(i); show(i) }} />)}
      {at >= 0 && <span className="market-cat" key={at} style={{left: at%2 ? '46%' : '41%',top: 27 + Math.floor(at/2)*22 + '%'}}>🐱</span>}
      <button aria-label="Giỏ hàng" style={{left:'4%',top:'92%',height:'8%'}} onClick={() => show(6)} />
      <button aria-label="Về quán" style={{left:'51%',top:'92%',height:'8%'}} onClick={() => show(7)} />
    </div>
    <small>Chạm sạp để mua hàng · Chạm bảng tiền để đổi số mang theo</small>
    {(reviews > 0 || debts > 0) && <div className="market-row">{reviews > 0 && <ReviewButton />}{debts > 0 && <DebtButton />}</div>}
    {(panel === 8 || budget === undefined) && <Purse close={budget === undefined ? undefined : () => show(-1)} />}
    {panel >= 0 && panel < 8 && <div className="market-shade" onClick={() => show(-1)}>
      <section role="dialog" aria-modal="true" aria-label={stall?.[0] ?? 'Giỏ hàng'} onClick={e => e.stopPropagation()}>
        <header><h2>{stall?.[0] ?? (panel === 6 ? 'Giỏ hàng' : 'Chuẩn bị mở bán')}</h2>
          <button aria-label="Đóng" onClick={() => show(-1)}>×</button></header>
        <div className="market-row"><b>Còn {money(purse)}</b><b>{count} tô · {count} khách</b></div>
        {stall ? <>
          <div className="market-speech" role="status"><span className="seller" aria-hidden="true"
            style={{backgroundPosition: ['11% 21%','87% 21%','11% 47%','87% 47%','11% 74%','87% 74%'][panel]}}/>{line || stall[2]}</div>
          <div className="market-goods">{stall[1].map(i => <button key={i} aria-pressed={item===i} onClick={() => choose(i)}>
            <FoodIcon item={i}/>{ingredientNames[i]}<br/>{money(price(i))}<br/><small>Kho {stock[i] ?? 0}</small></button>)}</div>
          <div className="market-row">Số phần
            <button disabled={qty<=1} onClick={() => {setQty(qty-1);setOffer('')}}>−</button>
            <b>{qty}</b>
            <button disabled={qty>=999-(stock[item] ?? 0)} onClick={() => {setQty(qty+1);setOffer('')}}>+</button>
            <button onClick={() => {setQty(Math.min(999-(stock[item] ?? 0),qty+5) || 1);setOffer('')}}>+5</button>
          </div>
          <label className="market-row">Trả giá (đ)
            <input inputMode="numeric" placeholder={String(total)} value={offer}
              onChange={e => setOffer(e.target.value.replace(/\D/g,'').slice(0,9))}/></label>
          <div className="market-row">{[.75,.85,.95].map(x => <button key={x} onClick={() => setOffer(String(Math.ceil(total*x)))}>{x*100}%</button>)}</div>
          <small>{bid > purse ? 'Vượt số tiền mang theo' : bid > total ? 'Cao hơn giá sạp' : 'Khả năng chốt ' + chance*100 + '%'} · Dưới {money(Math.ceil(total*.75))} sẽ bị từ chối.</small>
          <button className="deal" disabled={!valid || bid===total} onClick={() => trade(bid)}>Trả {money(bid)}</button>
          <button disabled={total>purse || (stock[item] ?? 0)+qty>999} onClick={() => trade(total)}>Mua đúng giá · {money(total)}</button>
          <button onClick={() => show(6)}>Xem giỏ hàng</button>
        </> : <>
          <p>Đã chi {money(spent)} · Ở quán còn {money(cash - purse)} · Đồ dư để dành ngày mai.</p>
          <div className="market-stock">{items.filter(i => stock[i]).map(i =>
            <span key={i}>{ingredientNames[i]} ×{stock[i]}</span>)}</div>
          <button className="deal" disabled={!count} onClick={openShop}>{count ? 'Mở bán · ' + count + ' khách' : 'Chưa đủ nguyên liệu'}</button>
          <button onClick={() => show(-1)}>Đi chợ tiếp</button>
          <button onClick={() => show(8)}>Đổi số tiền mang theo</button>
          <h3>Thực đơn · Màu đỏ là món còn thiếu</h3>
          {dishes.map(d => <div key={d.name}><b>{d.name}</b><br/>{[d.noodle,...d.needs].map(i =>
            <span key={i} style={{color: stock[i] ? '#146550' : '#bd3326'}}>{ingredientNames[i]}　</span>)}</div>)}
          {!!spent && <button onClick={undoShopping}>Trả lại hàng đã mua hôm nay</button>}
          {!spent && !count && cash < 12000 && <button onClick={undoShopping}>Nhận vốn cứu quán {money(rescueCash)}</button>}
        </>}
      </section>
    </div>}
  </main>
}
