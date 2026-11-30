import { describe, expect, it } from 'vitest';
import { FISH_SHARE_CAPTION, fishShareCaption } from './fishShare';
import { SHARE_CAPTIONS, pickShareCaption } from './shareCaptions';
import { facebookFeedDialogUrl, facebookMobileShareUrl, facebookShareUrl, groupLinkWithCaption, messengerShareUrl, normalizeGroupCode, providerLabel, safeHttpsUrl, sharesTotal } from './communityModel';

describe('shareCaptions', () => {
  it('có 25 caption không rỗng, không trùng', () => {
    expect(SHARE_CAPTIONS).toHaveLength(25);
    expect(new Set(SHARE_CAPTIONS).size).toBe(25);
    expect(SHARE_CAPTIONS.every((caption) => caption.trim().length > 0)).toBe(true);
  });

  it('chọn đúng phần tử theo số ngẫu nhiên, kể cả biên', () => {
    expect(pickShareCaption(() => 0)).toBe(SHARE_CAPTIONS[0]);
    expect(pickShareCaption(() => 0.9999)).toBe(SHARE_CAPTIONS[24]);
    expect(pickShareCaption(() => 1)).toBe(SHARE_CAPTIONS[24]);
  });
});

describe('fishShare', () => {
  it('lời rủ cố định', () => {
    expect(FISH_SHARE_CAPTION).toBe('Hãy vào câu cá với tôi nào!');
  });

  it('lời rủ đầy đủ có tên cá và lời rủ cố định', () => {
    const caption = fishShareCaption('Cá Rô Phi');
    expect(caption).toContain('Cá Rô Phi');
    expect(caption).toContain(FISH_SHARE_CAPTION);
    expect(caption.endsWith('🎣🎣🎣')).toBe(true);
  });

  it('dialog/share có App ID thì điền quote, không có thì về sharer.php', () => {
    const url = new URL(facebookFeedDialogUrl('https://x.y/a', 'Vào câu nhé', '123'));
    expect(url.pathname).toBe('/dialog/share');
    expect(url.searchParams.get('app_id')).toBe('123');
    expect(url.searchParams.get('href')).toBe('https://x.y/a');
    expect(url.searchParams.get('quote')).toBe('Vào câu nhé');
    expect(facebookFeedDialogUrl('https://x.y/a', 'Vào câu nhé', undefined)).toBe(facebookShareUrl('https://x.y/a', 'Vào câu nhé'));
  });

  it('địa chỉ chia sẻ cho điện thoại dùng www.facebook.com', () => {
    expect(facebookMobileShareUrl('https://x.y/a?b=1')).toBe('https://www.facebook.com/sharer.php?u=https%3A%2F%2Fx.y%2Fa%3Fb%3D1');
  });

  it('hộp thoại chia sẻ tường kèm lời rủ qua tham số quote', () => {
    expect(facebookShareUrl('https://x.y/a', 'Vào câu nhé')).toBe(
      'https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fx.y%2Fa&quote=V%C3%A0o%20c%C3%A2u%20nh%C3%A9',
    );
  });

  it('link nhóm kèm caption ở phần sau dấu #', () => {
    const caption = ['Cá Mòi', 'https://x.y'].join('\n');
    const link = groupLinkWithCaption('https://www.facebook.com/groups/123', caption);
    expect(link).toBe('https://www.facebook.com/groups/123#fo=C%C3%A1%20M%C3%B2i%0Ahttps%3A%2F%2Fx.y');
    expect(decodeURIComponent(new URL(link).hash.slice(4))).toBe(caption);
  });

  it('địa chỉ Messenger theo máy tính, điện thoại và khi thiếu App ID', () => {
    const link = 'https://example.com/play';
    expect(messengerShareUrl(link, '123', false)).toBe(
      'https://www.facebook.com/dialog/send?app_id=123&link=https%3A%2F%2Fexample.com%2Fplay&redirect_uri=https%3A%2F%2Fexample.com%2Fplay',
    );
    expect(messengerShareUrl(link, '123', true)).toBe('fb-messenger://share/?link=https%3A%2F%2Fexample.com%2Fplay');
    expect(messengerShareUrl(link, undefined, false)).toBe(facebookShareUrl(link));
  });
});

describe('communityModel', () => {
  it('địa chỉ chia sẻ mã hoá đường dẫn', () => {
    expect(facebookShareUrl('https://example.com/a?b=1&c=2')).toBe(
      'https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fexample.com%2Fa%3Fb%3D1%26c%3D2',
    );
  });

  it('chỉ chấp nhận liên kết https', () => {
    expect(safeHttpsUrl('https://www.facebook.com/groups/abc')).toBe('https://www.facebook.com/groups/abc');
    expect(safeHttpsUrl('http://example.com')).toBeNull();
    expect(safeHttpsUrl('javascript:alert(1)')).toBeNull();
    expect(safeHttpsUrl('khong-phai-url')).toBeNull();
    expect(safeHttpsUrl(null)).toBeNull();
  });

  it('nhãn nhà cung cấp ảnh', () => {
    expect(providerLabel('facebook.com')).toBe('Ảnh từ Facebook');
    expect(providerLabel('google.com')).toBe('Ảnh từ Google');
    expect(providerLabel(null)).toBe('Chưa có ảnh tài khoản');
  });

  it('mã nhóm: cắt khoảng trắng, chỉ chữ số và gạch', () => {
    expect(normalizeGroupCode('  FISH-2026 ')).toBe('FISH-2026');
    expect(normalizeGroupCode('ab')).toBeNull();
    expect(normalizeGroupCode('có dấu')).toBeNull();
    expect(normalizeGroupCode('a b c')).toBeNull();
  });

  it('tổng lượt chia sẻ', () => {
    expect(sharesTotal({ shares: { feed: 3, group: 2 } })).toBe(5);
  });
});
