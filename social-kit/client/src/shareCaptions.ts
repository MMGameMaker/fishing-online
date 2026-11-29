// Caption giọng bất cần để người chơi dán khi chia sẻ game lên Facebook. Facebook không cho điền sẵn nội dung bài đăng qua link
// chia sẻ, nên popup chép một caption ngẫu nhiên vào bộ nhớ tạm rồi báo người chơi dán vào bài.
export const SHARE_CAPTIONS: readonly string[] = [
  'Câu được thì ăn, không được thì thôi. Cá còn không cần tui thì tui cần ai.',
  'Vào đây câu cá, quên luôn hôm nay có việc gì cần làm. Kệ.',
  'Deadline cứ để đó, cá cắn rồi tính.',
  'Không câu được cá cũng không sao, tui câu cho vui chứ ai nợ ai.',
  'Thua cá cũng chẳng buồn, hồ còn đó, tui còn đó, chuyện khác tính sau.',
  'Ai hỏi sống thế nào. Câu cá. Hết.',
  'Tui không cần cá to, tui cần đứa nào đừng hỏi tui "dạo này sao rồi".',
  'Đứt dây thì thay dây. Đứt hứng thì đi ngủ.',
  'Câu 5 tiếng không dính con nào. Vẫn ngồi. Vẫn ổn. Vẫn không hiểu sao ổn.',
  'Cá đi thì để cá đi, cần câu ở lại với tui là đủ.',
  'Người ta lo kiếm tiền, tui lo kiếm con cá. Mỗi người một lối.',
  'Đừng rủ tui đi đâu cả. Tui bận ngồi chờ cái phao.',
  'Phao có chìm hay không thì tui cũng ngồi đó. Chuyện của phao.',
  'Không cần ai hiểu, không cần ai khen. Cần mỗi cái hồ yên tĩnh.',
  'Hôm nay xui, mai xui tiếp, mốt cũng được. Cứ câu.',
  'Cá không cắn thì tui nhìn cá bơi. Coi như xem phim miễn phí.',
  'Có người bỏ đi thì cũng như con cá thoát lưới thôi. Thả câu tiếp.',
  'Câu cho đã, không cần khoe, không cần ai thả tim. À thả tim thì cũng không chê.',
  'Sao phải căng thẳng. Cá còn không căng thẳng nữa là.',
  'Đứa nào bảo tui lười, tui đang bận ngồi không đàng hoàng.',
  'Điểm số, cấp độ, bảng xếp hạng. Tui kệ hết, tui chỉ cần cái hồ này.',
  'Thua thì thua, tui đâu có hứa là sẽ thắng.',
  'Bạn có thể coi thường tui, nhưng đừng coi thường con cá tui vừa câu được.',
  'Mặc kệ thiên hạ, tui có cần câu, có cái hồ, có cả buổi chiều.',
  'Vào hay không tuỳ bạn. Tui vẫn ngồi đây câu tiếp.',
];

/** Chọn một caption ngẫu nhiên; `random` truyền vào để test cố định kết quả. */
export function pickShareCaption(random: () => number = Math.random): string {
  const index = Math.min(SHARE_CAPTIONS.length - 1, Math.floor(random() * SHARE_CAPTIONS.length));
  return SHARE_CAPTIONS[index]!;
}
