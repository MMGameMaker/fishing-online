# Tiện ích trình duyệt: tự mở ô đăng bài trong nhóm

Facebook không cho web ngoài (game) mở sẵn hộp thoại "Tạo bài viết" trong nhóm, và trình duyệt chặn trang này điều khiển trang kia. Cách duy nhất là một tiện ích chạy ngay trên trang Facebook.

Luồng: người chơi bấm **Vào nhóm** trong game → game mở nhóm với link `...#fo=<caption>` (và chép caption vào bộ nhớ tạm) → tiện ích đọc caption, bấm ô "Bạn viết gì đi…", dán sẵn vào "Tạo bài viết" → người chơi xem lại và tự bấm **Đăng**. Không cài tiện ích thì vẫn dùng được: bấm ô rồi Ctrl+V.

## Cài thử (Chrome, Edge)

1. Mở `chrome://extensions` (Edge: `edge://extensions`), bật **Developer mode**.
2. **Load unpacked**, chọn thư mục `social-kit/browser-extension`.
3. Vào game, câu cá, bấm **Vào nhóm** ở thẻ cá.

## Giới hạn

- Chưa kiểm chứng với Facebook thật (2026-11-28). Bộ chọn trong `content.js` dựa vào chữ "Bạn viết gì đi" / "Write something" và hộp thoại `role="dialog"`; Facebook đổi giao diện thì phải sửa.
- Facebook có thể bỏ phần `#` khi chuyển hướng (ví dụ lúc đăng nhập); khi đó tiện ích không dán được, dùng Ctrl+V.
- Muốn mọi người chơi dùng được phải đưa lên Chrome Web Store / Edge Add-ons (có phí và duyệt); trước mắt chỉ cài tay như trên.
- Không tự bấm Đăng, không đọc dữ liệu nào khác của Facebook, chỉ chạy trên `facebook.com/groups/*`.
