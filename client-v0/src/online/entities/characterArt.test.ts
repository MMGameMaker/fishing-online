import { describe, expect, it } from 'vitest';
import { BAKED_BOT_SKINS, BAKED_NPC_SKINS, BAKED_SKINS, BAKED_WHITE_SKINS, skinAtlasOf } from './characterArt';

describe('skinAtlasOf', () => {
  it('skin có sheet thật thì trả chính nó', () => {
    for (const id of [...BAKED_SKINS, ...BAKED_BOT_SKINS, ...BAKED_WHITE_SKINS]) expect(skinAtlasOf(id)).toBe(id);
  });

  it('skin đổi màu dùng sheet bản trắng của nó', () => {
    expect(skinAtlasOf('skin_02~brown')).toBe('skin_02');
    expect(skinAtlasOf('skin_bot_cat_white~orange')).toBe('skin_bot_cat_white');
  });

  it('NPC (nạp sẵn ở màn khởi động) và id lạ không nạp theo nhu cầu', () => {
    for (const id of BAKED_NPC_SKINS) expect(skinAtlasOf(id)).toBeNull();
    expect(skinAtlasOf('skin_khong_co')).toBeNull();
  });
});
