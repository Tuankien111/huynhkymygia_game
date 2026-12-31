import type { Guest, GuestMood } from './customers'
import { ingredientNames, mains, type Topping } from './menu'
import type { Order } from './orders'
import { money, toppingPrices } from './pricing'

// How the owner's decision left the guest. It tilts the stars without deciding them.
export type Attitude = 'pleased' | 'plain' | 'grumpy'

export type ChoiceId =
  | 'teo-book' | 'teo-claim'
  | 'tien-remake' | 'tien-argue'
  | 'loan-discount' | 'loan-gift' | 'loan-refuse'
  | 'na-change' | 'na-coax'
  | 'khoa-treat' | 'khoa-charge'

export const troublemakers = ['teo', 'tien', 'loan', 'na', 'khoa'] as const
export type Troublemaker = typeof troublemakers[number]
export const isTroublemaker = (id: Guest['id']): id is Troublemaker => troublemakers.some(other => other === id)

export const haggle = 5_000
export const viralBonus = 60_000
export const repayBonus = 10_000
export const extraTimeMs = 15_000
export const luck = { claim: .6, argue: .6, coax: .55, viral: .45 }
// Tèo settles sooner the longer his page gets, and always by the fourth line.
export const repayChance = (debts: number) => debts && Math.min(1, .4 + .15 * debts)

export type TroubleContext = {
  order: Order
  // The dish Bé Na would rather have.
  wish: Order | null
  // What the bowl on the counter is worth.
  sale: number
  tip: number
}

export type Choice = { id: ChoiceId; label: string; detail: string }
export type Trouble = { title: string; line: string; mood: GuestMood; choices: Choice[] }

export function giftFor(order: Order): Topping {
  return mains.find(item => order.needs[item]) ?? 'egg'
}

export function describeTrouble(guest: Troublemaker, { order, wish, sale }: TroubleContext): Trouble {
  switch (guest) {
    case 'teo': return {
      title: 'Tèo để quên ví',
      line: 'Ví anh để quên trên lưng con ngựa rồi. Ghi sổ nha em!',
      mood: 'happy',
      choices: [
        { id: 'teo-book', label: 'Ghi sổ nợ', detail: `Hôm nay chưa thu ${money(sale)}` },
        { id: 'teo-claim', label: 'Đòi tiền ngay', detail: 'Có thể được trả, có thể bị quỵt' },
      ],
    }
    case 'tien': return {
      title: 'Tiến đòi đổi tô',
      line: 'Theo sách em đọc thì tô này sai rồi. Đổi cho em tô khác!',
      mood: 'impatient',
      choices: [
        { id: 'tien-remake', label: 'Nấu lại tô khác', detail: 'Tốn thêm nguyên liệu, có thêm giờ' },
        { id: 'tien-argue', label: 'Đưa phiếu ra cãi', detail: 'Cãi thua chỉ được trả nửa giá' },
      ],
    }
    case 'loan': {
      const gift = giftFor(order)
      return {
        title: 'Dì Loan trả giá',
        line: 'Chỗ quen biết mà, bớt cho dì chút đi. Không thì cho thêm miếng!',
        mood: 'impatient',
        choices: [
          { id: 'loan-discount', label: `Bớt ${money(haggle)}`, detail: `Còn thu ${money(sale - haggle)}` },
          {
            id: 'loan-gift', label: `Cho thêm ${ingredientNames[gift].toLowerCase()}`,
            detail: `Tốn thêm ${money(toppingPrices[gift].cost)} nguyên liệu`,
          },
          { id: 'loan-refuse', label: 'Từ chối', detail: 'Thu đủ tiền, dì sẽ không vui' },
        ],
      }
    }
    case 'na': return {
      title: 'Bé Na đổi ý',
      line: `Hổng chịu đâu! Con muốn ăn ${(wish ?? order).dish.toLowerCase()} cơ!`,
      mood: 'sad',
      choices: [
        { id: 'na-change', label: 'Nấu theo ý mới', detail: `Thêm ${extraTimeMs / 1000} giây, vẫn dùng sợi này` },
        { id: 'na-coax', label: 'Dỗ bé ăn món cũ', detail: 'Bé không nghe thì mất phần thêm giờ' },
      ],
    }
    case 'khoa': return {
      title: 'Khoa đòi ăn miễn phí',
      line: 'Mình có 312 người theo dõi. Mời mình tô này, mình lên bài cho!',
      mood: 'happy',
      choices: [
        { id: 'khoa-treat', label: 'Mời tô này', detail: `Mất ${money(sale)}, bài hot thì được ${money(viralBonus)}` },
        { id: 'khoa-charge', label: 'Tính tiền', detail: 'Thu đủ tiền, Khoa sẽ dỗi' },
      ],
    }
  }
}

export type Decision = { attitude: Attitude; line: string } & (
  // The guest leaves: what was paid, what went into the debt book and what the owner added.
  | { next: 'settle'; sale: number; tip: number; owed?: number; extraCost?: number }
  | { next: 'remake' }
  | { next: 'change'; extraMs: number }
  | { next: 'resume' }
)

export function decideTrouble(
  choice: ChoiceId, { order, sale, tip }: TroubleContext, random: () => number,
): Decision {
  switch (choice) {
    case 'teo-book':
      return { next: 'settle', attitude: 'pleased', sale: 0, tip: 0, owed: sale, line: 'Anh nhớ mà! Đại ca nói là giữ lời.' }
    case 'teo-claim':
      return random() < luck.claim
        ? { next: 'settle', attitude: 'plain', sale, tip: 0, line: 'Ủa, ví nằm trong túi nè. Anh giỡn thôi!' }
        : { next: 'settle', attitude: 'grumpy', sale: 0, tip: 0, line: 'Ê có công an kìa! …Anh đi trước nha!' }
    case 'tien-remake':
      return { next: 'remake', attitude: 'pleased', line: 'Tiến đang chờ tô mới. Chọn sợi để nấu lại.' }
    case 'tien-argue':
      return random() < luck.argue
        ? { next: 'settle', attitude: 'plain', sale, tip, line: 'À… em đọc nhầm phiếu bàn bên. Em xin lỗi!' }
        : { next: 'settle', attitude: 'grumpy', sale: Math.round(sale / 2000) * 1000, tip: 0, line: 'Sách không bao giờ sai! Em trả nửa giá thôi.' }
    case 'loan-discount':
      return { next: 'settle', attitude: 'pleased', sale: sale - haggle, tip: 0, line: 'Vậy mới là chỗ quen biết chứ con!' }
    case 'loan-gift':
      return {
        next: 'settle', attitude: 'pleased', sale, tip: 0, extraCost: toppingPrices[giftFor(order)].cost,
        line: 'Dì ăn có chút xíu hà. Lần sau cho thêm nữa nha!',
      }
    case 'loan-refuse':
      return { next: 'settle', attitude: 'grumpy', sale, tip: 0, line: 'Trời ơi, buôn bán gì mà cứng ngắc vậy con!' }
    case 'na-change':
      return { next: 'change', attitude: 'pleased', extraMs: extraTimeMs, line: 'Bé Na cười toe. Nấu theo phiếu mới nha!' }
    case 'na-coax':
      return random() < luck.coax
        ? { next: 'resume', attitude: 'plain', line: 'Dỗ được rồi! Bé chịu ăn món cũ.' }
        : { next: 'change', attitude: 'grumpy', extraMs: 0, line: 'Bé khóc to hơn. Đành nấu món mới thôi!' }
    case 'khoa-treat':
      return random() < luck.viral
        ? { next: 'settle', attitude: 'pleased', sale: 0, tip: viralBonus, line: 'Bài lên xu hướng rồi! Fan đang ghé ủng hộ quán.' }
        : { next: 'settle', attitude: 'pleased', sale: 0, tip: 0, line: 'Bài được ba lượt thích, có một của mẹ mình.' }
    case 'khoa-charge':
      return { next: 'settle', attitude: 'grumpy', sale, tip: 0, line: 'Quán không hiểu sức mạnh truyền thông rồi.' }
  }
}

// Said when the wrong bowl arrives. The owner lets the guest go or cooks another.
export const angryLines: Record<Guest['id'], string> = {
  mai: 'Trời đất, cô đâu có kêu tô này!',
  tu: 'Mở hộp ra không phải món chú đặt!',
  minh: 'Khoan, đây đâu phải món mình gọi.',
  teo: 'Giỡn mặt hả? Tô này của ai đây!',
  tien: 'Tô này sai so với phiếu. Em có bằng chứng!',
  loan: 'Trời ơi, làm ăn gì mà đưa lộn món vậy con!',
  na: 'Hu hu, hổng phải món của con!',
  khoa: 'Sai món rồi! Máy mình đang quay đó nha!',
  star: 'Xin lỗi, mình không gọi món này.',
}
