import type { Guest } from './customers'

// How the owner sounded, and so how the guest answers.
export type ReplyTone = 'sorry' | 'thanks' | 'sassy' | 'plain'

// Suggested openers for the reply box. The owner may send them as they are or rewrite them.
export const quickReplies: Record<Exclude<ReplyTone, 'plain'>, { label: string; lines: readonly string[] }> = {
  sorry: {
    label: 'Xin lỗi',
    lines: [
      'Dạ quán xin lỗi, lần sau quán làm kỹ hơn ạ!',
      'Quán xin lỗi nha, bữa nay bếp hơi rối!',
      'Lỗi của quán hết trơn, mong mình thông cảm!',
    ],
  },
  thanks: {
    label: 'Cảm ơn',
    lines: [
      'Quán cảm ơn nhiều, nhớ ghé lại nha!',
      'Cảm ơn mình đã ủng hộ quán hen!',
      'Đọc mà ấm lòng ghê, quán cảm ơn nha!',
    ],
  },
  sassy: {
    label: 'Trả treo',
    lines: [
      'Chê vậy chứ tô sạch bong, mắc gì chê?',
      'Khó tính vậy thì tự nấu cho lẹ nha!',
      'Ủa rồi ai ép ăn đâu mà la?',
      'Quán bán mì chứ hông bán sự hài lòng nha!',
      'Chấm sao ít vậy, bộ sao để dành ăn Tết hả?',
    ],
  },
}

const signs: Array<[ReplyTone, RegExp]> = [
  ['sassy', /mắc gì|tự nấu|khó tính|ai ép|ai mời|ai biểu|kệ|chê (gì|vậy|hoài)|hông bán sự|để dành|thì sao|nhiều chuyện|xạo|ủa rồi|đừng (có )?ăn|đừng (có )?ghé|không thích thì|hông thích thì|lêu|plè/],
  ['sorry', /xin lỗi|sorry|thông cảm|lỗi (của|tại) quán|rút kinh nghiệm|bỏ qua|tha (cho|lỗi)/],
  ['thanks', /cảm ơn|cám ơn|thank|ghé lại|hẹn gặp|ủng hộ|thương/],
]
export function toneOf(text: string): ReplyTone {
  const lower = text.normalize('NFC').toLowerCase()
  return signs.find(([, sign]) => sign.test(lower))?.[0] ?? 'plain'
}

export const comebacks: Record<Guest['id'], Record<ReplyTone, readonly string[]>> = {
  mai: {
    sassy: ['Ủa con, cô bán cá ba chục năm, cãi lộn cô chưa thua ai nha!', 'Miệng con còn cay hơn ớt trong tô. Mai cô qua cãi tiếp!', 'Giỏi! Cô chụp màn hình gửi má con rồi đó.'],
    sorry: ['Thôi cô thương, lần sau thêm miếng rau là huề.', 'Biết xin lỗi là ngoan. Cô bỏ qua đó nha.'],
    thanks: ['Trời ơi dễ thương! Mai cô dắt cả xóm qua.', 'Khỏi cảm ơn, nhớ nhớ mặt cô là được.'],
    plain: ['Ừ, cô đọc rồi đó. Đọc bằng kính lão luôn.', 'Con nói vậy thì cô biết vậy.'],
  },
  tu: {
    sassy: ['Chú trả lời chậm vì đang cười. Cãi hay đó con!', 'Hồi trẻ chú còn lì hơn con. Hiệp hai không?', 'Nói nữa chú đặt hai chục tô giao lên lầu năm nha!'],
    sorry: ['Thôi khỏi lỗi phải, lần sau giao lẹ là chú vui.', 'Được rồi, chú già rồi, mau quên lắm.'],
    thanks: ['Quán có tâm, chú để dành số điện thoại rồi.', 'Khách sáo quá! Chú ngại, chú đặt thêm tô nữa.'],
    plain: ['Chú thấy tin nhắn rồi. Mà chú bấm lộn nút thích.', 'Rồi rồi, để chú kiếm cặp kính đọc lại.'],
  },
  minh: {
    sassy: ['Phản hồi này gắt hơn sếp mình. Quán có tuyển người không?', 'Mình tính sửa thành năm sao, giờ tính lại.', 'Ok, mình thua. Mai mình qua ăn trong im lặng.'],
    sorry: ['Không sao, công ty mình còn chưa bao giờ xin lỗi mình.', 'Quán nhận lỗi nhanh hơn đội mình sửa lỗi. Nể!'],
    thanks: ['Tự nhiên thấy được trân trọng. Hiếm ghê.', 'Mai họp xong mình ghé, giữ chỗ nha.'],
    plain: ['Đã xem. À không, đã đọc kỹ.', 'Mình ghi nhận, sẽ phản hồi trong giờ hành chính.'],
  },
  teo: {
    sassy: ['Ê ê, dám trả treo đại ca? …Mà nói cũng đúng.', 'Gan! Từ trước giờ chỉ có má anh dám nói vậy.', 'Chiều anh qua. Qua ăn thôi, đừng gọi công an.'],
    sorry: ['Đứng lên! Đại ca không nhận quỳ. Nhận thêm trứng.', 'Anh tha. Đừng nói ai là anh hiền.'],
    thanks: ['Khỏi cảm ơn, anh ngại. Đàn em đang nhìn.', 'Từ nay ai chê quán cứ báo tên anh.'],
    plain: ['Anh đọc rồi. Đọc hai lần. Chưa hiểu.', 'Ừ. Đại ca ghi nhận.'],
  },
  tien: {
    sassy: ['Lập luận này thiếu nguồn trích dẫn, em chấm ba điểm.', 'Theo thống kê, 87% người trả treo là do em nói trúng.', 'Em đã soạn phản biện mười hai trang. Mời quán đọc.'],
    sorry: ['Lời xin lỗi hợp lệ, có đủ chủ ngữ và vị ngữ.', 'Em chấp nhận. Đã lưu vào phụ lục C.'],
    thanks: ['Em chỉ làm vì khoa học. Nhưng mà em vui.', 'Dữ liệu cho thấy quán dễ thương. Em sẽ quay lại.'],
    plain: ['Em đã đọc và gạch chân ba chỗ.', 'Thông tin này sẽ có trong bài kiểm tra.'],
  },
  loan: {
    sassy: ['Á à! Cãi dì hả? Dì trả giá ngoài chợ hai tiếng chưa mệt đâu con!', 'Nói câu nữa là dì đòi bớt mười ngàn liền!', 'Miệng lanh ghê! Có người yêu chưa dì giới thiệu cháu dì?'],
    sorry: ['Xin lỗi suông hả con? Bớt dì năm ngàn đi.', 'Thôi dì bỏ qua. Bỏ qua chứ chưa quên.'],
    thanks: ['Cảm ơn thì bữa sau múc đầy tay chút nha!', 'Ngoan! Để dì đi khoe cả xóm.'],
    plain: ['Dì đọc rồi. Giờ bớt được nhiêu?', 'Ừa, để dì hỏi bà Sáu coi con nói đúng không.'],
  },
  na: {
    sassy: ['Con méc má con á! Má con dữ lắm á!', 'Lêu lêu! Chủ quán chọc con nít kìa bà con ơi!', 'Bạn gấu nói quán hư. Con cũng thấy vậy.'],
    sorry: ['Dạ con tha á. Mà cho con thêm trứng nha!', 'Hứa móc ngoéo đi rồi con hết giận!'],
    thanks: ['Hí hí, con thương quán bằng cái bụng con nè!', 'Mai con đòi má chở qua nữa!'],
    plain: ['Con chưa biết đọc hết, má đọc cho con nghe rồi.', 'Dạaa!'],
  },
  khoa: {
    sassy: ['Drama tới rồi! Cảm ơn quán, video này chắc triệu view.', 'Trả treo reviewer? Mình ghim bình luận này liền!', 'Quán cãi cuốn quá, mình bật livestream rồi đó.'],
    sorry: ['Lời xin lỗi này lên hình rất đẹp. Quay lại lần hai nha?', 'Mình bỏ qua. 312 người theo dõi cũng bỏ qua.'],
    thanks: ['Chia sẻ mã giảm giá thì mình cảm ơn lại nha!', 'Quán dễ thương xỉu, để mình thả tim.'],
    plain: ['Bình luận này mình cho lên story rồi nha.', 'Nội dung hơi nhạt, quán thêm biểu cảm đi.'],
  },
  star: {
    sassy: ['Ôi, người đầu tiên dám nói thẳng với mình. Mình thích!', 'Quản lý bảo mình đừng trả lời, mà mình nhịn hông được!', 'Cãi có duyên ghê. Đi đóng phim với mình không?'],
    sorry: ['Không sao đâu, đời diễn viên mình quay lại chục lần là thường.', 'Lời xin lỗi rất nhập vai. Mình cảm động rồi.'],
    thanks: ['Hẹn quán sau buổi ra mắt phim nha!', 'Để mình kể fan nghe quán này đáng yêu cỡ nào.'],
    plain: ['Mình đọc rồi nha, đang giữa hai cảnh quay.', 'Trợ lý mình đã lưu lại. Cảm ơn quán!'],
  },
}

export function answer(guestId: Guest['id'], text: string, said: readonly string[], random: () => number): string {
  const lines = comebacks[guestId][toneOf(text)]
  const fresh = lines.filter(line => !said.includes(line))
  const options = fresh.length ? fresh : lines
  return options[Math.floor(random() * options.length)]
}
