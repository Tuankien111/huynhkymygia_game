import type { Guest } from './customers'

// Written when the bowl was right but the noodles left the pot at the wrong time.
export const noodleComments: Record<Guest['id'], Record<'raw' | 'mushy', readonly string[]>> = {
  mai: {
    raw: ['Sợi còn cứng, cô nhai muốn rớt hàm răng giả.', 'Mì chưa kịp chín mà quán đã kịp tính tiền.'],
    mushy: ['Sợi nhão quá, cô tưởng gọi nhầm cháo.', 'Gắp lên là sợi đứt. Cô ăn bằng muỗng luôn.'],
  },
  tu: {
    raw: ['Sợi sống nhăn, chú tưởng quán giao tăm.', 'Chú nhai rộp rộp, hàng xóm hỏi ăn bánh tráng hả.'],
    mushy: ['Mì tới nơi thành hồ dán. Chú dán được cái phong bì.', 'Sợi mềm hơn cái nệm ở nhà chú.'],
  },
  minh: {
    raw: ['Sợi còn sống như deadline của mình.', 'Vớt sớm quá, sợi chưa kịp mở mắt.'],
    mushy: ['Sợi nhão như mình chiều thứ sáu.', 'Vớt trễ rồi, sợi mất hết ý chí.'],
  },
  teo: {
    raw: ['Sợi cứng hơn nắm đấm của anh. Vớt vội vậy em?', 'Anh cắn một cái, sợi cắn lại anh.'],
    mushy: ['Mì gì mềm xèo, mất hết khí thế giang hồ.', 'Sợi chưa gắp đã đầu hàng. Yếu!'],
  },
  tien: {
    raw: ['Sợi thiếu ít nhất một phút trong nồi. Em có đồng hồ.', 'Độ cứng đo được ngang cây bút chì 2B.'],
    mushy: ['Sợi trương nở quá giới hạn trong sách giáo khoa.', 'Em kết luận: vớt trễ. Bằng chứng: tô này.'],
  },
  loan: {
    raw: ['Mì sống mà bán giá mì chín, dì không chịu!', 'Tiếc củi hả con? Sợi còn cứng ngắc nè.'],
    mushy: ['Sợi nở bung, dì tưởng được cho thêm. Ai dè nhão!', 'Nhão nhoẹt vậy bớt cho dì năm ngàn mới phải.'],
  },
  na: {
    raw: ['Mì cứng quá, răng sữa con lung lay luôn!', 'Con nhai mỏi miệng ghê, mì chưa chín á!'],
    mushy: ['Mì mềm nhũn giống con sên á. Ghê!', 'Con gắp hoài, mì đứt hoài. Hổng vui!'],
  },
  khoa: {
    raw: ['Tiếng nhai giòn rụm. Mà đây là mì, không phải khoai!', 'Sợi chưa chín, mình phải cắt cảnh này.'],
    mushy: ['Sợi nhão lên hình không đẹp chút nào.', 'Mình kéo sợi quay phim, nó đứt giữa cảnh.'],
  },
  star: {
    raw: ['Sợi còn sống. Mình đâu có đóng phim sinh tồn.', 'Cứng quá, nha sĩ của mình sẽ giận quán.'],
    mushy: ['Sợi nhão, cảnh húp mì phải quay lại từ đầu.', 'Mì mềm nhũn như kịch bản tập cuối.'],
  },
}

export const priceComments: readonly string[] = [
  'Giá niêm yết treo một đằng, bảng giá mới ghi một nẻo.',
  'Ăn thì được mà trả tiền xong thấy no ngang.',
  'Bảng giá hôm nay cay hơn sa tế.',
  'Giá này chắc tính luôn tiền con mèo.',
  'Tô mì bình dân, giá thì hơi quý tộc.',
  'Giá lên lẹ hơn nước sôi. Quán xem lại nha!',
]
