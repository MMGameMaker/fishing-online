// Logic thuần của popup Cộng đồng: địa chỉ chia sẻ Facebook, nhãn nhà cung cấp, kiểm tra mã nhập.
import type { CommunityView, ShareKind } from './types';

/** Hộp thoại chia sẻ của Facebook (không cần Meta app); người chơi tự chọn "trang cá nhân" hoặc "nhóm" trong cửa sổ đó. */
export function facebookShareUrl(shareUrl: string, quote?: string): string {
  const base = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
  // quote điền sẵn lời vào bài đăng; Facebook có thể bỏ qua tham số này (chưa kiểm chứng trên Facebook thật).
  return quote ? `${base}&quote=${encodeURIComponent(quote)}` : base;
}

/** Hộp thoại chia sẻ cho trình duyệt điện thoại (www.facebook.com, Facebook tự chuyển sang bản di động); dialog/share kiểu popup của máy tính báo "liên kết hỏng" trên điện thoại (Zen, 2026-11-30). */
export function facebookMobileShareUrl(shareUrl: string): string {
  return `https://www.facebook.com/sharer.php?u=${encodeURIComponent(shareUrl)}`;
}

/**
 * Hộp thoại Share của Facebook (dialog/share) cần Meta App ID: tham số quote được điền sẵn vào ô viết bài, khác sharer.php
 * hay bỏ qua quote. redirect_uri phải thuộc miền của app (Meta > Cài đặt > Miền ứng dụng). Không có App ID thì dùng sharer.php.
 */
export function facebookFeedDialogUrl(shareUrl: string, quote: string, appId: string | undefined): string {
  if (!appId) return facebookShareUrl(shareUrl, quote);
  const link = encodeURIComponent(shareUrl);
  return `https://www.facebook.com/dialog/share?app_id=${encodeURIComponent(appId)}&display=popup&href=${link}&quote=${encodeURIComponent(quote)}&redirect_uri=${link}`;
}

/**
 * Gửi link qua Messenger. Điện thoại mở thẳng app Messenger; máy tính dùng hộp thoại Send của Facebook (cần Meta App ID,
 * và redirect_uri phải thuộc miền của app). Không có App ID thì rơi về hộp thoại chia sẻ thường.
 */
export function messengerShareUrl(shareUrl: string, appId: string | undefined, mobile: boolean): string {
  const link = encodeURIComponent(shareUrl);
  if (mobile) return `fb-messenger://share/?link=${link}`;
  if (!appId) return facebookShareUrl(shareUrl);
  return `https://www.facebook.com/dialog/send?app_id=${encodeURIComponent(appId)}&link=${link}&redirect_uri=${link}`;
}

/**
 * Link nhóm kèm caption trong phần sau dấu # (không gửi lên máy chủ Facebook). Userscript của Zen
 * (tools/userscripts/facebook-group-composer.user.js) đọc phần này để mở ô "Tạo bài viết" và dán sẵn; người khác thì bỏ qua.
 */
export function groupLinkWithCaption(groupUrl: string, caption: string): string {
  const url = new URL(groupUrl);
  url.hash = `fo=${encodeURIComponent(caption)}`;
  return url.toString();
}

/** Chỉ mở liên kết https (tránh javascript: hay địa chỉ lạ trong cấu hình). */
export function safeHttpsUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function providerLabel(provider: string | null): string {
  if (provider === 'facebook.com') return 'Ảnh từ Facebook';
  if (provider === 'google.com') return 'Ảnh từ Google';
  return 'Chưa có ảnh tài khoản';
}

/** Mã nhóm hợp lệ để gửi: bỏ khoảng trắng hai đầu, 3-64 ký tự chữ số và gạch. */
export function normalizeGroupCode(raw: string): string | null {
  const code = raw.trim();
  return /^[A-Za-z0-9_-]{3,64}$/.test(code) ? code : null;
}

export const SHARE_LABEL: Record<ShareKind, string> = {
  feed: 'Chia sẻ lên Facebook',
  group: 'Chia sẻ vào nhóm',
};

export function sharesTotal(view: Pick<CommunityView, 'shares'>): number {
  return view.shares.feed + view.shares.group;
}
