import { useState } from 'react'
import { useCooking } from '../core/cooking'
import { dishes, ingredientNames, type Ingredient } from '../core/menu'
import { items, odds, plan, price } from '../core/market'
import { money } from '../core/pricing'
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

export function Market() {
  const { stock = {}, day, cash, buy, openShop, spent, undoShopping } = useCooking()
  const reviews = useCooking(s => s.reviews.length)
  const debts = useCooking(s => s.debts.length)
  const [panel, show] = useState(-1)
  const [item, select] = useState<Ingredient>('mi')
  const [qty, setQty] = useState(1)
  const [offer, setOffer] = useState('')
  const [line, say] = useState('')
  const [at, move] = useState(-1)
  const stall = stalls[panel]
  const count = plan(stock).menu.length
  const total = qty * price(item)
  const bid = offer === '' ? total : Number(offer)
  const chance = odds(total,bid)
  const valid = bid > 0 && bid <= total && bid <= cash && (stock[item] ?? 0) + qty <= 999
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
      <strong>{money(cash)}</strong>
      {stalls.map(([name,goods],i) => <button key={name} aria-label={name}
        style={{left: i%2 ? '53%' : '2%', top: 16 + Math.floor(i/2)*22 + '%'}}
        onClick={() => { choose(goods[0]); move(i); show(i) }} />)}
      {at >= 0 && <span className="market-cat" key={at} style={{left: at%2 ? '46%' : '41%',top: 27 + Math.floor(at/2)*22 + '%'}}>🐱</span>}
      <button aria-label="Giỏ hàng" style={{left:'4%',top:'92%',height:'8%'}} onClick={() => show(6)} />
      <button aria-label="Về quán" style={{left:'51%',top:'92%',height:'8%'}} onClick={() => show(7)} />
    </div>
    <small>Chạm vào sạp để mua hàng · Xem công thức trong giỏ</small>
    {(reviews > 0 || debts > 0) && <div className="market-row">{reviews > 0 && <ReviewButton />}{debts > 0 && <DebtButton />}</div>}
    {panel >= 0 && <div className="market-shade" onClick={() => show(-1)}>
      <section role="dialog" aria-modal="true" aria-label={stall?.[0] ?? 'Giỏ hàng'} onClick={e => e.stopPropagation()}>
        <header><h2>{stall?.[0] ?? (panel === 6 ? 'Giỏ hàng' : 'Chuẩn bị mở bán')}</h2>
          <button aria-label="Đóng" onClick={() => show(-1)}>×</button></header>
        <div className="market-row"><b>{money(cash)}</b><b>{count} tô · {count} khách</b></div>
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
          <small>{bid > cash ? 'Không đủ tiền' : bid > total ? 'Cao hơn giá sạp' : 'Khả năng chốt ' + chance*100 + '%'} · Dưới {money(Math.ceil(total*.75))} sẽ bị từ chối.</small>
          <button className="deal" disabled={!valid || bid===total} onClick={() => trade(bid)}>Trả {money(bid)}</button>
          <button disabled={total>cash || (stock[item] ?? 0)+qty>999} onClick={() => trade(total)}>Mua đúng giá · {money(total)}</button>
          <button onClick={() => show(6)}>Xem giỏ hàng</button>
        </> : <>
          <p>Đã chi {money(spent)} · Đồ dư để dành ngày mai.</p>
          <div className="market-stock">{items.filter(i => stock[i]).map(i =>
            <span key={i}>{ingredientNames[i]} ×{stock[i]}</span>)}</div>
          <button className="deal" disabled={!count} onClick={openShop}>{count ? 'Mở bán · ' + count + ' khách' : 'Chưa đủ nguyên liệu'}</button>
          <button onClick={() => show(-1)}>Đi chợ tiếp</button>
          <h3>Thực đơn · Màu đỏ là món còn thiếu</h3>
          {dishes.map(d => <div key={d.name}><b>{d.name}</b><br/>{[d.noodle,...d.needs].map(i =>
            <span key={i} style={{color: stock[i] ? '#146550' : '#bd3326'}}>{ingredientNames[i]}　</span>)}</div>)}
          {!!spent && <button onClick={undoShopping}>Trả lại hàng đã mua hôm nay</button>}
          {!spent && !count && cash < 12000 && <button onClick={undoShopping}>Nhận vốn cứu quán 100.000đ</button>}
        </>}
      </section>
    </div>}
  </main>
}
