// Gắn ghế thuê, câu cá và minigame của Fishing Online vào scene Coral Cove.
import type Phaser from 'phaser';
import '../ui/kit/kit.css';
import '../scenes/lake/lake.css';
import '../fishing/fishing.css';
import type { Catalog } from '../core/gameplayConfig';
import { getFirebaseIdToken } from '../core/idToken';
import { createServices, type Services } from '../core/services';
import type { HeadIcon } from '../entities/CharacterView';
import type { CharacterAnim } from '../entities/placeholderArt';
import { FishingFlow, type FishingActor } from '../fishing/FishingFlow';
import { MINIGAME_SCENE, MinigameScene } from '../fishing/MinigameScene';
import type { Direction, JoinLakeArgs, PlayerProfile } from '../net/contract';
import { SeatMarkers } from '../scenes/lake/SeatMarkers';
import { SeatUi } from '../scenes/lake/SeatUi';
import type { LakeMap, LakeSeat } from '../scenes/lake/walkable';
import { mountUiOverlay, showError, showToast } from '../ui/kit/components';
import { buildCoralMap, type RoomInfo } from './coralSeats';
import { createOnlineBagSource, type OnlineBagSource } from './onlineBag';

const MARKER_DEPTH = 2950;
const MARKER_OFFSET_Y = -34;
const MARKER_HIT_SIZE = 36;
const SCENE_PHASES: Partial<Record<CharacterAnim, string>> = {
  cast: 'cast',
  wait: 'bob',
  bite: 'hooked',
  reel: 'reel',
};

interface PlayerEntity {
  x: number;
  y: number;
  dir: string;
  setFishing(phase: string | null): void;
  showBubble(text: string): void;
  hideBubble(): void;
}

interface WorldScene extends Phaser.Scene {
  me: PlayerEntity;
  seats: { nearestSeat(me: PlayerEntity): number };
}

interface WorldSession {
  room: RoomInfo;
  me: { display: string };
  sitting: boolean;
  /** Túi B của scene; khi ở hồ thì đọc kho cá Fishing Online. */
  bag?: { render(): void; useSource(source: OnlineBagSource | null): void };
}

export interface CoralCoveDeps {
  request(event: string, payload?: unknown): Promise<{ ok: boolean; error?: string }>;
  fishById: Record<string, unknown>;
}

/** Dùng hoạt ảnh ngồi và cần câu sẵn có của nhân vật trong scene. */
class SceneActor implements FishingActor {
  private showingSad = false;

  constructor(
    private readonly entity: PlayerEntity,
    /** Báo bước câu cho server của scene để người cùng phòng thấy cùng anim. */
    private readonly report: (phase: string | null) => void,
  ) {}

  play(anim: CharacterAnim): void {
    const phase = SCENE_PHASES[anim] ?? null;
    this.entity.setFishing(phase);
    this.report(phase);
  }

  setHeadIcon(icon: HeadIcon): void {
    if (icon?.type === 'sad') {
      this.entity.showBubble(':(');
      this.showingSad = true;
    } else if (this.showingSad) {
      // Bong bóng chat tự tắt sau 5 giây, icon buồn phải tắt trước phiên câu mới.
      this.entity.hideBubble();
      this.showingSad = false;
    }
  }
}

const MOVE_SEND_INTERVAL_MS = 100;
const DIRECTIONS: readonly string[] = ['up', 'down', 'left', 'right'];

let connection: Promise<Services> | null = null;
/** Giữ tăng dần qua các lần vào lại scene vì Server bỏ Move có seq cũ. */
let moveSeq = 0;

function positionOf(entity: PlayerEntity): JoinLakeArgs & { x: number; y: number; dir: Direction } {
  return {
    x: Math.round(entity.x * 10) / 10,
    y: Math.round(entity.y * 10) / 10,
    dir: (DIRECTIONS.includes(entity.dir) ? entity.dir : 'down') as Direction,
  };
}

async function connect(
  map: LakeMap,
  displayName: string,
  position: () => JoinLakeArgs,
): Promise<Services> {
  const services = await createServices(map, { botCount: 0 });
  const { api, hub, store, isMock } = services;
  // Người chơi đã đăng nhập (Google hoặc Facebook) ở màn đầu game nên dùng lại phiên Firebase, không mở popup.
  const idToken = await getFirebaseIdToken(isMock, false);
  if (!idToken) throw new Error('Cần đăng nhập để vào hồ câu với Server thật.');
  const login = await api.login(idToken);
  const named = await api
    .put<PlayerProfile>('/me/display-name', { displayName })
    .catch(() => login.player);
  store.dispatch({ type: 'session/profile', payload: named });
  store.dispatch({ type: 'catalog/set', payload: await api.get<Catalog>('/catalog') });
  hub.setPositionProvider(position);
  await hub.start();
  await hub.joinLake();
  return services;
}

export class CoralCoveOnline {
  private services: Services | null = null;
  private flow: FishingFlow | null = null;
  private seatUi: SeatUi | null = null;
  private markers: SeatMarkers | null = null;
  private root: HTMLElement | null = null;
  private destroyed = false;
  private seatReady = false;
  private readonly cleanups: (() => void)[] = [];
  private lastMoveAtMs = Number.NEGATIVE_INFINITY;
  private lastSent: { x: number; y: number; dir: string } | null = null;

  constructor(
    private readonly scene: WorldScene,
    private readonly session: WorldSession,
    private readonly deps: CoralCoveDeps,
  ) {
    connection ??= connect(buildCoralMap(session.room), session.me.display, () =>
      positionOf(this.scene.me),
    );
    connection
      .then((services) => {
        if (!this.destroyed) this.attach(services);
      })
      .catch((error: unknown) => {
        connection = null;
        console.error('Không vào được hồ câu', error);
      });
  }

  private attach(services: Services): void {
    this.services = services;
    // Nối lại hoặc vào lại scene thì báo vị trí của nhân vật đang dùng.
    services.hub.setPositionProvider(() => positionOf(this.scene.me));
    const { game } = this.scene;
    if (!game.scene.getScene(MINIGAME_SCENE)) game.scene.add(MINIGAME_SCENE, MinigameScene);

    const overlay = mountUiOverlay(game);
    this.root = overlay.root;
    overlay.root.classList.add('ui-root--world');
    document.body.classList.add('online-cove');
    this.cleanups.push(overlay.destroy, () => document.body.classList.remove('online-cove'));

    this.flow = new FishingFlow(
      this.scene,
      services,
      overlay.root,
      new SceneActor(this.scene.me, (phase) => {
        void this.deps.request('sceneFishing', { phase });
      }),
      () => null,
      () => this.serverNow(),
      () => this.seatReady,
      (speciesId) => (this.deps.fishById[speciesId] as { color?: string } | undefined)?.color,
      () => 'Coral Cove',
    );
    this.seatUi = new SeatUi(overlay.root, services, () => this.flow?.canLeaveSeat() ?? false);
    this.markers = new SeatMarkers(
      this.scene,
      services.map.seats,
      services.store,
      (seat) => this.pressSeat(seat),
      { depth: MARKER_DEPTH, offsetY: MARKER_OFFSET_Y, hitSize: MARKER_HIT_SIZE },
    );

    const { store } = services;
    const bag = this.session.bag;
    bag?.useSource(createOnlineBagSource(services));
    if (bag) this.cleanups.push(() => bag.useSource(null));
    this.cleanups.push(
      store.select(
        (s) => s.lake.mySeat?.seatId ?? null,
        (seatId) => void this.syncSitting(seatId),
      ),
      store.select(
        (s) => s.attempt,
        (attempt) => {
          if (attempt?.phase !== 'success' || !attempt.result) return;
          // Server đã ghi cá vào kho lúc trả success, nên tải lại túi để thấy cá vừa câu.
          // Không vẽ cá trên đầu nhân vật nữa, hình cá chỉ hiện trong popup (feedback 2026-11-11).
          this.session.bag?.render();
          // Người cùng phòng thấy con cá vừa câu trên đầu mình kèm thông báo (feedback 2026-11-11).
          void this.deps.request('sceneCatch', { fishId: attempt.result.speciesId });
        },
      ),
    );
  }

  private serverNow(): number {
    return Date.now() + (this.services?.store.getState().lake.serverTimeOffsetMs ?? 0);
  }

  private async syncSitting(seatId: string | null): Promise<void> {
    this.seatReady = false;
    if (seatId === null) {
      if (this.session.sitting) await this.deps.request('standUp');
      return;
    }
    const seat = this.services?.map.seats.find((s) => s.seatId === seatId);
    if (!seat) return;
    const result = await this.deps.request('sitDown', { index: seat.number - 1 });
    if (!result.ok) {
      // Scene (server cũ, dùng chung giữa các tab) báo ghế đã có người: trả ghế Fishing Online để hai bên
      // không lệch nhau. Gặp ở chế độ mock, khi mỗi tab có server giả riêng nên không tự chặn được.
      if (this.root)
        showToast(
          this.root,
          result.error === 'Seat taken'
            ? 'Ghế đang có người ngồi.'
            : (result.error ?? 'Không ngồi được ghế này.'),
        );
      void this.seatUi?.leave();
      return;
    }
    this.seatReady = this.services?.store.getState().lake.mySeat?.seatId === seatId;
  }

  /** Nút Sit của scene và số trên ghế cùng đi qua đây. */
  /** Ghế đã có người khác giữ theo Server: ẩn nút ngồi và chặn phím F. */
  isSeatTaken(index: number): boolean {
    const seat = this.services?.map.seats[index];
    if (!seat || !this.services) return false;
    const { lake, session } = this.services.store.getState();
    const view = lake.seats[seat.seatId];
    return view?.state === 'occupied' && view.occupantPlayerId !== session.profile?.playerId;
  }

  pressSeatIndex(index: number): void {
    const seat = this.services?.map.seats[index];
    if (seat) this.pressSeat(seat);
  }

  private pressSeat(seat: LakeSeat): void {
    const { services, root, seatUi } = this;
    if (!services || !root || !seatUi || this.isLocked()) return;
    const { lake } = services.store.getState();
    const view = lake.seats[seat.seatId];
    if (!view) return;
    if (lake.mySeat?.seatId === seat.seatId) return;
    if (view.state === 'occupied') showError(root, { code: 'SEAT_TAKEN' });
    else if (lake.mySeat) showError(root, { code: 'ALREADY_HAS_SEAT' });
    else if (this.scene.seats.nearestSeat(this.scene.me) === seat.number - 1)
      void seatUi.openSeat(seat);
  }

  leave(): void {
    if (this.flow?.canLeaveSeat()) void this.seatUi?.leave();
  }

  isLocked(): boolean {
    return this.flow?.isLocked() ?? false;
  }

  /** Đang mở hộp thoại hoặc đang câu thì bấm vào map không làm nhân vật đi. */
  blocksWorldClick(): boolean {
    return this.isLocked() || this.root?.querySelector('.ui-dialog') != null;
  }

  /** Báo vị trí cho Server mọi lúc, kể cả đang ngồi hay câu, để người khác thấy mình. */
  private sendPosition(): void {
    const hub = this.services?.hub;
    if (!hub || hub.state !== 'connected') return;
    const now = performance.now();
    if (now - this.lastMoveAtMs < MOVE_SEND_INTERVAL_MS) return;
    const position = positionOf(this.scene.me);
    const last = this.lastSent;
    if (last && last.x === position.x && last.y === position.y && last.dir === position.dir) return;
    this.lastMoveAtMs = now;
    this.lastSent = position;
    moveSeq += 1;
    hub.invoke('Move', { seq: moveSeq, ...position }).catch((error: unknown) => {
      this.lastSent = null;
      console.warn('Gửi Move thất bại', error);
    });
  }

  update(): void {
    this.sendPosition();
    if (!this.flow) return;
    const serverNowMs = this.serverNow();
    this.flow.update();
    this.markers?.update();
    this.seatUi?.update(serverNowMs);
  }

  destroy(): void {
    this.destroyed = true;
    this.flow?.destroy();
    this.seatUi?.destroy();
    this.cleanups.forEach((cleanup) => cleanup());
    this.cleanups.length = 0;
  }
}
