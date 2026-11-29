# Fishing Online — Web Client

Phaser 3 + Vite + TypeScript. Toàn bộ mã game nằm trong `src/online/`; trang vào game là `pier.html` (bản chính), `fishing.html` (hồ), `cabin.html` (khu cabin).
Server thật: [../server/README.md](../server/README.md).

## Chạy

```bash
npm install
npm run dev     # http://localhost:5173/pier.html — mặc định dùng dữ liệu MOCK trong trình duyệt
```

Không có `.env.local` thì dev chạy mock, `npm run build` dùng Server thật (`VITE_USE_MOCK=false`). Biến mẫu: `.env.example`. Từ thư mục gốc có thể dùng `run-mock.bat` / `run-real.bat`.

Mock URL: `?mockError=SEAT_TAKEN` (lỗi giả), `?mockPing=150` (độ trễ giả), `?scene=ui-demo`, `?scene=char-debug` (trang `fishing.html`).

## Kiểm tra

`npm run typecheck`, `npm run lint:online`, `npm run test:online`, `npm run build`.

## Cấu trúc

- `src/online/` — core (boot, env, âm thanh), scenes (pier/lake/cabin), fishing (minigame), ui, social, state, `net/` (REST + SignalR theo contract), `mock/` (backend giả theo contract).
- `src/firebaseAuth.js`, `src/art.js` — đăng nhập Google/Facebook (Firebase) và icon cá vẽ bằng code, được `src/online` import.
- `public/assets/` — sprite nhân vật, cá, cần câu, wardrobe, NPC, share card, emoji; `public/new resources/` — UI, map, nhạc, âm thanh.
- `tools/` — script bake/export asset .
- Fixture contract dùng chung: `../docs/v01/fixtures` (alias `@fixtures`); module cộng đồng: `../social-kit`.
