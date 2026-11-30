// Chia sẻ con cá vừa câu được lên tường: một nút ở cạnh thẻ cá, kèm lời rủ vào câu cá (2026-11-28).
// Facebook không cho web ngoài dán ảnh vào ô đăng bài; ảnh thẻ cá hiện qua xem trước của link (Open Graph), còn lời rủ
// được gửi kèm hộp thoại (tham số quote) và chép vào bộ nhớ tạm để người chơi dán nếu hộp thoại không điền sẵn.
import { facebookFeedDialogUrl, facebookMobileShareUrl } from './communityModel';

/** Lời rủ kèm bài chia sẻ (Zen chốt 2026-11-29). */
export const FISH_SHARE_CAPTION = 'Hãy vào câu cá với tôi nào!';

/** Lời rủ kèm tên cá (khớp tiêu đề + mô tả trang chia sẻ), dùng cho tham số quote và bộ nhớ tạm. */
export function fishShareCaption(fishName: string): string {
  return `Tôi vừa câu được ${fishName}! ${FISH_SHARE_CAPTION} 🎣🎣🎣`;
}

export type FishShareTarget = 'feed';

export interface FishShareOptions {
  fishName: string;
  /** Địa chỉ trang được chia sẻ; truyền hàm khi địa chỉ đổi sau (ví dụ chờ ảnh thẻ tải xong): được gọi lúc bấm. */
  shareUrl: string | (() => string);
  /** Ảnh pixel của biểu tượng chia sẻ; trống thì nút hiện chữ "Share". */
  iconSrc?: string;
  /** Meta App ID; có thì dùng dialog/share để điền sẵn lời vào ô viết bài. */
  appId?: string;
  /** Gọi sau khi bấm (ví dụ để Server đếm lượt chia sẻ); lỗi tự xử lý ở phía gọi. */
  onShared?(target: FishShareTarget): void;
}

function isMobile(): boolean {
  return typeof navigator !== 'undefined' && /android|iphone|ipad|ipod/i.test(navigator.userAgent);
}

/** Nút chia sẻ lên tường. Chép caption và mở cửa sổ ngay trong lúc bấm để trình duyệt không chặn. */
export function createFishShareBar(options: FishShareOptions): HTMLElement {
  const bar = document.createElement('div');
  bar.className = 'fish-share';
  bar.dataset.fishShare = '';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'fish-share__btn';
  button.setAttribute('aria-label', 'Chia sẻ lên tường Facebook');
  if (options.iconSrc) {
    const icon = document.createElement('img');
    icon.src = options.iconSrc;
    icon.alt = '';
    icon.draggable = false;
    icon.className = 'fish-share__icon';
    button.append(icon);
  } else {
    button.textContent = 'Share';
  }
  button.addEventListener('click', (event) => {
    event.stopPropagation();
    const shareUrl = typeof options.shareUrl === 'function' ? options.shareUrl() : options.shareUrl;
    const caption = fishShareCaption(options.fishName);
    // Chép lời rủ vào bộ nhớ tạm làm dự phòng, không báo gì (Zen, 2026-11-30: hộp thoại Facebook đã điền sẵn lời).
    void navigator.clipboard?.writeText(caption).catch(() => undefined);
    if (isMobile()) {
      // Điện thoại: bảng chia sẻ của hệ điều hành (chọn app Facebook nếu máy có); không hỗ trợ thì dùng trang chia sẻ cho di động.
      if (typeof navigator.share === 'function') {
        void navigator.share({ text: caption, url: shareUrl }).catch(() => undefined); // người chơi đóng bảng chia sẻ cũng vào đây
      } else {
        window.open(facebookMobileShareUrl(shareUrl), '_blank', 'noopener,noreferrer');
      }
    } else {
      window.open(facebookFeedDialogUrl(shareUrl, caption, options.appId), '_blank', 'noopener,noreferrer,width=640,height=560');
    }
    options.onShared?.('feed');
  });
  bar.append(button);
  return bar;
}
