"""Tạo ảnh chia sẻ Facebook 1200x630 cho từng loài cá (2026-11-28).

Facebook hiện ảnh đẹp khi og:image là 1200x630; ảnh cá gốc (public/assets/fish) rộng 512 nên đặt giữa nền nước xanh.
Chạy: python tools/export_share_cards.py   (cần Pillow). Kết quả: client-v0/public/assets/share/<Tên>.png
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent / "client-v0" / "public" / "assets"
SRC = ROOT / "fish"
OUT = ROOT / "share"
W, H = 1200, 630
TOP, BOTTOM = (116, 174, 236), (62, 112, 205)
FISH_BOX = (820, 400)


def background() -> Image.Image:
    image = Image.new("RGB", (W, H))
    draw = ImageDraw.Draw(image)
    for y in range(H):
        t = y / (H - 1)
        draw.line([(0, y), (W, y)], fill=tuple(round(TOP[k] + (BOTTOM[k] - TOP[k]) * t) for k in range(3)))
    # vài vệt sáng ngang như gợn nước
    ripple = ImageDraw.Draw(image, "RGBA")
    for x, y, w in [(90, 110, 260), (880, 150, 220), (160, 520, 300), (800, 500, 280), (520, 70, 160)]:
        ripple.rounded_rectangle([x, y, x + w, y + 10], radius=5, fill=(255, 255, 255, 60))
    return image


def card(fish_file: Path) -> Image.Image:
    base = background().convert("RGBA")
    fish = Image.open(fish_file).convert("RGBA")
    scale = min(FISH_BOX[0] / fish.width, FISH_BOX[1] / fish.height)
    # NEAREST giữ nét pixel art khi phóng to
    fish = fish.resize((round(fish.width * scale), round(fish.height * scale)), Image.NEAREST)
    x, y = (W - fish.width) // 2, (H - fish.height) // 2
    shadow = Image.new("RGBA", fish.size, (0, 0, 0, 0))
    shadow.paste((20, 40, 90, 90), mask=fish.getchannel("A"))
    base.alpha_composite(shadow, (x + 10, y + 14))
    base.alpha_composite(fish, (x, y))
    return base.convert("RGB")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    files = sorted(SRC.glob("*.png"))
    for path in files:
        card(path).save(OUT / path.name, optimize=True)
    print(f"Created {len(files)} images in {OUT}")


if __name__ == "__main__":
    main()
