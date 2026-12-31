import { useState } from 'react'
import { priceBook, useCooking } from '../core/cooking'
import { guestCount } from '../core/levels'
import { cheapestBowl, items, odds, plan, price, stockLimit } from '../core/market'
import { dishes, ingredientNames, type Ingredient } from '../core/menu'
import { fixedPriceDays, listPrice, menuPrice, money, priceRange, priceStep, rescueCash } from '../core/pricing'
import { FoodIcon } from './FoodArt'
import { ReviewButton } from './ReviewBook'
import { DebtButton } from './DebtBook'
import { ShopBoard } from './ShopBoard'
import './market.css'

const stalls = [
  ['Chú Ba Mì', ['mi','hutieu','bun'], 'Sợi dài, tình nghĩa cũng dài. Mua mấy phần con?', 'Chốt! Chú bớt tiền chứ không bớt sợi nghen!', 'Giá đó chú kéo mì tới Tết cũng chưa đủ trả tiền bột!', 'Con mua sợi mì hay mua sợi dây thun?'],
  ['Dì Bảy Heo', ['pork','loin','mince','kidney'], 'Xá xíu mới ra lò, thơm tới cuối hẻm!', 'Thôi lấy đi! Nay dì bán vì đam mê!', 'Bớt nữa là dì phải qua quán con ăn thiếu đó!', 'Giá đó dì cho con đứng ngắm con heo!'],
  ['Anh Tư Tôm', ['shrimp','squid','fishball'], 'Tôm mới đi tập gym về, chắc thịt lắm!', 'Chốt lẹ trước khi con tôm đổi ý!', 'Con mực nghe giá xong phun mực vô sổ anh rồi!', 'Giá này anh bán nước biển, em lấy mấy lít?'],
  ['Bà Sáu Rau', ['greens','chives','sprouts','scallion'], 'Cải mướt hơn tóc bà hồi mười tám!', 'Ừ, bà thương. Bữa sau nhớ thêm rau cho khách!', 'Bà đem về trồng lại coi bộ có lời hơn!', 'Con trả vậy cọng giá cũng thấy mất giá!'],
  ['Cu Tí', ['egg','wonton','wontonPork'], 'Hoành thánh em gói, má em kiểm hàng!', 'Chốt nghen, đừng méc má em!', 'Em vừa hỏi má. Má cầm chổi đi ra rồi kìa!', 'Giá đó chỉ còn vỏ trứng thôi à!'],
  ['Chị Chín Cay', ['shallots','chili','pepper'], 'Chanh chua, ớt cay, chị thì ngọt!', 'Chị chịu! Miệng em ngọt hơn trà tắc!', 'Bớt nữa là chị phải khóc thay củ hành!', 'Ớt cay có một, nghe em trả chị cay tới mười!'],
] as const

// Prices are listed while the shop is new. After that the owner may change them.
function MenuBoard() {
  const s = useCooking()
  const { day, stock = {}, setPrice } = s
  const book = priceBook(s)
  const fixed = day <= fixedPriceDays
  return <>
    <h3>Thực đơn & bảng giá</h3>
    <small>{fixed ? `Giá niêm yết. Từ ngày ${fixedPriceDays + 1} được chỉnh giá.` : 'Cao hơn giá niêm yết thì khách dễ chê.'} Màu đỏ là nguyên liệu còn thiếu.</small>
    <ul className="menu-board">{dishes.map(dish => {
      const amount = menuPrice(dish, book)
      const listed = listPrice(dish, book.bonus)
      const { min, max } = priceRange(dish, book.bonus)
      return <li key={dish.name} data-dish={dish.name}>
        <div>
          <b>{dish.name}</b>
          <p>{[dish.noodle,...dish.needs].map(i => <span key={i} data-missing={!stock[i]}>{ingredientNames[i]}</span>)}</p>
        </div>
        <div className="menu-board__price">
          {!fixed && <button aria-label={'Giảm giá ' + dish.name} disabled={amount - priceStep < min} onClick={() => setPrice(dish.name, amount - priceStep)}>−</button>}
          <span><b data-testid="price">{money(amount)}</b>{amount !== listed && <small>Niêm yết {money(listed)}</small>}</span>
          {!fixed && <button aria-label={'Tăng giá ' + dish.name} disabled={amount + priceStep > max} onClick={() => setPrice(dish.name, amount + priceStep)}>+</button>}
        </div>
      </li>
    })}</ul>
  </>
}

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
  const purse = Math.max(cash, 0)
  const expected = guestCount(day)
  const count = plan(stock).menu.length
  const total = qty * price(item)
  const bid = offer === '' ? total : Number(offer)
  const chance = odds(total,bid)
  const valid = bid > 0 && bid <= total && bid <= purse && (stock[item] ?? 0) + qty <= stockLimit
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
    <div className="market-head"><b>Màn {day} · {expected} khách</b><span data-ready={count >= expected}>Đủ đồ nấu {count} tô</span></div>
    <div className="market-map">
      <strong>{money(purse)}</strong>
      {stalls.map(([name,goods],i) => <button key={name} aria-label={name}
        style={{left: i%2 ? '53%' : '2%', top: 16 + Math.floor(i/2)*22 + '%'}}
        onClick={() => { choose(goods[0]); move(i); show(i) }} />)}
      {at >= 0 && <span className="market-cat" key={at} style={{left: at%2 ? '46%' : '41%',top: 27 + Math.floor(at/2)*22 + '%'}}>🐱</span>}
      <button aria-label="Giỏ hàng" style={{left:'4%',top:'92%',height:'8%'}} onClick={() => show(6)} />
      <button aria-label="Về quán" style={{left:'51%',top:'92%',height:'8%'}} onClick={() => show(7)} />
    </div>
    <div className="market-row market-extras">
      <button type="button" className="restart service-switch" onClick={() => show(8)}>Nâng cấp & nhân viên</button>
      {reviews > 0 && <ReviewButton />}{debts > 0 && <DebtButton />}
    </div>
    {panel === 8 && <ShopBoard close={() => show(-1)} />}
    {panel >= 0 && panel < 8 && <div className="market-shade" onClick={() => show(-1)}>
      <section role="dialog" aria-modal="true" aria-label={stall?.[0] ?? (panel === 6 ? 'Giỏ hàng' : 'Chuẩn bị mở bán')} onClick={e => e.stopPropagation()}>
        <header><h2>{stall?.[0] ?? (panel === 6 ? 'Giỏ hàng' : 'Chuẩn bị mở bán')}</h2>
          <button aria-label="Đóng" onClick={() => show(-1)}>×</button></header>
        <div className="market-row"><b>Còn {money(purse)}</b><b>Màn {day}: {expected} khách</b></div>
        {stall ? <>
          <div className="market-speech" role="status"><span className="seller" aria-hidden="true"
            style={{backgroundPosition: ['11% 21%','87% 21%','11% 47%','87% 47%','11% 74%','87% 74%'][panel]}}/>{line || stall[2]}</div>
          <div className="market-goods">{stall[1].map(i => <button key={i} aria-pressed={item===i} onClick={() => choose(i)}>
            <FoodIcon item={i}/>{ingredientNames[i]}<br/>{money(price(i))}<br/><small>Kho {stock[i] ?? 0}</small></button>)}</div>
          <div className="market-row">Số phần
            <button disabled={qty<=1} onClick={() => {setQty(qty-1);setOffer('')}}>−</button>
            <b>{qty}</b>
            <button disabled={qty>=stockLimit-(stock[item] ?? 0)} onClick={() => {setQty(qty+1);setOffer('')}}>+</button>
            <button onClick={() => {setQty(Math.min(stockLimit-(stock[item] ?? 0),qty+5) || 1);setOffer('')}}>+5</button>
          </div>
          <label className="market-row">Trả giá (đ)
            <input inputMode="numeric" placeholder={String(total)} value={offer}
              onChange={e => setOffer(e.target.value.replace(/\D/g,'').slice(0,9))}/></label>
          <div className="market-row">{[.75,.85,.95].map(x => <button key={x} onClick={() => setOffer(String(Math.ceil(total*x)))}>{x*100}%</button>)}</div>
          <small>{bid > purse ? 'Vượt số tiền đang có' : bid > total ? 'Cao hơn giá sạp' : 'Khả năng chốt ' + chance*100 + '%'} · Dưới {money(Math.ceil(total*.75))} sẽ bị từ chối.</small>
          <button className="deal" disabled={!valid || bid===total} onClick={() => trade(bid)}>Trả {money(bid)}</button>
          <button disabled={total>purse || (stock[item] ?? 0)+qty>stockLimit} onClick={() => trade(total)}>Mua đúng giá · {money(total)}</button>
          <button onClick={() => show(6)}>Xem giỏ hàng</button>
        </> : <>
          <p>Đã chi {money(spent)} · Đồ dư để dành ngày mai.</p>
          <div className="market-need" role="status" data-ready={count >= expected}>
            <b>Đủ đồ nấu {count}/{expected} tô</b>
            <progress max={expected} value={Math.min(count, expected)} aria-hidden="true" />
            <span>{count >= expected ? 'Đủ cho cả màn này!' : `Còn thiếu ${expected - count} tô, khách tới sau sẽ hụt món.`}</span>
          </div>
          <div className="market-stock">{items.filter(i => stock[i]).map(i =>
            <span key={i}>{ingredientNames[i]} ×{stock[i]}</span>)}</div>
          <button className="deal" disabled={!count} onClick={() => openShop(performance.now())}>{count ? 'Mở bán · ' + expected + ' khách' : 'Chưa đủ nguyên liệu'}</button>
          <button onClick={() => show(-1)}>Đi chợ tiếp</button>
          <MenuBoard />
          {!!spent && <button onClick={undoShopping}>Trả lại hàng đã mua hôm nay</button>}
          {!spent && !count && cash < cheapestBowl && <button onClick={undoShopping}>Nhận vốn cứu quán {money(rescueCash)}</button>}
        </>}
      </section>
    </div>}
  </main>
}
