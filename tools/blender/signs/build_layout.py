"""Generate vector outlines, neon tube paths, painted fills, and layout JSON for 52 night-market signs."""
import json
import math
import os
import re
from pathlib import Path

import numpy as np
import shapely
from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw
from shapely.affinity import scale as sh_scale, translate as sh_translate
from shapely.geometry import LineString, MultiPolygon, Polygon
from shapely.ops import unary_union
from skimage.morphology import skeletonize
import uharfbuzz as hb

ROOT = Path(__file__).resolve().parent
FONTS_DIR = ROOT / "fonts"
OUT_JSON = ROOT / "layout_data.json"
PREVIEW_PNG = Path(
    "/private/tmp/claude-501/-Users-dap711--t3-scratch-2026-12-23-build-a-gta-6-type-783cc5ca/"
    "1ab8d846-1741-4b65-a74e-6637921efeef/scratchpad/signs_preview_2d.png"
)

SHEET_W, SHEET_H = 4096, 4096

FONT_FILES = {
    "kumar": ("KumarOne-Regular.ttf", {}),
    "mogra": ("Mogra-Regular.ttf", {}),
    "shrikhand": ("Shrikhand-Regular.ttf", {}),
    "farsan": ("Farsan-Regular.ttf", {}),
    "baloo": ("BalooBhai2-VF.ttf", {"wght": 800}),
    "baloo_med": ("BalooBhai2-VF.ttf", {"wght": 600}),
    "bungee": ("Bungee-Regular.ttf", {}),
    "bebas": ("BebasNeue-Regular.ttf", {}),
    "limelight": ("Limelight-Regular.ttf", {}),
    "pacifico": ("Pacifico-Regular.ttf", {}),
    "monoton": ("Monoton-Regular.ttf", {}),
    "oswald": ("Oswald-VF.ttf", {"wght": 700}),
}

# Cache instantiated fontTools fonts + HarfBuzz fonts
_FONT_CACHE = {}


def load_font(key):
    if key in _FONT_CACHE:
        return _FONT_CACHE[key]
    fname, variations = FONT_FILES[key]
    path = FONTS_DIR / fname
    raw = path.read_bytes()
    if variations:
        # Instantiate variable font cleanly for consistent glyph outlines & shaping
        from fontTools.varLib import instancer
        import io
        ft_var = TTFont(io.BytesIO(raw))
        ft = instancer.instantiateVariableFont(ft_var, variations, inplace=False)
        buf = io.BytesIO()
        ft.save(buf)
        raw = buf.getvalue()
        ft = TTFont(io.BytesIO(raw))
    else:
        ft = TTFont(str(path))
    hb_face = hb.Face(raw)
    hb_font = hb.Font(hb_face)
    upem = ft["head"].unitsPerEm
    hb_font.scale = (upem, upem)
    glyph_set = ft.getGlyphSet()
    cmap = ft.getBestCmap()
    os2 = ft["OS/2"]
    cap_h = getattr(os2, "sCapHeight", int(upem * 0.72)) or int(upem * 0.72)
    hhea = ft["hhea"]
    res = {
        "ft": ft,
        "hb": hb_font,
        "glyph_set": glyph_set,
        "cmap": cmap,
        "upem": upem,
        "cap_h": cap_h,
        "asc": hhea.ascent,
        "desc": hhea.descent,
    }
    _FONT_CACHE[key] = res
    return res


def hex_to_rgb(h):
    h = h.lstrip("#")
    return [int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4)]


class PolylinePen(BasePen):
    """Flatten glyph outline curves into dense polylines."""

    def __init__(self, glyph_set, steps=10):
        super().__init__(glyph_set)
        self.contours = []
        self.cur = []
        self.steps = steps

    def _moveTo(self, p0):
        if len(self.cur) >= 3:
            self.contours.append(self.cur)
        self.cur = [p0]

    def _lineTo(self, p1):
        self.cur.append(p1)

    def _qCurveToOne(self, p1, p2):
        p0 = self.cur[-1]
        for i in range(1, self.steps + 1):
            t = i / self.steps
            mt = 1.0 - t
            x = mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0]
            y = mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1]
            self.cur.append((x, y))

    def _curveToOne(self, p1, p2, p3):
        p0 = self.cur[-1]
        for i in range(1, self.steps + 1):
            t = i / self.steps
            mt = 1.0 - t
            x = mt**3 * p0[0] + 3 * mt**2 * t * p1[0] + 3 * mt * t**2 * p2[0] + t**3 * p3[0]
            y = mt**3 * p0[1] + 3 * mt**2 * t * p1[1] + 3 * mt * t**2 * p2[1] + t**3 * p3[1]
            self.cur.append((x, y))

    def _closePath(self):
        if len(self.cur) >= 3:
            if self.cur[0] != self.cur[-1]:
                self.cur.append(self.cur[0])
            self.contours.append(self.cur)
        self.cur = []

    def _endPath(self):
        if len(self.cur) >= 3:
            self.contours.append(self.cur)
        self.cur = []


def contours_to_multipolygon(contours):
    """Build valid shapely geometry from glyph contours using nesting-depth parity (even-odd)."""
    polys = []
    for c in contours:
        if len(c) < 4:
            continue
        p = Polygon(c)
        if not p.is_valid:
            p = p.buffer(0)
        if p.is_empty:
            continue
        if p.geom_type == "Polygon":
            if abs(p.area) > 1e-4:
                polys.append(p)
        elif p.geom_type == "MultiPolygon":
            for sp in p.geoms:
                if abs(sp.area) > 1e-4:
                    polys.append(sp)
    if not polys:
        return MultiPolygon([])
    # Sort largest first so parents come before holes
    polys.sort(key=lambda p: p.area, reverse=True)
    # Build even-odd result via symmetric difference of all contours
    res = polys[0]
    for p in polys[1:]:
        res = res.symmetric_difference(p)
    if not res.is_valid:
        res = res.buffer(0)
    return res


def is_gujarati_char(ch):
    cp = ord(ch)
    return (0x0A80 <= cp <= 0x0AFF) or ch in ("\u200c", "\u200d")


def split_script_runs(text):
    """Split text into contiguous runs of (is_gujarati, substring)."""
    runs = []
    cur = []
    cur_gu = None
    for ch in text:
        if is_gujarati_char(ch):
            g = True
        elif ch.isspace() or ch in "·—-!":
            g = cur_gu if cur_gu is not None else False
        else:
            g = False
        if cur_gu is None:
            cur_gu = g
            cur.append(ch)
        elif g == cur_gu:
            cur.append(ch)
        else:
            runs.append((cur_gu, "".join(cur)))
            cur_gu = g
            cur = [ch]
    if cur:
        runs.append((cur_gu, "".join(cur)))
    return runs


def shape_run(text, font_key, target_cap_px=100.0):
    """Shape a single-script string with HarfBuzz and return (MultiPolygon in y-down px, advance_px)."""
    f = load_font(font_key)
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    if any(is_gujarati_char(c) for c in text):
        buf.script = "Gujr"
        buf.language = "gu"
    hb.shape(f["hb"], buf, {"kern": True, "liga": True})

    # Scale factor: normalize by font cap height (or visual body height for Gujarati)
    s = target_cap_px / max(f["cap_h"], f["upem"] * 0.55)

    glyph_order = f["ft"].getGlyphOrder()
    gs = f["glyph_set"]

    # Collect per-glyph polygons in font units then translate
    x_cur = 0.0
    y_cur = 0.0
    all_geoms = []
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        gid = info.codepoint
        gname = glyph_order[gid]
        if gname in gs:
            pen = PolylinePen(gs, steps=9)
            gs[gname].draw(pen)
            gpoly = contours_to_multipolygon(pen.contours)
            if not gpoly.is_empty:
                gx = x_cur + pos.x_offset
                gy = y_cur + pos.y_offset
                gpoly = sh_translate(gpoly, xoff=gx, yoff=gy)
                # Flip Y (font y-up -> image y-down) and scale
                gpoly = sh_scale(gpoly, xfact=s, yfact=-s, origin=(0, 0))
                all_geoms.append(gpoly)
        x_cur += pos.x_advance
        y_cur += pos.y_advance

    if not all_geoms:
        return MultiPolygon([]), x_cur * s
    merged = unary_union(all_geoms)
    if not merged.is_valid:
        merged = merged.buffer(0)
    return merged, x_cur * s


def shape_mixed_line(text, gu_font, la_font, cap_px=100.0, gu_boost=1.08, gap_em=0.22):
    """Shape a line that may contain Gujarati + Latin runs, baseline-aligned, returning (geom, total_w)."""
    runs = split_script_runs(text)
    if len(runs) == 1:
        is_gu, sub = runs[0]
        fk = gu_font if is_gu else la_font
        sc = cap_px * (gu_boost if is_gu else 1.0)
        return shape_run(sub, fk, target_cap_px=sc)

    x_cursor = 0.0
    parts = []
    for i, (is_gu, sub) in enumerate(runs):
        s_clean = sub.strip()
        lead_sp = len(sub) - len(sub.lstrip())
        trail_sp = len(sub) - len(sub.rstrip())
        if lead_sp and i > 0:
            x_cursor += cap_px * gap_em * max(1, lead_sp)
        if s_clean:
            fk = gu_font if is_gu else la_font
            # Slightly larger cap for Gujarati so visual weight matches tall Latin caps
            sc = cap_px * (gu_boost if is_gu else 1.0)
            g, adv = shape_run(s_clean, fk, target_cap_px=sc)
            if not g.is_empty:
                g = sh_translate(g, xoff=x_cursor, yoff=0.0)
                parts.append(g)
            x_cursor += adv
        if trail_sp and i < len(runs) - 1:
            x_cursor += cap_px * gap_em * max(1, trail_sp)
        elif i < len(runs) - 1 and not trail_sp:
            x_cursor += cap_px * 0.34
    if not parts:
        return MultiPolygon([]), 0.0
    return unary_union(parts), x_cursor


def geom_to_polys_list(geom):
    """Convert shapely Polygon/MultiPolygon into list of {'ext': [[x,y],...], 'holes': [[[x,y],...],...]}."""
    out = []
    if geom.is_empty:
        return out
    geoms = [geom] if geom.geom_type == "Polygon" else list(getattr(geom, "geoms", []))
    for g in geoms:
        if g.geom_type != "Polygon" or g.area < 4.0:
            continue
        ext = [[round(x, 2), round(y, 2)] for x, y in g.exterior.coords]
        holes = [[[round(x, 2), round(y, 2)] for x, y in r.coords] for r in g.interiors if Polygon(r).area > 3.0]
        if len(ext) >= 4:
            out.append({"ext": ext, "holes": holes})
    return out


def chaikin_smooth(pts, closed=False, iters=2):
    pts = list(pts)
    if len(pts) < 3:
        return pts
    for _ in range(iters):
        if closed:
            src = pts[:-1] if pts[0] == pts[-1] else pts
            n = len(src)
            if n < 3:
                return pts
            nxt = []
            for i in range(n):
                p0 = src[i]
                p1 = src[(i + 1) % n]
                nxt.append((0.75 * p0[0] + 0.25 * p1[0], 0.75 * p0[1] + 0.25 * p1[1]))
                nxt.append((0.25 * p0[0] + 0.75 * p1[0], 0.25 * p0[1] + 0.75 * p1[1]))
            nxt.append(nxt[0])
            pts = nxt
        else:
            nxt = [pts[0]]
            for i in range(len(pts) - 1):
                p0 = pts[i]
                p1 = pts[i + 1]
                nxt.append((0.75 * p0[0] + 0.25 * p1[0], 0.75 * p0[1] + 0.25 * p1[1]))
                nxt.append((0.25 * p0[0] + 0.75 * p1[0], 0.25 * p0[1] + 0.75 * p1[1]))
            nxt.append(pts[-1])
            pts = nxt
    return pts


def simplify_path(pts, tol=1.0, closed=False):
    if len(pts) < 3:
        return pts
    ls = LineString(pts)
    ls = ls.simplify(tol, preserve_topology=False)
    coords = list(ls.coords)
    if closed and len(coords) >= 3 and coords[0] != coords[-1]:
        coords.append(coords[0])
    return coords


def skeleton_paths_from_geom(geom, res=2.0, spur_len=8.0, smooth_iters=2, simplify_tol=0.9):
    """Rasterize shapely geometry, skeletonize, prune short spurs, trace clean ordered polylines."""
    if geom.is_empty:
        return []
    minx, miny, maxx, maxy = geom.bounds
    pad = 8
    w = int(math.ceil((maxx - minx) * res)) + 2 * pad
    h = int(math.ceil((maxy - miny) * res)) + 2 * pad
    if w < 6 or h < 6 or w * h > 6_000_000:
        return []

    img = Image.new("L", (w, h), 0)
    draw = ImageDraw.Draw(img)

    def to_px(coords):
        return [((x - minx) * res + pad, (y - miny) * res + pad) for x, y in coords]

    geoms = [geom] if geom.geom_type == "Polygon" else list(getattr(geom, "geoms", []))
    # Also handle tiny dots (like Gujarati anusvara) directly as neat small circles so they never vanish
    dot_paths = []
    poly_for_skel = []
    for g in geoms:
        if g.geom_type != "Polygon":
            continue
        bx0, by0, bx1, by1 = g.bounds
        bw, bh = bx1 - bx0, by1 - by0
        if max(bw, bh) < 16 and g.area < 260 and len(g.interiors) == 0:
            c = g.centroid
            rr = max(2.2, min(bw, bh) * 0.34)
            ring = [
                (c.x + rr * math.cos(a), c.y + rr * math.sin(a))
                for a in [i * 2 * math.pi / 12 for i in range(13)]
            ]
            dot_paths.append({"pts": [[round(x, 2), round(y, 2)] for x, y in ring], "closed": True})
        else:
            poly_for_skel.append(g)

    for g in poly_for_skel:
        draw.polygon(to_px(g.exterior.coords), fill=255)
        for hole in g.interiors:
            draw.polygon(to_px(hole.coords), fill=0)

    arr = np.array(img) > 127
    if not arr.any():
        return dot_paths

    skel = skeletonize(arr)
    ys, xs = np.nonzero(skel)
    pixels = set(zip(ys.tolist(), xs.tolist()))
    if not pixels:
        return dot_paths

    def neighbors(p):
        y, x = p
        out = []
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                if dy == 0 and dx == 0:
                    continue
                q = (y + dy, x + dx)
                if q in pixels:
                    out.append(q)
        return out

    # Prune short spurs iteratively
    for _ in range(3):
        adj = {p: neighbors(p) for p in pixels}
        to_remove = set()
        endpoints = [p for p, ns in adj.items() if len(ns) == 1]
        for ep in endpoints:
            if ep in to_remove:
                continue
            chain = [ep]
            cur = ep
            prev = None
            while True:
                ns = [n for n in adj.get(cur, []) if n != prev and n not in to_remove]
                if len(ns) != 1:
                    break
                nxt = ns[0]
                if len(adj.get(nxt, [])) > 2:
                    if len(chain) < spur_len * res:
                        to_remove.update(chain)
                    break
                chain.append(nxt)
                prev, cur = cur, nxt
                if len(chain) >= spur_len * res:
                    break
        if not to_remove:
            break
        pixels -= to_remove

    if not pixels:
        return dot_paths

    adj = {p: neighbors(p) for p in pixels}
    visited_edges = set()

    def edge_key(a, b):
        return (a, b) if a < b else (b, a)

    paths = []
    # Start tracing from endpoints and junctions first
    starts = [p for p, ns in adj.items() if len(ns) != 2]
    for s in starts:
        for n in adj[s]:
            ek = edge_key(s, n)
            if ek in visited_edges:
                continue
            visited_edges.add(ek)
            chain = [s, n]
            prev, cur = s, n
            while True:
                if len(adj[cur]) != 2:
                    break
                nxt = [m for m in adj[cur] if m != prev]
                if not nxt:
                    break
                m = nxt[0]
                ek2 = edge_key(cur, m)
                if ek2 in visited_edges:
                    break
                visited_edges.add(ek2)
                chain.append(m)
                prev, cur = cur, m
            if len(chain) >= 3:
                paths.append((chain, False))

    # Trace remaining pure closed loops
    for p in list(pixels):
        for n in adj[p]:
            ek = edge_key(p, n)
            if ek in visited_edges:
                continue
            visited_edges.add(ek)
            chain = [p, n]
            prev, cur = p, n
            closed = False
            while True:
                nxt = [m for m in adj[cur] if m != prev and edge_key(cur, m) not in visited_edges]
                if not nxt:
                    if p in adj[cur] and len(chain) >= 6:
                        chain.append(p)
                        closed = True
                    break
                m = nxt[0]
                visited_edges.add(edge_key(cur, m))
                chain.append(m)
                prev, cur = cur, m
                if cur == p:
                    closed = True
                    break
            if len(chain) >= 5:
                paths.append((chain, closed))

    out = list(dot_paths)
    for chain, closed in paths:
        pts = [((x - pad) / res + minx, (y - pad) / res + miny) for (y, x) in chain]
        pts = simplify_path(pts, tol=simplify_tol, closed=closed)
        if len(pts) >= 2:
            if len(pts) >= 4:
                pts = chaikin_smooth(pts, closed=closed, iters=smooth_iters)
                pts = simplify_path(pts, tol=simplify_tol * 0.45, closed=closed)
            if closed and pts[0] != pts[-1]:
                pts.append(pts[0])
            out.append({"pts": [[round(x, 2), round(y, 2)] for x, y in pts], "closed": closed})
    return out


def inset_outline_paths(geom, inset_px=3.0, simplify_tol=0.8):
    """For thick letters: inset polygon cleanly, falling back to exact outline if thinning breaks a bridge/hairline."""
    if geom.is_empty:
        return []
    geoms = [geom] if geom.geom_type == "Polygon" else list(getattr(geom, "geoms", []))
    paths = []
    for g in geoms:
        if g.geom_type != "Polygon" or g.area < 12.0:
            continue
        ig = g
        if inset_px > 0.1:
            cand = g.buffer(-inset_px, join_style=1, resolution=8)
            cand_parts = [cand] if cand.geom_type == "Polygon" else list(getattr(cand, "geoms", []))
            cand_parts = [p for p in cand_parts if p.geom_type == "Polygon" and p.area >= 4.0]
            # Check connectivity, area, holes, AND bounding-box retention (catches eroded hairlines on Art Deco fonts like Limelight)
            gx0, gy0, gx1, gy1 = g.bounds
            cx0, cy0, cx1, cy1 = cand.bounds if not cand.is_empty else (0, 0, 0, 0)
            lost_bbox = (cx1 - cx0) < (gx1 - gx0) - inset_px * 2.6 or (cy1 - cy0) < (gy1 - gy0) - inset_px * 2.6
            if (
                cand.is_empty
                or len(cand_parts) > 1
                or cand.area < g.area * 0.48
                or len(cand_parts[0].interiors) < len(g.interiors)
                or lost_bbox
            ):
                ig = g
            else:
                ig = cand
        sub_geoms = [ig] if ig.geom_type == "Polygon" else list(getattr(ig, "geoms", []))
        for sg in sub_geoms:
            if sg.geom_type != "Polygon" or sg.area < 6.0:
                continue
            ext = simplify_path(list(sg.exterior.coords), tol=simplify_tol, closed=True)
            if len(ext) >= 4:
                paths.append({"pts": [[round(x, 2), round(y, 2)] for x, y in ext], "closed": True})
            for hole in sg.interiors:
                hp = Polygon(hole)
                if hp.area > 30.0:
                    hc = simplify_path(list(hole.coords), tol=simplify_tol, closed=True)
                    if len(hc) >= 4:
                        paths.append({"pts": [[round(x, 2), round(y, 2)] for x, y in hc], "closed": True})
    return paths


def fit_and_center(geom, cx, cy, max_w, max_h):
    if geom.is_empty:
        return geom, 1.0
    minx, miny, maxx, maxy = geom.bounds
    gw = max(maxx - minx, 1e-3)
    gh = max(maxy - miny, 1e-3)
    sc = min(max_w / gw, max_h / gh)
    g = sh_scale(geom, xfact=sc, yfact=sc, origin=(minx, miny))
    nx0, ny0, nx1, ny1 = g.bounds
    g = sh_translate(g, xoff=cx - 0.5 * (nx0 + nx1), yoff=cy - 0.5 * (ny0 + ny1))
    return g, sc


def build_rect_border(x0, y0, x1, y1, r=18.0, segs=8):
    """Rounded rectangle closed path."""
    pts = []
    corners = [
        (x1 - r, y0 + r, -math.pi / 2, 0.0),
        (x1 - r, y1 - r, 0.0, math.pi / 2),
        (x0 + r, y1 - r, math.pi / 2, math.pi),
        (x0 + r, y0 + r, math.pi, 3 * math.pi / 2),
    ]
    for cx, cy, a0, a1 in corners:
        for i in range(segs + 1):
            a = a0 + (a1 - a0) * (i / segs)
            pts.append([round(cx + r * math.cos(a), 2), round(cy + r * math.sin(a), 2)])
    pts.append(pts[0])
    return {"pts": pts, "closed": True}


def build_bulb_positions(x0, y0, x1, y1, spacing=36.0):
    """Evenly spaced marquee bulb centers along a rectangle."""
    bulbs = []
    w = x1 - x0
    h = y1 - y0
    nx = max(2, int(round(w / spacing)))
    ny = max(2, int(round(h / spacing)))
    for i in range(nx + 1):
        bulbs.append([round(x0 + w * i / nx, 2), round(y0, 2)])
        bulbs.append([round(x0 + w * i / nx, 2), round(y1, 2)])
    for j in range(1, ny):
        bulbs.append([round(x0, 2), round(y0 + h * j / ny, 2)])
        bulbs.append([round(x1, 2), round(y0 + h * j / ny, 2)])
    return bulbs


def make_tube_gap(path, gap_len=13.0, min_perim=90.0):
    """For realistic neon: occasionally break long closed loops with a small electrode gap (painted black ends)."""
    pts = path["pts"]
    closed = path["closed"]
    if not closed or len(pts) < 8:
        return [path]
    # Compute perimeter
    segs = [math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) for i in range(len(pts) - 1)]
    total = sum(segs)
    if total < min_perim:
        return [path]
    # Open near the bottom of the loop (highest y in y-down coords), like real bent neon!
    best_i = max(range(len(pts) - 1), key=lambda i: pts[i][1])
    # Re-index closed ring starting at best_i
    ring = pts[:-1]
    n = len(ring)
    ordered = [ring[(best_i + k) % n] for k in range(n + 1)]
    # Trim gap_len/2 from both ends
    def trim_front(poly, dist):
        rem = dist
        out = list(poly)
        while len(out) > 2 and rem > 0:
            d = math.hypot(out[1][0] - out[0][0], out[1][1] - out[0][1])
            if d <= rem:
                rem -= d
                out.pop(0)
            else:
                t = rem / d
                out[0] = [
                    round(out[0][0] + t * (out[1][0] - out[0][0]), 2),
                    round(out[0][1] + t * (out[1][1] - out[0][1]), 2),
                ]
                rem = 0
        return out
    ordered = trim_front(ordered, gap_len * 0.5)
    ordered.reverse()
    ordered = trim_front(ordered, gap_len * 0.5)
    ordered.reverse()
    if len(ordered) < 4:
        return [path]
    return [{"pts": ordered, "closed": False, "electrode_ends": True}]


# --- ICON BUILDERS (centered around 224,224 inside 448x448 cell) ---

def _arc(cx, cy, rx, ry, a0, a1, n=20, rot=0.0):
    cr, sr = math.cos(rot), math.sin(rot)
    pts = []
    for i in range(n + 1):
        a = a0 + (a1 - a0) * (i / n)
        x = rx * math.cos(a)
        y = ry * math.sin(a)
        pts.append([round(cx + x * cr - y * sr, 2), round(cy + x * sr + y * cr, 2)])
    return pts


def build_icon(kind):
    """Return list of {'pts', 'closed', 'role': 'primary'|'secondary'|'accent', 'radius': px}."""
    cx, cy = 224.0, 224.0
    if kind == "steaming_cup":
        cup = [
            [140, 200], [308, 200], [292, 314], [274, 336],
            [174, 336], [156, 314], [140, 200],
        ]
        saucer = _arc(cx, 344, 118, 22, 0.15, math.pi - 0.15, 24)
        handle = _arc(306, 255, 38, 42, -math.pi * 0.42, math.pi * 0.45, 20)
        rim = _arc(cx, 200, 84, 14, 0, math.pi * 2, 28)
        steam = []
        for sx in (180, 224, 268):
            s = []
            for i in range(18):
                t = i / 17.0
                y = 178 - t * 92
                x = sx + math.sin(t * math.pi * 2.1 + (sx - 224) * 0.03) * 14
                s.append([round(x, 2), round(y, 2)])
            steam.append({"pts": s, "closed": False, "role": "secondary", "radius": 4.2})
        return [
            {"pts": cup, "closed": True, "role": "primary", "radius": 5.2},
            {"pts": rim, "closed": True, "role": "primary", "radius": 4.4},
            {"pts": handle, "closed": False, "role": "primary", "radius": 4.8},
            {"pts": saucer, "closed": False, "role": "primary", "radius": 5.0},
            *steam,
        ]

    if kind == "scissors":
        # Classic open barber scissors tilted upright
        l1 = _arc(154, 312, 42, 46, 0, 2 * math.pi, 28, rot=-0.25)
        l2 = _arc(294, 312, 42, 46, 0, 2 * math.pi, 28, rot=0.25)
        b1 = [[186, 274], [224, 212], [296, 98]]
        b2 = [[262, 274], [224, 212], [152, 98]]
        b1_edge = [[206, 282], [244, 224], [306, 114]]
        b2_edge = [[242, 282], [204, 224], [142, 114]]
        pivot = _arc(224, 212, 10, 10, 0, 2 * math.pi, 14)
        return [
            {"pts": l1, "closed": True, "role": "primary", "radius": 5.0},
            {"pts": l2, "closed": True, "role": "primary", "radius": 5.0},
            {"pts": b1, "closed": False, "role": "secondary", "radius": 4.8},
            {"pts": b2, "closed": False, "role": "secondary", "radius": 4.8},
            {"pts": b1_edge, "closed": False, "role": "secondary", "radius": 3.4},
            {"pts": b2_edge, "closed": False, "role": "secondary", "radius": 3.4},
            {"pts": pivot, "closed": True, "role": "primary", "radius": 3.8},
        ]

    if kind == "key":
        # Horizontal ornate key angled slightly for drama
        ang = -0.35
        def rot_pt(x, y):
            dx, dy = x - cx, y - cy
            return [
                round(cx + dx * math.cos(ang) - dy * math.sin(ang), 2),
                round(cy + dx * math.sin(ang) + dy * math.cos(ang), 2),
            ]
        bow_out = [rot_pt(*p) for p in _arc(132, 224, 58, 58, 0.3, 2 * math.pi - 0.3, 30)]
        bow_in = [rot_pt(*p) for p in _arc(124, 224, 22, 22, 0, 2 * math.pi, 20)]
        shaft = [rot_pt(188, 212), rot_pt(352, 212), rot_pt(352, 236), rot_pt(328, 236),
                 rot_pt(328, 272), rot_pt(308, 272), rot_pt(308, 242), rot_pt(292, 242),
                 rot_pt(292, 266), rot_pt(272, 266), rot_pt(272, 236), rot_pt(188, 236), rot_pt(188, 212)]
        collar1 = [rot_pt(204, 196), rot_pt(204, 252)]
        return [
            {"pts": bow_out, "closed": False, "role": "primary", "radius": 5.5},
            {"pts": bow_in, "closed": True, "role": "primary", "radius": 4.2},
            {"pts": shaft, "closed": True, "role": "primary", "radius": 5.0},
            {"pts": collar1, "closed": False, "role": "secondary", "radius": 4.4},
        ]

    if kind == "fish":
        # Stylized flowing neon fish facing left
        top = []
        bot = []
        for i in range(25):
            t = i / 24.0
            x = 86 + t * 212
            w = math.sin(t * math.pi) ** 0.78 * 78
            if t > 0.7:
                w = max(w, 22)
            top.append([round(x, 2), round(224 - w, 2)])
            bot.append([round(x, 2), round(224 + w, 2)])
        body = top + list(reversed(bot)) + [top[0]]
        tail = [[294, 212], [358, 152], [336, 224], [358, 296], [294, 236]]
        dorsal = [[154, 156], [196, 114], [250, 134], [244, 162]]
        pec = _arc(178, 244, 28, 16, 0.1, math.pi + 0.3, 14, rot=0.4)
        gill = _arc(172, 224, 22, 46, -1.0, 1.0, 16)
        eye = _arc(130, 206, 12, 12, 0, 2 * math.pi, 16)
        bubbles = [
            _arc(72, 168, 9, 9, 0, 2 * math.pi, 12),
            _arc(94, 126, 13, 13, 0, 2 * math.pi, 14),
        ]
        return [
            {"pts": body, "closed": True, "role": "primary", "radius": 5.2},
            {"pts": tail, "closed": False, "role": "secondary", "radius": 4.8},
            {"pts": dorsal, "closed": False, "role": "secondary", "radius": 4.4},
            {"pts": pec, "closed": False, "role": "secondary", "radius": 3.8},
            {"pts": gill, "closed": False, "role": "primary", "radius": 3.8},
            {"pts": eye, "closed": True, "role": "secondary", "radius": 4.0},
            {"pts": bubbles[0], "closed": True, "role": "primary", "radius": 3.2},
            {"pts": bubbles[1], "closed": True, "role": "primary", "radius": 3.2},
        ]

    if kind == "dandiya_sticks":
        # Two crossed Gujarati garba dandiya sticks with end bulbs & decorative stripe bands
        def stick(x0, y0, x1, y1, role):
            dx, dy = x1 - x0, y1 - y0
            ln = math.hypot(dx, dy)
            nx, ny = -dy / ln, dx / ln
            w = 13.0
            pts = [
                [round(x0 + nx * w, 2), round(y0 + ny * w, 2)],
                [round(x1 + nx * w, 2), round(y1 + ny * w, 2)],
                [round(x1 - nx * w, 2), round(y1 - ny * w, 2)],
                [round(x0 - nx * w, 2), round(y0 - ny * w, 2)],
                [round(x0 + nx * w, 2), round(y0 + ny * w, 2)],
            ]
            bands = []
            for f in (0.18, 0.34, 0.66, 0.82):
                bx, by = x0 + dx * f, y0 + dy * f
                bands.append([[round(bx + nx * (w + 4), 2), round(by + ny * (w + 4), 2)],
                              [round(bx - nx * (w + 4), 2), round(by - ny * (w + 4), 2)]])
            cap = _arc(x1, y1, 18, 18, 0, 2 * math.pi, 16)
            return [
                {"pts": pts, "closed": True, "role": role, "radius": 4.8},
                {"pts": cap, "closed": True, "role": role, "radius": 4.0},
                *[{"pts": b, "closed": False, "role": "secondary" if role == "primary" else "primary", "radius": 3.5} for b in bands],
            ]

        out = stick(116, 336, 330, 114, "primary") + stick(332, 336, 118, 114, "secondary")
        # Sparkle stars around the top crossing
        for sx, sy, sr in [(224, 96, 16), (98, 224, 13), (350, 224, 13), (224, 344, 12)]:
            out.append({"pts": [[sx - sr, sy], [sx + sr, sy]], "closed": False, "role": "secondary", "radius": 3.2})
            out.append({"pts": [[sx, sy - sr], [sx, sy + sr]], "closed": False, "role": "primary", "radius": 3.2})
        return out

    if kind == "wrench":
        # Bold diagonal open-end mechanic wrench
        ang = -math.pi * 0.25
        def rp(x, y):
            dx, dy = x - cx, y - cy
            return [
                round(cx + dx * math.cos(ang) - dy * math.sin(ang), 2),
                round(cy + dx * math.sin(ang) + dy * math.cos(ang), 2),
            ]
        # Construct C-head left, shaft, rounded box end right
        pts = [
            rp(110, 198), rp(148, 198), rp(156, 224), rp(148, 250), rp(110, 250),
            rp(118, 270), rp(156, 276), rp(188, 246),
            rp(316, 246), rp(342, 266), rp(368, 246), rp(368, 202), rp(342, 182), rp(316, 202),
            rp(188, 202), rp(156, 172), rp(118, 178), rp(110, 198),
        ]
        hole = [rp(*p) for p in _arc(342, 224, 15, 15, 0, 2 * math.pi, 16)]
        groove = [rp(202, 224), rp(302, 224)]
        return [
            {"pts": pts, "closed": True, "role": "primary", "radius": 5.4},
            {"pts": hole, "closed": True, "role": "secondary", "radius": 3.8},
            {"pts": groove, "closed": False, "role": "secondary", "radius": 3.8},
        ]

    if kind == "camera":
        body = build_rect_border(84, 164, 364, 336, r=24, segs=6)["pts"]
        top_bump = [[156, 164], [174, 120], [274, 120], [292, 164]]
        shutter = [[106, 164], [106, 144], [136, 144], [136, 164]]
        lens_out = _arc(cx, 252, 62, 62, 0, 2 * math.pi, 32)
        lens_in = _arc(cx, 252, 34, 34, 0, 2 * math.pi, 24)
        glint = _arc(cx, 252, 20, 20, -2.5, -1.3, 10)
        flash = build_rect_border(298, 186, 338, 212, r=6, segs=3)["pts"]
        rec_dot = _arc(124, 200, 10, 10, 0, 2 * math.pi, 14)
        return [
            {"pts": body, "closed": True, "role": "primary", "radius": 5.2},
            {"pts": top_bump, "closed": False, "role": "primary", "radius": 4.8},
            {"pts": shutter, "closed": False, "role": "secondary", "radius": 4.2},
            {"pts": lens_out, "closed": True, "role": "secondary", "radius": 5.0},
            {"pts": lens_in, "closed": True, "role": "secondary", "radius": 4.0},
            {"pts": glint, "closed": False, "role": "primary", "radius": 3.0},
            {"pts": flash, "closed": True, "role": "accent", "radius": 3.6},
            {"pts": rec_dot, "closed": True, "role": "accent", "radius": 3.8},
        ]

    if kind == "star_arrow":
        # Retro 5-point neon star pierced by a bold diagonal arrow
        star = []
        for i in range(10):
            a = -math.pi / 2 + i * math.pi / 5
            r = 128 if i % 2 == 0 else 56
            star.append([round(cx + r * math.cos(a), 2), round(cy + r * math.sin(a) + 8, 2)])
        star.append(star[0])
        arrow_shaft = [[82, 338], [362, 114]]
        arrow_head = [[318, 112], [366, 110], [350, 158]]
        fletch1 = [[90, 304], [122, 306]]
        fletch2 = [[106, 344], [136, 326]]
        return [
            {"pts": star, "closed": True, "role": "primary", "radius": 5.2},
            {"pts": arrow_shaft, "closed": False, "role": "secondary", "radius": 5.4},
            {"pts": arrow_head, "closed": False, "role": "secondary", "radius": 5.2},
            {"pts": fletch1, "closed": False, "role": "secondary", "radius": 4.0},
            {"pts": fletch2, "closed": False, "role": "secondary", "radius": 4.0},
        ]

    raise ValueError(f"Unknown icon: {kind}")


# --- ALL 52 SIGN SPECS ---

def get_specs():
    specs = []

    # 24 WIDE signs: 4 cols x 6 rows, 1024 x 320, y = 0..1920
    wide_defs = [
        # (text, lines, style, board, primary, secondary, gu_font, la_font, mode, border, accent_panel)
        ("ગરમ ચા 24 કલાક / CHAI 24H", ["ગરમ ચા 24 કલાક", "CHAI 24H"], "tube_painted", "#0d2920", "#ffb028", "#3affbf", "baloo", "bungee", "inset", "single", None),
        ("ફાફડા જલેબી", ["ફાફડા જલેબી"], "lightbox", "#ffe791", "#570d14", "#c94c00", "shrikhand", "bungee", "fill", "bezel", None),
        ("સેવ ઉસળ — તીખું!", ["સેવ ઉસળ — તીખું!"], "tube_dark", "#16191e", "#ff261d", "#6cff42", "baloo", "oswald", "skel", "double", None),
        ("મંગળ બજાર", ["મંગળ બજાર"], "bulb_marquee", "#380d14", "#ffd566", "#ff9e2b", "kumar", "bungee", "inset", "bulbs", None),

        # Also keep Gujarati text nicely separated from Latin dot separator
        ("પાન હાઉસ · PAAN", ["પાન હાઉસ · PAAN"], "tube_painted", "#0b271c", "#2eff6d", "#ff34a8", "baloo", "bebas", "inset", "single", None),
        ("વડાપાંવ KING", ["વડાપાંવ KING"], "split_panel", "#111f38", "#ffdc28", "#ff3826", "shrikhand", "bungee", "inset", "single", "#4a1118"),
        ("દાબેલી CORNER", ["દાબેલી CORNER"], "enamel_rusty", "#194d50", "#ff6d1c", "#ffe39a", "mogra", "oswald", "inset", "pinstripe", None),
        ("ગરબા NIGHT", ["ગરબા NIGHT"], "tube_dark", "#1b0e2e", "#ff2bd6", "#26eaff", "shrikhand", "limelight", "inset", "single", None),

        ("KARAOKE · કેરીઓકી", ["KARAOKE · કેરીઓકી"], "tube_dark", "#140b24", "#ff36a8", "#2d92ff", "baloo", "pacifico", "skel", "double", None),
        ("MOBILE REPAIR મોબાઇલ", ["MOBILE REPAIR", "મોબાઇલ"], "lightbox", "#ecf5ff", "#0c2b6b", "#bf162d", "baloo", "oswald", "fill", "bezel", None),
        ("TAILOR દરજી", ["TAILOR દરજી"], "tube_painted", "#2b1018", "#ff5277", "#ffc840", "farsan", "limelight", "mixed_skel", "single", None),
        ("સોના ચાંદી JEWELS", ["સોના ચાંદી", "JEWELS"], "bulb_marquee", "#0b1630", "#ffd052", "#fff5de", "kumar", "limelight", "inset", "bulbs", None),

        ("OPEN LATE", ["OPEN LATE"], "tube_dark", "#101215", "#ff2222", "#34d6ff", "baloo", "bungee", "inset", "double", None),
        ("PIZZA SLICE", ["PIZZA SLICE"], "split_panel", "#13241a", "#ff3222", "#fff0c8", "baloo", "bungee", "inset", "single", "#4c1412"),
        ("TATTOO", ["TATTOO"], "tube_dark", "#12141a", "#ff1c2d", "#a645ff", "baloo", "monoton", "skel", "single", None),
        ("LIVE MUSIC", ["LIVE MUSIC"], "bulb_marquee", "#16112e", "#28f0ff", "#ff6d1f", "baloo", "bebas", "inset", "bulbs", None),

        ("HAKKA ચાઇનીઝ", ["HAKKA ચાઇનીઝ"], "tube_painted", "#360b0e", "#ffcf2e", "#30ffb2", "baloo", "bungee", "inset", "single", None),
        ("કાકા ની કિટલી", ["કાકા ની કિટલી"], "enamel_rusty", "#381c12", "#ffb836", "#ff4a28", "farsan", "oswald", "skel", "pinstripe", None),
        ("મસાલા DOSA", ["મસાલા DOSA"], "lightbox", "#fff2cf", "#9e1911", "#144827", "mogra", "oswald", "fill", "bezel", None),
        ("BARBER હેરકટ", ["BARBER હેરકટ"], "tube_painted", "#111f30", "#ff2c3c", "#3be2ff", "baloo", "oswald", "inset", "single", None),

        ("NOODLE BAR", ["NOODLE BAR"], "tube_dark", "#13171a", "#ff5c14", "#fff2d6", "baloo", "bebas", "inset", "single", None),
        ("ઊંધિયું સ્પેશિયલ", ["ઊંધિયું સ્પેશિયલ"], "enamel_rusty", "#1c3420", "#d4ff2b", "#ff7a1c", "baloo", "oswald", "inset", "pinstripe", None),
        ("TURBO GARAGE", ["TURBO GARAGE"], "tube_painted", "#1c222a", "#28c4ff", "#ff2e22", "baloo", "bebas", "inset", "double", None),
        ("સાડી SAREE PALACE", ["સાડી", "SAREE PALACE"], "tube_dark", "#240d2b", "#ff34c0", "#ffbe38", "shrikhand", "limelight", "inset", "single", None),
    ]

    for idx, d in enumerate(wide_defs):
        col = idx % 4
        row = idx // 4
        x, y, w, h = col * 1024, row * 320, 1024, 320
        text, lines, style, board, pri, sec, guf, laf, mode, border, panel = d
        specs.append({
            "id": f"w{idx:02d}",
            "kind": "wide",
            "x": x, "y": y, "w": w, "h": h,
            "text": text, "lines": lines,
            "style": style, "board": board,
            "primary": pri, "secondary": sec,
            "gu_font": guf, "la_font": laf,
            "mode": mode, "border": border,
            "panel": panel,
            "seed": 100 + idx * 17,
        })

    # 20 TALL signs: 10 cols x 2 rows, 320 x 1024, x=0..3200, y=1920..3968
    tall_defs = [
        ("HOTEL", ["H", "O", "T", "E", "L"], "bulb_marquee", "#330d13", "#ff2828", "#ffd466", "baloo", "bebas", "inset", "bulbs"),
        ("ચા", ["ચા"], "tube_painted", "#0f291e", "#ffb82e", "#3dffb8", "shrikhand", "bungee", "inset", "single"),
        ("CINEMA", ["C", "I", "N", "E", "M", "A"], "tube_dark", "#0d1629", "#22ebff", "#ff30a0", "baloo", "limelight", "inset", "double"),
        ("પાન", ["પા", "ન"], "enamel_rusty", "#123221", "#48ff50", "#ffe082", "mogra", "bungee", "inset", "pinstripe"),
        ("LOANS", ["L", "O", "A", "N", "S"], "lightbox", "#ffe15a", "#141414", "#8a1414", "baloo", "bungee", "fill", "bezel"),
        ("ધાબા", ["ધા", "બા"], "tube_painted", "#30160f", "#ff6b1c", "#ffd140", "kumar", "bungee", "inset", "single"),
        ("CLUB", ["C", "L", "U", "B"], "tube_dark", "#150d28", "#ff29c9", "#2e8cff", "baloo", "bungee", "inset", "single"),
        ("ખમણ", ["ખ", "મ", "ણ"], "lightbox", "#fff1ba", "#6e2400", "#184e2b", "baloo", "oswald", "fill", "bezel"),
        ("DINER", ["D", "I", "N", "E", "R"], "tube_painted", "#112930", "#ff4455", "#e8fbff", "baloo", "oswald", "inset", "single"),
        ("ઢોકળા", ["ઢો", "ક", "ળા"], "tube_dark", "#15171a", "#ffd426", "#3bffb0", "baloo", "oswald", "inset", "single"),

        ("ARCADE", ["A", "R", "C", "A", "D", "E"], "tube_dark", "#140b24", "#20f2ff", "#ff6614", "baloo", "bebas", "inset", "double"),
        ("સ્વાગત", ["સ્વા", "ગ", "ત"], "tube_painted", "#2f0c1b", "#ffc436", "#ff4488", "shrikhand", "oswald", "inset", "single"),
        ("TEA", ["T", "E", "A"], "enamel_rusty", "#172e23", "#ffaa22", "#d8f5c8", "baloo", "limelight", "inset", "pinstripe"),
        ("મીઠાઈ", ["મી", "ઠા", "ઈ"], "bulb_marquee", "#2e0f27", "#ff48a8", "#ffd466", "mogra", "oswald", "inset", "bulbs"),
        ("BOOKS", ["B", "O", "O", "K", "S"], "lightbox", "#e8f7f0", "#142642", "#9e1c20", "baloo", "oswald", "fill", "bezel"),
        ("લસ્સી", ["લ", "સ્સી"], "tube_painted", "#0e223f", "#dffaff", "#ff52aa", "baloo", "bungee", "inset", "single"),
        ("BAR", ["B", "A", "R"], "tube_dark", "#111114", "#ff2228", "#2ea0ff", "baloo", "bungee", "inset", "single"),
        ("ચાટ", ["ચા", "ટ"], "enamel_rusty", "#1b2533", "#c6ff2e", "#ff5a1c", "kumar", "bungee", "inset", "pinstripe"),
        ("MOTEL", ["M", "O", "T", "E", "L"], "tube_painted", "#133036", "#ff3388", "#2ef0ff", "baloo", "bebas", "inset", "single"),
        ("કુલ્ફી", ["કુ", "લ્ફી"], "tube_dark", "#1e0e2d", "#3bf2ff", "#ff55aa", "baloo", "oswald", "inset", "single"),
    ]

    for idx, d in enumerate(tall_defs):
        col = idx % 10
        row = idx // 10
        x, y, w, h = col * 320, 1920 + row * 1024, 320, 1024
        text, stacks, style, board, pri, sec, guf, laf, mode, border = d
        specs.append({
            "id": f"t{idx:02d}",
            "kind": "tall",
            "x": x, "y": y, "w": w, "h": h,
            "text": text, "stacks": stacks,
            "style": style, "board": board,
            "primary": pri, "secondary": sec,
            "gu_font": guf, "la_font": laf,
            "mode": mode, "border": border,
            "panel": None,
            "seed": 500 + idx * 23,
        })

    # 8 SQUARE icons: 448 x 448 at x = 3200, 3648; y = 1920 + row * 512 (rows 0..3)
    sq_defs = [
        ("steaming_cup", "steaming cup", "tube_dark", "#0d2528", "#ffae2b", "#6eeeff", "single"),
        ("scissors", "scissors", "tube_dark", "#290e14", "#ff3688", "#e6f4ff", "single"),
        ("key", "key", "enamel_rusty", "#101e33", "#ffd038", "#ff5038", "pinstripe"),
        ("fish", "fish", "tube_painted", "#0d2330", "#28e8ff", "#ff5c28", "single"),
        ("dandiya_sticks", "dandiya sticks", "bulb_marquee", "#210c2e", "#ff32be", "#5eff38", "bulbs"),
        ("wrench", "wrench", "enamel_rusty", "#1c2229", "#ff6b1c", "#32d0ff", "pinstripe"),
        ("camera", "camera", "tube_dark", "#14161a", "#fff2d6", "#2ae2ff", "single"),
        ("star_arrow", "star with arrow", "tube_painted", "#0e152c", "#ffdf30", "#ff2e55", "single"),
    ]

    for idx, (icon_id, label, style, board, pri, sec, border) in enumerate(sq_defs):
        col = idx % 2
        row = idx // 2
        x, y, w, h = 3200 + col * 448, 1920 + row * 512, 448, 448
        specs.append({
            "id": f"s{idx:02d}",
            "kind": "square",
            "x": x, "y": y, "w": w, "h": h,
            "text": label, "icon": icon_id,
            "style": style, "board": board,
            "primary": pri, "secondary": sec,
            "border": border, "panel": None,
            "seed": 900 + idx * 31,
        })

    return specs


def compile_sign(spec):
    """Build local-cell (0..w, 0..h, y-down) vector fills, neon tubes, borders, bulbs."""
    w, h = spec["w"], spec["h"]
    kind = spec["kind"]
    style = spec["style"]
    border = spec["border"]

    item = {
        "id": spec["id"],
        "kind": kind,
        "x": spec["x"], "y": spec["y"], "w": w, "h": h,
        "text": spec["text"],
        "style": style,
        "board": spec["board"],
        "primary": spec["primary"],
        "secondary": spec["secondary"],
        "panel": spec["panel"],
        "seed": spec["seed"],
        "fills": [],     # list of {'polys': [...], 'color': hex, 'role': 'paint'|'dark_text'|'panel'}
        "tubes": [],     # list of {'pts': [...], 'closed': bool, 'color': hex, 'radius': px, 'role': ...}
        "bulbs": [],     # list of [x, y]
        "pinstripes": [],# list of {'pts': [...], 'closed': bool, 'color': hex}
        "bezel": 0,      # bezel width in px (for lightbox / framed signs)
    }

    # Border geometry (stay strictly >= 14 px inside cell so 6 px safety border is completely pure!)
    pad = 22 if kind != "tall" else 20
    if border == "single":
        bp = build_rect_border(pad, pad, w - pad, h - pad, r=18 if kind != "square" else 26)
        # Put a realistic small electrode break at bottom
        for seg in make_tube_gap(bp, gap_len=16.0, min_perim=200.0):
            seg.update({"color": spec["secondary"], "radius": 3.4, "role": "border"})
            item["tubes"].append(seg)
    elif border == "double":
        bp1 = build_rect_border(pad, pad, w - pad, h - pad, r=20)
        bp2 = build_rect_border(pad + 16, pad + 16, w - (pad + 16), h - (pad + 16), r=12)
        for seg in make_tube_gap(bp1, gap_len=16.0, min_perim=200.0):
            seg.update({"color": spec["primary"], "radius": 3.2, "role": "border"})
            item["tubes"].append(seg)
        for seg in make_tube_gap(bp2, gap_len=16.0, min_perim=200.0):
            seg.update({"color": spec["secondary"], "radius": 2.8, "role": "border"})
            item["tubes"].append(seg)
    elif border == "bulbs":
        item["bezel"] = 14
        item["bulbs"] = build_bulb_positions(pad + 10, pad + 10, w - (pad + 10), h - (pad + 10), spacing=40.0 if kind == "wide" else 36.0)
        # Inner thin painted pinstripe
        item["pinstripes"].append({
            "pts": build_rect_border(pad + 28, pad + 28, w - (pad + 28), h - (pad + 28), r=8)["pts"],
            "closed": True,
            "color": spec["secondary"],
        })
    elif border == "pinstripe":
        item["pinstripes"].append({
            "pts": build_rect_border(pad, pad, w - pad, h - pad, r=14)["pts"],
            "closed": True,
            "color": "#e8d6a8",
        })
        item["pinstripes"].append({
            "pts": build_rect_border(pad + 10, pad + 10, w - (pad + 10), h - (pad + 10), r=9)["pts"],
            "closed": True,
            "color": "#c9a66b",
        })
    elif border == "bezel":
        item["bezel"] = 18

    # Inner content box
    inner_pad = 54 if border in ("double", "bulbs") else 46
    if kind == "square":
        # Square icons only
        raw_icon = build_icon(spec["icon"])
        # Slightly scale icons inside safe area (leave space for border/bulbs)
        sc = 0.80 if border == "bulbs" else 0.88
        cx, cy = w * 0.5, h * 0.5
        for p in raw_icon:
            pts = [[round(cx + (pt[0] - 224.0) * sc, 2), round(cy + (pt[1] - 224.0) * sc, 2)] for pt in p["pts"]]
            col = spec["primary"] if p["role"] == "primary" else (spec["secondary"] if p["role"] == "secondary" else "#ff2838")
            item["tubes"].append({
                "pts": pts,
                "closed": p["closed"],
                "color": col,
                "radius": round(p["radius"] * sc, 2),
                "role": "icon",
                "electrode_ends": not p["closed"],
            })
        return item

    # Split panel painted accent rectangle on selected wide signs
    if spec["panel"] and kind == "wide":
        item["fills"].append({
            "polys": [{"ext": [[w * 0.52, 34], [w - 34, 34], [w - 34, h - 34], [w * 0.52, h - 34], [w * 0.52, 34]], "holes": []}],
            "color": spec["panel"],
            "role": "panel",
        })

    # Text layout
    if kind == "wide":
        lines = spec["lines"]
        n_lines = len(lines)
        usable_w = w - 2 * inner_pad - 20
        usable_h = h - 2 * inner_pad - 12
        if n_lines == 1:
            line_boxes = [(w * 0.5, h * 0.5, usable_w, usable_h * 0.86, 1.0)]
        else:
            # Two-line balanced stack
            line_boxes = [
                (w * 0.5, h * 0.34, usable_w * 0.96, usable_h * 0.46, 1.0),
                (w * 0.5, h * 0.72, usable_w * 0.88, usable_h * 0.40, 0.9),
            ]
        for li, (line_text, (cx, cy, mw, mh, _wt)) in enumerate(zip(lines, line_boxes)):
            g, _adv = shape_mixed_line(line_text, spec["gu_font"], spec["la_font"], cap_px=130.0)
            g, sc = fit_and_center(g, cx, cy, mw, mh)
            if g.is_empty:
                continue
            color = spec["primary"] if li == 0 else spec["secondary"]
            if style == "lightbox":
                item["fills"].append({"polys": geom_to_polys_list(g), "color": color, "role": "dark_text"})
            else:
                # For tube_painted, split_panel, bulb_marquee add painted letter backing
                if style in ("tube_painted", "split_panel", "bulb_marquee"):
                    # Slightly darker/richer painted backing under neon tube
                    item["fills"].append({"polys": geom_to_polys_list(g), "color": color, "role": "paint"})
                if spec["mode"] == "skel":
                    tpaths = skeleton_paths_from_geom(g, res=2.0, spur_len=8.0, smooth_iters=2, simplify_tol=0.9)
                    trad = 3.8
                elif spec["mode"] == "mixed_skel":
                    tpaths = skeleton_paths_from_geom(g, res=2.0, spur_len=7.0, smooth_iters=2, simplify_tol=0.85)
                    trad = 3.5
                else:
                    # Adaptive inset proportional to letter height
                    _, by0, _, by1 = g.bounds
                    lh = by1 - by0
                    inset_d = 0.0 if spec["la_font"] == "limelight" else max(2.0, min(4.2, lh * 0.028))
                    tpaths = inset_outline_paths(g, inset_px=inset_d, simplify_tol=0.75)
                    trad = 2.9 if style in ("tube_painted", "split_panel", "bulb_marquee") else 3.3
                for tp in tpaths:
                    # Put small realistic electrode breaks on big closed loops
                    segs = make_tube_gap(tp, gap_len=11.0, min_perim=130.0) if (style == "tube_dark" and tp["closed"]) else [tp]
                    for s in segs:
                        s.update({"color": color, "radius": trad, "role": "letter"})
                        item["tubes"].append(s)

    elif kind == "tall":
        stacks = spec["stacks"]
        n = len(stacks)
        usable_w = w - 2 * inner_pad
        usable_h = h - 2 * inner_pad - 24
        if spec["id"] == "t01":
            # Special layout for 'ચા' + steaming teacup below
            g, _adv = shape_run("ચા", spec["gu_font"], target_cap_px=130.0)
            g, _sc = fit_and_center(g, w * 0.5, 325.0, usable_w * 0.92, 340.0)
            if not g.is_empty:
                item["fills"].append({"polys": geom_to_polys_list(g), "color": spec["primary"], "role": "paint"})
                tpaths = inset_outline_paths(g, inset_px=2.5, simplify_tol=0.75)
                for tp in tpaths:
                    tp.update({"color": spec["primary"], "radius": 3.0, "role": "letter"})
                    item["tubes"].append(tp)
            cup_icon = build_icon("steaming_cup")
            sc = 0.68
            cx, cy = w * 0.5, 705.0
            for p in cup_icon:
                pts = [[round(cx + (pt[0] - 224.0) * sc, 2), round(cy + (pt[1] - 224.0) * sc, 2)] for pt in p["pts"]]
                col = spec["primary"] if p["role"] == "primary" else spec["secondary"]
                item["tubes"].append({"pts": pts, "closed": p["closed"], "color": col, "radius": 3.2, "role": "accent"})
            return item

        if n == 2:
            slot_centers = [h * 0.33, h * 0.68]
            max_slot_h = usable_h * 0.34
            max_slot_w = usable_w * 0.94
        else:
            step_y = usable_h / n
            slot_centers = [inner_pad + 12 + (si + 0.5) * step_y for si in range(n)]
            max_slot_h = step_y * (0.86 if n > 1 else 0.72)
            max_slot_w = usable_w * 0.90
        for si, tok in enumerate(stacks):
            cy = slot_centers[si]
            cx = w * 0.5
            is_gu = any(is_gujarati_char(c) for c in tok)
            fk = spec["gu_font"] if is_gu else spec["la_font"]
            g, _adv = shape_run(tok, fk, target_cap_px=130.0)
            g, _sc = fit_and_center(g, cx, cy, max_slot_w, max_slot_h)
            if g.is_empty:
                continue
            color = spec["primary"]
            if style == "lightbox":
                item["fills"].append({"polys": geom_to_polys_list(g), "color": color, "role": "dark_text"})
            else:
                if style in ("tube_painted", "bulb_marquee"):
                    item["fills"].append({"polys": geom_to_polys_list(g), "color": color, "role": "paint"})
                if spec["mode"] == "skel":
                    tpaths = skeleton_paths_from_geom(g, res=2.0, spur_len=8.0, smooth_iters=2, simplify_tol=0.85)
                    trad = 3.8
                else:
                    _, by0, _, by1 = g.bounds
                    lh = by1 - by0
                    inset_d = 0.0 if (not is_gu and spec["la_font"] == "limelight") else max(2.0, min(4.2, lh * 0.028))
                    tpaths = inset_outline_paths(g, inset_px=inset_d, simplify_tol=0.75)
                    trad = 3.0 if style in ("tube_painted", "bulb_marquee") else 3.4
                for tp in tpaths:
                    segs = make_tube_gap(tp, gap_len=11.0, min_perim=130.0) if (style == "tube_dark" and tp["closed"]) else [tp]
                    for s in segs:
                        s.update({"color": color, "radius": trad, "role": "letter"})
                        item["tubes"].append(s)

    return item


def render_preview_2d(items, out_path, scale=0.5):
    """Quick 2D preview of all 52 signs so we can inspect EVERY glyph, conjunct, spacing, and icon."""
    pw, ph = int(SHEET_W * scale), int(SHEET_H * scale)
    img = Image.new("RGB", (pw, ph), (8, 8, 10))
    draw = ImageDraw.Draw(img)

    for it in items:
        x0 = int(it["x"] * scale)
        y0 = int(it["y"] * scale)
        x1 = int((it["x"] + it["w"]) * scale)
        y1 = int((it["y"] + it["h"]) * scale)
        draw.rectangle([x0, y0, x1 - 1, y1 - 1], fill=it["board"], outline=(60, 60, 66))

        def tx(pt):
            return ((it["x"] + pt[0]) * scale, (it["y"] + pt[1]) * scale)

        # Fills
        for f in it["fills"]:
            col = f["color"]
            for poly in f["polys"]:
                pts = [tx(p) for p in poly["ext"]]
                if len(pts) >= 3:
                    draw.polygon(pts, fill=col)
                for hole in poly["holes"]:
                    hpts = [tx(p) for p in hole]
                    if len(hpts) >= 3:
                        draw.polygon(hpts, fill=it["board"])

        # Pinstripes
        for ps in it["pinstripes"]:
            pts = [tx(p) for p in ps["pts"]]
            if len(pts) >= 2:
                draw.line(pts, fill=ps["color"], width=1)

        # Bulbs
        for b in it["bulbs"]:
            bx, by = tx(b)
            r = max(2, int(6 * scale))
            draw.ellipse([bx - r, by - r, bx + r, by + r], fill="#fff0b8")

        # Tubes
        for t in it["tubes"]:
            pts = [tx(p) for p in t["pts"]]
            if len(pts) >= 2:
                lw = max(1, int(round(t["radius"] * 2 * scale * 0.9)))
                draw.line(pts, fill=t["color"], width=lw, joint="curve")

    out_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(out_path)
    print(f"Saved 2D preview: {out_path} ({pw}x{ph})")


def main():
    specs = get_specs()
    assert len(specs) == 52, f"Expected 52 signs, got {len(specs)}"
    items = []
    for sp in specs:
        it = compile_sign(sp)
        items.append(it)
        print(f"  {it['id']} {it['kind']:6s} ({it['x']:4d},{it['y']:4d}) {it['w']:4d}x{it['h']:4d} "
              f"fills={len(it['fills']):2d} tubes={len(it['tubes']):3d} bulbs={len(it['bulbs']):2d} | {it['text']}")

    data = {"sheet_w": SHEET_W, "sheet_h": SHEET_H, "signs": items}
    OUT_JSON.write_text(json.dumps(data, ensure_ascii=False))
    print(f"Wrote {OUT_JSON} ({OUT_JSON.stat().st_size // 1024} KB)")
    render_preview_2d(items, PREVIEW_PNG, scale=0.5)


if __name__ == "__main__":
    main()
