// Popup "Tài khoản đang được đăng nhập ở chỗ khác" (2026-11-30): dùng khung Rank/Leaderboard Panel.png của Bảng xếp hạng.
// Không đóng được (không nút X, Esc, chạm ra ngoài): kết nối đã bị Server ngắt nên chỉ còn bấm "Đăng nhập lại" để tải lại game.
// CSS nằm trong ui/leaderboard/leaderboard.css (mục .kick), pier.html nạp sẵn.
import { UI_DESIGN_HEIGHT, UI_DESIGN_WIDTH } from '../../core/env';
import { animateIn } from '../kit/motion';
import { PANEL_H, PANEL_W, RANK, el, img } from '../leaderboard/rankKit';

export const SESSION_REPLACED_TEXT = 'Tài khoản đang được đăng nhập ở chỗ khác! Vui lòng đăng nhập lại.';

export interface SessionReplacedOptions {
  root: HTMLElement;
  /** Bấm "Đăng nhập lại"; mặc định tải lại trang để về màn đăng nhập. */
  onRelogin?: () => void;
}

/** Hiện popup; gọi lại khi đã hiện thì trả popup cũ. */
export function showSessionReplaced({ root, onRelogin }: SessionReplacedOptions): HTMLElement {
  const existing = root.querySelector<HTMLElement>('.kick');
  if (existing) return existing;
  const overlay = el('div', 'shop kick');
  overlay.setAttribute('role', 'alertdialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Thông báo');
  const panel = el('div', 'rank__panel kick__panel');
  const body = el('div', 'rank__body kick__body');
  const button = el('button', 'kick__button', 'Đăng nhập lại');
  button.type = 'button';
  button.addEventListener('click', () => (onRelogin ?? (() => window.location.reload()))());
  body.append(
    img(RANK('Leaderboard Panel.png'), 'rank__art'),
    el('h2', 'rank__title', 'THÔNG BÁO'),
    el('p', 'kick__text', SESSION_REPLACED_TEXT),
    button,
  );
  panel.append(body);
  overlay.append(panel);
  overlay.style.setProperty(
    '--shop-scale',
    String(Math.min(1, (UI_DESIGN_WIDTH * 0.96) / PANEL_W, (UI_DESIGN_HEIGHT * 0.92) / (PANEL_H - 76))),
  );
  root.append(overlay);
  animateIn(overlay, 'fade');
  animateIn(panel, 'pop');
  return overlay;
}
