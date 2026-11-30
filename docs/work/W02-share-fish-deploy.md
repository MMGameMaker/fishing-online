# W02 — Chia sẻ thẻ cá lên tường Facebook: triển khai lên server playtest

Tài liệu bàn giao cho agent / người làm trên máy chạy server công khai `desktop-oohtpvv` (địa chỉ `https://desktop-oohtpvv.tail21ba23.ts.net`). Việc nhật ký chi tiết nằm ở `docs/work/W02-art-map-ho.md` (các mục 2026-11-28 và 2026-11-29).

## Mục tiêu

Khi người chơi câu được cá và bấm nút **Share** (biểu tượng pixel, cạnh phải thẻ cá), Facebook mở hộp thoại chia sẻ lên tường và bài đăng hiện **ảnh thẻ cá** (đúng popup thông tin cá trong game) làm xem trước, kèm lời rủ "vào câu cá với tôi" có tên cá.

## Tình trạng

- Code đã xong và đã commit trong repo (client, social-kit, Server). tsc sạch, vitest 402 test qua, test Server cho `Modules/Share` qua.
- Server công khai **đang chạy bản cũ**: `GET /api/v1/share/fish` trả 404 (đo ngày 2026-11-30). Vì vậy hộp thoại Facebook trống, không có ảnh.
- Chưa kiểm chứng trên Facebook thật. Chỉ chạy được trên địa chỉ công khai (`ts.net`), không chạy được trên localhost.

## Cách hoạt động (để hiểu khi gỡ lỗi)

1. Câu được cá → client vẽ thẻ cá thành PNG 1200x630 (`client-v0/src/online/fishing/shareCardImage.ts`) và gửi `POST /api/v1/me/share-card` (cần đăng nhập). Server lưu file vào thư mục `Share:CardDirectory` (mặc định `share-cards` cạnh file chạy) và trả `id`.
2. Bấm Share → mở `https://www.facebook.com/sharer/sharer.php?u=<link chia sẻ>&quote=<lời rủ>`. Link chia sẻ là `/api/v1/share/fish?s=<mã loài>&i=<tên ảnh>&c=<id ảnh thẻ>`.
3. Trang đó (`server/FishingOnline.Api/Modules/Share/ShareModule.cs`) trả HTML có thẻ Open Graph `og:image` trỏ vào `/api/v1/share/card/<id>.png`. Facebook đọc thẻ này để hiện ảnh. Người bấm vào link bài đăng được chuyển về `/pier.html`.
4. Chưa tải xong ảnh thẻ hoặc tải lỗi thì dùng ảnh cá mặc định `client-v0/public/assets/share/<tên>.png`.

## Việc cần làm trên máy `desktop-oohtpvv`

1. Lấy code mới nhất (`git pull`). Kiểm tra có file `server/FishingOnline.Api/Modules/Share/ShareModule.cs` và migration `20261128064449_ACCOUNT_Links`.
2. Dựng lại bản playtest bằng `tools/run-playtest.ps1` (build client với `VITE_USE_MOCK=false`, publish API, chạy migration, chạy Caddy, bật Funnel):

   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File tools\run-playtest.ps1 -PublicHost desktop-oohtpvv.tail21ba23.ts.net
   ```

   - Mặc định script dùng Docker cho Postgres/Redis. Nếu máy đó dùng Postgres/Redis có sẵn (ví dụ Postgres portable ở `D:\Tools\postgres`, cổng 55432), thêm `-SkipInfra` và đặt trước `ConnectionStrings__Postgres`, `ConnectionStrings__Redis`. Với `-SkipInfra`, script chạy `dotnet ef database update` nên migration tự áp.
   - Cần `client-v0/.env.local` có `VITE_FIREBASE_*`. Muốn nút Messenger/Facebook App ID thì thêm `VITE_FACEBOOK_APP_ID` (hiện nút Share lên tường không cần).
3. Mở game bằng `https://desktop-oohtpvv.tail21ba23.ts.net/pier.html`, **không** dùng localhost.

## Kiểm tra

1. Mở `https://desktop-oohtpvv.tail21ba23.ts.net/api/v1/share/fish?s=<mã loài>&i=<tên ảnh>` trên trình duyệt: phải ra trang chuyển hướng về game (không phải 404). Mã loài và tên ảnh lấy từ `client-v0/public/assets/share/` và cấu hình cá của Server.
2. Câu một con cá, bấm Share. Hộp thoại Facebook phải hiện ảnh thẻ cá làm xem trước. Xem thư mục `share-cards` có file PNG mới.
3. Nếu Facebook hiện ảnh cũ hoặc không hiện ảnh: dán link chia sẻ vào [Sharing Debugger của Meta](https://developers.facebook.com/tools/debug/), bấm Scrape Again, đọc cảnh báo.
4. Gỡ lỗi nhanh: `POST /api/v1/me/share-card` bị 400 nếu PNG không đúng 1200x630 hoặc quá 600 KB, bị `RATE_LIMITED` quá 30 lần mỗi giờ mỗi người. Log API nằm ở `.local\playtest\logs\` (có thể chứa thông tin máy, không chia sẻ ra ngoài).

## Chưa kiểm chứng / lưu ý

- Facebook có điền sẵn lời rủ (tham số `quote`) vào hộp thoại sharer hay không. Nếu không, lời rủ đã được chép vào bộ nhớ tạm, người chơi dán bằng Ctrl+V.
- Facebook không cho web ngoài dán ảnh thẳng vào ô soạn bài, nên ảnh chỉ hiện qua xem trước link. Không có cách làm khác từ phía game.
- Thư mục `share-cards` chưa có cơ chế dọn ảnh cũ, theo dõi dung lượng ổ đĩa khi chạy lâu.
- Nhóm Facebook: nút "Vào nhóm" và tiện ích trình duyệt (`social-kit/browser-extension`) đã bỏ khỏi game, chỉ còn trong repo.

## Báo lại

Sau khi chạy xong, ghi kết quả (404 còn hay hết, Facebook có hiện ảnh không, lỗi gặp phải) vào mục cuối của `docs/work/W02-art-map-ho.md`.
