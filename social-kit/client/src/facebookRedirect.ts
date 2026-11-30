// Đăng nhập Facebook kiểu chuyển trang cho điện thoại (2026-11-30): thay vì popup của FB.login, game chuyển hẳn sang
// www.facebook.com/dialog/oauth (đúng tên miền app Facebook nhận link; m.facebook.com / www.m.facebook.com có thể không mở app). Trên điện thoại có app Facebook thì app có thể tự mở để xác nhận, không có thì dùng trang web;
// xong Facebook trả về game kèm access token trong phần # của địa chỉ. Chưa kiểm chứng app có tự mở hay không (không có tài liệu chính thức).

export const FACEBOOK_GRAPH_VERSION = 'v21.0';

/** Điện thoại / máy tính bảng: nơi popup hay bị chặn và nơi có app Facebook. */
export function isMobileBrowser(userAgent: string): boolean {
  return /android|iphone|ipad|ipod/i.test(userAgent);
}

/** Địa chỉ hộp thoại đăng nhập; chỉ xin public_profile. redirect_uri phải khớp danh sách "Valid OAuth Redirect URIs" của Meta app. */
export function facebookRedirectUrl(appId: string, redirectUri: string, state: string): string {
  const query = new URLSearchParams({
    client_id: appId,
    redirect_uri: redirectUri,
    response_type: 'token',
    scope: 'public_profile',
    state,
  });
  return `https://www.facebook.com/${FACEBOOK_GRAPH_VERSION}/dialog/oauth?${query.toString()}`;
}

/** Android (Chrome): thử mở thẳng app Facebook bằng intent; máy không có app thì Chrome tự mở `webUrl`. Thử nghiệm, chưa có tài liệu xác nhận app Facebook xử lý được link đăng nhập này. */
export function facebookAppIntentUrl(webUrl: string): string {
  const url = new URL(webUrl);
  return `intent://${url.host}${url.pathname}${url.search}#Intent;scheme=https;package=com.facebook.katana;S.browser_fallback_url=${encodeURIComponent(webUrl)};end`;
}

export function isAndroidBrowser(userAgent: string): boolean {
  return /android/i.test(userAgent);
}

export interface FacebookRedirectResult {
  /** Địa chỉ đã gỡ các tham số của Facebook, để thay vào thanh địa chỉ. */
  cleanUrl: string;
  /** Access token; null khi người chơi huỷ hoặc Facebook báo lỗi. */
  accessToken: string | null;
}

/**
 * Đọc kết quả Facebook trả về. Chỉ nhận khi `state` khớp giá trị đã lưu lúc chuyển đi (chống kết quả từ nơi khác);
 * không khớp thì trả null và game không đụng vào địa chỉ.
 */
export function parseFacebookRedirect(href: string, expectedState: string | null): FacebookRedirectResult | null {
  if (!expectedState) return null;
  const url = new URL(href);
  const hash = new URLSearchParams(url.hash.replace(/^#/, ''));
  const state = hash.get('state') ?? url.searchParams.get('state');
  if (state !== expectedState) return null;
  const accessToken = hash.get('access_token');
  for (const key of ['state', 'error', 'error_code', 'error_reason', 'error_description', 'code']) url.searchParams.delete(key);
  return { cleanUrl: url.pathname + url.search, accessToken: accessToken && accessToken.length > 0 ? accessToken : null };
}
