// Type guard theo contract: dùng trong test để phát hiện fixture hoặc mock lệch type.
import { RARITIES, type Rarity } from '../core/gameplayConfig';
import {
  ERROR_CODES,
  type ApiFailure,
  type AttemptView,
  type CommandAck,
  type ErrorCode,
  type HubEventName,
  type HubEvents,
  type InventoryResponse,
  type LakeSnapshot,
  type LoginResponse,
  type MySeat,
  type MyTicket,
  type PlayerProfile,
  type PlayerView,
  type ProgressResponse,
  type SeatEnded,
  type SeatView,
  type SellFishResponse,
  type SitDownResult,
  type Stats,
  type TicketPurchaseResult,
} from './contract';

type Guard<T> = (v: unknown) => v is T;

const obj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): v is string => typeof v === 'string';
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const int = (v: unknown): v is number => Number.isInteger(v);
const bool = (v: unknown): v is boolean => typeof v === 'boolean';
const iso = (v: unknown): v is string => str(v) && !Number.isNaN(Date.parse(v));
const nullable =
  <T>(g: Guard<T>): Guard<T | null> =>
  (v: unknown): v is T | null =>
    v === null || g(v);
const arrayOf =
  <T>(g: Guard<T>): Guard<T[]> =>
  (v: unknown): v is T[] =>
    Array.isArray(v) && v.every(g);

/** Gold là chuỗi số nguyên không âm. */
export const isGold = (v: unknown): v is string => str(v) && /^\d+$/.test(v);
export const isRarityValue = (v: unknown): v is Rarity => RARITIES.includes(v as Rarity);
export const isErrorCode = (v: unknown): v is ErrorCode => ERROR_CODES.includes(v as ErrorCode);
const isDirection = (v: unknown) => v === 'up' || v === 'down' || v === 'left' || v === 'right';

export const isPlayerProfile: Guard<PlayerProfile> = (v): v is PlayerProfile =>
  obj(v) &&
  str(v.playerId) &&
  str(v.displayName) &&
  int(v.level) &&
  int(v.exp) &&
  isGold(v.gold) &&
  str(v.selectedSkinId) &&
  str(v.equippedRodId);

export const isStats: Guard<Stats> = (v): v is Stats =>
  obj(v) &&
  num(v.strength) &&
  num(v.normalHitZonePct) &&
  num(v.weaknessHitZonePct) &&
  num(v.rareLuck) &&
  num(v.largeLuck);

export const isLoginResponse: Guard<LoginResponse> = (v): v is LoginResponse =>
  obj(v) && str(v.accessToken) && iso(v.expiresAt) && bool(v.isNew) && isPlayerProfile(v.player);

export const isProgress: Guard<ProgressResponse> = (v): v is ProgressResponse =>
  obj(v) &&
  int(v.level) &&
  int(v.exp) &&
  int(v.expToNext) &&
  isStats(v.stats) &&
  obj(v.breakdown) &&
  isStats(v.breakdown.level) &&
  isStats(v.breakdown.rod);

const isFishItem = (v: unknown) =>
  obj(v) && str(v.catchId) && str(v.speciesId) && int(v.lengthTenthCm) && iso(v.caughtAt);

export const isInventory: Guard<InventoryResponse> = (v): v is InventoryResponse =>
  obj(v) &&
  int(v.inventoryVersion) &&
  isGold(v.gold) &&
  str(v.equippedRodId) &&
  Array.isArray(v.rods) &&
  v.rods.every(str) &&
  Array.isArray(v.items) &&
  Array.isArray(v.fish) &&
  v.fish.every(isFishItem) &&
  Array.isArray(v.skins) &&
  v.skins.every(str);

export const isSellFish: Guard<SellFishResponse> = (v): v is SellFishResponse =>
  obj(v) && int(v.soldCount) && isGold(v.goldEarned) && isGold(v.gold);

export const isApiFailure: Guard<ApiFailure> = (v): v is ApiFailure =>
  obj(v) &&
  str(v.traceId) &&
  obj(v.error) &&
  isErrorCode(v.error.code) &&
  str(v.error.message) &&
  bool(v.error.retryable);

const isOutfitId = (v: unknown): boolean => v === null || v === undefined || str(v);

export const isPlayerView: Guard<PlayerView> = (v): v is PlayerView =>
  obj(v) &&
  str(v.playerId) &&
  str(v.displayName) &&
  str(v.skinId) &&
  str(v.rodId) &&
  num(v.x) &&
  num(v.y) &&
  isDirection(v.dir) &&
  (v.seatId === null || str(v.seatId)) &&
  bool(v.fishing) &&
  (v.restSeatId === undefined || v.restSeatId === null || str(v.restSeatId)) &&
  (v.outfit === undefined ||
    v.outfit === null ||
    (obj(v.outfit) &&
      isOutfitId(v.outfit.hatId) &&
      isOutfitId(v.outfit.topId) &&
      isOutfitId(v.outfit.legsId) &&
      isOutfitId(v.outfit.setId)));

export const isSeatView: Guard<SeatView> = (v): v is SeatView =>
  obj(v) &&
  str(v.seatId) &&
  (v.state === 'available' || v.state === 'occupied') &&
  nullable(str)(v.occupantPlayerId);

export const isMyTicket: Guard<MyTicket> = (v): v is MyTicket =>
  obj(v) &&
  iso(v.expiresAt) &&
  int(v.purchasedMinutes) &&
  int(v.ticketVersion) &&
  str(v.priceVersion);

export const isMySeat: Guard<MySeat> = (v): v is MySeat =>
  obj(v) && str(v.seatId) && str(v.sessionId) && iso(v.sitAt);

export const isSeatEndedView: Guard<SeatEnded> = (v): v is SeatEnded =>
  obj(v) && str(v.seatId) && v.ended === true && str(v.reason);

export const isTicketPurchase: Guard<TicketPurchaseResult> = (v): v is TicketPurchaseResult =>
  obj(v) && isMyTicket(v.ticket) && isGold(v.gold) && isGold(v.chargedGold);

export const isSitDownResult: Guard<SitDownResult> = (v): v is SitDownResult =>
  obj(v) && isMySeat(v.seat);

const isMinigame = (v: unknown) =>
  obj(v) &&
  int(v.seed) &&
  iso(v.startedAt) &&
  iso(v.deadlineAt) &&
  num(v.durationMs) &&
  num(v.needlePassMs) &&
  num(v.greenWidth) &&
  num(v.yellowWidth) &&
  num(v.shiftMin) &&
  num(v.shiftMax) &&
  num(v.missPenaltyMs) &&
  num(v.fishHp) &&
  num(v.atk);

const isAttemptResult = (v: unknown) =>
  obj(v) &&
  str(v.speciesId) &&
  isRarityValue(v.rarity) &&
  int(v.lengthTenthCm) &&
  bool(v.isNew) &&
  bool(v.isRecord) &&
  int(v.expGained) &&
  int(v.level) &&
  bool(v.levelUp);

const PHASES = ['waiting', 'bite', 'minigame', 'success', 'failed', 'cancelled'];

export const isAttemptView: Guard<AttemptView> = (v): v is AttemptView =>
  obj(v) &&
  str(v.attemptId) &&
  PHASES.includes(v.phase as string) &&
  (v.reason === null || str(v.reason)) &&
  (v.biteDeadlineAt === null || iso(v.biteDeadlineAt)) &&
  (v.minigame === null || isMinigame(v.minigame)) &&
  v.state === null &&
  (v.result === null || isAttemptResult(v.result));

export const isSubmitResult = (v: unknown): v is { attempt: AttemptView } =>
  obj(v) && isAttemptView(v.attempt);

export const isLakeSnapshot: Guard<LakeSnapshot> = (v): v is LakeSnapshot =>
  obj(v) &&
  str(v.mapId) &&
  str(v.mapVersion) &&
  str(v.configVersion) &&
  iso(v.serverTime) &&
  arrayOf(isPlayerView)(v.players) &&
  arrayOf(isSeatView)(v.seats) &&
  (v.myTicket === null || isMyTicket(v.myTicket)) &&
  (v.mySeat === null || isMySeat(v.mySeat)) &&
  (v.myAttempt === null || isAttemptView(v.myAttempt)) &&
  (v.lakeEmpty === undefined || bool(v.lakeEmpty));

export function isCommandAck<T>(v: unknown, dataGuard: (d: unknown) => d is T): v is CommandAck<T> {
  if (!obj(v) || !str(v.requestId) || !bool(v.ok)) return false;
  if (v.ok) return v.error === null && (v.data === null || dataGuard(v.data));
  return obj(v.error) && isErrorCode(v.error.code) && str(v.error.message) && v.data === null;
}

/** Guard của từng event ở SPEC mục 4. */
export const EVENT_GUARDS: { [K in HubEventName]: Guard<HubEvents[K]> } = {
  LakeSnapshot: isLakeSnapshot,
  PlayerJoined: isPlayerView,
  PlayerLeft: (v): v is HubEvents['PlayerLeft'] => obj(v) && str(v.playerId),
  PlayerMoved: (v): v is HubEvents['PlayerMoved'] =>
    obj(v) && str(v.playerId) && num(v.x) && num(v.y) && isDirection(v.dir) && int(v.seq),
  PositionCorrected: (v): v is HubEvents['PositionCorrected'] =>
    obj(v) && num(v.x) && num(v.y) && int(v.seq),
  SessionReplaced: (v): v is HubEvents['SessionReplaced'] => v === undefined || v === null || obj(v),
  SeatChanged: isSeatView,
  MyTicket: isMyTicket,
  MySeat: (v): v is HubEvents['MySeat'] => isMySeat(v) || isSeatEndedView(v),
  AttemptUpdate: isAttemptView,
  CatchShown: (v): v is HubEvents['CatchShown'] =>
    obj(v) && str(v.playerId) && str(v.speciesId) && isRarityValue(v.rarity) && iso(v.shownUntil),
  FailShown: (v): v is HubEvents['FailShown'] => obj(v) && str(v.playerId) && iso(v.shownUntil),
  LakeStockChanged: (v): v is HubEvents['LakeStockChanged'] => obj(v) && bool(v.empty),
  SkinChanged: (v): v is HubEvents['SkinChanged'] => obj(v) && str(v.playerId) && str(v.skinId),
  RodChanged: (v): v is HubEvents['RodChanged'] => obj(v) && str(v.playerId) && str(v.rodId),
  OutfitChanged: (v): v is HubEvents['OutfitChanged'] =>
    obj(v) &&
    str(v.playerId) &&
    isOutfitId(v.hatId) &&
    isOutfitId(v.topId) &&
    isOutfitId(v.legsId) &&
    isOutfitId(v.setId),
  ChatReceived: (v): v is HubEvents['ChatReceived'] =>
    obj(v) && str(v.messageId) && str(v.playerId) && str(v.text),
  EmojiReceived: (v): v is HubEvents['EmojiReceived'] =>
    obj(v) && str(v.playerId) && str(v.emojiId),
  CatchAnnounced: (v): v is HubEvents['CatchAnnounced'] =>
    obj(v) &&
    str(v.playerId) &&
    str(v.displayName) &&
    str(v.speciesId) &&
    str(v.speciesName) &&
    isRarityValue(v.rarity) &&
    typeof v.first === 'boolean' &&
    iso(v.announcedAt),
  DirectMessageReceived: (v): v is HubEvents['DirectMessageReceived'] =>
    obj(v) &&
    str(v.messageId) &&
    str(v.fromPlayerId) &&
    str(v.toPlayerId) &&
    str(v.fromName) &&
    str(v.text) &&
    iso(v.sentAt),
  FriendRequestReceived: (v): v is HubEvents['FriendRequestReceived'] =>
    obj(v) && str(v.playerId) && str(v.displayName) && str(v.skinId) && int(v.level),
  FriendAdded: (v): v is HubEvents['FriendAdded'] =>
    obj(v) &&
    str(v.playerId) &&
    str(v.displayName) &&
    str(v.skinId) &&
    int(v.level) &&
    typeof v.online === 'boolean',
  FriendRemoved: (v): v is HubEvents['FriendRemoved'] => obj(v) && str(v.playerId),
  TradeReceived: (v): v is HubEvents['TradeReceived'] =>
    obj(v) &&
    str(v.tradeId) &&
    str(v.fromPlayerId) &&
    str(v.fromName) &&
    str(v.toPlayerId) &&
    str(v.toName) &&
    Array.isArray(v.offer) &&
    Array.isArray(v.request),
  TradeUpdated: (v): v is HubEvents['TradeUpdated'] =>
    obj(v) && str(v.tradeId) && str(v.status) && str(v.fromPlayerId) && str(v.toPlayerId),
};
