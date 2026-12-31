import type { ReviewLine, ReviewTone } from './reviewComments'

export const starComments: Record<ReviewTone, readonly ReviewLine[]> = {
  good: [
    'Bỏ cả thảm đỏ để ngồi ghế nhựa. Xứng đáng!',
    'Mình đăng hình tô mì, fan tưởng phim mới.',
    'Ăn xong quên luôn chế độ ăn kiêng của đoàn phim.',
    'Quán này mà có vai chính, mình nhường liền.',
    'Kính đen che mặt chứ không che được nụ cười của mình.',
    'Mình khóc thật, đạo diễn khỏi cần thuốc nhỏ mắt.',
    'Đã dặn trợ lý ghi quán vào lịch trình hằng tuần.',
    ['Xá xíu bóng bẩy như giày cao gót của mình.', 'pork'],
  ],
  mild: [
    'Ngon, mà ánh sáng chụp hình hơi tối.',
    'Vừa miệng. Mình chừa bụng cho cảnh ăn tiếp theo.',
    'Ổn áp, có thêm khăn thơm nữa thì đúng chuẩn sao.',
    'Tô mì tròn vai, chưa tới mức đoạt giải.',
    'Nước dùng ngon nhưng làm mờ kính đen của mình.',
    'Mình thích, mà quản lý không cho húp hết nước.',
    'Phục vụ dễ thương, mèo thì hơi giành khung hình.',
  ],
  bad: [
    'Fan xin chữ ký mà tay mình dính nước mì.',
    'Mèo quán ăn ảnh hơn mình. Khó chấp nhận.',
    'Ngon mà nóng quá, son mình trôi hết.',
    'Ghế nhựa kêu một tiếng, cả quán quay lại nhìn mình.',
    'Mình đợi có người nhận ra mình. Không ai nhận ra.',
    'Tô mì được khen nhiều hơn phim mới của mình.',
    'Hôm nay mình diễn vai khách khó tính.',
  ],
  wrong: [
    'Kịch bản ghi một món, quán diễn món khác.',
    'Mình gọi một đằng, bếp cho ra một nẻo. Cắt!',
    'Tô này nhầm vai rồi. Mình rời phim trường đây.',
    'Quản lý mình sẽ gọi cho quán. Chắc vậy.',
  ],
  missed: [
    'Đoàn phim gọi mà mì chưa ra. Mình đi đây.',
    'Chờ lâu tới mức mình thuộc luôn thực đơn.',
    'Mình diễn cảnh đói bụng mà không cần diễn.',
    'Tóc mình hết nếp mà tô mì chưa thấy đâu.',
    'Ba trang kịch bản đọc xong, mì vẫn vắng mặt.',
    'Lần đầu có quán cho ngôi sao đứng ngoài lề.',
  ],
  lucky: [
    'Chưa được ăn nhưng được mèo cho chụp chung. Tha!',
    'Không có mì, bù lại không ai làm phiền mình.',
    'Quán đông vậy chắc ngon thật. Mình sẽ quay lại.',
  ],
}

export const starFarewells = [
  'Cảm ơn quán, đừng nói ai là mình ghé nha.',
  'Xe đón mình tới rồi. Hẹn trên màn ảnh!',
  'Mình sẽ có đôi lời. Nhớ đón đọc.',
]
