// SocialKit client: popup Cộng đồng và logic thuần. CSS: import './community.css'.
// firebaseAuth kéo theo thư viện firebase nên không export ở đây; import riêng khi cần (alias/firebaseAuth).
export { CommunityPopup } from './CommunityPopup';
export type { CommunityHost, CommunityHttp } from './CommunityPopup';
export { SHARE_CAPTIONS, pickShareCaption } from './shareCaptions';
export { FISH_SHARE_CAPTION, createFishShareBar, fishShareCaption } from './fishShare';
export type { FishShareOptions, FishShareTarget } from './fishShare';
export { communityIconUrl } from './communityIcon';
export {
  SHARE_LABEL,
  facebookFeedDialogUrl,
  facebookShareUrl,
  groupLinkWithCaption,
  facebookMobileShareUrl,
  messengerShareUrl,
  normalizeGroupCode,
  providerLabel,
  safeHttpsUrl,
  sharesTotal,
} from './communityModel';
export type { AccountLinks, CommunityView, ShareCounts, ShareKind } from './types';
