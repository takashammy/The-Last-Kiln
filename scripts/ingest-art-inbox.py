#!/usr/bin/env python3
"""One-command batch art ingestor for The Last Kiln (all 47 Gemini Web batches).

Matches raw Gemini Web downloads in art-inbox/ (flat or nested under lane1/,
lane2/, lane3a/, lane3b/) by batch prefix (e.g. L1_B01, L3A_B01) and invokes
scripts/process-assets.py to slice, chroma-key, generate 2.5D normal maps, and
write WebP assets directly into packages/client/src/assets/.

Usage:
  python3 scripts/ingest-art-inbox.py --list
  python3 scripts/ingest-art-inbox.py --inbox art-inbox
  python3 scripts/ingest-art-inbox.py --from-drive <DRIVE_FOLDER_ID>
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
ASSETS_ROOT = ROOT / "packages" / "client" / "src" / "assets"
PROCESSOR = ROOT / "scripts" / "process-assets.py"

# All 47 batch definitions matching Lane1, Lane2, Lane3A, and Lane3B .docx playbooks
BATCH_SPECS: list[dict[str, Any]] = [
    # ==================== LANE 1: Backdrops & Events (14) ====================
    {"id": "L1_B01", "lane": "lane1", "kind": "backdrop", "name": "bg_03_relief_map", "out": "backdrops"},
    {"id": "L1_B02", "lane": "lane1", "kind": "backdrop", "name": "bg_05_reckoning_kiln", "out": "backdrops"},
    {"id": "L1_B03", "lane": "lane1", "kind": "backdrop", "name": "bg_06_literacy_decay_t1", "out": "backdrops"},
    {"id": "L1_B04", "lane": "lane1", "kind": "backdrop", "name": "bg_07_epilogue_excavation", "out": "backdrops"},
    {"id": "L1_B05", "lane": "lane1", "kind": "backdrop", "name": "bg_08_desk_hattusa", "out": "backdrops"},
    {"id": "L1_B06", "lane": "lane1", "kind": "backdrop", "name": "bg_09_desk_egypt", "out": "backdrops"},
    {"id": "L1_B07", "lane": "lane1", "kind": "backdrop", "name": "bg_10_desk_alashiya", "out": "backdrops"},
    {"id": "L1_B08", "lane": "lane1", "kind": "backdrop", "name": "bg_11_desk_iron_rebirth", "out": "backdrops"},
    {"id": "L1_B09", "lane": "lane1", "kind": "backdrop", "name": "bg_12_siege_twilight", "out": "backdrops"},
    {
        "id": "L1_B10", "lane": "lane1", "kind": "sheet", "cols": 1, "rows": 1, "chroma": "none",
        "names": ["evt_03_palace_conspiracy"], "size": "1280x720", "out": "events",
    },
    {
        "id": "L1_B11", "lane": "lane1", "kind": "sheet", "cols": 1, "rows": 1, "chroma": "none",
        "names": ["evt_04_labor_strike"], "size": "1280x720", "out": "events",
    },
    {
        "id": "L1_B12", "lane": "lane1", "kind": "sheet", "cols": 1, "rows": 1, "chroma": "none",
        "names": ["evt_05_drought_famine"], "size": "1280x720", "out": "events",
    },
    {
        "id": "L1_B13", "lane": "lane1", "kind": "sheet", "cols": 3, "rows": 1, "chroma": "green",
        "names": ["dsp_grain_header", "dsp_tin_header", "dsp_quake_header"], "size": "480x160", "out": "events",
    },
    {
        "id": "L1_B14", "lane": "lane1", "kind": "sheet", "cols": 3, "rows": 1, "chroma": "green",
        "names": ["dsp_fleet_header", "dsp_iron_header", "dsp_court_header"], "size": "480x160", "out": "events",
    },

    # ==================== LANE 2: UI Chrome, Buttons, Resources & FX (15) ====================
    {
        "id": "L2_B01", "lane": "lane2", "kind": "sheet", "cols": 3, "rows": 2, "chroma": "green",
        "names": [
            "frame_beam_intact", "frame_beam_cracked", "frame_beam_scorched",
            "frame_pillar_intact", "frame_pillar_cracked", "frame_pillar_broken",
        ],
        "size": "512x320", "out": "ui",
    },
    {
        "id": "L2_B02", "lane": "lane2", "kind": "sheet", "cols": 3, "rows": 2, "chroma": "green",
        "names": [
            "tablet_intact", "tablet_chipped", "tablet_charred",
            "decree_normal", "decree_signature", "decree_used",
        ],
        "size": "512x384", "out": "ui",
    },
    {
        "id": "L2_B03", "lane": "lane2", "kind": "sheet", "cols": 3, "rows": 2, "chroma": "green",
        "names": [
            "frame_modal", "tooltip_standard", "tooltip_warning",
            "frame_felt_tray", "tab_active", "tab_inactive",
        ],
        "size": "480x320", "out": "ui",
    },
    {
        "id": "L2_B04", "lane": "lane2", "kind": "sheet", "cols": 3, "rows": 3, "chroma": "green",
        "names": [
            "bar_track", "bar_fill_bronze", "bar_fill_verdigris",
            "btn_primary_rest", "btn_primary_hover", "btn_primary_pressed",
            "btn_secondary_rest", "btn_secondary_hover", "scrollbar_track",
        ],
        "size": "384x128", "out": "ui",
    },
    {
        "id": "L2_B05", "lane": "lane2", "kind": "sheet", "cols": 5, "rows": 2, "chroma": "green",
        "names": [
            "wax_aid_rest", "wax_bargain_rest", "wax_refuse_rest", "wax_bold_rest", "wax_note_rest",
            "wax_aid_pressed", "wax_bargain_pressed", "wax_refuse_pressed", "wax_bold_pressed", "wax_note_pressed",
        ],
        "size": "140x140", "out": "ui",
    },
    {
        "id": "L2_B06", "lane": "lane2", "kind": "sheet", "cols": 4, "rows": 2, "chroma": "green",
        "names": [
            "roller_lapis", "roller_terracotta", "roller_bronze", "roller_obsidian",
            "clay_strip_blank", "clay_strip_rolling", "clay_strip_stamped", "roller_stand",
        ],
        "size": "320x110", "out": "ui",
    },
    {
        "id": "L2_B07", "lane": "lane2", "kind": "sheet", "cols": 3, "rows": 3, "chroma": "green",
        "names": [
            "kiln_lever_idle", "kiln_lever_primed", "kiln_lever_pulled",
            "stepper_minus", "stepper_plus", "stepper_locked",
            "toggle_off", "toggle_on", "toggle_locked",
        ],
        "size": "240x200", "out": "ui",
    },
    {
        "id": "L2_B08", "lane": "lane2", "kind": "sheet", "cols": 5, "rows": 2, "chroma": "green",
        "names": [
            "util_clarity", "util_lyre", "util_sound", "util_mute", "util_menu",
            "util_close", "util_map_peek", "bowl_intact", "bowl_chipped", "bowl_cracked",
        ],
        "size": "128x128", "out": "ui",
    },
    {
        "id": "L2_B09", "lane": "lane2", "kind": "sheet", "cols": 3, "rows": 3, "chroma": "green",
        "names": [
            "grain_ok", "grain_warn", "grain_crit",
            "copper_ok", "copper_warn", "copper_crit",
            "tin_ok", "tin_warn", "tin_crit",
        ],
        "size": "128x128", "out": "resources",
    },
    {
        "id": "L2_B10", "lane": "lane2", "kind": "sheet", "cols": 3, "rows": 3, "chroma": "green",
        "names": [
            "timber_ok", "timber_warn", "timber_crit",
            "silver_ok", "silver_warn", "silver_crit",
            "bronze_ok", "bronze_warn", "bronze_crit",
        ],
        "size": "128x128", "out": "resources",
    },
    {
        "id": "L2_B11", "lane": "lane2", "kind": "sheet", "cols": 4, "rows": 2, "chroma": "green",
        "names": [
            "tally_0", "tally_1", "tally_2", "tally_3",
            "tally_4", "pip_lit", "pip_cracked", "pip_empty",
        ],
        "size": "96x96", "out": "resources",
    },
    {
        "id": "L2_B12", "lane": "lane2", "kind": "sheet", "cols": 4, "rows": 3, "chroma": "green",
        "names": [
            "metallurgy_t4", "metallurgy_t3", "metallurgy_t2", "metallurgy_t1",
            "literacy_t4", "literacy_t3", "literacy_t2", "literacy_t1",
            "maritime_t4", "maritime_t3", "maritime_t2", "maritime_t1",
        ],
        "size": "160x160", "out": "pillars",
    },
    {
        "id": "L2_B13", "lane": "lane2", "kind": "sheet", "cols": 4, "rows": 2, "chroma": "green",
        "names": [
            "agriculture_t4", "agriculture_t3", "agriculture_t2", "agriculture_t1",
            "diplomacy_t4", "diplomacy_t3", "diplomacy_t2", "diplomacy_t1",
        ],
        "size": "160x160", "out": "pillars",
    },
    {
        "id": "L2_B14", "lane": "lane2", "kind": "sheet", "cols": 3, "rows": 3, "chroma": "green",
        "names": [
            "crucible_cold", "crucible_molten", "crucible_scrap",
            "bellows_idle", "bellows_stoking", "iron_tempered_blade",
            "ark_stage_1", "ark_stage_2", "ark_stage_3",
        ],
        "size": "256x256", "out": "pivots",
    },
    {
        "id": "L2_B15", "lane": "lane2", "kind": "sheet", "cols": 3, "rows": 3, "chroma": "black",
        "names": [
            "fx_crack_web", "fx_smoke_plume", "fx_ember_orb",
            "fx_ash_flakes", "fx_oil_flame", "fx_wax_ring",
            "fx_wave_caustics", "fx_chip_mask", "fx_forge_sparks",
        ],
        "size": "256x256", "out": "fx",
    },

    # ==================== LANE 3A: Map Cities & Units (9) ====================
    {
        "id": "L3A_B01", "lane": "lane3a", "kind": "sheet", "cols": 2, "rows": 2, "chroma": "green",
        "names": ["ugarit_thriving", "ugarit_strained", "ugarit_besieged", "ugarit_fallen"],
        "size": "220x220", "out": "cities",
    },
    {
        "id": "L3A_B02", "lane": "lane3a", "kind": "sheet", "cols": 2, "rows": 2, "chroma": "green",
        "names": ["hattusa_thriving", "hattusa_strained", "hattusa_besieged", "hattusa_fallen"],
        "size": "220x220", "out": "cities",
    },
    {
        "id": "L3A_B03", "lane": "lane3a", "kind": "sheet", "cols": 2, "rows": 2, "chroma": "green",
        "names": ["carchemish_thriving", "carchemish_strained", "carchemish_besieged", "carchemish_fallen"],
        "size": "220x220", "out": "cities",
    },
    {
        "id": "L3A_B04", "lane": "lane3a", "kind": "sheet", "cols": 2, "rows": 2, "chroma": "green",
        "names": ["alashiya_thriving", "alashiya_strained", "alashiya_besieged", "alashiya_fallen"],
        "size": "220x220", "out": "cities",
    },
    {
        "id": "L3A_B05", "lane": "lane3a", "kind": "sheet", "cols": 2, "rows": 2, "chroma": "green",
        "names": ["pi_ramesses_thriving", "pi_ramesses_strained", "pi_ramesses_besieged", "pi_ramesses_fallen"],
        "size": "220x220", "out": "cities",
    },
    {
        "id": "L3A_B06", "lane": "lane3a", "kind": "sheet", "cols": 2, "rows": 2, "chroma": "green",
        "names": ["mycenae_thriving", "mycenae_strained", "mycenae_besieged", "mycenae_fallen"],
        "size": "220x220", "out": "cities",
    },
    {
        "id": "L3A_B07", "lane": "lane3a", "kind": "sheet", "cols": 2, "rows": 2, "chroma": "green",
        "names": ["assyria_thriving", "assyria_strained", "assyria_besieged", "assyria_fallen"],
        "size": "220x220", "out": "cities",
    },
    {
        "id": "L3A_B08", "lane": "lane3a", "kind": "sheet", "cols": 3, "rows": 3, "chroma": "green",
        "names": [
            "galley_idle", "galley_escort", "galley_damaged",
            "chariot_idle", "chariot_escort", "chariot_iron",
            "merchant_barge", "tin_caravan", "exodus_ark",
        ],
        "size": "160x160", "out": "units",
    },
    {
        "id": "L3A_B09", "lane": "lane3a", "kind": "sheet", "cols": 3, "rows": 3, "chroma": "green",
        "names": [
            "raider_sherden", "raider_peleset", "raider_tjeker",
            "raider_lukka", "raider_denyen", "badge_warning",
            "badge_piracy", "badge_oath", "compass_rose",
        ],
        "size": "160x160", "out": "units",
    },

    # ==================== LANE 3B: Court, Districts & Seals (9) ====================
    {
        "id": "L3B_B01", "lane": "lane3b", "kind": "sheet", "cols": 3, "rows": 3, "chroma": "green",
        "names": [
            "archivist_loyal", "archivist_disgruntled", "archivist_plotting",
            "admiral_loyal", "admiral_disgruntled", "admiral_plotting",
            "foundryman_loyal", "foundryman_disgruntled", "foundryman_plotting",
        ],
        "size": "256x256", "out": "ministers",
    },
    {
        "id": "L3B_B02", "lane": "lane3b", "kind": "sheet", "cols": 3, "rows": 3, "chroma": "green",
        "names": [
            "steward_loyal", "steward_disgruntled", "steward_plotting",
            "marshal_loyal", "marshal_disgruntled", "marshal_plotting",
            "exiled_overlay", "medallion_frame_loyal", "medallion_frame_plotting",
        ],
        "size": "256x256", "out": "ministers",
    },
    {
        "id": "L3B_B03", "lane": "lane3b", "kind": "sheet", "cols": 3, "rows": 3, "chroma": "green",
        "names": [
            "foundry_quarter_intact", "foundry_quarter_fortified", "foundry_quarter_cannibalized",
            "house_of_tablets_intact", "house_of_tablets_fortified", "house_of_tablets_cannibalized",
            "harbor_quay_intact", "harbor_quay_fortified", "harbor_quay_cannibalized",
        ],
        "size": "280x220", "out": "districts",
    },
    {
        "id": "L3B_B04", "lane": "lane3b", "kind": "sheet", "cols": 3, "rows": 3, "chroma": "green",
        "names": [
            "royal_terraces_intact", "royal_terraces_fortified", "royal_terraces_cannibalized",
            "envoy_hall_intact", "envoy_hall_fortified", "envoy_hall_cannibalized",
            "rebirth_alphabet_revival", "rebirth_iron_trade_league", "rebirth_citadel_renaissance",
        ],
        "size": "280x220", "out": "districts",
    },
    {
        "id": "L3B_B05", "lane": "lane3b", "kind": "sheet", "cols": 2, "rows": 2, "chroma": "green",
        "names": ["plaque_ugarit", "plaque_hattusa", "plaque_egypt", "plaque_alashiya"],
        "size": "480x480", "out": "seals",
    },
    {
        "id": "L3B_B06", "lane": "lane3b", "kind": "sheet", "cols": 4, "rows": 2, "chroma": "green",
        "names": [
            "seal_ugarit", "seal_hattusa", "seal_egypt", "seal_alashiya",
            "seal_carchemish", "seal_sea_peoples", "seal_scribe", "seal_foundry",
        ],
        "size": "192x192", "out": "seals",
    },
    {
        "id": "L3B_B07", "lane": "lane3b", "kind": "sheet", "cols": 3, "rows": 2, "chroma": "green",
        "names": [
            "omen_scribe_plague", "omen_great_tremor", "omen_tin_embargo",
            "omen_historical_ugarit", "horizon_dial", "horizon_pointer",
        ],
        "size": "220x220", "out": "seals",
    },
    {
        "id": "L3B_B08", "lane": "lane3b", "kind": "sheet", "cols": 2, "rows": 2, "chroma": "green",
        "names": ["dlc_oars_of_the_sea", "dlc_ashes_of_the_aegean", "dlc_eastern_gate", "dlc_phoenician_dawn"],
        "size": "256x256", "out": "seals",
    },
    {
        "id": "L3B_B09", "lane": "lane3b", "kind": "sheet", "cols": 3, "rows": 2, "chroma": "green",
        "names": [
            "stance_sally_force", "stance_harbor_chains", "stance_settle_federates",
            "stance_bribe_divert", "stance_endure_assault", "stance_locked_socket",
        ],
        "size": "220x220", "out": "seals",
    },
]


def is_batch_ingested(spec: dict[str, Any]) -> bool:
    out_dir = ASSETS_ROOT / spec["out"]
    if spec["kind"] == "backdrop":
        return (out_dir / f"{spec['name']}_1440p.webp").exists()
    return all((out_dir / f"{n}.webp").exists() for n in spec["names"])


def find_input_file(inbox: Path, batch_id: str) -> Path | None:
    if not inbox.exists():
        return None
    exts = {".png", ".jpg", ".jpeg", ".webp"}
    prefix = batch_id.lower()
    for p in sorted(inbox.rglob("*")):
        if p.is_file() and p.suffix.lower() in exts and p.stem.lower().startswith(prefix):
            return p
    return None


def pull_from_drive(folder_id: str, inbox: Path) -> None:
    inbox.mkdir(parents=True, exist_ok=True)
    res = subprocess.run(
        ["gdrive", "readonly", "ls", folder_id, "--json"],
        check=True,
        capture_output=True,
        text=True,
    )
    items = json.loads(res.stdout)
    files = items if isinstance(items, list) else items.get("files", [])
    for item in files:
        name = item.get("name", "")
        fid = item.get("id", "")
        mime = item.get("mimeType", "")
        if not fid or mime == "application/vnd.google-apps.folder":
            continue
        dest = inbox / name
        print(f"Downloading {name} from Drive...")
        subprocess.run(["gdrive", "readonly", "download", fid, "--out", str(dest)], check=True)


def run_batch(spec: dict[str, Any], src: Path) -> None:
    out_dir = ASSETS_ROOT / spec["out"]
    if spec["kind"] == "backdrop":
        cmd = [
            sys.executable, str(PROCESSOR), "backdrop", str(src),
            "--name", spec["name"], "--out", str(out_dir),
        ]
    else:
        cmd = [
            sys.executable, str(PROCESSOR), "sheet", str(src),
            "--cols", str(spec["cols"]), "--rows", str(spec["rows"]),
            "--chroma", spec["chroma"],
            "--names", ",".join(spec["names"]),
            "--size", spec["size"],
            "--out", str(out_dir),
        ]
    subprocess.run(cmd, check=True)


def main() -> None:
    parser = argparse.ArgumentParser(description="Ingest Gemini Web art batches into The Last Kiln")
    parser.add_argument("--list", action="store_true", help="List all 47 batch specs and current readiness")
    parser.add_argument("--inbox", default="art-inbox", help="Inbox directory containing raw downloads")
    parser.add_argument("--from-drive", help="Optional Google Drive folder ID to download before ingesting")
    args = parser.parse_args()

    inbox = ROOT / args.inbox
    if args.from_drive:
        pull_from_drive(args.from_drive, inbox)

    if args.list:
        pre_done = sorted(p.name for p in (ASSETS_ROOT / "backdrops").glob("*_1440p.webp")) if (ASSETS_ROOT / "backdrops").exists() else []
        print(f"\nTHE LAST KILN — Art Auto-Ingestion Manifest ({len(BATCH_SPECS)} batches)")
        print(f"Pre-baked 1440p Backdrops present ({len(pre_done)}): {', '.join(pre_done) or 'none'}")
        print("-" * 92)
        ingested = 0
        for s in BATCH_SPECS:
            done = is_batch_ingested(s)
            if done:
                ingested += 1
            count = 1 if s["kind"] == "backdrop" else len(s["names"])
            status = "READY" if done else "PENDING"
            print(f"{s['id']:<8} | {s['lane']:<6} | {s['kind']:<8} | {count:>2} files | {s['out']:<10} | {status}")
        print("-" * 92)
        print(f"Batches ingested: {ingested}/{len(BATCH_SPECS)} (plus {len(pre_done)} pre-baked backdrops)\n")
        return

    from concurrent.futures import ThreadPoolExecutor, as_completed

    jobs = []
    for spec in BATCH_SPECS:
        src = find_input_file(inbox, spec["id"])
        if src:
            jobs.append((spec, src))

    processed = 0
    with ThreadPoolExecutor(max_workers=4) as pool:
        future_map = {pool.submit(run_batch, spec, src): (spec, src) for spec, src in jobs}
        for fut in as_completed(future_map):
            spec, src = future_map[fut]
            fut.result()
            processed += 1
            print(f"[{processed}/{len(jobs)}] [{spec['id']}] Ingested {src.name} -> assets/{spec['out']}/")

    print(f"Ingestion complete: {processed} batch(es) processed from {inbox}.")


if __name__ == "__main__":
    main()
