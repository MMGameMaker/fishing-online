// Đăng nhập Google / Facebook qua Firebase Auth (popup), trả Firebase ID token để Server (SocialKit.Auth) xác minh.
// Facebook chỉ xin public_profile nên không cần App Review; phải bật nhà cung cấp Facebook trong Firebase Console (social-kit/README.md).
import { getApps, initializeApp } from 'firebase/app';
import {
  FacebookAuthProvider,
  GoogleAuthProvider,
  getAuth,
  signInWithCredential,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { facebookAppIntentUrl, facebookRedirectUrl, isAndroidBrowser, isMobileBrowser, parseFacebookRedirect } from './facebookRedirect';

const REDIRECT_STATE_KEY = 'fo.facebook.redirectState';
/** Chờ app Facebook mở trước khi rơi về trang web. */
const APP_OPEN_WAIT_MS = 2000;

export interface FirebaseWebConfig {
  apiKey?: string;
  projectId?: string;
  authDomain?: string;
  appId?: string;
  /**
   * Meta App ID (không phải secret). Có thì đăng nhập Facebook đi qua Facebook JavaScript SDK với đúng scope public_profile.
   * Không có thì dùng popup của Firebase, mà popup đó luôn xin thêm quyền `email` nên Meta app phải được thêm quyền email.
   */
  facebookAppId?: string;
}

interface FacebookLoginResponse {
  status: string;
  authResponse?: { accessToken: string } | null;
}

interface FacebookSdk {
  init(options: { appId: string; version: string; cookie: boolean; xfbml: boolean }): void;
  login(callback: (response: FacebookLoginResponse) => void, options: { scope: string }): void;
}

declare global {
  interface Window {
    FB?: FacebookSdk;
    fbAsyncInit?: () => void;
  }
}

const FACEBOOK_SDK_VERSION = 'v21.0';
let facebookSdk: Promise<FacebookSdk> | null = null;

/** Nạp Facebook JavaScript SDK một lần. Phải gọi trước khi người dùng bấm nút, vì FB.login phải chạy ngay trong thao tác bấm. */
function loadFacebookSdk(appId: string): Promise<FacebookSdk> {
  facebookSdk ??= new Promise<FacebookSdk>((resolve, reject) => {
    const ready = () => {
      const fb = window.FB;
      if (!fb) return reject(new Error('Không nạp được Facebook SDK'));
      fb.init({ appId, version: FACEBOOK_SDK_VERSION, cookie: false, xfbml: false });
      resolve(fb);
    };
    window.fbAsyncInit = ready;
    const script = document.createElement('script');
    script.src = 'https://connect.facebook.net/vi_VN/sdk.js';
    script.async = true;
    script.onerror = () => {
      facebookSdk = null;
      reject(new Error('Không nạp được Facebook SDK'));
    };
    document.head.append(script);
  });
  return facebookSdk;
}

export interface SocialAuth {
  googleIdToken(): Promise<string>;
  facebookIdToken(): Promise<string>;
  /**
   * Token Facebook để liên kết vào tài khoản đang đăng nhập (không đổi phiên Firebase hiện tại: dùng một Firebase app phụ,
   * lấy token xong là đăng xuất app phụ). Popup/FB.login phải mở ngay trong thao tác bấm.
   */
  facebookLinkIdToken(): Promise<string>;
  /**
   * Trên điện thoại: chuyển sang Facebook NGAY (đồng bộ, không await) và trả true. Phải gọi thẳng trong sự kiện bấm: trình duyệt chỉ
   * cho mở app Facebook (universal link / intent) khi chuyển trang xảy ra trong thao tác bấm. Máy tính hoặc thiếu App ID thì trả false.
   */
  redirectFacebookNow(): boolean;
  /** Nạp trước Facebook SDK (gọi khi hiện màn đăng nhập). Lỗi thì bỏ qua: facebookIdToken sẽ thử lại hoặc báo lỗi. */
  prepareFacebook(): Promise<void>;
  /** 'google.com' | 'facebook.com', hoặc null khi chưa đăng nhập. */
  currentProviderId(): Promise<string | null>;
  /** ID token mới cho người đang đăng nhập, hoặc null. */
  currentIdToken(): Promise<string | null>;
  currentDisplayName(): Promise<string | null>;
  signOut(): Promise<void>;
}

/** `getConfig` được gọi lười (lần dùng đầu) nên host có thể đọc biến môi trường lúc đó. */
export function createSocialAuth(getConfig: () => FirebaseWebConfig): SocialAuth {
  const auth = () => {
    const existing = getApps()[0];
    if (existing) return getAuth(existing);
    const config = getConfig();
    if (!config.apiKey || !config.projectId) throw new Error('Thiếu cấu hình Firebase (apiKey, projectId).');
    return getAuth(
      initializeApp({
        apiKey: config.apiKey,
        projectId: config.projectId,
        authDomain: config.authDomain ?? `${config.projectId}.firebaseapp.com`,
        appId: config.appId,
      }),
    );
  };
  const authFor = (name?: string) => {
    if (!name) return auth();
    const existing = getApps().find((app) => app.name === name);
    if (existing) return getAuth(existing);
    const config = getConfig();
    if (!config.apiKey || !config.projectId) throw new Error('Thiếu cấu hình Firebase (apiKey, projectId).');
    return getAuth(
      initializeApp(
        {
          apiKey: config.apiKey,
          projectId: config.projectId,
          authDomain: config.authDomain ?? `${config.projectId}.firebaseapp.com`,
          appId: config.appId,
        },
        name,
      ),
    );
  };
  /**
   * Nhận kết quả đăng nhập Facebook kiểu chuyển trang (điện thoại): game được mở lại với access token trong địa chỉ,
   * đổi lấy phiên Firebase. Chạy một lần cho mỗi lần tải trang.
   */
  let redirectConsumed: Promise<void> | null = null;
  const consumeFacebookRedirect = (instance: ReturnType<typeof getAuth>): Promise<void> => {
    redirectConsumed ??= (async () => {
      let expected: string | null = null;
      try {
        expected = sessionStorage.getItem(REDIRECT_STATE_KEY);
      } catch {
        return;
      }
      const result = parseFacebookRedirect(window.location.href, expected);
      if (!result) return;
      try {
        sessionStorage.removeItem(REDIRECT_STATE_KEY);
      } catch {
        // bỏ qua
      }
      history.replaceState(null, '', result.cleanUrl);
      if (!result.accessToken) return; // người chơi huỷ: về màn đăng nhập
      try {
        await signInWithCredential(instance, FacebookAuthProvider.credential(result.accessToken));
      } catch (error) {
        console.warn('Không đổi được token Facebook lấy phiên đăng nhập', error);
      }
    })();
    return redirectConsumed;
  };
  /** Chuyển sang Facebook (app nếu máy có, không thì trang web); trang sẽ được tải lại nên Promise không bao giờ xong. */
  const facebookRedirect = (appId: string): Promise<string> => {
    const state = crypto.randomUUID();
    try {
      sessionStorage.setItem(REDIRECT_STATE_KEY, state);
    } catch {
      throw new Error('Trình duyệt chặn lưu tạm, không đăng nhập Facebook được');
    }
    // Về lại đúng trang hiện tại, bỏ phần # cũ.
    const back = window.location.origin + window.location.pathname;
    const webUrl = facebookRedirectUrl(appId, back, state);
    // Android: thử mở app Facebook (intent), không có app thì Chrome tự mở trang web. Chỗ khác: chuyển trang web như thường.
    if (isAndroidBrowser(navigator.userAgent)) {
      window.location.assign(facebookAppIntentUrl(webUrl));
      // Quay lại tab này từ app Facebook thì tải lại để thoát màn "Đang mở Facebook".
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && window.location.reload(), { once: true });
      // App không mở được (trang vẫn đang hiện sau một lúc) thì mở Facebook web; app đã mở thì trang bị ẩn nên không làm gì.
      window.setTimeout(() => {
        if (document.visibilityState === 'visible') window.location.assign(webUrl);
      }, APP_OPEN_WAIT_MS);
    } else {
      window.location.assign(webUrl);
    }
    // Quay lại bằng nút Back (trang lấy từ bộ nhớ đệm) thì tải lại để thoát màn "Đang đăng nhập".
    window.addEventListener('pageshow', (event) => event.persisted && window.location.reload(), { once: true });
    return new Promise<string>(() => undefined);
  };
  /** Đăng nhập Facebook vào `instance` rồi trả Firebase ID token. `redirect` cho phép chuyển trang trên điện thoại. */
  const facebookToken = async (instance: ReturnType<typeof getAuth>, redirect = false) => {
    const appId = getConfig().facebookAppId;
    if (appId && redirect && isMobileBrowser(navigator.userAgent)) return facebookRedirect(appId);
    if (appId) {
      // Facebook SDK chỉ xin public_profile (tên và ảnh), rồi đổi access token lấy phiên Firebase. Server không dùng email.
      const fb = await loadFacebookSdk(appId);
      const accessToken = await new Promise<string>((resolve, reject) => {
        fb.login(
          (response) => {
            const token = response.authResponse?.accessToken;
            if (response.status === 'connected' && token) resolve(token);
            else reject(Object.assign(new Error('Đã huỷ đăng nhập Facebook'), { code: 'auth/popup-closed-by-user' }));
          },
          { scope: 'public_profile' },
        );
      });
      const credential = await signInWithCredential(instance, FacebookAuthProvider.credential(accessToken));
      return credential.user.getIdToken();
    }
    // Không có Meta App ID: popup của Firebase (luôn kèm quyền email).
    const provider = new FacebookAuthProvider();
    provider.addScope('public_profile');
    const credential = await signInWithPopup(instance, provider);
    return credential.user.getIdToken();
  };
  const ready = async () => {
    const instance = auth();
    await instance.authStateReady();
    await consumeFacebookRedirect(instance);
    return instance;
  };
  return {
    async googleIdToken() {
      const credential = await signInWithPopup(auth(), new GoogleAuthProvider());
      return credential.user.getIdToken();
    },
    redirectFacebookNow() {
      const appId = getConfig().facebookAppId;
      if (!appId || !isMobileBrowser(navigator.userAgent)) return false;
      void facebookRedirect(appId).catch(() => undefined);
      return true;
    },
    async prepareFacebook() {
      const appId = getConfig().facebookAppId;
      if (appId) await loadFacebookSdk(appId);
    },
    async facebookIdToken() {
      return facebookToken(auth(), true);
    },
    async facebookLinkIdToken() {
      const linkAuth = authFor('link');
      try {
        return await facebookToken(linkAuth);
      } finally {
        await signOut(linkAuth).catch(() => undefined);
      }
    },
    async currentProviderId() {
      return (await ready()).currentUser?.providerData?.[0]?.providerId ?? null;
    },
    async currentIdToken() {
      const user = (await ready()).currentUser;
      return user ? user.getIdToken() : null;
    },
    async currentDisplayName() {
      return (await ready()).currentUser?.displayName ?? null;
    },
    async signOut() {
      await signOut(auth());
    },
  };
}
