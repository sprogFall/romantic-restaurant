"""
Slice generated 3x3 / 2x2 sprite sheets into crisp transparent PNGs,
optimize backdrop / scene / icon assets, and synthesize cozy .wav SFX.
"""
from __future__ import annotations

import math
import os
import struct
import wave
from collections import deque
from pathlib import Path
from typing import Iterable, List, Tuple

from PIL import Image, ImageChops, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT_ITEMS = ROOT / "assets" / "items"
OUT_CUSTOMERS = ROOT / "assets" / "customers"
OUT_SCENES = ROOT / "assets" / "scenes"
OUT_AUDIO = ROOT / "assets" / "audio"
OUT_ROOT = ROOT / "assets"


def ensure_dirs() -> None:
    for d in (OUT_ITEMS, OUT_CUSTOMERS, OUT_SCENES, OUT_AUDIO, OUT_ROOT):
        d.mkdir(parents=True, exist_ok=True)


def remove_white_bg_flood(img: Image.Image, tol: int = 34, soft_edge: int = 18) -> Image.Image:
    """
    Flood-fill from image border pixels to remove connected white/near-white background
    while preserving interior white highlights (whipped cream, porcelain, reflections).
    Also softens the outer 1-2px fringe slightly against anti-aliased outlines.
    """
    rgba = img.convert("RGBA")
    w, h = rgba.size
    pixels = rgba.load()

    def is_bg_like(r: int, g: int, b: int, thresh: int) -> bool:
        return r >= 255 - thresh and g >= 255 - thresh and b >= 255 - thresh and (max(r, g, b) - min(r, g, b)) <= 26

    visited = [[False] * w for _ in range(h)]
    q: deque[Tuple[int, int]] = deque()

    # Seed all border pixels that look near-white
    for x in range(w):
        for y in (0, h - 1):
            r, g, b, _ = pixels[x, y]
            if is_bg_like(r, g, b, tol + 10):
                visited[y][x] = True
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if not visited[y][x]:
                r, g, b, _ = pixels[x, y]
                if is_bg_like(r, g, b, tol + 10):
                    visited[y][x] = True
                    q.append((x, y))

    while q:
        x, y = q.popleft()
        pixels[x, y] = (255, 255, 255, 0)
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx]:
                r, g, b, _ = pixels[nx, ny]
                if is_bg_like(r, g, b, tol):
                    visited[ny][nx] = True
                    q.append((nx, ny))

    # Feather bright semi-white halo pixels directly touching transparent pixels
    to_feather: List[Tuple[int, int, int]] = []
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            r, g, b, a = pixels[x, y]
            if a == 0:
                continue
            lum = (r + g + b) / 3.0
            sat = max(r, g, b) - min(r, g, b)
            if lum >= 255 - tol - soft_edge and sat <= 28:
                # Touching transparent?
                if (
                    pixels[x - 1, y][3] == 0
                    or pixels[x + 1, y][3] == 0
                    or pixels[x, y - 1][3] == 0
                    or pixels[x, y + 1][3] == 0
                ):
                    # Map brightness linearly into alpha
                    alpha = int(max(0, min(255, (255 - lum) / max(1, tol + soft_edge) * 255 * 1.4)))
                    to_feather.append((x, y, alpha))

    for x, y, alpha in to_feather:
        r, g, b, _ = pixels[x, y]
        pixels[x, y] = (r, g, b, alpha)

    return rgba


def trim_and_fit(img: Image.Image, size: int, fill_ratio: float = 0.88, bottom_align: bool = False) -> Image.Image:
    """Trim transparent margins, remove stray dust specks, and center onto a square canvas."""
    # Remove very tiny isolated alpha specks using min/max threshold
    alpha = img.getchannel("A")
    mask = alpha.point(lambda a: 255 if a > 35 else 0)
    bbox = mask.getbbox()
    if not bbox:
        return Image.new("RGBA", (size, size), (0, 0, 0, 0))

    cropped = img.crop(bbox)
    cw, ch = cropped.size
    target = int(size * fill_ratio)
    scale = min(target / cw, target / ch)
    nw, nh = max(1, int(round(cw * scale))), max(1, int(round(ch * scale)))
    resized = cropped.resize((nw, nh), Image.Resampling.LANCZOS)

    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    px = (size - nw) // 2
    py = (size - nh) if bottom_align else (size - nh) // 2
    canvas.paste(resized, (px, py), resized)
    return canvas


def find_grid_splits(img: Image.Image, count: int, axis: str) -> List[Tuple[int, int]]:
    """
    Find clean whitespace valleys dividing a grid sheet into `count` cells along `axis` ('x' or 'y').
    Falls back to uniform division if valleys are flat/ambiguous.
    """
    rgb = img.convert("RGB")
    w, h = rgb.size
    length = w if axis == "x" else h
    other = h if axis == "x" else w

    # Compute amount of non-white ink along each column/row
    pixels = rgb.load()
    energy = []
    for i in range(length):
        ink = 0
        for j in range(0, other, 2):
            r, g, b = pixels[i, j] if axis == "x" else pixels[j, i]
            if r < 242 or g < 242 or b < 242:
                ink += 1
        energy.append(ink)

    bounds = [0]
    for k in range(1, count):
        expected = int(round(length * k / count))
        search_half = int(length * 0.08)
        lo = max(1, expected - search_half)
        hi = min(length - 2, expected + search_half)
        best = min(range(lo, hi + 1), key=lambda idx: energy[idx])
        bounds.append(best)
    bounds.append(length)

    return [(bounds[i], bounds[i + 1]) for i in range(count)]


def slice_sheet(
    src_path: Path,
    rows: int,
    cols: int,
    names: List[str],
    out_dir: Path,
    size: int = 160,
    tol: int = 34,
    fill_ratio: float = 0.88,
    bottom_align: bool = False,
) -> None:
    if not src_path.exists():
        print(f"SKIP missing: {src_path}")
        return
    img = Image.open(src_path).convert("RGB")
    col_splits = find_grid_splits(img, cols, "x")
    row_splits = find_grid_splits(img, rows, "y")

    idx = 0
    for r, (y0, y1) in enumerate(row_splits):
        for c, (x0, x1) in enumerate(col_splits):
            if idx >= len(names):
                break
            name = names[idx]
            idx += 1
            if not name:
                continue
            cell = img.crop((x0, y0, x1, y1))
            # Pad slightly with pure white so border flood-fill always reaches around corners
            pad = 8
            padded = Image.new("RGB", (cell.width + pad * 2, cell.height + pad * 2), (255, 255, 255))
            padded.paste(cell, (pad, pad))
            cleaned = remove_white_bg_flood(padded, tol=tol)
            fitted = trim_and_fit(cleaned, size=size, fill_ratio=fill_ratio, bottom_align=bottom_align)
            out_path = out_dir / f"{name}.png"
            fitted.save(out_path, optimize=True)
            # Quick coverage diagnostic
            non_empty = sum(1 for a in fitted.getchannel("A").getdata() if a > 20)
            pct = non_empty / (size * size) * 100
            print(f"  saved {out_path.relative_to(ROOT)} ({size}x{size}, fill={pct:.1f}%)")


def save_resized_jpg(src_path: Path, dst_path: Path, max_w: int, quality: int = 86) -> None:
    if not src_path.exists():
        print(f"SKIP missing: {src_path}")
        return
    img = Image.open(src_path).convert("RGB")
    if img.width > max_w:
        ratio = max_w / img.width
        img = img.resize((max_w, int(round(img.height * ratio))), Image.Resampling.LANCZOS)
    img.save(dst_path, "JPEG", quality=quality, optimize=True)
    print(f"  saved {dst_path.relative_to(ROOT)} ({img.width}x{img.height}, {dst_path.stat().st_size // 1024}KB)")


def save_app_icons(src_path: Path) -> None:
    if not src_path.exists():
        print(f"SKIP missing icon: {src_path}")
        return
    img = Image.open(src_path).convert("RGBA")
    icon = img.resize((1024, 1024), Image.Resampling.LANCZOS)
    icon.save(OUT_ROOT / "icon.png", optimize=True)
    # Adaptive icon with safe-zone padding (72% center)
    fg = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    scaled = icon.resize((760, 760), Image.Resampling.LANCZOS)
    fg.paste(scaled, ((1024 - 760) // 2, (1024 - 760) // 2), scaled)
    fg.save(OUT_ROOT / "adaptive-icon.png", optimize=True)
    print("  saved assets/icon.png & assets/adaptive-icon.png")


def write_wav(path: Path, samples: Iterable[float], sample_rate: int = 22050, target_peak: float = 0.9) -> None:
    sample_list = list(samples)
    peak = max((abs(s) for s in sample_list), default=0.0)
    gain = (target_peak / peak) if peak > 1e-6 else 1.0
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        frames = bytearray()
        for s in sample_list:
            clamped = max(-1.0, min(1.0, s * gain))
            frames.extend(struct.pack("<h", int(clamped * 32767)))
        wf.writeframes(bytes(frames))


def synth_sfx() -> None:
    sr = 22050

    def env(t: float, dur: float, attack: float = 0.008) -> float:
        if t < attack:
            return t / max(attack, 1e-4)
        return math.exp(-5.0 * (t - attack) / max(dur - attack, 1e-4))

    # 1. Soft bubble pop (generator spawn / tap)
    dur = 0.11
    pop = [
        0.55 * math.sin(2 * math.pi * (320 + 520 * (i / sr / dur)) * (i / sr)) * env(i / sr, dur, 0.004)
        for i in range(int(sr * dur))
    ]
    write_wav(OUT_AUDIO / "pop.wav", pop, sr)

    # 2. Bright merge chime (rising major fifth)
    dur = 0.28
    merge = []
    for i in range(int(sr * dur)):
        t = i / sr
        f1 = 523.25 if t < 0.09 else 659.25
        f2 = 783.99 if t < 0.09 else 1046.50
        v = 0.35 * math.sin(2 * math.pi * f1 * t) + 0.28 * math.sin(2 * math.pi * f2 * t)
        local_t = t if t < 0.09 else (t - 0.09)
        merge.append(v * env(local_t, 0.19, 0.006))
    write_wav(OUT_AUDIO / "merge.wav", merge, sr)

    # 3. Coin clink (sparkling high metallic tones)
    dur = 0.24
    coin = []
    for i in range(int(sr * dur)):
        t = i / sr
        f = 1318.5 if t < 0.07 else 1760.0
        local_t = t if t < 0.07 else (t - 0.07)
        v = 0.38 * math.sin(2 * math.pi * f * t) + 0.16 * math.sin(2 * math.pi * f * 2 * t)
        coin.append(v * env(local_t, 0.17, 0.003))
    write_wav(OUT_AUDIO / "coin.wav", coin, sr)

    # 4. Order complete fanfare (happy C-E-G-C arpeggio)
    notes = [(523.25, 0.0), (659.25, 0.08), (783.99, 0.16), (1046.5, 0.24)]
    dur = 0.62
    order = []
    for i in range(int(sr * dur)):
        t = i / sr
        val = 0.0
        for freq, start in notes:
            if t >= start:
                lt = t - start
                val += 0.22 * math.sin(2 * math.pi * freq * lt) * env(lt, 0.36, 0.006)
        order.append(val)
    write_wav(OUT_AUDIO / "order.wav", order, sr)

    # 5. Renovation sparkle chime
    notes = [(440.0, 0.0), (554.37, 0.07), (659.25, 0.14), (880.0, 0.21), (1108.73, 0.28)]
    dur = 0.72
    reno = []
    for i in range(int(sr * dur)):
        t = i / sr
        val = 0.0
        for freq, start in notes:
            if t >= start:
                lt = t - start
                val += (0.20 * math.sin(2 * math.pi * freq * lt) + 0.08 * math.sin(2 * math.pi * freq * 2 * lt)) * env(lt, 0.40, 0.006)
        reno.append(val)
    write_wav(OUT_AUDIO / "renovate.wav", reno, sr)

    # 6. Soft error/empty thud
    dur = 0.12
    err = [
        0.42 * math.sin(2 * math.pi * (180 - 65 * (i / sr / dur)) * (i / sr)) * env(i / sr, dur, 0.005)
        for i in range(int(sr * dur))
    ]
    write_wav(OUT_AUDIO / "error.wav", err, sr)
    print("  synthesized 6 audio effects in assets/audio/")


def main() -> None:
    import sys
    src_dir = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "assets" / "raw"
    ensure_dirs()

    print("Processing sprite sheets from:", src_dir)

    def find(prefix: str) -> Path:
        matches = sorted(src_dir.glob(f"{prefix}*"))
        return matches[0] if matches else src_dir / f"{prefix}.jpg"

    slice_sheet(
        find("cafe_merge_sprites_3x3"),
        3, 3,
        [
            "coffee_1", "coffee_2", "coffee_3",
            "coffee_4", "coffee_5", "coffee_6",
            "coffee_7", "coffee_8", "gen_coffee",
        ],
        OUT_ITEMS,
        size=160,
    )
    slice_sheet(
        find("bakery_merge_icons_3x3"),
        3, 3,
        [
            "bakery_1", "bakery_2", "bakery_3",
            "bakery_4", "bakery_5", "bakery_6",
            "bakery_7", "bakery_8", "gen_bakery",
        ],
        OUT_ITEMS,
        size=160,
    )
    slice_sheet(
        find("coastal_merge_sprites_3x3"),
        3, 3,
        [
            "beach_1", "beach_2", "beach_3",
            "beach_4", "beach_5", "beach_6",
            "gen_beach", "coin_pile", "gem_pile",
        ],
        OUT_ITEMS,
        size=160,
    )
    slice_sheet(
        find("shell"),
        3, 3,
        [
            "shell_1", "shell_2", "shell_3",
            "shell_4", "shell_5", "coin_1",
            "gem_1", "ui_storage", "ui_renovate",
        ],
        OUT_ITEMS,
        size=160,
    )
    slice_sheet(
        find("customer"),
        2, 2,
        ["leo", "maya", "nora", "claire"],
        OUT_CUSTOMERS,
        size=220,
        tol=30,
        fill_ratio=0.94,
        bottom_align=True,
    )

    save_resized_jpg(find("backdrop"), OUT_SCENES / "board_backdrop.jpg", max_w=720, quality=84)
    save_resized_jpg(find("cafe_before"), OUT_SCENES / "cafe_before.jpg", max_w=800, quality=85)
    save_resized_jpg(find("cafe_after"), OUT_SCENES / "cafe_after.jpg", max_w=800, quality=85)
    save_app_icons(find("app_icon"))

    synth_sfx()
    print("DONE!")


if __name__ == "__main__":
    main()
