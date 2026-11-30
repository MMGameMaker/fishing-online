// Nạp art nhân vật thật (thỏ ghép từ atlas cosmetics bằng tools/bake_characters.py).
// Texture mang đúng tên skinId/rodId nên CharacterView và placeholderArt dùng thẳng,
// id nào chưa có art thì vẫn rơi về sprite vẽ tạm.
import type Phaser from 'phaser';
import { WHITE_COLOR_ID, parseSkinId, recolorPixels } from './skinColor';

/**
 * Skin đã có art thỏ: skin_01–05 là 5 màu thân thỏ (tools/bake_characters.py), skin_06–10 là thỏ brown mặc
 * trang phục (tools/bake_outfit_skins.mjs), bán ở tab "Ngoại hình" của cửa hàng.
 */
export const BAKED_SKINS = [
  'skin_01',
  'skin_02',
  'skin_03',
  'skin_04',
  'skin_05',
  'skin_06',
  'skin_07',
  'skin_08',
  'skin_09',
  'skin_10',
] as const;
/**
 * Skin thú chỉ dành cho bot (tools/bake_outfit_skins.mjs, BOT_BODIES); khớp BotManager.Skins ở server.
 * Từ 2026-11-25 cũng nằm trong Social.Skins (miễn phí): người chơi chọn ở panel Chọn nhân vật; bot vẫn dùng các skin này.
 */
export const BAKED_BOT_SKINS = [
  'skin_bot_bear_brown',
  'skin_bot_bear_polar',
  'skin_bot_beaver_brown',
  'skin_bot_cat_black',
  'skin_bot_cat_orange_tabby',
  'skin_bot_cat_purple',
  'skin_bot_cat_tuxedo',
  'skin_bot_cat_white',
  'skin_bot_duck_white',
  'skin_bot_fox_arctic',
  'skin_bot_fox_cascade_grey',
  'skin_bot_fox_silver',
  'skin_bot_harlequin',
  'skin_bot_rat_grey',
  'skin_bot_red_spotted_bunny',
  'skin_bot_shiba_cream',
  'skin_bot_shiba_dark',
  'skin_bot_turtle_green',
  'skin_bot_turtle_hermann',
  'skin_bot_turtle_leatherback',
] as const;
/**
 * Bản trắng mới cho loài chưa có (tools/bake_white_skins.mjs): gốc để đổi màu lúc chạy (skinColor.ts), panel Chọn nhân vật dùng.
 */
export const BAKED_WHITE_SKINS = [
  'skin_bot_beaver_white',
  'skin_bot_rat_white',
  'skin_bot_shiba_white',
  'skin_bot_turtle_white',
  'skin_bot_harlequin_white',
  'skin_bot_red_bunny_white',
] as const;
/** Skin NPC đứng trên map (tools/bake_outfit_skins.mjs, NPC_SKINS). */
export const BAKED_NPC_SKINS = ['npc_octopus', 'npc_fox', 'npc_board'] as const;
/** Cần câu đã có art, trùng rodId trong gameplay-config. */
export const BAKED_RODS = [
  'rod_old',
  'rod_steel_awl',
  'rod_high_performer',
  'rod_bliss',
  'rod_giant_caster',
] as const;

const SKIN_DIR = '/assets/characters/';
const ROD_DIR = '/assets/rods/';

/** Thông tin thêm trong JSON đã bake (Phaser chép vào texture.customData). */
export interface BakedAnimation {
  frames: number;
  rate: number;
  loop: boolean;
}
export interface BakedCharacterData {
  animations?: Record<string, BakedAnimation>;
  /** Khoảng cách từ chân tới đỉnh tai, pixel. */
  headTop?: number;
  /** Chỉ có ở sheet cần: vị trí phao so với chân khi chờ cá, theo hướng. */
  bobber?: Record<string, { x: number; y: number }>;
}

/**
 * Gọi trong preload của scene khởi động: chỉ nạp NPC và cần câu. Skin người chơi/bot nạp theo nhu cầu (queueSkinAtlases lúc vào hồ,
 * ensureSkinTextures khi có người mới) vì mỗi sheet 1920x560 chiếm ~4,3 MB bộ nhớ đồ họa: nạp hết 39 sheet (~160 MB) làm game
 * đứng hình lúc khởi động, nhất là trên điện thoại (2026-11-30). `all` nạp hết, cho các trang debug.
 */
export function preloadCharacterArt(scene: Phaser.Scene, all = false): void {
  const ids: readonly string[] = all
    ? [...BAKED_SKINS, ...BAKED_BOT_SKINS, ...BAKED_WHITE_SKINS, ...BAKED_NPC_SKINS]
    : BAKED_NPC_SKINS;
  for (const id of ids) {
    if (!scene.textures.exists(id))
      scene.load.atlas(id, `${SKIN_DIR}${id}.png`, `${SKIN_DIR}${id}.json`);
  }
  for (const id of BAKED_RODS) {
    if (!scene.textures.exists(id))
      scene.load.atlas(id, `${ROD_DIR}${id}.png`, `${ROD_DIR}${id}.json`);
  }
}

/** Skin có file sheet thật để nạp theo nhu cầu (NPC luôn nạp sẵn ở màn khởi động). */
const LAZY_SKIN_ATLASES: ReadonlySet<string> = new Set<string>([...BAKED_SKINS, ...BAKED_BOT_SKINS, ...BAKED_WHITE_SKINS]);
/** Sheet nạp lỗi: bỏ cuộc (vẽ tạm) thay vì thử lại mãi. */
const failedAtlases = new Set<string>();

/** Sheet gốc cần có để vẽ skin này (skin có hậu tố màu dùng sheet bản trắng); null nếu không có art thật (vẽ tạm như trước). */
export function skinAtlasOf(skinId: string): string | null {
  const { base } = parseSkinId(skinId);
  return LAZY_SKIN_ATLASES.has(base) ? base : null;
}

/** Đã dựng được skin này chưa: không cần sheet, sheet đã nạp, hoặc nạp lỗi (dùng bản vẽ tạm). */
export function skinReady(scene: Phaser.Scene, skinId: string): boolean {
  const atlas = skinAtlasOf(skinId);
  return atlas === null || scene.textures.exists(atlas) || failedAtlases.has(atlas);
}

/** Xếp hàng nạp các sheet còn thiếu vào loader của scene (gọi trong preload). Trả danh sách đã xếp. */
export function queueSkinAtlases(scene: Phaser.Scene, skinIds: Iterable<string | null | undefined>): string[] {
  const queued: string[] = [];
  for (const skinId of skinIds) {
    const atlas = skinId ? skinAtlasOf(skinId) : null;
    if (!atlas || queued.includes(atlas) || failedAtlases.has(atlas) || scene.textures.exists(atlas)) continue;
    scene.load.atlas(atlas, `${SKIN_DIR}${atlas}.png`, `${SKIN_DIR}${atlas}.json`);
    queued.push(atlas);
  }
  return queued;
}

const loadChains = new WeakMap<Phaser.Scene, Promise<void>>();

/**
 * Nạp theo nhu cầu khi scene đang chạy (người mới vào hồ, đổi skin). Các lần nạp xếp hàng nối đuôi nhau vì loader của scene
 * chỉ chạy một lượt một lúc. Xong (kể cả lỗi) thì resolve; sheet lỗi được đánh dấu để skinReady trả true và dùng bản vẽ tạm.
 */
export function ensureSkinTextures(scene: Phaser.Scene, skinIds: Iterable<string | null | undefined>): Promise<void> {
  const ids = [...skinIds];
  const run = () =>
    new Promise<void>((resolve) => {
      const queued = queueSkinAtlases(scene, ids);
      if (queued.length === 0) return resolve();
      const loader = scene.load;
      const onError = (file: { key: string }) => {
        if (queued.includes(file.key)) failedAtlases.add(file.key);
      };
      loader.on('loaderror', onError);
      loader.once('complete', () => {
        loader.off('loaderror', onError);
        resolve();
      });
      loader.start();
    });
  const next = (loadChains.get(scene) ?? Promise.resolve()).then(run);
  loadChains.set(scene, next.catch(() => undefined));
  return next;
}

/** Chép khung (kèm điểm neo ở chân) và dữ liệu bake từ texture nguồn sang texture canvas mới cùng bố cục. */
function copyAtlasFrames(source: Phaser.Textures.Texture, texture: Phaser.Textures.CanvasTexture): void {
  for (const name of source.getFrameNames()) {
    const frame = source.get(name);
    const copy = texture.add(name, 0, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight);
    // Điểm neo ở chân (anchor trong JSON bake): thiếu thì sprite bị vẽ cao hơn chân ~64px (origin lệch).
    if (copy && frame.customPivot) {
      copy.customPivot = true;
      copy.pivotX = frame.pivotX;
      copy.pivotY = frame.pivotY;
    }
  }
  texture.customData = source.customData;
}

/** Vẽ sheet nguồn ra canvas, cho `edit` sửa điểm ảnh rồi đăng ký thành texture `key` (chép khung và dữ liệu bake). */
function addEditedTexture(
  scene: Phaser.Scene,
  source: Phaser.Textures.Texture,
  key: string,
  edit: (pixels: Uint8ClampedArray) => void,
): boolean {
  const image = source.getSourceImage() as CanvasImageSource & { width: number; height: number };
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  edit(pixels.data);
  ctx.putImageData(pixels, 0, 0);
  const texture = scene.textures.addCanvas(key, canvas);
  if (!texture) return false;
  copyAtlasFrames(source, texture);
  return true;
}

/**
 * Skin có hậu tố màu (`skin_02~brown`): tạo texture từ sheet bản trắng đã nạp bằng cách đổi 3 màu lông, chép khung và dữ liệu bake.
 * Chỉ tạo khi cần (mỗi texture ~4 MB), đồng bộ nên gọi trước khi dựng sprite. Không tạo được (chưa nạp gốc) thì để nguyên.
 */
export function ensureColoredSkin(scene: Phaser.Scene, skinId: string): void {
  if (scene.textures.exists(skinId)) return;
  const { base, colorId } = parseSkinId(skinId);
  if (colorId === WHITE_COLOR_ID || !scene.textures.exists(base)) return;
  addEditedTexture(scene, scene.textures.get(base), skinId, (pixels) => recolorPixels(pixels, colorId));
}

/** Bóng đổ in sẵn trong sheet là các điểm ảnh bán trong suốt (alpha 191); thân là alpha 255. */
const SHADOW_ALPHA = 191;

export interface ShadowSplit {
  /** Texture thân đã bỏ bóng. */
  bodyKey: string;
  /** Texture chỉ có bóng. */
  shadowKey: string;
}

/**
 * Tách bóng khỏi thân cho anim ăn mừng (nhảy lên mà bóng vẫn nằm dưới đất). Tạo lười, lần đầu mỗi skin; texture gốc không đổi.
 * Trả null nếu texture skin chưa có (sprite vẽ tạm) hay không tạo được.
 */
export function ensureShadowSplit(scene: Phaser.Scene, skinId: string): ShadowSplit | null {
  const bodyKey = `${skinId}#noshadow`;
  const shadowKey = `${skinId}#shadow`;
  if (scene.textures.exists(bodyKey) && scene.textures.exists(shadowKey)) return { bodyKey, shadowKey };
  if (!scene.textures.exists(skinId)) return null;
  const source = scene.textures.get(skinId);
  if (!source.customData || (source.customData as BakedCharacterData).animations === undefined) return null;
  const ok =
    addEditedTexture(scene, source, bodyKey, (pixels) => {
      for (let i = 3; i < pixels.length; i += 4) if (pixels[i] === SHADOW_ALPHA) pixels[i] = 0;
    }) &&
    addEditedTexture(scene, source, shadowKey, (pixels) => {
      for (let i = 3; i < pixels.length; i += 4) if (pixels[i] !== SHADOW_ALPHA) pixels[i] = 0;
    });
  return ok ? { bodyKey, shadowKey } : null;
}

export function bakedData(scene: Phaser.Scene, texture: string): BakedCharacterData {
  if (!scene.textures.exists(texture)) return {};
  return scene.textures.get(texture).customData as BakedCharacterData;
}
