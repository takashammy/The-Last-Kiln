# The Last Kiln — Art Production Pipeline (4 Gemini Web Lanes)

This directory contains everything needed to produce the **100% asset-driven 2.5D museum-tabletop art overhaul** across 4 parallel Gemini Web lanes while keeping **zero drift** in camera angle, lighting, or material palette.

## Target Resolutions
- **Primary Standard:** `16:9` 1440p (**`2560 × 1440`** WebP runtime, PNG master) — matches Gemini Web's native `16:9` aspect ratio 1:1 with zero cropping.
- **Ultrawide Bonus Setting:** `21:9` (**`3440 × 1440`**) supported cleanly via optional wing-extended backdrop variants (`L1_UW01`).

## How Gemini Web & AGY Split the Work
- **Gemini Web (Your 4 Lanes):** Outputs ordinary static 2D images (clean opaque `16:9` scenes and flat `#00FF00` or `#000000` contact sheets). No transparency, coding, or normal maps needed!
- **AGY (`scripts/process-assets.py` + 2.5D Engine):** Automatically slices contact sheets, strips chroma-green/black with spill suppression, generates **2.5D tangent-space normal maps** (`*_normal.webp`) for real-time kiln firelight shaders, converts everything to lean WebP, and wires sprites into the live 2.5D engine.

## Playbooks
| Playbook | Account | Scope | Output Drop Folder |
| :--- | :--- | :--- | :--- |
| `Lane1_ProA_Backdrops_And_Events.docx` | Gemini Pro #1 | Clean 1440p plates, 5 desk variants, 3 crises, dispatch headers | `art-inbox/lane1/` |
| `Lane2_ProB_UI_Chrome_Buttons_Resources.docx` | Gemini Pro #2 | 9-slice frames, buttons, levers, resources, pillars, pivots, FX | `art-inbox/lane2/` |
| `Lane3A_Ultra_Map_Cities_And_Units.docx` | Gemini Ultra (Tab A) | 7 cities × 4 states (`12°–15°` tilt), fleets, raiders, compass | `art-inbox/lane3a/` |
| `Lane3B_Ultra_Court_Districts_And_Seals.docx` | Gemini Ultra (Tab B) | 5 ministers × 3 moods, 5 districts × 3 states, seals, shields | `art-inbox/lane3b/` |

## Running the 2.5D Asset Processor
```bash
# Process a 16:9 clean plate into 2560x1440 WebP + 2.5D tangent-space normal map
python3 scripts/process-assets.py backdrop \
  docs/art-production/anchors/clean_01_title_bg.jpg \
  --name bg_01_title \
  --out packages/client/src/assets/backdrops

# Slice a chroma-green contact sheet into transparent WebP sprites
python3 scripts/process-assets.py sheet \
  art-inbox/lane3a/L3A_B01_city_ugarit_2x2.png \
  --cols 2 --rows 2 --chroma green \
  --names ugarit_thriving,ugarit_strained,ugarit_besieged,ugarit_ruins \
  --size 220x220 \
  --out packages/client/src/assets/cities
```
