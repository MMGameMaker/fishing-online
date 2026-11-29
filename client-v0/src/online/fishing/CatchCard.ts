// Thẻ nhận cá dựng từ ảnh Catch Fish.png (feedback 2026-11-11).
// Ảnh gốc có sẵn hình cá và chữ mẫu ở cột giá trị: xoá đi rồi điền dữ liệu Server gửi về.
// Nhãn cột trái (Tên, Độ hiếm, Nơi sống, Kích thước, Giá) và đồng xu giữ nguyên từ ảnh.
import type { Rarity } from '../core/gameplayConfig';
import type { ResultCard } from './resultText';

const CARD_IMAGE = encodeURI('/mini game/Catch Fish.png');
export const CARD_W = 536;
export const CARD_H = 684;
const PICTURE_BG = 'rgb(242,214,156)';
const ROW_BG = 'rgb(251,227,174)';
/** Khung tranh cá: lòng khung từ (32, 36) tới (504, 264). */
export const PICTURE = { x: 32, y: 36, w: 472, h: 228 };
/**
 * Lòng 5 hàng (x 20..515), chừa các đường kẻ chấm. Xoá cả nhãn lẫn giá trị vẽ sẵn vì chữ trong ảnh
 * bị méo khi thu phóng (feedback 2026-11-12); hàng Giá giữ đồng xu ở x 328..364.
 */
const ROW_X0 = 20;
const ROW_X1 = 515;
export const COIN_LEFT = 328;
export const LABEL_X = 36;
export const LABELS = ['Tên', 'Độ hiếm', 'Nơi sống', 'Kích thước', 'Giá'] as const;
export const ROWS = [
  { y0: 276, y1: 332, center: 304 },
  { y0: 337, y1: 400, center: 368 },
  { y0: 405, y1: 468, center: 436 },
  { y0: 473, y1: 536, center: 504 },
  { y0: 541, y1: 604, center: 572 },
] as const;
/** Dải trống dưới hàng Giá (y 609..651 trong ảnh) đặt dòng gợi ý phím. */
const HINT_CENTER_Y = 630;
export const VALUE_CENTER_X = 367;
export const COIN_RIGHT = 364;
export const PRICE_X = 368;

// Màu độ hiếm đậm hơn bảng chung để đọc rõ trên nền giấy.
export const RARITY_INK: Record<Rarity, string> = {
  common: '#6b5a45',
  uncommon: '#2f8a3a',
  rare: '#2b6fc2',
  epic: '#8a4fd0',
  legendary: '#c8761a',
};

const cleanCards = new Map<boolean, Promise<string>>();

/**
 * Ảnh thẻ đã xoá cá và toàn bộ chữ vẽ sẵn, tạo một lần rồi dùng lại. `eraseCoin`: xoá luôn đồng xu vẽ
 * sẵn ở dòng Giá để đặt ảnh đồng xu khác lên (pier.html dùng Coin Art.png, feedback 2026-11-14).
 */
export function loadCleanCard(eraseCoin = false): Promise<string> {
  const cached = cleanCards.get(eraseCoin);
  if (cached) return cached;
  const promise = new Promise<string>((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = CARD_W;
      canvas.height = CARD_H;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(image, 0, 0);
      ctx.fillStyle = PICTURE_BG;
      ctx.fillRect(PICTURE.x, PICTURE.y, PICTURE.w, PICTURE.h);
      ctx.fillStyle = ROW_BG;
      ROWS.forEach((row, i) => {
        const h = row.y1 - row.y0;
        if (i === ROWS.length - 1 && !eraseCoin) {
          ctx.fillRect(ROW_X0, row.y0, COIN_LEFT - ROW_X0, h);
          ctx.fillRect(COIN_RIGHT, row.y0, ROW_X1 - COIN_RIGHT, h);
        } else {
          ctx.fillRect(ROW_X0, row.y0, ROW_X1 - ROW_X0, h);
        }
      });
      resolve(canvas.toDataURL());
    };
    image.onerror = () => {
      cleanCards.delete(eraseCoin);
      reject(new Error(`Không tải được ${CARD_IMAGE}`));
    };
    image.src = CARD_IMAGE;
  });
  cleanCards.set(eraseCoin, promise);
  return promise;
}

/** Gọi khi vào hồ để ảnh thẻ sẵn sàng trước lần câu được cá đầu tiên. */
export function preloadCatchCard(): void {
  void loadCleanCard().catch((error: unknown) => console.warn(error));
}

const pct = (value: number, total: number) => `${(value / total) * 100}%`;

export interface CatchCardData {
  card: ResultCard;
  rarity: Rarity;
  isNew: boolean;
  isRecord: boolean;
  habitat: string;
  /** Hình cá (ảnh theo loài, xem ui/fishArt.ts) đặt giữa khung tranh. */
  fish: HTMLElement;
  /** Ảnh đồng xu thay đồng xu vẽ sẵn ở dòng Giá; bỏ trống thì giữ đồng xu của ảnh thẻ. */
  coinSrc?: string;
  /** Vệt sáng quét qua con cá, cắt theo hình cá (pier.html, feedback 2026-11-14); mặc định tắt. */
  lightSweep?: boolean;
  /** Dòng gợi ý đặt trong thẻ, ở dải trống dưới hàng Giá (pier.html: phím đóng popup). */
  hint?: string;
}

export function buildCatchCard(data: CatchCardData): HTMLElement {
  const { card } = data;
  const root = document.createElement('div');
  root.className = 'catch-card';
  // Chỉ hiện ảnh đã xoá chữ mẫu; ảnh được tải sẵn từ lúc vào hồ (preloadCatchCard) nên gần như tức thì.
  void loadCleanCard(Boolean(data.coinSrc))
    .then((url) => root.style.setProperty('--card-image', `url("${url}")`))
    .catch((error: unknown) => console.warn(error));

  data.fish.classList.add('catch-card__fish');
  data.fish.style.left = pct(PICTURE.x + PICTURE.w / 2, CARD_W);
  data.fish.style.top = pct(PICTURE.y + PICTURE.h / 2, CARD_H);
  // Vừa khung tranh (chừa lề), giữ tỉ lệ ảnh: cá dài như Marlin hay cá nhỏ như Minnow đều cân.
  data.fish.style.width = pct(PICTURE.w * 0.8, CARD_W);
  data.fish.style.height = pct(PICTURE.h * 0.8, CARD_H);
  root.append(data.fish);
  const fishSrc = data.fish instanceof HTMLImageElement ? data.fish.src : '';
  if (data.lightSweep && fishSrc) {
    // Lớp phủ cùng khung với ảnh cá, chỉ hiện vệt sáng trong hình cá nhờ mask theo ảnh.
    const sweep = document.createElement('div');
    sweep.className = 'catch-card__sweep';
    sweep.setAttribute('aria-hidden', 'true');
    for (const property of ['left', 'top', 'width', 'height'] as const) {
      sweep.style[property] = data.fish.style[property];
    }
    sweep.style.setProperty('--sweep-mask', `url("${fishSrc}")`);
    root.append(sweep);
  }

  const value = (
    row: number,
    text: string,
    x = VALUE_CENTER_X,
    align: 'center' | 'left' = 'center',
  ): HTMLElement => {
    const el = document.createElement('div');
    el.className = `catch-card__value catch-card__value--${align}`;
    el.textContent = text;
    el.style.left = pct(x, CARD_W);
    el.style.top = pct(ROWS[row]?.center ?? 0, CARD_H);
    root.append(el);
    return el;
  };
  // Nhãn cột trái do code viết, cùng phông với giá trị.
  LABELS.forEach((label, row) =>
    value(row, label, LABEL_X, 'left').classList.add('catch-card__label'),
  );
  value(0, card.name);
  value(1, card.rarityLabel).style.color = RARITY_INK[data.rarity];
  value(2, data.habitat);
  value(3, card.length.replace(' ', ''));
  value(4, card.price === null ? '—' : String(card.price), PRICE_X, 'left');
  if (data.coinSrc) {
    const coin = document.createElement('img');
    coin.className = 'catch-card__coin';
    coin.src = data.coinSrc;
    coin.alt = '';
    coin.style.left = pct((COIN_LEFT + COIN_RIGHT) / 2, CARD_W);
    coin.style.top = pct(ROWS[4].center, CARD_H);
    coin.style.width = pct(COIN_RIGHT - COIN_LEFT, CARD_W);
    root.append(coin);
  }

  if (data.hint) {
    const hint = document.createElement('div');
    hint.className = 'catch-card__hint';
    hint.textContent = data.hint;
    hint.style.top = pct(HINT_CENTER_Y, CARD_H);
    root.append(hint);
  }

  // Loài mới hoặc kỷ lục mới: chữ đỏ bên phải kích thước, như ảnh mẫu.
  const badge = data.isNew ? 'Loài mới' : data.isRecord ? 'Kỷ lục mới' : null;
  if (badge) {
    const el = value(3, badge, 470);
    el.classList.add('catch-card__badge');
  }
  return root;
}
