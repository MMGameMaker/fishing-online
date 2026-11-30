import { describe, expect, it } from 'vitest';
import { facebookAppIntentUrl, facebookRedirectUrl, isAndroidBrowser, isMobileBrowser, parseFacebookRedirect } from './facebookRedirect';

describe('facebookRedirect', () => {
  it('nhận ra điện thoại, không nhận máy tính', () => {
    expect(isMobileBrowser('Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/120 Mobile')).toBe(true);
    expect(isMobileBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari')).toBe(true);
    expect(isMobileBrowser('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120')).toBe(false);
  });

  it('địa chỉ đăng nhập chỉ xin public_profile và dùng response_type=token', () => {
    const url = new URL(facebookRedirectUrl('123', 'https://x.y/pier.html', 'abc'));
    expect(url.host).toBe('www.facebook.com');
    expect(url.pathname).toBe('/v21.0/dialog/oauth');
    expect(url.searchParams.get('client_id')).toBe('123');
    expect(url.searchParams.get('redirect_uri')).toBe('https://x.y/pier.html');
    expect(url.searchParams.get('response_type')).toBe('token');
    expect(url.searchParams.get('scope')).toBe('public_profile');
    expect(url.searchParams.get('state')).toBe('abc');
  });

  it('intent mở app Facebook trên Android có đường lùi về trang web', () => {
    const web = facebookRedirectUrl('123', 'https://x.y/pier.html', 'abc');
    const intent = facebookAppIntentUrl(web);
    expect(intent.startsWith('intent://www.facebook.com/v21.0/dialog/oauth?')).toBe(true);
    expect(intent).toContain('#Intent;scheme=https;package=com.facebook.katana;');
    expect(intent).toContain(`S.browser_fallback_url=${encodeURIComponent(web)};end`);
    expect(isAndroidBrowser('Mozilla/5.0 (Linux; Android 14; Pixel 8)')).toBe(true);
    expect(isAndroidBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)')).toBe(false);
  });

  it('nhận token khi state khớp và gỡ tham số khỏi địa chỉ', () => {
    const result = parseFacebookRedirect('https://x.y/pier.html?a=1#access_token=TOK&state=abc&expires_in=5', 'abc');
    expect(result).toEqual({ cleanUrl: '/pier.html?a=1', accessToken: 'TOK' });
  });

  it('người chơi huỷ: không có token nhưng vẫn dọn địa chỉ', () => {
    const result = parseFacebookRedirect('https://x.y/pier.html?error=access_denied&error_reason=user_denied&state=abc#_=_', 'abc');
    expect(result).toEqual({ cleanUrl: '/pier.html', accessToken: null });
  });

  it('state sai hoặc chưa từng chuyển đi thì bỏ qua', () => {
    expect(parseFacebookRedirect('https://x.y/p#access_token=TOK&state=zzz', 'abc')).toBeNull();
    expect(parseFacebookRedirect('https://x.y/p#access_token=TOK&state=abc', null)).toBeNull();
    expect(parseFacebookRedirect('https://x.y/p', 'abc')).toBeNull();
  });
});
