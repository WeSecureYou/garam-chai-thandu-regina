"""Grows the winter trees: American elm, green ash, trembling aspen and white spruce.

usage: sh studio/mac.sh /opt/homebrew/bin/blender -b --python tools/blender/trees.py

Writes public/models/trees/trees.bin + trees.json (three detail levels per species) and bark.webp.
The same skeleton makes all three levels, so a tree keeps its shape as it gets nearer.

Vertex record, 18 bytes: position 3 x int16 (metres * 1500), normal 3 x int8, kind uint8 (0 bark, 1 twig card),
uv 2 x int16 (* 512: bark tiles, or 0..1 inside the species' twig picture), snow, shade, sway, spare as uint8.
"""
import json
import math
import os
import random
import struct

import bpy
import numpy as np
from mathutils import Vector, noise

OUT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public", "models", "trees"))
UP = Vector((0, 1, 0))  # three.js axes: y is up


def frame(d):
    """side and top vectors of a limb running along d; top is as near to straight up as it can be."""
    side = d.cross(UP)
    if side.length < 1e-3:
        side = Vector((1, 0, 0))
    side.normalize()
    return side, side.cross(d).normalized()


def aim(d, azimuth, angle):
    """a direction `angle` radians away from d, turned `azimuth` around it."""
    side, top = frame(d)
    out = side * math.cos(azimuth) + top * math.sin(azimuth)
    return (d * math.cos(angle) + out * math.sin(angle)).normalized()


class Branch:
    def __init__(self, level, pts, radii):
        self.level, self.pts, self.radii = level, pts, radii

    def at(self, t):
        f = t * (len(self.pts) - 1)
        i = min(int(f), len(self.pts) - 2)
        k = f - i
        p = self.pts[i].lerp(self.pts[i + 1], k)
        return p, (self.pts[i + 1] - self.pts[i]).normalized(), self.radii[i] * (1 - k) + self.radii[i + 1] * k


def limb(r, level, start, d, length, r0, r1, segs, wander, lift, droop=0.0):
    """One limb as a curved, tapering line. lift pulls it up, droop pulls the far end down."""
    p, d = start.copy(), d.normalized()
    pts, radii = [p.copy()], [r0]
    step = length / segs
    for i in range(1, segs + 1):
        t = i / segs
        d += Vector((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-1, 1))) * wander
        d.y += lift / segs - droop * t * t / segs * 3
        d.normalize()
        p = p + d * step
        pts.append(p.copy())
        radii.append(r0 + (r1 - r0) * t ** 0.85)
    return Branch(level, pts, radii)


class Tree:
    def __init__(self):
        self.limbs, self.cards = [], []  # cards: (base, direction, roll, length, width, order)


# ---------------------------------------------------------------- broadleaf skeletons

def twigs_along(r, tree, br, count, length, width, first=0.25, opposite=False):
    """twig sprays along a limb and one at its tip."""
    az = r.uniform(0, 6.28)
    for i in range(count):
        t = first + (1 - first) * (i + r.uniform(0.2, 0.8)) / count
        p, d, _ = br.at(min(t, 0.99))
        az += math.pi / 2 if opposite else 2.4
        for k in (0, 1) if opposite else (0,):
            c = aim(d, az + k * math.pi, r.uniform(0.6, 1.15))
            tree.cards.append((p, c, r.uniform(0, 6.28), length * r.uniform(0.75, 1.25), width * r.uniform(0.8, 1.2), r.random()))
    p, d, _ = br.at(1.0)
    for roll in (0.0, 1.57):
        tree.cards.append((p - d * 0.06, d, roll + r.uniform(-0.4, 0.4), length * 1.1, width, r.random() * 0.5))


def side_shoots(r, tree, parent, count, first, length, angle, level, segs, wander, lift, droop, thick, opposite=False, top=0.95):
    out = []
    az = r.uniform(0, 6.28)
    for i in range(count):
        t = first + (top - first) * (i + r.uniform(0.15, 0.85)) / count
        p, d, rad = parent.at(t)
        az += math.pi / 2 + r.uniform(-0.2, 0.2) if opposite else 2.4 + r.uniform(-0.5, 0.5)
        for k in (0, 1) if opposite else (0,):
            c = aim(d, az + k * math.pi, angle * r.uniform(0.75, 1.25))
            if c.y < -0.25:  # trees do not grow their limbs at the ground
                c.y = -0.25
                c.normalize()
            ln = length * r.uniform(0.7, 1.2) * (1.15 - 0.45 * t)
            r0 = rad * thick * r.uniform(0.85, 1.05)
            br = limb(r, level, p, c, ln, r0, max(0.004, r0 * 0.3), segs, wander, lift, droop)
            tree.limbs.append(br)
            out.append(br)
    return out


def elm(seed=11):
    """a vase: a short trunk that breaks into long arching limbs with weeping ends."""
    r, tree = random.Random(seed), Tree()
    trunk = limb(r, 0, Vector((0, -0.12, 0)), Vector((0.02, 1, -0.01)), 2.9, 0.25, 0.17, 7, 0.02, 0.1)
    tree.limbs.append(trunk)
    limbs = []
    n = 5
    for i in range(n):
        az = i * 6.283 / n + r.uniform(-0.35, 0.35)
        lean = 0.12 if i == 0 else r.uniform(0.42, 0.66)
        d = Vector((math.cos(az) * math.sin(lean), math.cos(lean), math.sin(az) * math.sin(lean)))
        p, _, rad = trunk.at(1.0 if i == 0 else r.uniform(0.84, 0.97))
        r0 = rad * (0.95 if i == 0 else r.uniform(0.6, 0.72))
        br = limb(r, 1, p, d, r.uniform(5.6, 7.0), r0, 0.022, 13, 0.055, 0.22, 0.42)
        tree.limbs.append(br)
        limbs.append(br)
    for l in limbs:
        for s in side_shoots(r, tree, l, 7, 0.18, 2.7, 0.85, 2, 7, 0.10, 0.28, 0.55, 0.55):
            for t in side_shoots(r, tree, s, 5, 0.15, 0.95, 0.9, 3, 3, 0.16, 0.0, 0.7, 0.6):
                twigs_along(r, tree, t, 2, 0.62, 0.55, 0.3)
            twigs_along(r, tree, s, 3, 0.66, 0.6, 0.35)
        twigs_along(r, tree, l, 3, 0.7, 0.65, 0.7)
    return tree


def ash(seed=23):
    """a straight trunk, limbs in opposite pairs, a rounded crown and stout twigs."""
    r, tree = random.Random(seed), Tree()
    trunk = limb(r, 0, Vector((0, -0.12, 0)), UP.copy(), 7.6, 0.24, 0.04, 15, 0.022, 0.2)
    tree.limbs.append(trunk)
    limbs = side_shoots(r, tree, trunk, 5, 0.34, 3.7, 0.95, 1, 9, 0.05, 0.55, 0.12, 0.62, opposite=True, top=0.9)
    for l in limbs:
        for s in side_shoots(r, tree, l, 3, 0.2, 1.75, 0.85, 2, 6, 0.08, 0.35, 0.15, 0.62, opposite=True):
            for t in side_shoots(r, tree, s, 2, 0.2, 0.75, 0.85, 3, 3, 0.1, 0.45, 0.0, 0.65, opposite=True):
                twigs_along(r, tree, t, 1, 0.55, 0.5, 0.3, opposite=True)
            twigs_along(r, tree, s, 2, 0.6, 0.55, 0.45)
        twigs_along(r, tree, l, 2, 0.6, 0.55, 0.7)
    for s in side_shoots(r, tree, trunk, 4, 0.74, 1.6, 0.75, 2, 6, 0.07, 0.6, 0.0, 0.6, opposite=True, top=0.97):
        for t in side_shoots(r, tree, s, 2, 0.25, 0.7, 0.8, 3, 3, 0.1, 0.4, 0.0, 0.65, opposite=True):
            twigs_along(r, tree, t, 1, 0.55, 0.5, 0.3)
        twigs_along(r, tree, s, 2, 0.6, 0.55, 0.4)
    twigs_along(r, tree, trunk, 3, 0.6, 0.55, 0.8)
    return tree


def aspen(seed=37):
    """a slim pale pole with a small, high, open crown of short rising branches."""
    r, tree = random.Random(seed), Tree()
    trunk = limb(r, 0, Vector((0, -0.12, 0)), UP.copy(), 8.8, 0.155, 0.018, 17, 0.018, 0.25)
    tree.limbs.append(trunk)
    for b in side_shoots(r, tree, trunk, 17, 0.42, 1.9, 0.95, 1, 7, 0.09, 0.6, 0.05, 0.45, top=0.96):
        for s in side_shoots(r, tree, b, 4, 0.2, 0.65, 0.8, 3, 3, 0.14, 0.45, 0.0, 0.6):
            twigs_along(r, tree, s, 1, 0.42, 0.4, 0.3)
        twigs_along(r, tree, b, 2, 0.45, 0.42, 0.45)
    twigs_along(r, tree, trunk, 3, 0.45, 0.4, 0.85)
    return tree


# ---------------------------------------------------------------- spruce

def spruce(seed=51):
    """whorls of boughs that sag and turn up at the end, shorter towards the top."""
    r, tree = random.Random(seed), Tree()
    H = 9.6
    trunk = limb(r, 0, Vector((0, -0.12, 0)), UP.copy(), H, 0.22, 0.012, 16, 0.006, 0.1)
    tree.limbs.append(trunk)
    y, ring = 0.75, 0
    while y < H - 0.55:
        t = (y - 0.75) / (H - 1.3)
        radius = (2.35 * (1 - t) ** 0.82 + 0.28) * r.uniform(0.86, 1.12)
        count = max(4, round(8 - 3.5 * t))
        for k in range(count):
            az = (k + r.uniform(-0.3, 0.3)) / count * 6.283 + ring * 2.4
            el = -0.30 + 0.95 * t ** 1.5 + r.uniform(-0.12, 0.12)
            d = Vector((math.cos(az) * math.cos(el), math.sin(el), math.sin(az) * math.cos(el)))
            start = Vector((0, y + r.uniform(-0.14, 0.14), 0))
            ln = radius * r.uniform(0.82, 1.15)
            br = limb(r, 2, start, d, ln, 0.014 + 0.02 * (1 - t), 0.004, 5, 0.03, 0.15, 0.26)
            # the tips turn up again
            br.pts[-1].y += ln * 0.07
            tree.limbs.append(br)
            tree.cards.append(("bough", br, max(0.42, ln * 0.62), r.random()))
        y += 0.40 - 0.17 * t + r.uniform(-0.03, 0.03)
        ring += 1
    for roll in (0.0, 1.05, 2.1):
        tree.cards.append((Vector((0, H - 1.15, 0)), UP.copy(), roll, 1.35, 0.62, 0.0))
    return tree


# ---------------------------------------------------------------- meshing

class Mesh:
    def __init__(self):
        self.v, self.i = [], []

    def vert(self, p, n, kind, u, v, snow, shade, sway):
        self.v.append((p, n, kind, u, v, snow, shade, sway))
        return len(self.v) - 1


def sway_of(p):
    return min(1.0, max(0.0, (p.y - 1.6) / 8.0))


def tube(m, br, sides, stride, relief, snowy=True):
    """a smooth tapering sleeve along the limb, snow lying on top where it runs flat."""
    idx = list(range(0, len(br.pts), stride))
    if idx[-1] != len(br.pts) - 1:
        idx.append(len(br.pts) - 1)
    pts = [br.pts[i] for i in idx]
    radii = [br.radii[i] for i in idx]
    if br.level == 0:  # root flare
        pts = [pts[0], pts[0].lerp(pts[1], 0.45)] + pts[1:]
        radii = [radii[0] * 1.5, radii[0] * 1.06] + radii[1:]
    reps = max(1, round(radii[0] * 6.283 / 0.62))
    side = None
    rows, length = [], 0.0
    for j, p in enumerate(pts):
        d = (pts[min(j + 1, len(pts) - 1)] - pts[max(j - 1, 0)]).normalized()
        if side is None:
            side, top = frame(d)
        else:  # carry the frame along so the sleeve never twists
            side = (side - d * side.dot(d)).normalized()
            top = side.cross(d).normalized()
        if j:
            length += (p - pts[j - 1]).length
        flat = max(0.0, 1 - abs(d.y) ** 2 * 1.25)
        row = []
        for k in range(sides + 1):
            a = k / sides * 6.283185 + (1.5708 if not relief else 0)
            n = side * math.cos(a) + top * math.sin(a)
            rad = radii[j]
            if relief:  # ridges and hollows running up the trunk, and a few knots
                q = noise.noise(Vector((math.cos(a) * 3.1, p.y * 0.8, math.sin(a) * 3.1)))
                q2 = noise.noise(Vector((math.cos(a) * 9.0, p.y * 2.6, math.sin(a) * 9.0)))
                rad *= 1 + relief * (q + 0.55 * q2)
                if br.level == 0 and j == 0:
                    rad *= 1 + 0.28 * max(0.0, math.cos(a * 4 + 1.3))
            v = p + n * rad
            snow = 0.0
            if snowy and n.y > 0.35 and radii[j] > 0.011:
                snow = min(1.0, (n.y - 0.35) * 2.2) * min(1.0, flat * 1.5)
                lump = 0.55 + noise.noise(v * 5.0) * 0.9
                v = v + UP * (snow * max(0.0, lump) * min(0.045, radii[j] * 0.8))
            shade = 1.0 if br.level else min(1.0, 0.55 + max(0.0, p.y) * 0.6)
            row.append(m.vert(v, n, 0, k / sides * reps, length / 1.3, snow, shade, sway_of(v)))
        rows.append(row)
    for a, b in zip(rows, rows[1:]):
        for k in range(sides):
            m.i += [a[k], a[k + 1], b[k], a[k + 1], b[k + 1], b[k]]


def card(m, base, d, roll, length, width, mid, shade=1.0):
    """one twig picture: its stem at base, running along d."""
    side, top = frame(d)
    s = side * math.cos(roll) + top * math.sin(roll)
    n = s.cross(d).normalized()
    out = base - mid
    out = (Vector((out.x, out.y * 0.6, out.z)).normalized() * 0.75 + UP * 0.45 + n * (0.2 if n.y > 0 else -0.2)).normalized()
    ids = []
    for u, v in ((0, 0), (1, 0), (1, 1), (0, 1)):
        p = base + s * ((u - 0.5) * width) + d * (v * length)
        ids.append(m.vert(p, out, 1, u, v, 0.0, shade, sway_of(p)))
    m.i += [ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]]


def bough(m, br, width, mid, segs, hang, tone):
    """a spruce bough: a strip bent over its branch like a roof, plus a fringe hanging under it."""
    rows = []
    for j in range(segs + 1):
        t = j / segs
        p, d, _ = br.at(min(t, 0.999))
        side, top = frame(d)
        w = width * (1.0 - 0.45 * t * t)
        if j == segs:
            p = p + d * width * 0.22
        row = []
        for u in (0.0, 0.5, 1.0):
            k = u * 2 - 1
            q = p + side * (k * w / 2) - UP * (abs(k) * w * 0.22) + top * 0.02
            out = Vector((q.x, 0, q.z)).normalized() * 0.55 + UP * 0.8 + side * (k * 0.35)
            row.append(m.vert(q, out.normalized(), 1, u, t * 0.98 + 0.01, 0.0, 0.62 + 0.38 * t, sway_of(q)))
        rows.append(row)
    for a, b in zip(rows, rows[1:]):
        for k in range(2):
            m.i += [a[k], a[k + 1], b[k + 1], a[k], b[k + 1], b[k]]
    for h in range(hang):
        t = 0.3 + 0.55 * (h + 0.5) / hang
        p, d, _ = br.at(t)
        side, top = frame(d)
        flip = 1 if (h + int(tone * 7)) % 2 else -1
        dd = (d * 0.55 + side * flip * 0.75 - UP * 0.35).normalized()
        card(m, p, dd, 1.35 * flip + (tone - 0.5), width * 0.8, width * 0.55, mid, 0.55 + 0.3 * t)


# per level: sides by limb level, ring stride, deepest limb level, share of twig cards, card size, trunk relief
LODS = [
    dict(sides=[18, 8, 5, 3], stride=[1, 1, 1, 1], deep=3, keep=0.72, grow=1.0, relief=0.11),
    dict(sides=[9, 5, 3, 3], stride=[2, 3, 2, 3], deep=2, keep=0.3, grow=1.5, relief=0.05),
    dict(sides=[6, 3, 3, 3], stride=[3, 4, 6, 3], deep=1, keep=0.12, grow=2.2, relief=0.0),
]


def build(tree, lv, conifer):
    o, m = LODS[lv], Mesh()
    pts = [p for b in tree.limbs for p in b.pts]
    mid = Vector((0, sum(p.y for p in pts) / len(pts), 0))
    for br in tree.limbs:
        if conifer and br.level:
            if lv == 0:
                tube(m, br, 3, 2, 0.0, False)
            continue
        if br.level > o["deep"]:
            continue
        tube(m, br, o["sides"][br.level], o["stride"][br.level], o["relief"] if br.level < 2 else 0.0)
    r = random.Random(99)
    for i, c in enumerate(tree.cards):
        if isinstance(c[0], str):
            _, br, width, tone = c
            if lv == 2 and i % 2:
                continue
            bough(m, br, width * (1.0, 1.08, 1.45)[lv], mid, (4, 2, 1)[lv], (3, 1, 0)[lv], tone)
            continue
        base, d, roll, length, width, order = c
        if r.random() > o["keep"]:
            continue
        g = o["grow"]
        card(m, base - d * (length * (g - 1) * 0.3), d, roll, length * g, width * g, mid)
    return m


def pack(m):
    out = bytearray()
    clamp = lambda x, lo, hi: max(lo, min(hi, int(round(x))))
    for p, n, kind, u, v, snow, shade, sway in m.v:
        out += struct.pack("<3h3bB2h4B", *(clamp(c * 1500, -32767, 32767) for c in p),
                           *(clamp(c * 127, -127, 127) for c in n), kind,
                           clamp(u * 512, -32767, 32767), clamp(v * 512, -32767, 32767),
                           clamp(snow * 255, 0, 255), clamp(shade * 255, 0, 255), clamp(sway * 255, 0, 255), 0)
    return bytes(out), struct.pack("<%dH" % len(m.i), *m.i)


# ---------------------------------------------------------------- bark

def vnoise(x, y, px, py, seed):
    """value noise that wraps every px, py cells."""
    g = np.random.default_rng(seed).random((py, px))
    ix, iy = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = x - ix, y - iy
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    a, b = g[iy % py, ix % px], g[iy % py, (ix + 1) % px]
    c, d = g[(iy + 1) % py, ix % px], g[(iy + 1) % py, (ix + 1) % px]
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy


def bark_tile(kind, w=512, h=256):
    y, x = np.mgrid[0:h, 0:w].astype(float)
    u, v = x / w, y / h
    n = lambda px, py, s, du=0.0, dv=0.0: vnoise((u + du) * px, (v + dv) * py, px, py, s)
    grain = n(96, 64, 1) * 0.55 + n(32, 20, 2) * 0.45
    mix = lambda a, b, t: np.array(a) + (np.array(b) - np.array(a)) * t[..., None]
    if kind in ("elm", "ash"):
        # furrows: thin dark valleys between wandering upright ridges
        ridges = 11 if kind == "elm" else 14
        warp = (n(6, 3, 3) - 0.5) * 1.5 + (n(14, 8, 4) - 0.5) * 0.6
        if kind == "ash":  # ridges that cross into diamonds
            f1 = np.abs(np.sin(math.pi * (u * ridges + v * 3 + warp)))
            f2 = np.abs(np.sin(math.pi * (u * ridges - v * 3 + warp)))
            f = np.minimum(f1, f2)
        else:
            f = np.abs(np.sin(math.pi * (u * ridges + warp * 1.8)))
        ridge = np.clip(f * 1.9, 0, 1) * (0.75 + 0.25 * n(22, 6, 5)) * np.clip(n(18, 30, 6) * 3.2 - 0.35, 0, 1) ** 0.4
        t = np.clip(ridge * 0.8 + grain * 0.35 - 0.1, 0, 1)
        col = mix((34, 29, 25), (132, 122, 110) if kind == "elm" else (139, 133, 121), t)
    elif kind == "aspen":
        col = mix((150, 152, 130), (199, 198, 181), np.clip(n(8, 6, 7) * 0.7 + grain * 0.6 - 0.15, 0, 1))
        lent = np.clip((n(26, 90, 8) - 0.76) * 9, 0, 1)  # short level dashes
        col = mix(col, (74, 72, 62), lent * 0.65)
        knot = np.clip((n(9, 5, 9) * 0.7 + n(30, 12, 10) * 0.3 - 0.76) * 7, 0, 1)  # black branch scars
        col = col * (1 - knot[..., None]) + np.array((38, 35, 31)) * knot[..., None]
    else:  # spruce: small scales
        a = n(40, 26, 11) * 0.6 + n(80, 48, 12) * 0.4
        col = mix((48, 38, 32), (128, 110, 94), np.clip((a - 0.3) * 2.2, 0, 1))
    return np.clip(col * (0.9 + 0.2 * n(150, 110, 13))[..., None], 0, 255) / 255.0


def save_bark(path):
    rows = [bark_tile(k) for k in ("elm", "ash", "aspen", "spruce")]
    a = np.concatenate(rows, axis=0)  # row 0 on top
    h, w = a.shape[:2]
    rgba = np.ones((h, w, 4), dtype=np.float32)
    rgba[..., :3] = a[::-1]  # Blender counts rows from the bottom
    img = bpy.data.images.new("bark", w, h, alpha=False)
    img.pixels.foreach_set(rgba.ravel())
    img.filepath_raw, img.file_format = path, "WEBP"
    img.save(filepath=path, quality=82)


def main():
    os.makedirs(OUT, exist_ok=True)
    blob, meta = bytearray(), {}
    for name, grow, conifer in (("elm", elm, False), ("ash", ash, False), ("aspen", aspen, False), ("spruce", spruce, True)):
        tree = grow()
        meta[name] = []
        for lv in range(3):
            m = build(tree, lv, conifer)
            assert len(m.v) < 65536, (name, lv, len(m.v))
            v, i = pack(m)
            while len(blob) % 4:
                blob.append(0)
            at = len(blob)
            blob += v
            while len(blob) % 4:
                blob.append(0)
            meta[name].append(dict(at=at, verts=len(m.v), index=len(blob), count=len(m.i)))
            blob += i
            print(f"{name} L{lv}: {len(m.i) // 3} tris, {len(m.v)} verts, height {max(p[0].y for p in m.v):.1f}")
    with open(os.path.join(OUT, "trees.bin"), "wb") as f:
        f.write(blob)
    with open(os.path.join(OUT, "trees.json"), "w") as f:
        json.dump(meta, f)
    save_bark(os.path.join(OUT, "bark.webp"))
    print("bytes", len(blob), os.path.getsize(os.path.join(OUT, "bark.webp")))


main()
