"""Slice the new winter adventure, sleigh upgrade, and progress-pass sprite sheets."""
from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

from process_assets import (
    OUT_ITEMS,
    OUT_SCENES,
    save_resized_jpg,
    slice_sheet,
)


def main() -> None:
    src_dir = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "assets" / "raw_event"
    OUT_EVENT = ROOT / "assets" / "event"
    OUT_EVENT.mkdir(parents=True, exist_ok=True)
    OUT_SCENES.mkdir(parents=True, exist_ok=True)

    def find(prefix: str) -> Path:
        matches = sorted(src_dir.glob(f"{prefix}*"))
        return matches[0] if matches else src_dir / f"{prefix}.jpg"

    save_resized_jpg(find("snowy_map"), OUT_SCENES / "snowy_map.jpg", max_w=760, quality=85)

    slice_sheet(
        find("sleigh_chain"),
        3, 3,
        [
            "s_sleigh", "s_truck", "s_balloon",
            "s_plane", "s_rocket", "s_ufo",
            "s_cat_collector", "s_cat_vip", "s_chest",
        ],
        OUT_EVENT,
        size=170,
        tol=32,
        fill_ratio=0.90,
    )
    slice_sheet(
        find("sleigh_items"),
        3, 3,
        [
            "s_teapot", "s_vial", "s_star_potion",
            "s_sack", "s_sweater", "s_ring",
            "s_card_pack", "s_prism", "s_ticket",
        ],
        OUT_EVENT,
        size=160,
        tol=32,
        fill_ratio=0.88,
    )
    slice_sheet(
        find("winter_chain"),
        3, 3,
        [
            "w_cane", "w_bauble", "w_earmuffs",
            "w_mitten", "w_stocking", "w_hat",
            "w_boots", "w_gen_yarn", "w_yarn",
        ],
        OUT_EVENT,
        size=160,
        tol=32,
        fill_ratio=0.88,
    )
    slice_sheet(
        find("winter_extras"),
        3, 3,
        [
            "w_ginger", "w_blonde", "w_wink",
            "w_snowman", "w_apple", "w_cat_gem",
            "w_ruby", "w_potion", "w_penguin",
        ],
        OUT_EVENT,
        size=160,
        tol=32,
        fill_ratio=0.88,
    )
    slice_sheet(
        find("adventure_ui"),
        2, 2,
        [
            "ui_backpack", "ui_checklist", "ui_gift_chest", "ui_cookie_tree",
        ],
        OUT_EVENT,
        size=160,
        tol=32,
        fill_ratio=0.90,
    )
    print("EVENT ASSETS DONE!")


if __name__ == "__main__":
    main()
