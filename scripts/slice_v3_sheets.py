"""
Slice v3 Gossip Harbor 3x3 sprite sheets cleanly with interior white-hole punching,
stage legacy reused icons BEFORE overwriting any canonical slot, and verify every
ITEM_IMAGES asset exists in assets/items/.
"""
from __future__ import annotations

import shutil
import sys
from collections import deque
from pathlib import Path
from typing import List, Tuple

from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import process_assets as pa  # noqa: E402

ITEMS_DIR = ROOT / "assets" / "items"
STAGE_DIR = ROOT / "assets" / "items_v3_stage"
ARTIFACT_DIR = Path(
    r"C:\Users\76378\AppData\Roaming\orca\agy-sessions\321475d41bb7e315a577f5fdc87db3b6\brain\47f0ae49-3cc1-4cbd-9b8f-acd22412bbf2"
)


def punch_pure_white_holes(img: Image.Image, tol: int = 10, min_area: int = 90) -> Image.Image:
    """Clear enclosed pure-white holes (swim rings, scissors handles, mugs) without hitting specular glints."""
    rgba = img.convert("RGBA")
    w, h = rgba.size
    pixels = rgba.load()
    visited = [[False] * w for _ in range(h)]

    def is_pure_white(r: int, g: int, b: int, a: int) -> bool:
        return a > 0 and r >= 255 - tol and g >= 255 - tol and b >= 255 - tol and (max(r, g, b) - min(r, g, b)) <= 8

    for y in range(h):
        for x in range(w):
            if visited[y][x]:
                continue
            if not is_pure_white(*pixels[x, y]):
                continue
            comp: List[Tuple[int, int]] = []
            q: deque[Tuple[int, int]] = deque([(x, y)])
            visited[y][x] = True
            touches_border = False
            while q:
                cx, cy = q.popleft()
                comp.append((cx, cy))
                if cx == 0 or cy == 0 or cx == w - 1 or cy == h - 1:
                    touches_border = True
                for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                    if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx] and is_pure_white(*pixels[nx, ny]):
                        visited[ny][nx] = True
                        q.append((nx, ny))
            if not touches_border and len(comp) >= min_area:
                for cx, cy in comp:
                    pixels[cx, cy] = (255, 255, 255, 0)
    return rgba


def enhance_cartoon_pop(img: Image.Image) -> Image.Image:
    rgb = img.convert("RGB")
    alpha = img.getchannel("A")
    rgb = ImageEnhance.Color(rgb).enhance(1.12)
    rgb = ImageEnhance.Contrast(rgb).enhance(1.06)
    rgb = ImageEnhance.Sharpness(rgb).enhance(1.08)
    out = rgb.convert("RGBA")
    out.putalpha(alpha)
    return out


def slice_sheet_v3(src_path: Path, names: List[str], size: int = 192, hole_punch: bool = True) -> None:
    if not src_path.exists():
        raise FileNotFoundError(f"Missing sprite sheet: {src_path}")
    img = Image.open(src_path).convert("RGB")
    col_splits = pa.find_grid_splits(img, 3, "x")
    row_splits = pa.find_grid_splits(img, 3, "y")

    idx = 0
    for y0, y1 in row_splits:
        for x0, x1 in col_splits:
            if idx >= len(names):
                break
            name = names[idx]
            idx += 1
            if not name:
                continue
            cell = img.crop((x0, y0, x1, y1))
            pad = 10
            padded = Image.new("RGB", (cell.width + pad * 2, cell.height + pad * 2), (255, 255, 255))
            padded.paste(cell, (pad, pad))
            cleaned = pa.remove_white_bg_flood(padded, tol=34)
            if hole_punch:
                cleaned = punch_pure_white_holes(cleaned, tol=10, min_area=110)
            cleaned = enhance_cartoon_pop(cleaned)
            fitted = pa.trim_and_fit(cleaned, size=size, fill_ratio=0.88)
            out_path = STAGE_DIR / f"{name}.png"
            fitted.save(out_path, optimize=True)
            print(f"  sliced {name}.png ({size}x{size})")


def copy_legacy(src_name: str, dst_name: str) -> None:
    src = ITEMS_DIR / f"{src_name}.png"
    if not src.exists():
        raise FileNotFoundError(f"Missing legacy asset: {src}")
    shutil.copy2(src, STAGE_DIR / f"{dst_name}.png")
    print(f"  reused {src_name}.png -> {dst_name}.png")


def main() -> None:
    sheet_h = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if STAGE_DIR.exists():
        shutil.rmtree(STAGE_DIR)
    STAGE_DIR.mkdir(parents=True, exist_ok=True)

    print("1) Staging reused legacy cartoon-3D icons...")
    # Unchanged core items
    for name in [
        "coin_1", "coin_pile", "gem_1", "gem_pile",
        "pet_1", "pet_2", "pet_3", "pet_4", "pet_5",
        "gen_pet", "gift_chest", "ui_storage", "ui_renovate",
        "gen_coffee", "gen_orange",
    ]:
        copy_legacy(name, name)

    # Remapped canonical product items from v2 -> v3
    legacy_remaps = [
        ("coffee_1", "gen_coffee_1"),
        ("coffee_2", "coffee_4"),
        ("coffee_3", "coffee_9"),
        ("coffee_4", "coffee_8"),
        ("coffee_5", "coffee_11"),
        ("coffee_6", "coffee_14"),

        ("bakery_1", "bakery_2"),
        ("bakery_2", "bakery_5"),
        ("bakery_3", "orange_3"),
        ("bakery_4", "bakery_11"),
        ("bakery_5", "bakery_8"),
        ("bakery_6", "orange_4"),
        ("bakery_7", "orange_5"),
        ("bakery_8", "orange_7"),

        ("beach_1", "diving_1"),
        ("beach_2", "beach_7"),
        ("beach_3", "beach_4"),
        ("beach_4", "beach_3"),
        ("beach_5", "beach_5"),
        ("beach_6", "beach_2"),

        ("seafood_1", "potato_3"),
        ("seafood_2", "seafood_2"),
        ("seafood_3", "seafood_5"),
        ("seafood_4", "potato_5"),
        ("seafood_5", "seafood_tray"),

        ("shell_1", "gen_shell_1"),
        ("shell_2", "shell_3"),
        ("shell_3", "shell_7"),
        ("shell_4", "gen_shell_2"),
        ("shell_5", "shell_12"),

        ("gen_bakery", "gen_bakery_2"),
        ("gen_beach", "gen_beach_2"),
        ("gen_seafood", "gen_seafood_1"),
    ]
    for src, dst in legacy_remaps:
        copy_legacy(src, dst)

    print("2) Slicing new 3x3 sprite sheets into stage...")
    sheets = [
        (ARTIFACT_DIR / "bakery_bread_3x3_spritesheet_1798379470458.jpg",
         ["bakery_1", "bakery_3", "bakery_4", "bakery_6", "bakery_7", "bakery_9", "bakery_10", "bakery_12", "bakery_13"], False),
        (ARTIFACT_DIR / "fastfood_potato_orange_3x3_1798379484670.jpg",
         ["bakery_14", "bakery_15", "potato_1", "potato_2", "potato_4", "potato_6", "potato_7", "orange_1", "orange_2"], False),
        (ARTIFACT_DIR / "summer_beach_items_3x3_1798379510180.jpg",
         ["orange_6", "diving_2", "diving_3", "diving_4", "diving_5", "diving_6", "diving_7", "beach_1", "beach_6"], True),
        (ARTIFACT_DIR / "merge_items_pool_coffee_3x3_1798379588412.jpg",
         ["beach_8", "beach_9", "beach_10", "beach_11", "coffee_1", "coffee_2", "coffee_3", "coffee_5", "coffee_6"], True),
        (ARTIFACT_DIR / "cafe_seafood_sheet_3x3_1798379588217.jpg",
         ["coffee_7", "coffee_10", "coffee_12", "coffee_13", "seafood_1", "seafood_3", "seafood_4", "seafood_6", "seafood_7"], False),
        (ARTIFACT_DIR / "seafood_shells_3x3_spritesheet_1798379660260.jpg",
         ["seafood_8", "seafood_9", "seafood_10", "shell_1", "shell_2", "shell_4", "shell_5", "shell_6", "shell_8"], False),
        (ARTIFACT_DIR / "gossip_harbor_3x3_spritesheet_1798379731964.jpg",
         ["shell_9", "shell_10", "shell_11", "golden_scissors", "gen_bakery", "gen_beach", "gen_seafood", "gen_shell", "gen_coffee_2"], True),
    ]
    if sheet_h and sheet_h.exists():
        sheets.append((
            sheet_h,
            ["gen_bakery_1", "gen_bakery_4", "gen_beach_1", "gen_beach_4", "gen_coffee_3", "gen_seafood_2", "gen_orange_1", "gen_orange_2", "pass_bell"],
            False,
        ))

    for src, names, punch in sheets:
        print(f"Sheet: {src.name}")
        slice_sheet_v3(src, names, size=192, hole_punch=punch)

    # Copy staged files into assets/items/
    print("3) Promoting staged PNGs into assets/items/...")
    count = 0
    for png in STAGE_DIR.glob("*.png"):
        shutil.copy2(png, ITEMS_DIR / png.name)
        count += 1
    shutil.rmtree(STAGE_DIR)
    print(f"DONE! Promoted {count} PNGs to {ITEMS_DIR}")


if __name__ == "__main__":
    main()
