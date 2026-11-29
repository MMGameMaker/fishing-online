// Vẽ thẻ nhận cá thành ảnh 1200x630 (tỉ lệ Facebook hiển thị đẹp) để đính vào bài chia sẻ (2026-11-28).
// Dùng đúng toạ độ của CatchCard.ts nên ảnh giống hệt thẻ trong game; Server lưu ảnh và trang chia sẻ trỏ og:image vào đó.
import type { Rarity } from '../core/gameplayConfig';
import {
  CARD_H,
  CARD_W,
  COIN_LEFT,
  COIN_RIGHT,
  LABELS,
  LABEL_X,
  PICTURE,
  PRICE_X,
  RARITY_INK,
  ROWS,
  VALUE_CENTER_X,
  loadCleanCard,
} from './CatchCard';
import type { ResultCard } from './resultText';

export const SHARE_IMAGE_W = 1200;
export const SHARE_IMAGE_H = 630;
const MARGIN_Y = 20;
const TEXT_COLOR = '#3a1d0e';
/** Cỡ chữ của thẻ trong game (4.6cqw trên thẻ rộng CARD_W) và của nhãn "Loài mới" (2.8cqw). */
const VALUE_FONT_PX = CARD_W * 0.046;
const BADGE_FONT_PX = CARD_W * 0.028;
const BADGE_X = 470;

export interface ShareCardData {
  card: ResultCard;
  rarity: Rarity;
  isNew: boolean;
  isRecord: boolean;
  habitat: string;
  /** Địa chỉ ảnh cá (cùng nguồn với trang) và ảnh đồng xu của dòng Giá. */
  fishSrc: string;
  coinSrc?: string;
}

const loadImage = (src: string): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });

function drawBackground(ctx: CanvasRenderingContext2D): void {
  const gradient = ctx.createLinearGradient(0, 0, 0, SHARE_IMAGE_H);
  gradient.addColorStop(0, '#74aeec');
  gradient.addColorStop(1, '#3e70cd');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, SHARE_IMAGE_W, SHARE_IMAGE_H);
  ctx.fillStyle = 'rgb(255 255 255 / 24%)';
  for (const [x, y, w] of [[90, 110, 260], [880, 150, 220], [160, 520, 300], [800, 500, 280], [520, 70, 160]] as const) {
    ctx.fillRect(x, y, w, 10);
  }
}

/** Chữ một dòng tại (x, y giữa dòng) theo toạ độ thẻ. */
function text(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, align: CanvasTextAlign, color = TEXT_COLOR): void {
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(value, x, y);
}

/** Vẽ thẻ lên nền xanh và trả PNG 1200x630; null nếu trình duyệt không xuất được ảnh. */
export async function renderShareCardImage(data: ShareCardData): Promise<Blob | null> {
  const [cardUrl, fish, coin] = await Promise.all([
    loadCleanCard(Boolean(data.coinSrc)),
    loadImage(data.fishSrc),
    data.coinSrc ? loadImage(data.coinSrc) : Promise.resolve(null),
  ]);
  const base = await loadImage(cardUrl);
  if (!base) return null;

  const canvas = document.createElement('canvas');
  canvas.width = SHARE_IMAGE_W;
  canvas.height = SHARE_IMAGE_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  drawBackground(ctx);

  const scale = (SHARE_IMAGE_H - MARGIN_Y * 2) / CARD_H;
  ctx.save();
  ctx.translate((SHARE_IMAGE_W - CARD_W * scale) / 2, MARGIN_Y);
  ctx.scale(scale, scale);
  ctx.imageSmoothingEnabled = false;

  // Bóng đổ dưới thẻ như trong game.
  ctx.fillStyle = 'rgb(0 0 0 / 30%)';
  ctx.fillRect(0, 6, CARD_W, CARD_H);
  ctx.drawImage(base, 0, 0, CARD_W, CARD_H);

  if (fish) {
    const box = { w: PICTURE.w * 0.8, h: PICTURE.h * 0.8 };
    const fit = Math.min(box.w / fish.naturalWidth, box.h / fish.naturalHeight);
    const w = fish.naturalWidth * fit;
    const h = fish.naturalHeight * fit;
    ctx.drawImage(fish, PICTURE.x + PICTURE.w / 2 - w / 2, PICTURE.y + PICTURE.h / 2 - h / 2, w, h);
  }

  ctx.imageSmoothingEnabled = true;
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${VALUE_FONT_PX}px "Courier New", monospace`;
  LABELS.forEach((label, row) => text(ctx, label, LABEL_X, ROWS[row]!.center, 'left'));
  text(ctx, data.card.name, VALUE_CENTER_X, ROWS[0].center, 'center');
  text(ctx, data.card.rarityLabel, VALUE_CENTER_X, ROWS[1].center, 'center', RARITY_INK[data.rarity]);
  text(ctx, data.habitat, VALUE_CENTER_X, ROWS[2].center, 'center');
  text(ctx, data.card.length.replace(' ', ''), VALUE_CENTER_X, ROWS[3].center, 'center');
  text(ctx, data.card.price === null ? '—' : String(data.card.price), PRICE_X, ROWS[4].center, 'left');
  if (coin) {
    const size = COIN_RIGHT - COIN_LEFT;
    ctx.drawImage(coin, (COIN_LEFT + COIN_RIGHT) / 2 - size / 2, ROWS[4].center - size / 2, size, size);
  }
  const badge = data.isNew ? ['Loài', 'mới'] : data.isRecord ? ['Kỷ lục', 'mới'] : null;
  if (badge) {
    ctx.font = `bold ${BADGE_FONT_PX}px "Courier New", monospace`;
    badge.forEach((line, index) => text(ctx, line, BADGE_X, ROWS[3].center + (index - 0.5) * BADGE_FONT_PX * 1.1, 'center', '#d8322a'));
  }
  ctx.restore();

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

/** PNG dạng base64 (không kèm tiền tố data:) để gửi trong JSON. */
export async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
