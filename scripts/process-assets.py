#!/usr/bin/env python3
"""AGY 2.5D Asset Processor for The Last Kiln (pure Pillow, zero extra deps).

Subcommands:
  backdrop: Resample a 16:9 clean plate to 2560x1440 WebP (optional 3440x1440
            21:9 bonus plate + PNG master) and compute a 2.5D tangent-space
            normal map (*_normal.webp) for real-time WebGL2 kiln lighting.
  sheet:    Slice a contact sheet grid (C x R), extract smooth alpha from chroma
            green (#00FF00), pure black (#000000), or flat white (#FFFFFF) with
            edge spill suppression, trim + pad, resize, and save transparent WebP.
"""

from __future__ import annotations

import argparse
import math
from pathlib import Path

from PIL import Image, ImageFilter


def generate_normal_map(img: Image.Image, out_size=(1280, 720), strength: float = 2.6) -> Image.Image:
    """Derive a tangent-space normal map from diffuse luminance via Sobel gradients."""
    gray = img.convert("L").resize(out_size, Image.Resampling.LANCZOS)
    gray = gray.filter(ImageFilter.GaussianBlur(radius=0.6))
    w, h = gray.size
    src = gray.load()
    normal = Image.new("RGB", (w, h))
    dst = normal.load()

    for y in range(h):
        ym = y - 1 if y > 0 else 0
        yp = y + 1 if y < h - 1 else h - 1
        for x in range(w):
            xm = x - 1 if x > 0 else 0
            xp = x + 1 if x < w - 1 else w - 1

            tl = src[xm, ym]
            tc = src[x, ym]
            tr = src[xp, ym]
            ml = src[xm, y]
            mr = src[xp, y]
            bl = src[xm, yp]
            bc = src[x, yp]
            br = src[xp, yp]

            gx = ((tr + 2 * mr + br) - (tl + 2 * ml + bl)) / 255.0 * strength
            gy = ((bl + 2 * bc + br) - (tl + 2 * tc + tr)) / 255.0 * strength
            nx = -gx
            ny = -gy
            nz = 1.0
            inv_len = 1.0 / math.sqrt(nx * nx + ny * ny + nz * nz)
            dst[x, y] = (
                int(max(0, min(255, (nx * inv_len * 0.5 + 0.5) * 255.0))),
                int(max(0, min(255, (ny * inv_len * 0.5 + 0.5) * 255.0))),
                int(max(0, min(255, (nz * inv_len * 0.5 + 0.5) * 255.0))),
            )
    return normal


def cmd_backdrop(args: argparse.Namespace) -> None:
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    img = Image.open(args.input).convert("RGB")
    w, h = img.size

    # Center-crop cleanly to 16:9 if input differs slightly
    target_ratio = 16.0 / 9.0
    curr_ratio = w / h
    if abs(curr_ratio - target_ratio) > 0.01:
        if curr_ratio > target_ratio:
            new_w = round(h * target_ratio)
            left = (w - new_w) // 2
            img = img.crop((left, 0, left + new_w, h))
        else:
            new_h = round(w / target_ratio)
            top = (h - new_h) // 2
            img = img.crop((0, top, w, top + new_h))

    qhd = img.resize((2560, 1440), Image.Resampling.LANCZOS).filter(
        ImageFilter.UnsharpMask(radius=0.9, percent=55, threshold=2)
    )
    webp_path = out_dir / f"{args.name}_1440p.webp"
    qhd.save(webp_path, format="WEBP", quality=args.quality, method=6)
    print(f"Saved {webp_path} ({qhd.size[0]}x{qhd.size[1]}, {webp_path.stat().st_size // 1024} KB)")

    if args.save_png:
        png_path = out_dir / f"{args.name}_1440p.png"
        qhd.save(png_path, format="PNG", optimize=True)
        print(f"Saved {png_path} ({png_path.stat().st_size // 1024} KB)")

    normal = generate_normal_map(qhd, out_size=(1280, 720), strength=args.normal_strength)
    normal_path = out_dir / f"{args.name}_normal.webp"
    normal.save(normal_path, format="WEBP", quality=85, method=6)
    print(f"Saved {normal_path} ({normal.size[0]}x{normal.size[1]}, {normal_path.stat().st_size // 1024} KB)")

    if args.ultrawide:
        uw_h = round(img.width * 1440 / 3440)
        top = max(0, (img.height - uw_h) // 2)
        uw = img.crop((0, top, img.width, top + uw_h)).resize((3440, 1440), Image.Resampling.LANCZOS)
        uw_path = out_dir / f"{args.name}_3440x1440.webp"
        uw.save(uw_path, format="WEBP", quality=args.quality, method=6)
        print(f"Saved {uw_path} ({uw.size[0]}x{uw.size[1]}, {uw_path.stat().st_size // 1024} KB)")


def _is_chroma_green(r: int, g: int, b: int) -> bool:
    return g > 95 and (g - max(r, b)) > 52


def _is_pure_green_hole(r: int, g: int, b: int) -> bool:
    return g > 165 and (g - max(r, b)) > 110


def extract_alpha(cell: Image.Image, chroma: str) -> Image.Image:
    if chroma == "none":
        return cell.convert("RGBA")

    rgba = cell.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    if chroma == "green":
        from collections import deque

        bg = bytearray(w * h)
        q: deque[tuple[int, int]] = deque()

        # Seed BFS from all 4 cell borders + any enclosed pure neon-green holes (e.g. handle loops)
        for x in range(w):
            for y in (0, h - 1):
                r, g, b, _ = px[x, y]
                if _is_chroma_green(r, g, b):
                    idx = y * w + x
                    if not bg[idx]:
                        bg[idx] = 1
                        q.append((x, y))
        for y in range(h):
            for x in (0, w - 1):
                r, g, b, _ = px[x, y]
                if _is_chroma_green(r, g, b):
                    idx = y * w + x
                    if not bg[idx]:
                        bg[idx] = 1
                        q.append((x, y))
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                r, g, b, _ = px[x, y]
                if _is_pure_green_hole(r, g, b):
                    idx = y * w + x
                    if not bg[idx]:
                        bg[idx] = 1
                        q.append((x, y))

        while q:
            cx, cy = q.popleft()
            for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                if 0 <= nx < w and 0 <= ny < h:
                    nidx = ny * w + nx
                    if not bg[nidx]:
                        r, g, b, _ = px[nx, ny]
                        if _is_chroma_green(r, g, b):
                            bg[nidx] = 1
                            q.append((nx, ny))

        # Apply alpha=0 to keyed background, and soft-feather + despill ONLY the 2px boundary ring
        for y in range(h):
            row_off = y * w
            for x in range(w):
                if bg[row_off + x]:
                    px[x, y] = (0, 0, 0, 0)
                    continue
                # Check 4-neighbors for background adjacency (1px ring)
                near_bg = (
                    (x > 0 and bg[row_off + x - 1])
                    or (x + 1 < w and bg[row_off + x + 1])
                    or (y > 0 and bg[row_off - w + x])
                    or (y + 1 < h and bg[row_off + w + x])
                )
                if near_bg:
                    r, g, b, _ = px[x, y]
                    excess = g - max(r, b)
                    if excess > 14:
                        t = max(0.0, min(1.0, (58 - excess) / 44.0))
                        new_g = min(g, int(max(r, b) * 1.03))
                        px[x, y] = (r, new_g, b, int(255 * t))
                    elif excess > 4:
                        new_g = min(g, max(r, b) + 4)
                        px[x, y] = (r, new_g, b, 255)
        return rgba

    for y in range(h):
        for x in range(w):
            r, g, b, _ = px[x, y]
            if chroma == "black":
                lum = max(r, g, b)
                px[x, y] = (r, g, b, lum)
            elif chroma == "white":
                min_c = min(r, g, b)
                sat = max(r, g, b) - min_c
                if min_c > 235 and sat < 18:
                    px[x, y] = (0, 0, 0, 0)
                elif min_c > 205 and sat < 28:
                    t = (235 - min_c) / 30.0
                    px[x, y] = (r, g, b, int(max(0, min(255, t * 255))))
                else:
                    px[x, y] = (r, g, b, 255)
    return rgba


def find_smart_splits(sheet: Image.Image, count: int, axis: str) -> list[int]:
    """Find optimal green-gutter split coordinates near uniform grid boundaries."""
    w, h = sheet.size
    length = w if axis == "x" else h
    if count <= 1:
        return [0, length]

    px = sheet.load()
    step = 2
    # Compute fraction of chroma-green pixels along each scanline
    green_frac = []
    if axis == "x":
        for x in range(w):
            tot = 0
            grn = 0
            for y in range(0, h, step):
                r, g, b = px[x, y]
                tot += 1
                if _is_chroma_green(r, g, b):
                    grn += 1
            green_frac.append(grn / max(1, tot))
    else:
        for y in range(h):
            tot = 0
            grn = 0
            for x in range(0, w, step):
                r, g, b = px[x, y]
                tot += 1
                if _is_chroma_green(r, g, b):
                    grn += 1
            green_frac.append(grn / max(1, tot))

    splits = [0]
    search_radius = max(12, int(length / count * 0.42))
    for i in range(1, count):
        nom = round(i * length / count)
        lo = max(splits[-1] + 16, nom - search_radius)
        hi = min(length - 16, nom + search_radius)
        if lo >= hi:
            splits.append(nom)
            continue
        best_val = max(green_frac[lo:hi])
        if best_val < 0.85:
            splits.append(nom)
            continue
        # Pick the midpoint of the widest contiguous pure-green band near best_val
        thresh = max(0.95, best_val - 0.02)
        best_band = (nom, nom)
        cur_start = None
        for idx in range(lo, hi):
            if green_frac[idx] >= thresh:
                if cur_start is None:
                    cur_start = idx
            else:
                if cur_start is not None:
                    if (idx - cur_start) > (best_band[1] - best_band[0]):
                        best_band = (cur_start, idx)
                    cur_start = None
        if cur_start is not None and (hi - cur_start) > (best_band[1] - best_band[0]):
            best_band = (cur_start, hi)
        splits.append((best_band[0] + best_band[1]) // 2)
    splits.append(length)
    return splits


def trim_and_fit(rgba: Image.Image, target_w: int, target_h: int, pad_ratio: float = 0.06, full_bleed: bool = False) -> Image.Image:
    if full_bleed:
        cw, ch = rgba.size
        target_ratio = target_w / target_h
        curr_ratio = cw / ch
        if abs(curr_ratio - target_ratio) > 0.01:
            if curr_ratio > target_ratio:
                new_w = round(ch * target_ratio)
                left = (cw - new_w) // 2
                rgba = rgba.crop((left, 0, left + new_w, ch))
            else:
                new_h = round(cw / target_ratio)
                top = (ch - new_h) // 2
                rgba = rgba.crop((0, top, cw, top + new_h))
        return rgba.resize((target_w, target_h), Image.Resampling.LANCZOS)

    bbox = rgba.getbbox()
    if bbox:
        rgba = rgba.crop(bbox)
    cw, ch = rgba.size
    inner_w = max(1, int(target_w * (1.0 - 2 * pad_ratio)))
    inner_h = max(1, int(target_h * (1.0 - 2 * pad_ratio)))
    scale = min(inner_w / cw, inner_h / ch)
    nw = max(1, round(cw * scale))
    nh = max(1, round(ch * scale))
    resized = rgba.resize((nw, nh), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
    canvas.paste(resized, ((target_w - nw) // 2, (target_h - nh) // 2), resized)
    return canvas


def cmd_sheet(args: argparse.Namespace) -> None:
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    sheet = Image.open(args.input).convert("RGB")
    sw, sh = sheet.size
    names = [n.strip() for n in args.names.split(",") if n.strip()]
    target_w, target_h = (int(v) for v in args.size.lower().split("x"))

    if args.chroma == "green" and (args.cols > 1 or args.rows > 1):
        xs = find_smart_splits(sheet, args.cols, "x")
        ys = find_smart_splits(sheet, args.rows, "y")
    else:
        xs = [round(c * sw / args.cols) for c in range(args.cols + 1)]
        ys = [round(r * sh / args.rows) for r in range(args.rows + 1)]

    idx = 0
    for r in range(args.rows):
        for c in range(args.cols):
            if idx >= len(names):
                break
            box = (xs[c], ys[r], xs[c + 1], ys[r + 1])
            cell = sheet.crop(box)
            keyed = extract_alpha(cell, args.chroma)
            fitted = trim_and_fit(keyed, target_w, target_h, full_bleed=(args.chroma == "none"))
            out_path = out_dir / f"{names[idx]}.webp"
            fitted.save(out_path, format="WEBP", quality=args.quality, method=6)
            print(f"Saved {out_path} ({target_w}x{target_h}, {out_path.stat().st_size // 1024} KB)")
            idx += 1


def main() -> None:
    parser = argparse.ArgumentParser(description="The Last Kiln 2.5D Asset Processor")
    sub = parser.add_subparsers(dest="cmd", required=True)

    pb = sub.add_parser("backdrop", help="Resize clean plate to 2560x1440 WebP + 2.5D normal map")
    pb.add_argument("input", help="Source 16:9 clean plate image")
    pb.add_argument("--name", required=True, help="Output base name (e.g. bg_01_title)")
    pb.add_argument("--out", default="packages/client/src/assets/backdrops", help="Output directory")
    pb.add_argument("--quality", type=int, default=88, help="WebP quality (default 88)")
    pb.add_argument("--normal-strength", type=float, default=2.6, help="Sobel normal strength")
    pb.add_argument("--save-png", action="store_true", help="Also save 2560x1440 PNG master")
    pb.add_argument("--ultrawide", action="store_true", help="Also emit 3440x1440 21:9 crop")
    pb.set_defaults(func=cmd_backdrop)

    ps = sub.add_parser("sheet", help="Slice contact sheet into transparent WebP sprites")
    ps.add_argument("input", help="Source contact sheet image")
    ps.add_argument("--cols", type=int, required=True)
    ps.add_argument("--rows", type=int, required=True)
    ps.add_argument("--chroma", choices=["green", "black", "white", "none"], default="green")
    ps.add_argument("--names", required=True, help="Comma-separated output asset names")
    ps.add_argument("--size", default="256x256", help="Target WxH (e.g. 220x220)")
    ps.add_argument("--out", required=True, help="Output directory")
    ps.add_argument("--quality", type=int, default=90, help="WebP quality (default 90)")
    ps.set_defaults(func=cmd_sheet)

    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
