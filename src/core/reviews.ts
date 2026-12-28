import type { Guest, Outcome } from './customers'

export function isDelivery(guest: Guest) {
  return guest.id === 'tu'
}

const stars = { perfect: 5, served: 4, missed: 1 } as const
const comments = {
  mai: { perfect: 'Mì dai vừa tới, ngon quá!', served: 'Trứng ngon, nước dùng ngọt!', missed: 'Cô đợi lâu quá rồi.' },
  tu: { perfect: 'Giao nhanh, mì còn dai!', served: 'Gói kỹ, nước dùng còn nóng.', missed: 'Chú chưa nhận được mì.' },
  minh: { perfect: 'Đủ vị, sợi mì tuyệt lắm!', served: 'Tô đặc biệt đầy đặn ghê!', missed: 'Mình trễ giờ làm rồi.' },
} satisfies Record<Guest['id'], Record<Outcome, string>>

export function reviewFor(guest: Guest, outcome: Outcome) {
  return { stars: stars[outcome], comment: comments[guest.id][outcome] }
}

export function averageStars(results: readonly Outcome[]) {
  if (!results.length) return 0
  return results.reduce((total, result) => total + stars[result], 0) / results.length
}
