// Chia sẻ con cá vừa câu được lên tường: một nút ở cạnh thẻ cá, kèm lời rủ vào câu cá có tên cá (2026-11-28).
// Facebook không cho web ngoài dán ảnh vào ô đăng bài; ảnh thẻ cá hiện qua xem trước của link (Open Graph), còn lời rủ
// được gửi kèm hộp thoại (tham số quote) và chép vào bộ nhớ tạm để người chơi dán nếu hộp thoại không điền sẵn.
import { facebookShareUrl } from './communityModel';

/** `{cá}` được thay bằng tên cá. Giọng rủ rê, hơi bất cần, luôn có lời mời vào chơi. */
export const FISH_SHARE_CAPTIONS: readonly string[] = [
  'Vừa kéo lên một con {cá}. Hồ còn nhiều cá lắm, vào câu với tui đi, ngồi một mình chán.',
  'Tui câu được {cá} rồi đó. Bạn còn đứng ngoài làm gì, ra bến cùng tui đi.',
  'Có {cá} cắn câu. Chỗ này còn trống cạnh tui, vào ngồi chung cho vui.',
  'Hôm nay hồ yên lắm, tui lấy được {cá}. Ra câu cùng tui, tui nhường chỗ đẹp.',
  '{cá} vừa lên bờ. Không phải khoe, chỉ là muốn có người ngồi câu cùng thôi.',
  'Cần câu của tui vừa dính {cá}. Cần của bạn đang nằm đâu đó, đem ra đây câu với tui.',
  'Một con {cá}, một buổi chiều, một cái bến. Thiếu mỗi bạn. Vào đi.',
  'Tui câu được {cá} rồi, giờ muốn xem bạn câu được gì. Vào chơi một ván nhé.',
  'Ai cũng bận, tui thì ngồi câu cá và vừa được {cá}. Rảnh thì vào câu cùng tui.',
  '{cá} cắn câu mà không có ai chứng kiến. Vào làm nhân chứng, tiện thể câu luôn.',
  'Tui vừa chốt được {cá}. Bạn vào câu thử xem có đen hơn tui không.',
  'Bến câu vẫn còn chỗ. Tui ngồi sẵn, có {cá} làm bằng chứng. Vào đi, đừng để tui đợi.',
  'Không hứa bạn câu được {cá}, nhưng hứa hồ đẹp và có tui ngồi cạnh. Vào chơi nhé.',
  'Thấy {cá} này chưa? Của tui đó. Còn nhiều con khác đang chờ bạn ngoài hồ.',
  'Câu được {cá} xong tui thấy nhớ cảm giác có bạn bè ngồi cạnh. Vào câu cùng tui đi.',
  'Tui ngồi đây từ nãy, được {cá} rồi. Bạn vào câu chung cho hồ bớt vắng.',
  '{cá} vừa cắn câu của tui. Vào đây thử vận may, biết đâu bạn lôi lên được con to hơn.',
  'Đời ngắn, cá nhiều. Tui vừa được {cá}, bạn vào kiếm con của bạn đi.',
  'Tui vừa gặp {cá} ngoài hồ. Nó nhắn bạn vào chơi, tui chỉ là người đưa tin.',
  'Có {cá} đang chờ ở hồ. Của tui thì xong rồi, giờ tới lượt bạn. Vào câu cùng nhau nhé.',
];

/** Chọn một caption ngẫu nhiên rồi ghép tên cá; `random` truyền vào để test cố định kết quả. */
export function fishShareCaption(fishName: string, random: () => number = Math.random): string {
  const index = Math.min(FISH_SHARE_CAPTIONS.length - 1, Math.floor(random() * FISH_SHARE_CAPTIONS.length));
  return FISH_SHARE_CAPTIONS[index]!.replaceAll('{cá}', fishName);
}

export type FishShareTarget = 'feed';

export interface FishShareOptions {
  fishName: string;
  /** Địa chỉ trang được chia sẻ; truyền hàm khi địa chỉ đổi sau (ví dụ chờ ảnh thẻ tải xong): được gọi lúc bấm. */
  shareUrl: string | (() => string);
  /** Ảnh pixel của biểu tượng chia sẻ; trống thì nút hiện chữ "Share". */
  iconSrc?: string;
  toast(message: string): void;
  /** Gọi sau khi bấm (ví dụ để Server đếm lượt chia sẻ); lỗi tự xử lý ở phía gọi. */
  onShared?(target: FishShareTarget): void;
  random?: () => number;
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
    const caption = fishShareCaption(options.fishName, options.random);
    void navigator.clipboard?.writeText(caption).then(
      () => options.toast('Đã chép lời rủ, nếu ô đăng bài trống thì dán (Ctrl+V) vào nhé!'),
      () => undefined, // clipboard bị chặn thì vẫn chia sẻ bình thường
    );
    window.open(facebookShareUrl(shareUrl, caption), '_blank', 'noopener,noreferrer,width=640,height=560');
    options.onShared?.('feed');
  });
  bar.append(button);
  return bar;
}
