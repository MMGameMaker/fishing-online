// Keo giua game va SocialKit client (social-kit/README.md): nối popup Cộng đồng với ApiClient, toast, hiệu ứng và khung UI của game.
import '@social-kit/community.css';
import { CommunityPopup } from '@social-kit';
import { UI_DESIGN_HEIGHT, UI_DESIGN_WIDTH } from '../../core/env';
import type { Services } from '../../core/services';
import { showError, showToast } from '../kit/components';
import { animateIn, animateOut } from '../kit/motion';

const CLOSE = encodeURI('/mini game/Button Close.png');

export { communityIconUrl } from '@social-kit';

/**
 * Hàm lấy Firebase ID token Facebook để liên kết vào tài khoản Google đang đăng nhập; phải gọi ngay trong thao tác bấm
 * (popup Facebook bị chặn nếu chờ await trước). Mock không có Firebase: token giả, mock Server tự coi như đã liên kết.
 * Server thật nạp trước SDK Facebook và module Firebase ở đây để popup mở được ngay khi bấm.
 */
export function createFacebookLinker(services: Services): () => Promise<string> {
  if (services.isMock) return async () => 'mock';
  void import('../../../firebaseAuth.js')
    .then((auth) => auth.prepareFacebook())
    .catch(() => undefined);
  return async () => (await import('../../../firebaseAuth.js')).facebookLinkIdToken();
}

export function createCommunityPopup(options: {
  root: HTMLElement;
  services: Services;
}): CommunityPopup {
  const { root, services } = options;
  const linkFacebook = createFacebookLinker(services);
  return new CommunityPopup({
    root,
    http: services.api,
    toast: (message) => showToast(root, message),
    error: (error) => showError(root, error),
    animateIn,
    animateOut,
    designSize: { width: UI_DESIGN_WIDTH, height: UI_DESIGN_HEIGHT },
    closeIconUrl: CLOSE,
    linkFacebook,
  });
}
