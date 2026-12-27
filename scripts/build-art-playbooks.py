#!/usr/bin/env python3
"""Generate 4 richly formatted .docx art-production playbooks for The Last Kiln.

Each playbook targets one Gemini Web production lane (Pro #1, Pro #2, Ultra Tab A,
Ultra Tab B) with embedded visual anchor images, anti-drift style locks, tracking
tables, and copy-pasteable batch prompts.
"""

from __future__ import annotations

import os
from pathlib import Path
from typing import Sequence

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn
from docx.shared import Inches, Pt, RGBColor

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "docs" / "art-production"
ANCHORS_DIR = OUT_DIR / "anchors"

# Museum Bronze Age palette
HEX_INK = "1D1A17"
HEX_MUTED = "5C5145"
HEX_LIMESTONE = "EFE8DA"
HEX_LIMESTONE_ALT = "E3D8C3"
HEX_BRONZE = "B8863B"
HEX_BRONZE_DARK = "7D571D"
HEX_TERRACOTTA = "A64424"
HEX_LAPIS = "28466E"
HEX_VERDIGRIS = "2E6359"
HEX_CRIMSON = "8E2420"
HEX_PROMPT_BG = "F5EFE4"
HEX_HEADER_BG = "231D18"


def set_cell_shading(cell, fill_hex: str) -> None:
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>')
    tc_pr.append(shd)


def set_cell_margins(cell, top=80, bottom=80, left=120, right=120) -> None:
    tc_pr = cell._tc.get_or_add_tcPr()
    tc_mar = OxmlElement("w:tcMar")
    for side, val in (("top", top), ("bottom", bottom), ("left", left), ("right", right)):
        node = OxmlElement(f"w:{side}")
        node.set(qn("w:w"), str(val))
        node.set(qn("w:type"), "dxa")
        tc_mar.append(node)
    tc_pr.append(tc_mar)


def set_table_borders(table, color=HEX_BRONZE, sz="6", val="single") -> None:
    tbl_pr = table._tbl.tblPr
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:left w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:right w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideH w:val="{val}" w:sz="4" w:space="0" w:color="C8B89A"/>'
        f'<w:insideV w:val="{val}" w:sz="4" w:space="0" w:color="C8B89A"/>'
        f"</w:tblBorders>"
    )
    tbl_pr.append(borders)


def set_box_borders(cell, left_color=HEX_TERRACOTTA, left_sz="24", other_color="C8B89A") -> None:
    tc_pr = cell._tc.get_or_add_tcPr()
    borders = parse_xml(
        f'<w:tcBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="6" w:space="0" w:color="{other_color}"/>'
        f'<w:left w:val="single" w:sz="{left_sz}" w:space="0" w:color="{left_color}"/>'
        f'<w:bottom w:val="single" w:sz="6" w:space="0" w:color="{other_color}"/>'
        f'<w:right w:val="single" w:sz="6" w:space="0" w:color="{other_color}"/>'
        f"</w:tcBorders>"
    )
    tc_pr.append(borders)


def rgb(hex_code: str) -> RGBColor:
    return RGBColor.from_string(hex_code)


def setup_document(title: str) -> Document:
    doc = Document()
    section = doc.sections[0]
    section.page_width = Inches(8.5)
    section.page_height = Inches(11.0)
    section.top_margin = Inches(0.55)
    section.bottom_margin = Inches(0.55)
    section.left_margin = Inches(0.6)
    section.right_margin = Inches(0.6)

    normal = doc.styles["Normal"]
    normal.font.name = "Calibri"
    normal.font.size = Pt(10)
    normal.font.color.rgb = rgb(HEX_INK)

    # Running footer
    footer = section.footer
    fp = footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    fr = fp.add_run(f"THE LAST KILN  •  {title}  •  16:9 1440p (2560×1440) Primary  |  21:9 (3440×1440) Bonus")
    fr.font.size = Pt(8)
    fr.font.color.rgb = rgb(HEX_MUTED)
    return doc


def add_cover_banner(
    doc: Document,
    lane_code: str,
    title: str,
    account: str,
    total_prompts: str,
    est_time: str,
    inbox_folder: str,
    scope_summary: str,
) -> None:
    tbl = doc.add_table(rows=1, cols=1)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    cell = tbl.cell(0, 0)
    set_cell_shading(cell, HEX_HEADER_BG)
    set_cell_margins(cell, top=220, bottom=220, left=240, right=240)
    set_box_borders(cell, left_color=HEX_BRONZE, left_sz="36", other_color=HEX_HEADER_BG)

    p = cell.paragraphs[0]
    p.paragraph_format.space_after = Pt(4)
    k = p.add_run(f"THE LAST KILN  •  ART PRODUCTION PLAYBOOK  •  {lane_code}")
    k.font.size = Pt(9.5)
    k.font.bold = True
    k.font.color.rgb = rgb("E0B96B")

    p2 = cell.add_paragraph()
    p2.paragraph_format.space_after = Pt(6)
    t = p2.add_run(title)
    t.font.name = "Georgia"
    t.font.size = Pt(22)
    t.font.bold = True
    t.font.color.rgb = rgb("F5EFE4")

    p3 = cell.add_paragraph()
    p3.paragraph_format.space_after = Pt(0)
    s = p3.add_run(scope_summary)
    s.font.size = Pt(10)
    s.font.color.rgb = rgb("DDD2BC")

    sp = doc.add_paragraph()
    sp.paragraph_format.space_after = Pt(4)

    meta = doc.add_table(rows=2, cols=4)
    meta.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(meta, color=HEX_BRONZE, sz="6")
    headers = ["Account / Lane", "Total Prompts", "Est. Time", "Drop Output Into"]
    values = [account, total_prompts, est_time, inbox_folder]
    for i, (h, v) in enumerate(zip(headers, values)):
        hc = meta.cell(0, i)
        vc = meta.cell(1, i)
        set_cell_shading(hc, HEX_LIMESTONE_ALT)
        set_cell_shading(vc, HEX_PROMPT_BG)
        set_cell_margins(hc, top=60, bottom=60, left=100, right=100)
        set_cell_margins(vc, top=70, bottom=70, left=100, right=100)
        hp = hc.paragraphs[0]
        hp.paragraph_format.space_after = Pt(0)
        hr = hp.add_run(h)
        hr.font.size = Pt(8.5)
        hr.font.bold = True
        hr.font.color.rgb = rgb(HEX_BRONZE_DARK)
        vp = vc.paragraphs[0]
        vp.paragraph_format.space_after = Pt(0)
        vr = vp.add_run(v)
        vr.font.size = Pt(9.5)
        vr.font.bold = True
        vr.font.color.rgb = rgb(HEX_INK)


def add_section_heading(doc: Document, num: str, text: str, color=HEX_TERRACOTTA) -> None:
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(14)
    p.paragraph_format.space_after = Pt(4)
    pPr = p._p.get_or_add_pPr()
    pBdr = parse_xml(
        f'<w:pBdr {nsdecls("w")}><w:bottom w:val="single" w:sz="8" w:space="3" w:color="{HEX_BRONZE}"/></w:pBdr>'
    )
    pPr.append(pBdr)
    r1 = p.add_run(f"{num}  ")
    r1.font.size = Pt(11)
    r1.font.bold = True
    r1.font.color.rgb = rgb(color)
    r2 = p.add_run(text)
    r2.font.name = "Georgia"
    r2.font.size = Pt(14)
    r2.font.bold = True
    r2.font.color.rgb = rgb(HEX_INK)


def add_body_p(doc: Document, text: str, bold_prefix: str | None = None, space_after=5) -> None:
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(space_after)
    if bold_prefix:
        rb = p.add_run(bold_prefix)
        rb.bold = True
        rb.font.color.rgb = rgb(HEX_INK)
    r = p.add_run(text)
    r.font.size = Pt(9.5)
    r.font.color.rgb = rgb(HEX_INK)


def add_style_lock_section(doc: Document, anchor_specs: Sequence[tuple[str, str]]) -> None:
    add_section_heading(doc, "SECTION 1", "Anti-Drift Style-Lock & Visual Anchor Gallery")
    add_body_p(
        doc,
        "Open ONE fresh Gemini Web chat dedicated strictly to this lane. Before generating Batch 1, "
        "upload ALL anchor images listed below in your very first message, then paste the Style-Lock "
        "Primer below. This locks camera tilt, 45° top-left museum sunlight, carved limestone grain, "
        "and material colors across every batch so sprites never drift between passes.",
        bold_prefix="Startup Ritual (Do Once Per Chat): ",
    )

    primer_tbl = doc.add_table(rows=1, cols=1)
    primer_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    pc = primer_tbl.cell(0, 0)
    set_cell_shading(pc, HEX_LIMESTONE)
    set_cell_margins(pc, top=100, bottom=100, left=140, right=140)
    set_box_borders(pc, left_color=HEX_LAPIS, left_sz="24")
    pp = pc.paragraphs[0]
    pp.paragraph_format.space_after = Pt(2)
    pr_head = pp.add_run("COPY-PASTE MESSAGE #1 — STYLE-LOCK PRIMER (WITH ANCHORS ATTACHED):")
    pr_head.font.size = Pt(8.5)
    pr_head.font.bold = True
    pr_head.font.color.rgb = rgb(HEX_LAPIS)
    pp2 = pc.add_paragraph()
    pp2.paragraph_format.space_after = Pt(0)
    pr_body = pp2.add_run(
        "These reference images define the exact locked visual style for my prestige indie strategy game "
        "\"The Last Kiln\" (Late Bronze Age Collapse, c. 1192–1168 BCE). Study their exact rendering style: "
        "tactile British-Museum-grade carved limestone, wet and kiln-fired terracotta clay, burnished 90/10 "
        "bronze, oxidized verdigris patina, Afghan lapis, crimson sealing wax, and obsidian ink shading. "
        "Primary lighting is ALWAYS warm 45° top-left clerestory sunlight with subtle warm kiln bounce light "
        "from the right. Do NOT use flat digital vector art, neon sci-fi colors, glossy plastic, cartoon "
        "outlines, or embedded watermarks. Confirm you have locked this style before I send Batch 1."
    )
    pr_body.font.name = "Consolas"
    pr_body.font.size = Pt(8.6)
    pr_body.font.color.rgb = rgb(HEX_INK)

    # Embedded anchor gallery (2-column grid for clean readability)
    sp = doc.add_paragraph()
    sp.paragraph_format.space_after = Pt(4)

    rows_needed = (len(anchor_specs) + 1) // 2
    gal = doc.add_table(rows=rows_needed, cols=2)
    gal.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(gal, color="C8B89A", sz="4")
    for idx, (fname, caption) in enumerate(anchor_specs):
        r = idx // 2
        c = idx % 2
        cell = gal.cell(r, c)
        set_cell_shading(cell, HEX_PROMPT_BG)
        set_cell_margins(cell, top=70, bottom=70, left=80, right=80)
        cell.vertical_alignment = WD_ALIGN_VERTICAL.TOP
        img_path = ANCHORS_DIR / fname
        p_img = cell.paragraphs[0]
        p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_img.paragraph_format.space_after = Pt(3)
        p_img.add_run().add_picture(str(img_path), width=Inches(3.3))
        p_cap = cell.add_paragraph()
        p_cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_cap.paragraph_format.space_after = Pt(0)
        rf = p_cap.add_run(f"{fname}\n")
        rf.font.size = Pt(8)
        rf.font.bold = True
        rf.font.color.rgb = rgb(HEX_LAPIS)
        rc = p_cap.add_run(caption)
        rc.font.size = Pt(8)
        rc.font.color.rgb = rgb(HEX_MUTED)

    if len(anchor_specs) % 2 == 1:
        empty = gal.cell(rows_needed - 1, 1)
        set_cell_shading(empty, HEX_LIMESTONE)
        empty.paragraphs[0].add_run("")

    # Compact palette + do/don't strip
    sp2 = doc.add_paragraph()
    sp2.paragraph_format.space_after = Pt(4)
    pal = doc.add_table(rows=2, cols=7)
    pal.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(pal, color="C8B89A", sz="4")
    swatches = [
        ("Limestone", "EAE2D1", HEX_INK),
        ("Terracotta", "B94E2C", "FFFFFF"),
        ("Bronze", "B8863B", "FFFFFF"),
        ("Verdigris", "3D7A6E", "FFFFFF"),
        ("Lapis", "28466E", "FFFFFF"),
        ("Wax", "8E2420", "FFFFFF"),
        ("Obsidian", "1D1A17", "FFFFFF"),
    ]
    for i, (label, hx, fg) in enumerate(swatches):
        hc = pal.cell(0, i)
        vc = pal.cell(1, i)
        set_cell_shading(hc, hx)
        set_cell_shading(vc, HEX_PROMPT_BG)
        set_cell_margins(hc, top=60, bottom=60, left=40, right=40)
        set_cell_margins(vc, top=40, bottom=40, left=40, right=40)
        p0 = hc.paragraphs[0]
        p0.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p0.paragraph_format.space_after = Pt(0)
        r0 = p0.add_run(f"#{hx}")
        r0.font.size = Pt(7.5)
        r0.font.bold = True
        r0.font.color.rgb = rgb(fg)
        p1 = vc.paragraphs[0]
        p1.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p1.paragraph_format.space_after = Pt(0)
        r1 = p1.add_run(label)
        r1.font.size = Pt(7.5)
        r1.font.color.rgb = rgb(HEX_INK)

    sp3 = doc.add_paragraph()
    sp3.paragraph_format.space_after = Pt(2)
    rules = doc.add_table(rows=1, cols=2)
    rules.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(rules, color="C8B89A", sz="4")
    do_c, dont_c = rules.cell(0, 0), rules.cell(0, 1)
    set_cell_shading(do_c, "EDF4EE")
    set_cell_shading(dont_c, "F8ECEA")
    set_cell_margins(do_c, top=70, bottom=70, left=110, right=110)
    set_cell_margins(dont_c, top=70, bottom=70, left=110, right=110)
    dp = do_c.paragraphs[0]
    dp.paragraph_format.space_after = Pt(0)
    dh = dp.add_run("DO (REQUIRED):\n")
    dh.font.bold = True
    dh.font.size = Pt(8.5)
    dh.font.color.rgb = rgb(HEX_VERDIGRIS)
    db = dp.add_run(
        "• Keep generous empty margins between contact-sheet sprites so auto-slicing never clips shadows.\n"
        "• Save originals as PNG or max-quality JPG using the EXACT filename listed on each card.\n"
        "• Re-attach the named anchor image whenever Gemini drifts on angle or lighting."
    )
    db.font.size = Pt(8.2)
    np = dont_c.paragraphs[0]
    np.paragraph_format.space_after = Pt(0)
    nh = np.add_run("DO NOT (REJECT & RE-ROLL):\n")
    nh.font.bold = True
    nh.font.size = Pt(8.5)
    nh.font.color.rgb = rgb(HEX_CRIMSON)
    nb = np.add_run(
        "• NO baked text labels, captions, grid lines, or numbers inside sprite sheets.\n"
        "• NO green drop-shadows or green reflections bleeding onto metal/stone objects.\n"
        "• NO glossy 3D plastic render look, modern flat UI boxes, or overlapping items."
    )
    nb.font.size = Pt(8.2)


def add_tracking_table(doc: Document, batches: Sequence[dict]) -> None:
    add_section_heading(doc, "SECTION 2", "Quick Batch Tracking Sheet")
    tbl = doc.add_table(rows=len(batches) + 1, cols=5)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(tbl, color=HEX_BRONZE, sz="6")
    headers = ["Done", "Batch ID", "Output Filename", "Aspect / Grid", "Assets Produced"]
    widths = [Inches(0.45), Inches(0.85), Inches(2.5), Inches(1.2), Inches(2.3)]
    for i, (h, w) in enumerate(zip(headers, widths)):
        c = tbl.cell(0, i)
        c.width = w
        set_cell_shading(c, HEX_HEADER_BG)
        set_cell_margins(c, top=60, bottom=60, left=70, right=70)
        p = c.paragraphs[0]
        p.paragraph_format.space_after = Pt(0)
        r = p.add_run(h)
        r.font.size = Pt(8.5)
        r.font.bold = True
        r.font.color.rgb = rgb("F5EFE4")

    for row_idx, b in enumerate(batches, start=1):
        bg = HEX_PROMPT_BG if row_idx % 2 == 1 else HEX_LIMESTONE
        vals = ["☐", b["id"], b["filename"], f'{b["aspect"]}  •  {b["grid"]}', b["assets"]]
        for i, (val, w) in enumerate(zip(vals, widths)):
            c = tbl.cell(row_idx, i)
            c.width = w
            set_cell_shading(c, bg)
            set_cell_margins(c, top=50, bottom=50, left=70, right=70)
            p = c.paragraphs[0]
            p.paragraph_format.space_after = Pt(0)
            if i == 0:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            r = p.add_run(val)
            r.font.size = Pt(8.2)
            if i == 1:
                r.font.bold = True
                r.font.color.rgb = rgb(HEX_TERRACOTTA)
            elif i == 2:
                r.font.name = "Consolas"
                r.font.size = Pt(7.6)


def add_prompt_cards(doc: Document, batches: Sequence[dict], heading="Copy-Paste Batch Prompt Cards") -> None:
    doc.add_page_break()
    add_section_heading(doc, "SECTION 3", heading)
    add_body_p(
        doc,
        "Remember: Gemini Web outputs ordinary static 2D images. Do NOT ask for transparency or normal maps—"
        "our Python processor (scripts/process-assets.py) automatically slices grids, removes chroma green/black, "
        "generates 2.5D normal maps, and exports WebP assets for the engine.",
        bold_prefix="Workflow Note: ",
    )

    for b in batches:
        tbl = doc.add_table(rows=3, cols=1)
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        set_table_borders(tbl, color=HEX_BRONZE, sz="6")

        # Keep card together across page breaks
        for row in tbl.rows:
            tr_pr = row._tr.get_or_add_trPr()
            tr_pr.append(OxmlElement("w:cantSplit"))

        # Header row
        hc = tbl.cell(0, 0)
        set_cell_shading(hc, HEX_LAPIS if not b.get("bonus") else HEX_VERDIGRIS)
        set_cell_margins(hc, top=65, bottom=65, left=130, right=130)
        hp = hc.paragraphs[0]
        hp.paragraph_format.space_after = Pt(0)
        hr1 = hp.add_run(f"{b['id']}  —  {b['title']}   ")
        hr1.font.size = Pt(10)
        hr1.font.bold = True
        hr1.font.color.rgb = rgb("FFFFFF")
        hr2 = hp.add_run(f"[{b['aspect']}  |  {b['grid']}]")
        hr2.font.size = Pt(8.5)
        hr2.font.color.rgb = rgb("E0D5BE")

        # Meta row
        mc = tbl.cell(1, 0)
        set_cell_shading(mc, HEX_LIMESTONE_ALT)
        set_cell_margins(mc, top=55, bottom=55, left=130, right=130)
        mp = mc.paragraphs[0]
        mp.paragraph_format.space_after = Pt(0)
        mr1 = mp.add_run("Save as: ")
        mr1.font.size = Pt(8.5)
        mr1.font.bold = True
        mr2 = mp.add_run(b["filename"])
        mr2.font.name = "Consolas"
        mr2.font.size = Pt(8.2)
        mr2.font.bold = True
        mr2.font.color.rgb = rgb(HEX_TERRACOTTA)
        mr3 = mp.add_run(f"   •   Attach Anchor: ")
        mr3.font.size = Pt(8.5)
        mr3.font.bold = True
        mr4 = mp.add_run(b["attach"])
        mr4.font.name = "Consolas"
        mr4.font.size = Pt(8)
        mr4.font.color.rgb = rgb(HEX_LAPIS)
        mr5 = mp.add_run(f"\nSlices / IDs: {b['assets']}")
        mr5.font.size = Pt(8.1)
        mr5.font.color.rgb = rgb(HEX_MUTED)

        # Prompt + QA row
        bc = tbl.cell(2, 0)
        set_cell_shading(bc, HEX_PROMPT_BG)
        set_cell_margins(bc, top=90, bottom=80, left=130, right=130)
        bp = bc.paragraphs[0]
        bp.paragraph_format.space_after = Pt(6)
        pr_lbl = bp.add_run("PROMPT (COPY ALL):\n")
        pr_lbl.font.size = Pt(7.8)
        pr_lbl.font.bold = True
        pr_lbl.font.color.rgb = rgb(HEX_BRONZE_DARK)
        pr_txt = bp.add_run(b["prompt"])
        pr_txt.font.name = "Consolas"
        pr_txt.font.size = Pt(8.4)
        pr_txt.font.color.rgb = rgb(HEX_INK)

        qp = bc.add_paragraph()
        qp.paragraph_format.space_after = Pt(0)
        ql = qp.add_run("QA CHECK: ")
        ql.font.size = Pt(7.9)
        ql.font.bold = True
        ql.font.color.rgb = rgb(HEX_VERDIGRIS)
        qt = qp.add_run(b["qa"])
        qt.font.size = Pt(8)
        qt.font.color.rgb = rgb(HEX_MUTED)

        sp = doc.add_paragraph()
        sp.paragraph_format.space_after = Pt(6)


# ==============================================================================
# LANE DEFINITIONS
# ==============================================================================

LANE1_ANCHORS = [
    ("anchor_01_title_chamber.jpg", "Title Chamber — warm sunlit colonnade & glowing kiln wing"),
    ("anchor_03_relief_map_15deg.jpg", "Relief Map — exact 12°–15° diorama tilt & bare sandstone lighting"),
    ("anchor_05_reckoning_kiln.jpg", "War Chamber — dramatic ember light & massive terracotta kiln"),
    ("anchor_06_literacy_decay_t1.jpg", "Decay T1 — cracked stone, soot, charcoal & flickering hearth"),
    ("anchor_07_epilogue_excavation.jpg", "1929 Excavation — sunlit linen cloth, brass tools & felt"),
    ("clean_02_kiln_desk_bg.jpg", "EXEMPLAR CLEAN EXTRACTION — notice ZERO UI, pure sunlit desk"),
]

LANE1_BATCHES = [
    {
        "id": "L1_B01",
        "title": "Clean Bare Sandstone Mediterranean Relief Map",
        "filename": "L1_B01_bg_03_relief_map_clean.png",
        "aspect": "16:9 (→ 2560×1440)",
        "grid": "Single Plate",
        "attach": "anchor_03_relief_map_15deg.jpg",
        "assets": "BG-03 (Primary Phase 2 Map Backdrop)",
        "prompt": (
            "Create the clean, completely UI-free background plate from the attached game screen at full 16:9 resolution. "
            "Remove ALL UI overlays and interactive tokens: the top resource stone beam, bowls, and text banner, the left "
            "5-column Pillar monolith rail, the bottom Alloy Crucible dial, bellows, and wooden sliders, AND remove all "
            "miniature ship tokens, ox-carts, city fort miniatures, and inlaid metal wire lines. Keep the grand, pure, empty "
            "carved sandstone topographic relief map of the Eastern Mediterranean (bare sculpted mountains, Greece, Anatolia, "
            "Levant coast, Cyprus, Nile Delta channels, dark verdigris sea basin) seated cleanly in the sunlit wood-framed "
            "museum stone chamber with brass calipers, chisels, and copper ingots resting on the left and right table wings. "
            "Exact same 12–15 degree tilt, 45-degree top-left sunlight, and palette. ZERO text, ZERO UI, ZERO ships, ZERO watermarks."
        ),
        "qa": "No boats/forts/wires left on map • Top/left/bottom UI completely gone • Coastlines accurate (Crete, Cyprus, Nile Delta).",
    },
    {
        "id": "L1_B02",
        "title": "Clean War Chamber & Glowing Royal Kiln",
        "filename": "L1_B02_bg_05_reckoning_kiln_clean.png",
        "aspect": "16:9 (→ 2560×1440)",
        "grid": "Single Plate",
        "attach": "anchor_05_reckoning_kiln.jpg",
        "assets": "BG-05 (Primary Phase 4 Reckoning Backdrop)",
        "prompt": (
            "Create the clean, completely UI-free background plate from the attached game screen at full 16:9 resolution. "
            "Remove the top phase text banner, the top resource stone beam & bowls, the left 5-column stone Pillar rail, "
            "the central bronze-framed battle relief diorama, all four circular tactical stance shields with wax seals, and "
            "the 'FIRE KILN' lever stone block. Leave ONLY the warm sunlit carved limestone chamber tabletop, open colonnade "
            "on the far left edge, massive glowing terracotta Royal Baking Kiln oven with roaring embers on the right wing, "
            "scattered unbaked clay tablets, and iron tongs. Exact same camera angle, lighting, and palette. ZERO text, ZERO UI, ZERO watermarks."
        ),
        "qa": "Broad clean limestone center • Glowing kiln mouth intact on right • Zero leftover lever text or shields.",
    },
    {
        "id": "L1_B03",
        "title": "Clean Scorched Ash Desk (Literacy Tier 1 Decay)",
        "filename": "L1_B03_bg_06_literacy_decay_t1_clean.png",
        "aspect": "16:9 (→ 2560×1440)",
        "grid": "Single Plate",
        "attach": "anchor_06_literacy_decay_t1.jpg",
        "assets": "BG-06 (Severe Decay Phase 1–3 Backdrop)",
        "prompt": (
            "Create the clean, completely UI-free background plate from the attached game screen at full 16:9 resolution. "
            "Remove the top text label, the fractured limestone resource beam & bowls, the shattered left stone Pillar monolith, "
            "the broken central clay tablet with rope & wax seals, and the right shard basket. Leave ONLY the cracked, soot-stained, "
            "ash-dusted carved stone desk surface bathed in low flickering orange firelight from the far left embers and the dim "
            "smoking terracotta kiln mouth on the far right, with dark stone archive walls behind. Exact same angle and dramatic "
            "chiaroscuro mood. ZERO text, ZERO UI, ZERO tablets, ZERO watermarks."
        ),
        "qa": "No floating text • Deep ash & crack detail in center • Warm ember firelight only on outer wings.",
    },
    {
        "id": "L1_B04",
        "title": "Clean 1929 Archaeological Excavation Table",
        "filename": "L1_B04_bg_07_epilogue_excavation_clean.png",
        "aspect": "16:9 (→ 2560×1440)",
        "grid": "Single Plate",
        "attach": "anchor_07_epilogue_excavation.jpg",
        "assets": "BG-07 (Epilogue Excavation Dossier Backdrop)",
        "prompt": (
            "Create the clean, completely UI-free background plate from the attached game screen at full 16:9 resolution. "
            "Remove the top brass title plaque, the central carved limestone relief plate on wooden stand, the brass-bound "
            "curator ledger card, the dark green felt box with clay tablets, and the two bottom stamp buttons. Leave ONLY "
            "the sunlit 1929 excavation field table draped in unbleached wrinkled linen cloth, with antique brass calipers, "
            "bristle archaeology brush, compass, blank wooden tags, and folded blank topo map on the left wing, plus magnifying "
            "glass, blank leather journal, inkwell, pen, and iron nails on the right wing. ZERO text, ZERO UI, ZERO watermarks."
        ),
        "qa": "Clear open linen cloth across middle 70% • Vintage brass tools crisp on outer edges • Zero readable labels/UI.",
    },
    {
        "id": "L1_B05",
        "title": "Hattusa Desk Variant — Anatolian Basalt & Mountain Sun",
        "filename": "L1_B05_bg_08_desk_hattusa.png",
        "aspect": "16:9 (→ 2560×1440)",
        "grid": "Single Plate",
        "attach": "clean_02_kiln_desk_bg.jpg",
        "assets": "BG-08 (Hattusa Campaign Desk Backdrop)",
        "prompt": (
            "Using the exact same camera angle, layout, lighting, and open center workspace as the attached clean desk plate, "
            "create a Late Bronze Age Hittite (Hattusa) royal archive desk variant. Carved pale grey Anatolian limestone "
            "tabletop framed by dark basalt window masonry, mountain wind dust in cool-warm high-altitude sunlight from top-left, "
            "pine wood styluses & woven wool cloth on the far left edge, iron slag pebbles & smoking stone brazier on the far "
            "right edge. Broad unobstructed clean center desk surface ready for UI. ZERO text, ZERO UI, ZERO tablets, ZERO watermarks."
        ),
        "qa": "Matches clean_02 angle 1:1 • Distinct cool-highland Anatolian stone feel • Empty center workspace.",
    },
    {
        "id": "L1_B06",
        "title": "Egypt Desk Variant — Nubian Sandstone & Nile Lapis",
        "filename": "L1_B06_bg_09_desk_egypt.png",
        "aspect": "16:9 (→ 2560×1440)",
        "grid": "Single Plate",
        "attach": "clean_02_kiln_desk_bg.jpg",
        "assets": "BG-09 (New Kingdom Egypt Campaign Desk Backdrop)",
        "prompt": (
            "Using the exact same camera angle, layout, lighting, and open center workspace as the attached clean desk plate, "
            "create a New Kingdom Egypt (Pi-Ramesses) royal archive desk variant. Warm golden sandstone desk slab with subtle "
            "lapis-blue and gold lotus-band border along the far rear ledge, sunlit Egyptian clerestory window rays, blank rolled "
            "papyrus reeds & brass reed-pen case on the far left edge, golden oil lamp & alabaster jars on the far right edge. "
            "Broad unobstructed clean center desk surface. ZERO text, ZERO hieroglyphs forming words, ZERO UI, ZERO watermarks."
        ),
        "qa": "Matches clean_02 angle 1:1 • Rich golden sandstone + subtle lapis accent • Empty center.",
    },
    {
        "id": "L1_B07",
        "title": "Alashiya Desk Variant — Red Copper Terrace & Sea Light",
        "filename": "L1_B07_bg_10_desk_alashiya.png",
        "aspect": "16:9 (→ 2560×1440)",
        "grid": "Single Plate",
        "attach": "clean_02_kiln_desk_bg.jpg",
        "assets": "BG-10 (Alashiya / Cyprus Campaign Desk Backdrop)",
        "prompt": (
            "Using the exact same camera angle, layout, lighting, and open center workspace as the attached clean desk plate, "
            "create a Cypriot Alashiya (Enkomi) coastal archive desk variant. Pale sun-bleached limestone slab with warm reddish "
            "copper mineral veins, oxidized verdigris sea-breeze light reflected from a coastal archway above, raw green malachite "
            "ore & coils of copper wire on the far left edge, terracotta crucible & glowing smelting hearth corner on the far right. "
            "Broad unobstructed clean center desk surface. ZERO text, ZERO UI, ZERO watermarks."
        ),
        "qa": "Matches clean_02 angle 1:1 • Distinct coastal Cyprus copper-and-sea feel • Empty center.",
    },
    {
        "id": "L1_B08",
        "title": "Act IV Iron Rebirth Dawn Desk (24-Year Grand Mode)",
        "filename": "L1_B08_bg_11_desk_iron_rebirth.png",
        "aspect": "16:9 (→ 2560×1440)",
        "grid": "Single Plate",
        "attach": "clean_02_kiln_desk_bg.jpg",
        "assets": "BG-11 (Act IV Turns 49–96 Backdrop)",
        "prompt": (
            "Using the exact same camera angle, layout, and open center workspace as the attached clean desk plate, "
            "create an Early Iron Age Rebirth dawn desk variant. Restored warm limestone tabletop bathed in hopeful crisp sunrise "
            "amber light streaming across old repaired stone cracks bound with dark forged-iron clamps, olive sprigs & blank "
            "folded parchment on the far left edge, a glowing iron bloomery brazier & dark iron hammer on the far right edge. "
            "Broad unobstructed clean center desk surface. ZERO text, ZERO UI, ZERO watermarks."
        ),
        "qa": "Matches clean_02 angle 1:1 • Hopeful amber dawn + dark iron accents • Empty center.",
    },
    {
        "id": "L1_B09",
        "title": "High-Collapse Twilight Siege Courtyard",
        "filename": "L1_B09_bg_12_siege_twilight.png",
        "aspect": "16:9 (→ 2560×1440)",
        "grid": "Single Plate",
        "attach": "clean_04_decrees_court_bg.jpg",
        "assets": "BG-12 (Global Collapse Index > 70 Backdrop)",
        "prompt": (
            "Using the exact same camera angle, stone council table, colonnade pillars, and open center workspace as the "
            "attached clean council plate, transform the lighting into a tense dusk siege twilight. Deep slate-blue storm "
            "sky beyond the colonnade with distant orange beacon fires on the horizon, warm flickering firelight from the two "
            "bronze oil braziers casting dramatic long shadows across the dusted limestone tabletop, subtle ash wisps drifting. "
            "Broad unobstructed clean center table surface. ZERO text, ZERO UI, ZERO watermarks."
        ),
        "qa": "Matches clean_04 angle 1:1 • Dramatic blue-dusk vs. warm-brazier contrast • Empty center.",
    },
    {
        "id": "L1_B10",
        "title": "Crisis Relief Plate — Palace Conspiracy",
        "filename": "L1_B10_evt_03_palace_conspiracy.png",
        "aspect": "16:9 (→ 1280×720)",
        "grid": "Single Plate",
        "attach": "anchor_05_reckoning_kiln.jpg",
        "assets": "EVT-03 (Phase 4 Domestic Conspiracy Relief)",
        "prompt": (
            "Museum-grade carved limestone bas-relief illustration in the exact style of Late Bronze Age palace engravings, "
            "warm limestone #EAE2D1, crimson wax #8E2420, obsidian shadow #1D1A17, burnished bronze #B8863B, lapis #28466E. "
            "Depicts a tense hooded courtier and armored palace guards whispering conspiratorially behind fluted limestone "
            "columns beside a spilled bronze wine cup, dagger hilt, and flickering torchlight over a royal throne chair. "
            "NO text, NO letters, NO captions, NO watermarks, NO outer frame border."
        ),
        "qa": "Dramatic betrayal narrative readable at small size • Matches Phase 4 relief style • Zero text.",
    },
    {
        "id": "L1_B11",
        "title": "Crisis Relief Plate — Deir el-Medina Labor Strike",
        "filename": "L1_B11_evt_04_labor_strike.png",
        "aspect": "16:9 (→ 1280×720)",
        "grid": "Single Plate",
        "attach": "anchor_05_reckoning_kiln.jpg",
        "assets": "EVT-04 (Phase 4 Egypt Labor Strike Relief)",
        "prompt": (
            "Museum-grade carved limestone bas-relief illustration in the style of ancient Egyptian temple reliefs, warm "
            "limestone #EAE2D1, fired terracotta #B94E2C, burnished bronze #B8863B, oxidized verdigris #3D7A6E, obsidian ink. "
            "Depicts seated Egyptian tomb-builders and artisans laying down copper chisels and mallets beside empty grain "
            "baskets outside towering temple pylons, facing standing royal Medjay guards holding spears. Tense yet dignified "
            "historic relief composition. NO text, NO hieroglyph sentences, NO captions, NO watermarks, NO outer frame."
        ),
        "qa": "Clearly reads as striking workers + empty baskets • Cohesive limestone relief palette • Zero text.",
    },
    {
        "id": "L1_B12",
        "title": "Crisis Relief Plate — Mega-Drought Dust Storm",
        "filename": "L1_B12_evt_05_drought_famine.png",
        "aspect": "16:9 (→ 1280×720)",
        "grid": "Single Plate",
        "attach": "anchor_05_reckoning_kiln.jpg",
        "assets": "EVT-05 (Phase 4 Drought / Famine Relief)",
        "prompt": (
            "Museum-grade carved limestone bas-relief illustration in the style of ancient Anatolian and Levantine stone "
            "carvings, sun-baked limestone #EAE2D1, terracotta dust #B94E2C, muted verdigris #3D7A6E, obsidian ink shading. "
            "Depicts cracked sun-parched agricultural terraces, withered olive trees, an overturned empty grain amphora, and "
            "families leading thin oxen across swirling carved wind-clouds beneath a blazing etched sun disk. "
            "NO text, NO letters, NO captions, NO watermarks, NO outer frame border."
        ),
        "qa": "Instant famine/drought readability • Strong etched sun & cracked earth • Zero text.",
    },
    {
        "id": "L1_B13",
        "title": "Dispatch Chain Header Spot Reliefs (Set A: Grain, Tin, Quake)",
        "filename": "L1_B13_dsp_01a_headers_3x1.png",
        "aspect": "16:9 (3×1 Horizontal Strip)",
        "grid": "3×1 Grid",
        "attach": "anchor_02_kiln_desk.jpg",
        "assets": "DSP-01A (dsp_grain_header, dsp_tin_header, dsp_quake_header)",
        "prompt": (
            "A clean horizontal contact sheet showing 3 separate rectangular carved-limestone bas-relief header banners "
            "arranged evenly in a 3-column × 1-row layout (generous empty solid pure green #00FF00 background separating "
            "all 3 banners). Left banner: stacked harvest barley sheaves and amphorae. Middle banner: pack-mules crossing "
            "mountain peaks carrying stamped tin bars. Right banner: falling stone temple columns with jagged fault cracks. "
            "Warm limestone #EAE2D1, terracotta #B94E2C, bronze #B8863B, obsidian shading. ZERO text, ZERO labels, ZERO overlap."
        ),
        "qa": "3 clearly separated wide relief strips on flat #00FF00 • Zero green bleed on stone • No text.",
    },
    {
        "id": "L1_B14",
        "title": "Dispatch Chain Header Spot Reliefs (Set B: Fleet, Iron, Court)",
        "filename": "L1_B14_dsp_01b_headers_3x1.png",
        "aspect": "16:9 (3×1 Horizontal Strip)",
        "grid": "3×1 Grid",
        "attach": "anchor_02_kiln_desk.jpg",
        "assets": "DSP-01B (dsp_fleet_header, dsp_iron_header, dsp_court_header)",
        "prompt": (
            "A clean horizontal contact sheet showing 3 separate rectangular carved-limestone bas-relief header banners "
            "arranged evenly in a 3-column × 1-row layout (generous empty solid pure green #00FF00 background separating "
            "all 3 banners). Left banner: row of Bronze Age war galleys with square sails on stylized waves. Middle banner: "
            "ancient bloomery iron furnace glowing orange with crossed smith tongs and anvil. Right banner: two bearded "
            "envoys exchanging a rolled clay seal beneath a palace arch. Warm limestone, terracotta, bronze, obsidian shading. "
            "ZERO text, ZERO labels, ZERO overlap."
        ),
        "qa": "3 clearly separated wide relief strips on flat #00FF00 • Consistent height with L1_B13 • No text.",
    },
    {
        "id": "L1_UW01",
        "title": "BONUS 21:9 Ultrawide Extension — Title, Map & Kiln Wings",
        "filename": "L1_UW01_bonus_21x9_extension.png",
        "aspect": "21:9 (→ 3440×1440 Bonus)",
        "grid": "Single Plate (Optional)",
        "attach": "clean_01_title_bg.jpg",
        "bonus": True,
        "assets": "Optional 3440×1440 Ultrawide Bonus Setting (repeat per finished BG if desired)",
        "prompt": (
            "OPTIONAL BONUS PASS (only run after 16:9 1440p plates are complete). Using the attached clean 16:9 background "
            "plate, outpaint/extend ONLY the far left and far right room wings to a cinematic 21:9 ultrawide aspect ratio "
            "while keeping the exact central stone desk surface, camera angle, lighting, and palette completely unchanged. "
            "Populate only the new outer wings with subtle matching Bronze Age archive props (extra limestone pillar, "
            "storage amphorae, stacked tablets, draped linen). ZERO text, ZERO UI, ZERO watermarks."
        ),
        "qa": "Optional — our 16:9 plates already scale smoothly; run this only for true native 3440×1440 wing art.",
    },
]

LANE2_ANCHORS = [
    ("anchor_02_kiln_desk.jpg", "Kiln Desk — exact ceramic bowls, resource miniatures, lapis roller & wax seals"),
    ("anchor_04_decrees_court_medallions.jpg", "Council Table — decree slabs, rolling seals & wet crimson clay strips"),
    ("anchor_05_reckoning_kiln.jpg", "Reckoning — glowing forged-bronze lever, tongs & metal bezel finish"),
    ("anchor_06_literacy_decay_t1.jpg", "Decay T1 — chipped bowls, cracked stone, charcoal tally scratches & ash"),
]

LANE2_BATCHES = [
    {
        "id": "L2_B01",
        "title": "9-Slice Top Stone Resource Beam & Pillar Rail Frames",
        "filename": "L2_B01_frames_beam_and_pillar_2x3.png",
        "aspect": "16:9",
        "grid": "3×2 Grid (#00FF00)",
        "attach": "anchor_02_kiln_desk.jpg",
        "assets": "UI-F01 (beam intact/cracked/scorched) + UI-F02 (pillar rail intact/cracked/broken)",
        "prompt": (
            "Clean flat-chroma game UI asset sheet on a solid pure bright green #00FF00 background with wide empty spacing. "
            "3 columns × 2 rows, strictly orthographic front-facing flat view (zero perspective tilt), warm 45° top-left "
            "lighting. TOP ROW: three horizontal carved limestone resource beam plaques (left: pristine polished limestone "
            "with bronze corner rivets; middle: hairline cracks and chipped edges; right: charred black soot, deep splits, "
            "ash dust). BOTTOM ROW: three vertical carved limestone column-rail monolith frames (left: intact; middle: cracked; "
            "right: fractured/missing chunks). NO icons inside, NO text, NO green shadows bleeding onto stone."
        ),
        "qa": "Strictly orthographic flat-on (no tilt) • Pure #00FF00 gaps between all 6 frames • Clean corners for 9-slicing.",
    },
    {
        "id": "L2_B02",
        "title": "9-Slice Wet Clay Dispatch Tablets & Decree Limestone Slabs",
        "filename": "L2_B02_frames_clay_and_decree_2x3.png",
        "aspect": "16:9",
        "grid": "3×2 Grid (#00FF00)",
        "attach": "anchor_02_kiln_desk.jpg",
        "assets": "UI-F03 (clay tablet intact/chipped/charred) + UI-F04 (decree slab normal/signature gold/used)",
        "prompt": (
            "Clean game UI asset sheet on solid pure green #00FF00 background with wide empty margins. 3 columns × 2 rows, "
            "strictly flat top-down orthographic view, 45° top-left lighting. TOP ROW: three blank rectangular wet terracotta "
            "clay tablets ready to hold UI text (left: smooth intact beveled edge; middle: chipped corner & dry hairline crack; "
            "right: scorched, deeply broken edge, tied loosely with hemp string). BOTTOM ROW: three blank carved limestone decree "
            "plaques (left: standard limestone; middle: inlaid burnished gold-bronze royal signature border; right: stamped dark "
            "terracotta muted finished look). ZERO text or cuneiform inside the blank writing centers, ZERO overlapping."
        ),
        "qa": "Flat smooth blank centers for dynamic UI text • 6 cleanly separated rectangles on pure #00FF00.",
    },
    {
        "id": "L2_B03",
        "title": "Modal Frame, Tooltips, Felt Tray & Sub-View Tab Plaques",
        "filename": "L2_B03_frames_modal_tooltip_felt_tabs_3x2.png",
        "aspect": "16:9",
        "grid": "3×2 Grid (#00FF00)",
        "attach": "anchor_07_epilogue_excavation.jpg",
        "assets": "UI-F05 (modal), UI-F06 (2 tooltips), UI-F07 (felt tray), UI-F10 (3 tab plaques packed or 2)",
        "prompt": (
            "Clean game UI asset sheet on solid pure green #00FF00 background with wide spacing. 3 columns × 2 rows, strictly "
            "flat orthographic view, 45° top-left lighting. Top-left: ornate blank carved limestone museum modal frame with "
            "thin burnished bronze corner brackets. Top-middle: blank unbleached papyrus tooltip slip with slightly curled edge. "
            "Top-right: blank crimson-bordered warning clay tooltip slip. Bottom-left: brass-bound dark verdigris-green museum "
            "felt display tray (blank center). Bottom-middle: blank active raised bronze-trimmed stone tab plaque. Bottom-right: "
            "blank recessed muted inactive stone tab plaque. ZERO text, ZERO icons inside, pure #00FF00 gaps."
        ),
        "qa": "Every frame center is blank & even for text • Distinct bronze vs. felt vs. papyrus materials • Zero text.",
    },
    {
        "id": "L2_B04",
        "title": "Progress Bars, Scrollbar & Primary/Secondary Carved Buttons",
        "filename": "L2_B04_bars_and_buttons_3x3.png",
        "aspect": "1:1",
        "grid": "3×3 Grid (#00FF00)",
        "attach": "anchor_05_reckoning_kiln.jpg",
        "assets": "UI-F08 (bar tracks/fills), UI-F09 (scrollbar), BTN-01 (primary CTA ×4), BTN-02 (secondary ×2)",
        "prompt": (
            "Clean game UI sprite sheet on solid pure green #00FF00 background, wide empty margins, 3 columns × 3 rows, "
            "strictly flat front-facing orthographic view. Row 1: horizontal carved stone recessed progress bar channel; glowing "
            "molten bronze-gold fill bar; oxidized verdigris-teal fill bar. Row 2: four-state horizontal button style — "
            "(left) Primary fired-terracotta & bronze CTA button blank rest state; (middle) Primary glowing amber hover state; "
            "(right) Primary pressed inset darker state. Row 3: (left) Secondary carved limestone button rest state; "
            "(middle) Secondary dark bronze hover state; (right) Vertical stone scrollbar track with small brass slider thumb. "
            "ZERO text on any button, ZERO green spill."
        ),
        "qa": "All buttons completely blank inside (no 'PLAY'/'OK' baked in) • Crisp beveled edges • Clean #00FF00 separation.",
    },
    {
        "id": "L2_B05",
        "title": "Wax Reply Seal Buttons (5 Tones × 2 States)",
        "filename": "L2_B05_wax_reply_seals_5x2.png",
        "aspect": "16:9",
        "grid": "5×2 Grid (#00FF00)",
        "attach": "anchor_02_kiln_desk.jpg",
        "assets": "BTN-03 (Aid, Bargain, Refuse, Bold, Note — Rest & Pressed)",
        "prompt": (
            "Clean game UI sprite sheet on solid pure green #00FF00 background, wide spacing, 5 columns × 2 rows, strictly "
            "flat top-down view, 45° top-left lighting. Five round thick scalloped antique sealing-wax stamp buttons with "
            "tiny raised emblem icons (NO text): Col 1 = Verdigris green wax (aid olive/hand clasp), Col 2 = Burnished gold-amber "
            "wax (trade balance scales), Col 3 = Crimson red wax (crossed bar/refusal shield), Col 4 = Afghan lapis blue wax "
            "(bold spear/flame), Col 5 = Obsidian charcoal-grey wax (scribe stylus/scroll). TOP ROW: fresh unpressed raised wax "
            "seals. BOTTOM ROW: deeply stamped indented wax seals with raised rim squish. ZERO text, pure #00FF00 gaps."
        ),
        "qa": "Exact 5×2 layout • Distinct 5 wax colors matching game tones • Zero text.",
    },
    {
        "id": "L2_B06",
        "title": "Stone Cylinder Seal Rollers & Wet Clay Impression Strips",
        "filename": "L2_B06_cylinder_rollers_and_strips_4x2.png",
        "aspect": "16:9",
        "grid": "4×2 Grid (#00FF00)",
        "attach": "anchor_04_decrees_court_medallions.jpg",
        "assets": "BTN-04 (4 cylinder rollers) + BTN-05 (3 clay strip states + bronze end-cap)",
        "prompt": (
            "Clean game UI sprite sheet on solid pure green #00FF00 background, wide spacing, 4 columns × 2 rows, top-down "
            "orthographic view, 45° top-left lighting. TOP ROW: four horizontal ancient carved cylinder seal rollers with short "
            "wooden end-axles (Col 1: Afghan lapis lazuli stone, Col 2: fired terracotta clay, Col 3: burnished bronze metal, "
            "Col 4: dark carved obsidian stone). BOTTOM ROW: three horizontal wet terracotta clay impression strips "
            "(Col 1: smooth blank wet strip; Col 2: half-rolled embossed wave/rosette frieze; Col 3: fully embossed rolled "
            "impression strip) and Col 4: carved bone seal-handle stand. ZERO text, pure #00FF00 separation."
        ),
        "qa": "Rich carved geometric motifs (no readable words) • Clean horizontal alignment for animation.",
    },
    {
        "id": "L2_B07",
        "title": "Forged-Bronze 'FIRE KILN' Lever, Stepper Dials & Toggles",
        "filename": "L2_B07_kiln_lever_and_dials_3x3.png",
        "aspect": "1:1",
        "grid": "3×3 Grid (#00FF00)",
        "attach": "anchor_05_reckoning_kiln.jpg",
        "assets": "BTN-06 (3 lever states), BTN-07 (4 stepper −/+ states), BTN-08 (2 segmented toggle states)",
        "prompt": (
            "Clean game UI sprite sheet on solid pure green #00FF00 background, wide margins, 3 columns × 3 rows, front-angled "
            "tactile view, 45° top-left lighting. TOP ROW: heavy forged-bronze kiln lever mounted on a carved limestone block "
            "(left: lever pulled upright idle; middle: lever glowing warm molten orange at base primed; right: lever pulled down "
            "fired with warm ember sheen). MIDDLE ROW: three circular engraved bronze dial buttons (left: recessed minus '−' bar; "
            "middle: raised plus '+' cross; right: dark pressed locked blank bronze dial). BOTTOM ROW: three carved horizontal "
            "stone toggle switches (left: OFF recessed wood slider left; middle: ON glowing bronze slider right; right: iron-locked "
            "bolted toggle). ZERO words or letters baked in."
        ),
        "qa": "Unmistakable mechanical lever silhouette • 3 crisp states • Pure #00FF00 separation.",
    },
    {
        "id": "L2_B08",
        "title": "7 Utility Medallion Icons & Ceramic Resource Bowl Sockets",
        "filename": "L2_B08_utility_medallions_and_bowls_5x2.png",
        "aspect": "16:9",
        "grid": "5×2 Grid (#00FF00)",
        "attach": "anchor_02_kiln_desk.jpg",
        "assets": "BTN-09 (7 utility icons) + RES-01 (3 ceramic bowl states)",
        "prompt": (
            "Clean game UI sprite sheet on solid pure green #00FF00 background, generous margins, 5 columns × 2 rows, "
            "strictly flat orthographic view, 45° top-left lighting. Seven round carved bronze-and-limestone utility button "
            "medallions containing bold engraved icons (NO text): (1) Eye of Clarity, (2) Ancient Hurrian Lyre harp, "
            "(3) Sound wave speaker horn, (4) Muted crossed horn, (5) Three carved lines Menu stack, (6) Crossed 'X' Close mark, "
            "(7) Folded Map Peek scroll. Remaining 3 slots (bottom-right 3): empty shallow terracotta ceramic bowl sockets "
            "for holding resource icons (slot 8: intact smooth bowl; slot 9: chipped rim hairline crack; slot 10: deeply cracked "
            "soot-stained bowl). ZERO text, pure #00FF00 background."
        ),
        "qa": "All 7 icons bold & legible at 40×40px • 3 bowls strictly empty inside for layering icons.",
    },
    {
        "id": "L2_B09",
        "title": "Resource Icons Set A — Grain, Copper & Tin (×3 States)",
        "filename": "L2_B09_resources_set_a_3x3.png",
        "aspect": "1:1",
        "grid": "3×3 Grid (#00FF00)",
        "attach": "anchor_02_kiln_desk.jpg",
        "assets": "RES-02 (Grain ×3), RES-03 (Copper ×3), RES-04 (Tin ×3)",
        "prompt": (
            "Clean game resource icon sheet on solid pure green #00FF00 background, generous margins, 3 columns × 3 rows, "
            "centered isometric-top-down museum artifact lighting (45° top-left). Columns show states: Col 1 = Full/Healthy, "
            "Col 2 = Low/Worn, Col 3 = Critical/Cracked. ROW 1: terracotta Grain Amphora (overflowing barley → half-empty "
            "chipped → cracked empty with scattered grains). ROW 2: Cypriot Copper Ox-Hide Ingot (gleaming orange-copper → "
            "dull oxidized edge → broken half-ingot with heavy green verdigris). ROW 3: Central Asian Trapezoidal Tin Bar "
            "(bright silvery-white bar → scratched thin bar → tiny dull fragment). ZERO text, ZERO bowls, pure #00FF00 gaps."
        ),
        "qa": "Consistent silhouette across states • Crisp readability at 48×48px • No green shadow spill.",
    },
    {
        "id": "L2_B10",
        "title": "Resource Icons Set B — Timber, Silver & Bronze (×3 States)",
        "filename": "L2_B10_resources_set_b_3x3.png",
        "aspect": "1:1",
        "grid": "3×3 Grid (#00FF00)",
        "attach": "anchor_02_kiln_desk.jpg",
        "assets": "RES-05 (Timber ×3), RES-06 (Silver ×3), RES-07 (Bronze ×3)",
        "prompt": (
            "Clean game resource icon sheet on solid pure green #00FF00 background, generous margins, 3 columns × 3 rows, "
            "centered museum artifact lighting (45° top-left). Columns: Col 1 = Full/Healthy, Col 2 = Low/Worn, Col 3 = "
            "Critical/Depleted. ROW 1: Levantine Cedar Timber Logs (full bound bundle → two short logs → single charred split "
            "log). ROW 2: Hacksilver Coiled Shekel Rings (gleaming heap of silver coils → single tarnished ring → snipped "
            "bent scrap piece). ROW 3: Cast Bronze Leaf Spearhead (polished golden-bronze gleaming edge → nicked dull blade → "
            "snapped corroded verdigris tip). ZERO text, ZERO bowls, pure #00FF00 gaps."
        ),
        "qa": "Distinct bronze vs. copper vs. tin colors • Sharp silhouettes • Pure #00FF00 gaps.",
    },
    {
        "id": "L2_B11",
        "title": "Literacy T1 Charcoal Tally Notches & Pillar Bronze Pips",
        "filename": "L2_B11_tallies_and_pips_4x2.png",
        "aspect": "16:9",
        "grid": "4×2 Grid (#00FF00)",
        "attach": "anchor_06_literacy_decay_t1.jpg",
        "assets": "RES-08 (∅, I, II, III, IIII) + PIL-06 (lit/cracked/empty bronze pips)",
        "prompt": (
            "Clean game UI glyph sheet on solid pure green #00FF00 background, wide margins, 4 columns × 2 rows, strictly "
            "flat orthographic view. Hand-carved obsidian charcoal tally glyphs etched on tiny rough stone chips (NO modern "
            "digits): (1) Empty slashed circle '∅', (2) Single carved notch 'I', (3) Two notches 'II', (4) Three notches 'III', "
            "(5) Four notches 'IIII'. Remaining 3 slots (bottom right): three small round Pillar Tier indicator pip gems "
            "set in bronze rings: (6) Glowing burnished gold lit pip, (7) Cracked dim tarnished pip, (8) Hollow empty stone socket. "
            "Pure #00FF00 separation, zero green bleed."
        ),
        "qa": "Tallies look genuinely carved/primitive • Glowing lit pip pops clearly against dark stone.",
    },
    {
        "id": "L2_B12",
        "title": "Reverse-Tech Pillar Emblems Set A (Met / Lit / Mar × 4 Tiers)",
        "filename": "L2_B12_pillars_set_a_4x3.png",
        "aspect": "16:9",
        "grid": "4×3 Grid (#00FF00)",
        "attach": "anchor_02_kiln_desk.jpg",
        "assets": "PIL-01 (Metallurgy T4..T1), PIL-02 (Literacy T4..T1), PIL-03 (Maritime T4..T1)",
        "prompt": (
            "Clean game icon sheet on solid pure green #00FF00 background, wide spacing, 4 columns × 3 rows, carved stone "
            "square relief tiles (flat front view). Columns degrade left-to-right: Col 1 = Tier 4 Zenith (pristine bronze "
            "inlay), Col 2 = Tier 3 Strained (worn dull edges), Col 3 = Tier 2 Fractured (cracked split stone), Col 4 = Tier 1 "
            "Remnant (shattered charred stone). ROW 1 Metallurgy: anvil & gleaming furnace → recycled ingots → brittle scrap → "
            "crude bloomery iron spark. ROW 2 Literacy: crisp stylus & tablet → smudged tablet → pictogram marks → broken shard "
            "with ember. ROW 3 Maritime: tall square-sailed galley → coastal boat → harbor chain → snapped oar in waves. "
            "ZERO text, pure #00FF00 gaps."
        ),
        "qa": "Left-to-right visual decay reads unmistakably • 12 distinct clean square relief tiles.",
    },
    {
        "id": "L2_B13",
        "title": "Reverse-Tech Pillar Emblems Set B (Ag / Dip × 4 Tiers)",
        "filename": "L2_B13_pillars_set_b_4x2.png",
        "aspect": "16:9",
        "grid": "4×2 Grid (#00FF00)",
        "attach": "anchor_02_kiln_desk.jpg",
        "assets": "PIL-04 (Agriculture T4..T1), PIL-05 (Diplomacy T4..T1)",
        "prompt": (
            "Clean game icon sheet on solid pure green #00FF00 background, wide spacing, 4 columns × 2 rows, matching carved "
            "stone square relief tiles (flat front view). Columns degrade left-to-right: Col 1 = Tier 4 Zenith (golden-bronze "
            "inlay), Col 2 = Tier 3 Strained, Col 3 = Tier 2 Fractured, Col 4 = Tier 1 Remnant (shattered/charred). "
            "ROW 1 Palace Agriculture: irrigated golden wheat field → rationed grain jar → barren dry terrace → dead cracked "
            "earth stalk. ROW 2 Diplomatic Order: twin royal crowns & unbroken seal → silver weighing coin → mercenary pouch → "
            "broken lone gate padlock. ZERO text, pure #00FF00 gaps."
        ),
        "qa": "Exact visual match with L2_B12 tile size & stone texture • Clear T4→T1 degradation.",
    },
    {
        "id": "L2_B14",
        "title": "Alloy Crucible Dials, Iron Bellows & Exodus Ark Slipway",
        "filename": "L2_B14_pivots_crucible_iron_arks_3x3.png",
        "aspect": "1:1",
        "grid": "3×3 Grid (#00FF00)",
        "attach": "anchor_03_relief_map_15deg.jpg",
        "assets": "PIV-01 (3 crucible states), PIV-02 (3 iron bellows/pip states), PIV-03 (3 ark hull stages)",
        "prompt": (
            "Clean game UI centerpiece sprite sheet on solid pure green #00FF00 background, wide spacing, 3 columns × 3 rows, "
            "slight 15° top-down tabletop view, 45° top-left light. ROW 1 Stone-and-Bronze Alloy Crucible: (left) cold dark "
            "empty bowl; (middle) glowing molten golden 90/10 bronze swirl; (right) dull smoky greenish-orange scrap copper "
            "bubbling. ROW 2 Bloomery Iron Furnace Bellows: (left) resting leather bellows; (middle) active stoking bellows "
            "shooting bright orange iron sparks; (right) glowing grey-white tempered iron blade on anvil. ROW 3 Exodus Ark "
            "Construction: (left) bare curved cedar keel ribs; (middle) half-planked ark hull; (right) completed black-sailed "
            "cedar ark ship ready to launch. ZERO text, pure #00FF00 gaps."
        ),
        "qa": "Crisp molten glow inside crucible • Distinct ark progression from ribs → full ship.",
    },
    {
        "id": "L2_B15",
        "title": "Additive FX & Particle Sprites (PURE BLACK #000000 BG)",
        "filename": "L2_B15_fx_particles_black_bg_3x3.png",
        "aspect": "1:1",
        "grid": "3×3 Grid (#000000 BLACK)",
        "attach": "anchor_05_reckoning_kiln.jpg",
        "assets": "DEC-01..03 (crack/soot refs) + FX-01..05 (ash, ember, smoke, wax ring, flame, wave glint)",
        "prompt": (
            "Clean VFX sprite sheet on a COMPLETELY SOLID PURE PITCH BLACK (#000000) background (NOT green—pure black for "
            "additive screen blending!). 3 columns × 3 rows with wide dark margins. (1) Jagged dark-white hairline stone "
            "fracture crack web; (2) Subtle soft white rising wood-smoke plume cloud; (3) Soft glowing radial orange-gold "
            "kiln ember orb; (4) Scattered pale grey floating ash flake silhouettes; (5) Warm flickering terracotta oil-lamp "
            "flame teardrop; (6) Expanding golden wax-seal dust impact shockwave ring; (7) Subtle verdigris-silver water caustic "
            "shimmer ripples; (8) Chipped cracked clay corner edge mask in pure white silhouette; (9) Bright orange forge spark "
            "burst streak. ZERO text, ZERO boxes, isolated cleanly on pure black."
        ),
        "qa": "Pure #000000 between all 9 elements • Soft edges ready for additive/screen CSS & WebGL blending.",
    },
]

LANE3A_ANCHORS = [
    ("anchor_03_relief_map_15deg.jpg", "PRIMARY MAP LOCK — exact 12°–15° diorama tilt & miniature scale"),
    ("anchor_01_title_chamber.jpg", "City Relief Style — Ugarit harbor, Hattusa Lion Gate, Egypt pylon, Cyprus mines"),
    ("anchor_05_reckoning_kiln.jpg", "Sea Peoples War Galley & harbor stone rampart detailing"),
    ("anchor_02_kiln_desk.jpg", "Burnished bronze & limestone surface finish"),
]

LANE3A_BATCHES = [
    {
        "id": "L3A_B01",
        "title": "City Miniature: Ugarit (Ras Shamra) × 4 Damage States",
        "filename": "L3A_B01_city_ugarit_2x2.png",
        "aspect": "1:1",
        "grid": "2×2 Grid (#00FF00)",
        "attach": "anchor_03_relief_map_15deg.jpg",
        "assets": "MAP-01 (ugarit_thriving, ugarit_strained, ugarit_besieged, ugarit_ruins)",
        "prompt": (
            "Clean tabletop miniature sprite sheet on solid pure green #00FF00 background, wide margins, 2×2 grid, exact "
            "12–15° diorama tilt, 45° top-left museum sunlight. Sculpted sandstone architectural miniature of Late Bronze Age "
            "Ugarit (tiered coastal limestone palace, archive tower, stone harbor quay). Top-left THRIVING: pristine walls, "
            "tiny lapis royal banner, clean quay. Top-right STRAINED: weathered stone, shuttered dock, dull dust. Bottom-left "
            "BESIEGED: small glowing orange fires on outer towers, rising grey smoke, cracked wall breach. Bottom-right FALLEN "
            "RUINS: collapsed blackened stone rubble foundation, broken tower stump, faint cold ash. ZERO text, NO green shadow."
        ),
        "qa": "Identical footprint/silhouette center across all 4 quadrants so state swaps don't jump on the map!",
    },
    {
        "id": "L3A_B02",
        "title": "City Miniature: Hattusa Mountain Fortress × 4 States",
        "filename": "L3A_B02_city_hattusa_2x2.png",
        "aspect": "1:1",
        "grid": "2×2 Grid (#00FF00)",
        "attach": "anchor_03_relief_map_15deg.jpg",
        "assets": "MAP-02 (hattusa_thriving, hattusa_strained, hattusa_besieged, hattusa_ruins)",
        "prompt": (
            "Clean tabletop miniature sprite sheet on solid pure green #00FF00 background, wide margins, 2×2 grid, exact "
            "12–15° diorama tilt, 45° top-left sunlight. Sculpted sandstone miniature of Hittite Hattusa (cyclopean stone "
            "mountain walls, iconic carved Lion Gate, stepped rock citadel Büyükkale). Top-left THRIVING: intact walls, crimson "
            "banner. Top-right STRAINED: weathered dry walls, faded banner. Bottom-left BESIEGED: orange flame breaches along "
            "outer rampart, dark smoke plumes. Bottom-right FALLEN RUINS: shattered blackened stone gate stumps & rubble ring. "
            "Exact same footprint in all 4 quadrants. ZERO text, pure #00FF00 gaps."
        ),
        "qa": "Recognizable Lion Gate & stepped rock fortress • Centered footprint in all 4 cells.",
    },
    {
        "id": "L3A_B03",
        "title": "City Miniature: Carchemish River Bastion × 4 States",
        "filename": "L3A_B03_city_carchemish_2x2.png",
        "aspect": "1:1",
        "grid": "2×2 Grid (#00FF00)",
        "attach": "anchor_03_relief_map_15deg.jpg",
        "assets": "MAP-03 (carchemish_thriving, carchemish_strained, carchemish_besieged, carchemish_ruins)",
        "prompt": (
            "Clean tabletop miniature sprite sheet on solid pure green #00FF00 background, wide margins, 2×2 grid, exact "
            "12–15° diorama tilt, 45° top-left sunlight. Sculpted sandstone miniature of Euphrates river city Carchemish "
            "(double mudbrick-and-limestone river bastion, caravan bridge gate, stepped temple keep). Top-left THRIVING: "
            "intact keep & verdigris pennant. Top-right STRAINED: cracked dusty plaster. Bottom-left BESIEGED: burning caravan "
            "gate & smoke. Bottom-right FALLEN RUINS: tumbled charred river ramparts & ash mound. Identical footprint in all 4 "
            "quadrants. ZERO text, pure #00FF00 gaps."
        ),
        "qa": "Distinct river-bridge silhouette • Consistent 12–15° diorama angle.",
    },
    {
        "id": "L3A_B04",
        "title": "City Miniature: Alashiya (Enkomi) Smelter Town × 4 States",
        "filename": "L3A_B04_city_alashiya_2x2.png",
        "aspect": "1:1",
        "grid": "2×2 Grid (#00FF00)",
        "attach": "anchor_03_relief_map_15deg.jpg",
        "assets": "MAP-04 (alashiya_thriving, alashiya_strained, alashiya_besieged, alashiya_ruins)",
        "prompt": (
            "Clean tabletop miniature sprite sheet on solid pure green #00FF00 background, wide margins, 2×2 grid, exact "
            "12–15° diorama tilt, 45° top-left sunlight. Sculpted sandstone miniature of Cypriot Alashiya / Enkomi (walled "
            "ashlar copper-smelting town with glowing foundry chimney, terracotta roofs, tiny stacked copper ox-hide ingots, "
            "stone jetty). Top-left THRIVING: warm smelting glow, clean terracotta roofs. Top-right STRAINED: dull quiet chimneys. "
            "Bottom-left BESIEGED: raid fires on jetty & black smoke. Bottom-right FALLEN RUINS: collapsed foundry walls & slag "
            "rubble. Identical footprint across 4 cells. ZERO text, pure #00FF00 gaps."
        ),
        "qa": "Distinct foundry chimney + jetty • Copper-red roofs pop against verdigris sea.",
    },
    {
        "id": "L3A_B05",
        "title": "City Miniature: Pi-Ramesses Nile Delta Pylon × 4 States",
        "filename": "L3A_B05_city_pi_ramesses_2x2.png",
        "aspect": "1:1",
        "grid": "2×2 Grid (#00FF00)",
        "attach": "anchor_03_relief_map_15deg.jpg",
        "assets": "MAP-05 (egypt_thriving, egypt_strained, egypt_besieged, egypt_ruins)",
        "prompt": (
            "Clean tabletop miniature sprite sheet on solid pure green #00FF00 background, wide margins, 2×2 grid, exact "
            "12–15° diorama tilt, 45° top-left sunlight. Sculpted golden-sandstone miniature of Egyptian Pi-Ramesses (twin "
            "trapezoidal temple pylons, slender obelisk, palm trees, river quay walls, gold banner). Top-left THRIVING: "
            "pristine golden pylons & lapis trim. Top-right STRAINED: sand-drifted worn base. Bottom-left BESIEGED: flames "
            "along river quay & smoke behind pylons. Bottom-right FALLEN RUINS: toppled obelisk & cracked ruined pylons. "
            "Identical footprint across 4 cells. ZERO text, pure #00FF00 gaps."
        ),
        "qa": "Unmistakable Egyptian twin pylons + obelisk • Clean 4-state swap alignment.",
    },
    {
        "id": "L3A_B06",
        "title": "City Miniature: Mycenae & Pylos Palaces × 4 States",
        "filename": "L3A_B06_city_mycenae_2x2.png",
        "aspect": "1:1",
        "grid": "2×2 Grid (#00FF00)",
        "attach": "anchor_03_relief_map_15deg.jpg",
        "assets": "MAP-06 (mycenae_thriving, mycenae_strained, mycenae_besieged, mycenae_ruins)",
        "prompt": (
            "Clean tabletop miniature sprite sheet on solid pure green #00FF00 background, wide margins, 2×2 grid, exact "
            "12–15° diorama tilt, 45° top-left sunlight. Sculpted pale-limestone miniature of Mycenae & Pylos (cyclopean "
            "hilltop megaron palace, circular stone grave ring, arched stone gate, olive trees). Top-left THRIVING: intact "
            "white-limestone & painted ochre roof. Top-right STRAINED: cracked walls & dry yellow hills. Bottom-left BESIEGED: "
            "blazing palace roof & thick dark smoke. Bottom-right FALLEN RUINS: gutted stone wall foundations & grey ash. "
            "Identical footprint across 4 cells. ZERO text, pure #00FF00 gaps."
        ),
        "qa": "Clear hilltop Aegean megaron silhouette • Identical footprint across 4 states.",
    },
    {
        "id": "L3A_B07",
        "title": "City Miniature: Assyria Tigris Citadel × 4 States",
        "filename": "L3A_B07_city_assyria_2x2.png",
        "aspect": "1:1",
        "grid": "2×2 Grid (#00FF00)",
        "attach": "anchor_03_relief_map_15deg.jpg",
        "assets": "MAP-07 (assyria_thriving, assyria_strained, assyria_besieged, assyria_ruins)",
        "prompt": (
            "Clean tabletop miniature sprite sheet on solid pure green #00FF00 background, wide margins, 2×2 grid, exact "
            "12–15° diorama tilt, 45° top-left sunlight. Sculpted sandstone miniature of Middle Assyrian Ashur citadel "
            "(tall stepped mudbrick ziggurat beside crenellated fortress walls & river bastion). Top-left THRIVING: imposing "
            "pristine ziggurat with bronze crest. Top-right STRAINED: wind-worn crenellations. Bottom-left BESIEGED: fires "
            "around lower curtain wall & smoke. Bottom-right FALLEN RUINS: eroded collapsed ziggurat stump & rubble. "
            "Identical footprint across 4 cells. ZERO text, pure #00FF00 gaps."
        ),
        "qa": "Distinct stepped ziggurat silhouette • Matches all 6 other cities' lighting & scale.",
    },
    {
        "id": "L3A_B08",
        "title": "Player Fleet, Chariot, Trade & Exodus Ark Tokens",
        "filename": "L3A_B08_units_player_and_trade_3x3.png",
        "aspect": "1:1",
        "grid": "3×3 Grid (#00FF00)",
        "attach": "anchor_03_relief_map_15deg.jpg",
        "assets": "UNT-01 (Galley ×3), UNT-02 (Chariot ×3), UNT-03 (Barge), UNT-04 (Tin Mule), UNT-05 (Exodus Ark)",
        "prompt": (
            "Clean tabletop miniature unit token sheet on solid pure green #00FF00 background, wide spacing, 3×3 grid, "
            "12–15° elevated miniature tilt, 45° top-left sunlight, sculpted cast-bronze & painted-wood museum boardgame pieces "
            "(small rounded limestone base disc under each). Row 1 Bronze War Galley: (1) intact square white-bronze sail, "
            "(2) escorting raised shields, (3) damaged splintered mast. Row 2 Bronze Chariot: (4) gleaming twin-horse bronze "
            "chariot, (5) escorting pennant, (6) darker iron-rimmed chariot. Row 3 Trade & Ark: (7) plump wooden Merchant Cargo "
            "Barge laden with amphorae & copper ingots, (8) Overland Tin Mule Caravan with saddlebags, (9) grand Black-Sailed "
            "Cedar Exodus Ark ship carrying sealed clay chests. ZERO text, pure #00FF00 gaps."
        ),
        "qa": "Crisp readable silhouettes even when scaled to 40–60px on the relief map • No green spill.",
    },
    {
        "id": "L3A_B09",
        "title": "Sea Peoples Raiders, Threat Badges & Compass Rose",
        "filename": "L3A_B09_raiders_badges_compass_3x3.png",
        "aspect": "1:1",
        "grid": "3×3 Grid (#00FF00)",
        "attach": "anchor_05_reckoning_kiln.jpg",
        "assets": "UNT-06 (5 Sea Peoples tokens), UNT-07 (3 map badges), MAP-09 (brass compass rose)",
        "prompt": (
            "Clean tabletop miniature token sheet on solid pure green #00FF00 background, wide spacing, 3×3 grid, "
            "12–15° tilt, 45° top-left sunlight. Five distinct dark-bronze & crimson Sea Peoples raider miniatures on small "
            "slate base discs: (1) Sherden horned-helmet war galley, (2) Peleset feathered-helm wooden ox-cart caravan, "
            "(3) Tjeker dark-oared raid ship, (4) Lukka fast coastal pirate galley, (5) Denyen twin-decked armada ship. "
            "Bottom 4 slots: (6) Crimson bronze Warning Spear/Wave marker pin, (7) Piracy skull-wave hazard token, "
            "(8) Afghan-lapis wax Oath Due map pin, (9) Intricate antique engraved brass & verdigris Mediterranean Compass Rose "
            "(flat top-down, no letters). ZERO text, pure #00FF00 gaps."
        ),
        "qa": "5 distinct raider silhouettes • Sharp brass compass rose • No baked letters.",
    },
]

LANE3B_ANCHORS = [
    ("anchor_04_decrees_court_medallions.jpg", "PRIMARY PORTRAIT & DISTRICT LOCK — carved limestone coin-relief medallions"),
    ("anchor_01_title_chamber.jpg", "Kingdom Seat-of-Power Relief Plaques (Ugarit / Hattusa / Egypt / Alashiya)"),
    ("anchor_05_reckoning_kiln.jpg", "Engraved bronze-and-obsidian tactical stance shields & wax seals"),
    ("anchor_07_epilogue_excavation.jpg", "Fine museum relic shading & aged brass trim"),
]

LANE3B_BATCHES = [
    {
        "id": "L3B_B01",
        "title": "Royal Court Ministers Set A (×3 Loyalty Moods Each)",
        "filename": "L3B_B01_ministers_set_a_3x3.png",
        "aspect": "1:1",
        "grid": "3×3 Grid (#00FF00)",
        "attach": "anchor_04_decrees_court_medallions.jpg",
        "assets": "CHR-01 (Chief Archivist ×3), CHR-02 (Harbor Admiral ×3), CHR-03 (Master Foundryman ×3)",
        "prompt": (
            "Clean game portrait sheet matching the EXACT carved limestone coin-relief medallion style in the attached anchor, "
            "on solid pure green #00FF00 background, wide margins, 3×3 grid, flat front-facing orthographic view. "
            "Columns show loyalty ring color & subtle carved facial expression: Col 1 LOYAL (burnished gold-bronze rim, calm "
            "dignified brow), Col 2 DISGRUNTLED (oxidized verdigris rim, furrowed skeptical brow), Col 3 PLOTTING (deep crimson "
            "wax-red rim, shadowed side-glance & stern frown). ROW 1 Chief Archivist (older bearded scholar holding stylus). "
            "ROW 2 Harbor Admiral (weathered sea captain with braided beard & collar). ROW 3 Master Foundryman (broad-shouldered "
            "smith with leather headband & hammer). ZERO text, pure #00FF00 gaps."
        ),
        "qa": "Every medallion is a crisp circle matching anchor_04 style • Clear bronze/verdigris/crimson mood ring swap.",
    },
    {
        "id": "L3B_B02",
        "title": "Royal Court Ministers Set B & Exiled Seal Overlay",
        "filename": "L3B_B02_ministers_set_b_3x3.png",
        "aspect": "1:1",
        "grid": "3×3 Grid (#00FF00)",
        "attach": "anchor_04_decrees_court_medallions.jpg",
        "assets": "CHR-04 (Granary Steward ×3), CHR-05 (Chariot Marshal ×3), CHR-06 (Exiled Seal + 2 alt frames)",
        "prompt": (
            "Clean game portrait sheet matching the EXACT carved limestone coin-relief medallion style of anchor_04, on solid "
            "pure green #00FF00 background, wide margins, 3×3 grid, flat front-facing orthographic view. Columns: Col 1 LOYAL "
            "(burnished gold-bronze rim), Col 2 DISGRUNTLED (verdigris rim), Col 3 PLOTTING (crimson rim). "
            "ROW 1 Granary Steward (sharp-eyed noblewoman in pleated linen headdress holding barley sheaf). ROW 2 Chariot Marshal "
            "(armored Bronze Age commander with crested bronze helmet). ROW 3: (left) Heavy stamped crimson wax 'X' EXILED cross-out "
            "overlay seal; (middle) Empty ornate bronze loyalty medallion frame; (right) Empty cracked crimson conspiring frame. "
            "ZERO text, pure #00FF00 gaps."
        ),
        "qa": "Identical medallion size to L3B_B01 • Distinct noblewoman & helmeted commander profiles.",
    },
    {
        "id": "L3B_B03",
        "title": "Citadel Districts Set A (Foundry, Tablets, Harbor × 3 States)",
        "filename": "L3B_B03_districts_set_a_3x3.png",
        "aspect": "1:1",
        "grid": "3×3 Grid (#00FF00)",
        "attach": "anchor_04_decrees_court_medallions.jpg",
        "assets": "DST-01 (Foundry Quarter ×3), DST-02 (House of Tablets ×3), DST-03 (Harbor Quay ×3)",
        "prompt": (
            "Clean square carved-limestone architectural relief tile sheet matching the district tray in anchor_04, on solid "
            "pure green #00FF00 background, wide spacing, 3×3 grid, slight top-down diorama angle, 45° top-left sunlight. "
            "Columns show state: Col 1 INTACT (warm limestone), Col 2 FORTIFIED (reinforced bronze-banded bastions & proud "
            "trim), Col 3 CANNIBALIZED (stripped roofs, missing timber beams, cold cracked rubble). ROW 1 Foundry Quarter "
            "(smelting furnaces & brick chimneys). ROW 2 House of Tablets (archive chambers & clay kiln shelves). ROW 3 Harbor "
            "Quay (stone dock basins, verdigris water & jetties). ZERO text, pure #00FF00 gaps."
        ),
        "qa": "Fortified clearly stronger/brighter than Intact; Cannibalized unmistakably stripped/ruined.",
    },
    {
        "id": "L3B_B04",
        "title": "Citadel Districts Set B & Act IV Iron Rebirth Crests",
        "filename": "L3B_B04_districts_set_b_and_rebirth_3x3.png",
        "aspect": "1:1",
        "grid": "3×3 Grid (#00FF00)",
        "attach": "anchor_04_decrees_court_medallions.jpg",
        "assets": "DST-04 (Royal Terraces ×3), DST-05 (Envoy Hall ×3), RBT-01 (3 Iron Rebirth Medallions)",
        "prompt": (
            "Clean game asset sheet matching anchor_04, on solid pure green #00FF00 background, wide spacing, 3×3 grid, "
            "45° top-left sunlight. Rows 1–2 architectural square relief tiles (Col 1 INTACT, Col 2 FORTIFIED bronze-banded, "
            "Col 3 CANNIBALIZED stripped rubble): ROW 1 Royal Terraces (irrigated stepped stone gardens with olive trees & "
            "granaries). ROW 2 Envoy Hall (pillared diplomatic courtyard & reception colonnade). ROW 3 glowing golden-iron "
            "round Act IV Iron Rebirth monument crests: (7) Alphabet Revival (carved phonetic reed scroll in sunburst), "
            "(8) Iron Trade League (interlocked iron ring & ship prow), (9) Citadel Renaissance (rebuilt golden gate rising "
            "from ash). ZERO text, pure #00FF00 gaps."
        ),
        "qa": "Exact tile match with L3B_B03 • Glowing golden-iron crest finish distinct from aged bronze.",
    },
    {
        "id": "L3B_B05",
        "title": "4 Kingdom Seat-of-Power Title Relief Plaques",
        "filename": "L3B_B05_kingdom_plaques_2x2.png",
        "aspect": "1:1",
        "grid": "2×2 Grid (#00FF00)",
        "attach": "anchor_01_title_chamber.jpg",
        "assets": "KNG-01 (Ugarit, Hattusa, Egypt, Alashiya Title Plaques)",
        "prompt": (
            "Clean game UI plaque sheet matching the 4 scalloped carved-limestone kingdom plaques in anchor_01, on solid "
            "pure green #00FF00 background, wide margins, 2×2 grid, flat front-facing view, 45° top-left lighting. Leave the "
            "lower narrow caption strip BLANK limestone (no letters baked in!). Top-left UGARIT: coastal stone harbor walls, "
            "bronze-trimmed square-sail merchant ship & calm verdigris bay. Top-right HATTUSA: monumental Hittite Lion Gate "
            "carved in pale limestone flanked by highland rock. Bottom-left EGYPT: golden sandstone temple pylon flanked by "
            "green palms reflecting in blue Nile water. Bottom-right ALASHIYA: red-ochre mountain copper mine portal with "
            "stacked glowing ox-hide ingots. ZERO text, ZERO labels, pure #00FF00 gaps."
        ),
        "qa": "Blank bottom stone strip for crisp dynamic React typography • Gorgeous museum relief color accents.",
    },
    {
        "id": "L3B_B06",
        "title": "8 Royal Cylinder Seal Medallions",
        "filename": "L3B_B06_cylinder_seal_medallions_4x2.png",
        "aspect": "16:9",
        "grid": "4×2 Grid (#00FF00)",
        "attach": "anchor_04_decrees_court_medallions.jpg",
        "assets": "KNG-02 (Ugarit, Hattusa, Egypt, Alashiya, Carchemish, Sea Peoples, Scribe, Foundry)",
        "prompt": (
            "Clean game emblem sheet on solid pure green #00FF00 background, wide spacing, 4 columns × 2 rows, strictly flat "
            "top-down view, embossed circular wax/stone royal seals (NO letters!). Row 1: (1) Ugarit — Afghan lapis seal with "
            "gold Ba'al lightning spear & anchor; (2) Hattusa — crimson hematite seal with gold winged solar disk; (3) Egypt — "
            "burnished gold seal with lapis winged scarab cartouche; (4) Alashiya — fired terracotta seal with Cypriot copper "
            "ox-hide ingot & trident. Row 2: (5) Carchemish — verdigris seal with carved lion & river wave; (6) Sea Peoples — "
            "obsidian seal with orange horned helmet & ship prow; (7) Scribe Archive — pale limestone seal with reed stylus & "
            "tablet; (8) Royal Foundry — dark bronze seal with anvil & flame. ZERO text, pure #00FF00 gaps."
        ),
        "qa": "Crisp high-contrast emblems legible down to 30×30px inside the Top Archive Bar & dispatch tabs.",
    },
    {
        "id": "L3B_B07",
        "title": "Eclipse Omen Wax Seals & Campaign Horizon Bronze Dial",
        "filename": "L3B_B07_omens_and_horizon_dial_3x2.png",
        "aspect": "16:9",
        "grid": "3×2 Grid (#00FF00)",
        "attach": "anchor_01_title_chamber.jpg",
        "assets": "KNG-03 (4 Eclipse Omen wax seals) + KNG-04 (Horizon Bronze Dial + Pointer Hand)",
        "prompt": (
            "Clean game UI sheet on solid pure green #00FF00 background, wide spacing, 3 columns × 2 rows, flat top-down "
            "orthographic view, 45° top-left light. Four dark obsidian-and-hematite scalloped wax Eclipse Omen seals (NO text!): "
            "(1) Scribe Plague — cracked stylus & locust wing; (2) Great Tremor — shattered temple column splitting in two; "
            "(3) Tin Embargo — severed caravan chain & crossed ingot; (4) Historical Ugarit Ironman — burning kiln framed by "
            "an eclipse ring. Remaining 2 slots: (5) Engraved circular antique bronze-and-verdigris Campaign Horizon dial divided "
            "into 3 clean stone arc segments (no numbers/text); (6) Ornate cast-bronze rotating clock pointer arrow with rivet hub. "
            "ZERO text, pure #00FF00 gaps."
        ),
        "qa": "Dial cleanly divided into 3 even sectors (6y / 12y / 24y) • Separate pointer ready to rotate via CSS.",
    },
    {
        "id": "L3B_B08",
        "title": "4 Planned DLC Expansion Teaser Crests",
        "filename": "L3B_B08_dlc_expansion_crests_2x2.png",
        "aspect": "1:1",
        "grid": "2×2 Grid (#00FF00)",
        "attach": "anchor_07_epilogue_excavation.jpg",
        "assets": "DLC-01 (Oars of the Sea, Ashes of the Aegean, Eastern Gate, Phoenician Dawn)",
        "prompt": (
            "Clean game emblem sheet on solid pure green #00FF00 background, wide margins, 2×2 grid, flat front-facing carved "
            "museum medallion crests in aged bronze & stone (NO text!). Top-left 'Oars of the Sea': crossed dark oars, horned "
            "shield & ocean wave. Top-right 'Ashes of the Aegean': Mycenaean Lion Gate arch dusted with swirling grey embers "
            "& broken pottery jar. Bottom-left 'Eastern Gate': Mesopotamian ziggurat flanked by caravan mules & gleaming tin "
            "bar. Bottom-right 'Phoenician Dawn': rising golden sun behind a sleek cedar ship & purple murex shell spiral. "
            "ZERO text, ZERO badges, pure #00FF00 gaps."
        ),
        "qa": "Each DLC crest evokes a distinct civilization & writing era • Crisp bronze framing.",
    },
    {
        "id": "L3B_B09",
        "title": "5 Phase-4 Engraved Bronze Tactical Stance Shields",
        "filename": "L3B_B09_stance_shields_3x2.png",
        "aspect": "16:9",
        "grid": "3×2 Grid (#00FF00)",
        "attach": "anchor_05_reckoning_kiln.jpg",
        "assets": "EVT-06 (Sally Forth, Harbor Chains, Settle Federates, Bribe & Divert, Brace Gates + Empty Socket)",
        "prompt": (
            "Clean game UI button sheet matching the heavy circular shields in anchor_05, on solid pure green #00FF00 "
            "background, wide margins, 3 columns × 2 rows, flat front-facing orthographic view, 45° top-left sunlight. "
            "Engraved cast-bronze & dark-obsidian round tactical shields with embossed emblems (NO text!): (1) Sally Forth — "
            "crossed bronze swords over leaping flame; (2) Harbor Chains — heavy forged harbor chain looped over a stone shield; "
            "(3) Settle Federates — olive branch entwined with a treaty ring; (4) Bribe & Divert — bulging leather pouch spilling "
            "silver coins; (5) Brace Behind Gates — barred bronze fortress gate reinforced by spears; (6) Empty hammered-bronze "
            "locked shield socket. ZERO text, pure #00FF00 gaps."
        ),
        "qa": "Matches anchor_05 shield heft & contrast • Instantly readable icons for Phase 4 choices.",
    },
]


def build_playbook(
    out_filename: str,
    lane_code: str,
    title: str,
    account: str,
    total_prompts: str,
    est_time: str,
    inbox_folder: str,
    scope_summary: str,
    anchors: Sequence[tuple[str, str]],
    batches: Sequence[dict],
) -> Path:
    doc = setup_document(title)
    add_cover_banner(doc, lane_code, title, account, total_prompts, est_time, inbox_folder, scope_summary)
    add_style_lock_section(doc, anchors)
    add_tracking_table(doc, batches)
    add_prompt_cards(doc, batches)

    out_path = OUT_DIR / out_filename
    doc.save(str(out_path))
    return out_path


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    generated = [
        build_playbook(
            "Lane1_ProA_Backdrops_And_Events.docx",
            "LANE 1  •  GEMINI PRO #1",
            "Backdrops, Kingdom Desks & Crisis Reliefs",
            "Gemini Pro Account A",
            "14 Core + 1 Bonus 21:9",
            "~30 min",
            "art-inbox/lane1/",
            "Produces all remaining clean 16:9 1440p (2560×1440) background plates, 5 kingdom/era desk variants, 3 missing Phase-4 Crisis Reliefs, and 6 Dispatch header relief banners. Optional 21:9 (3440×1440) bonus pass included at the end.",
            LANE1_ANCHORS,
            LANE1_BATCHES,
        ),
        build_playbook(
            "Lane2_ProB_UI_Chrome_Buttons_Resources.docx",
            "LANE 2  •  GEMINI PRO #2",
            "9-Slice UI Chrome, Buttons, Resources & FX",
            "Gemini Pro Account B",
            "15 Batch Sheets",
            "~35 min",
            "art-inbox/lane2/",
            "Replaces every remaining HTML box and CSS shape with sculpted limestone, wet-clay, wax, and bronze assets: 9-slice frames, buttons, levers, cylinder rollers, 6 resources (×3 states), 5 pillars (×4 tiers), crucible/bellows/arks, decay masks, and additive FX.",
            LANE2_ANCHORS,
            LANE2_BATCHES,
        ),
        build_playbook(
            "Lane3A_Ultra_Map_Cities_And_Units.docx",
            "LANE 3A  •  GEMINI ULTRA (TAB A)",
            "Map Cities (4 States), Units, Raiders & Compass",
            "Gemini Ultra — Tab A",
            "9 Batch Sheets",
            "~25 min",
            "art-inbox/lane3a/",
            "Produces all 7 Eastern Mediterranean city miniatures at the locked 12°–15° diorama tilt across 4 damage states (28 total citadels), plus player fleets/chariots/trade caravans, Exodus Ark, 5 Sea Peoples raiders, hazard pins, and brass compass rose.",
            LANE3A_ANCHORS,
            LANE3A_BATCHES,
        ),
        build_playbook(
            "Lane3B_Ultra_Court_Districts_And_Seals.docx",
            "LANE 3B  •  GEMINI ULTRA (TAB B)",
            "Royal Court Medallions, Districts, Seals & Shields",
            "Gemini Ultra — Tab B",
            "9 Batch Sheets",
            "~25 min",
            "art-inbox/lane3b/",
            "Produces all 5 Royal Court Ministers (×3 loyalty moods) locked to carved limestone coin-relief medallions, 5 Citadel Districts (×3 states), Act IV Iron Rebirth crests, 4 Kingdom plaques, 8 Royal Cylinder Seals, Eclipse Omens, DLC teaser crests, and 5 Phase-4 Tactical Stance Shields.",
            LANE3B_ANCHORS,
            LANE3B_BATCHES,
        ),
    ]

    for p in generated:
        size_mb = p.stat().st_size / (1024 * 1024)
        print(f"Generated {p.relative_to(ROOT)} ({size_mb:.2f} MB)")


if __name__ == "__main__":
    main()
