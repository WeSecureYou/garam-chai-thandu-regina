# The big square off-roader, built from scratch (own work, no source model).
# blender -b --python g63_build.py -- out.glb        then: node g63-pack.mjs out.glb <cars dir>
# Everything is written in the game's own axes: x left, y up, z forward, metres. Materials "trim#r,g,b" carry their colour in the name.
import bpy, bmesh, sys, math
from math import sin, cos, pi
OUT = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
SC = bpy.context.scene; MATS = {}; WF, WR, HUB = 1.55, -1.35, .4
BLK, DRK, SAT = 'trim#.012,.012,.013', 'trim#.03,.03,.032', 'chrome#.16,.165,.175'
CHR, SIL = 'chrome#.8,.81,.83', 'chrome#.42,.43,.45'
B = lambda p: (p[0], -p[2], p[1])  # game -> Blender

def mat(n):
    if n not in MATS: MATS[n] = bpy.data.materials.new(n)
    return MATS[n]
def link(bm, name, m, smooth=32):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if all(e.is_manifold for e in bm.edges) and bm.calc_volume(signed=True) < 0: print('turned', name); bmesh.ops.reverse_faces(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for k in (m if isinstance(m, (list, tuple)) else [m]): me.materials.append(mat(k))
    o = bpy.data.objects.new(name, me); SC.collection.objects.link(o); o['smooth'] = smooth; return o
def apply(o):
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    o.select_set(False); return o
def bevel(o, w, seg=3, ang=30):
    m = o.modifiers.new('b', 'BEVEL'); m.width = w; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(ang); m.harden_normals = False; return apply(o)
def cut(o, cutters):
    for c in cutters:
        m = o.modifiers.new('c', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.solver = 'EXACT'; m.object = c
        try: m.material_mode = 'TRANSFER'
        except Exception: pass
        apply(o)
    for c in cutters: bpy.data.objects.remove(c, do_unlink=True)
    return o
def mirror(o):
    me = o.data.copy(); bm = bmesh.new(); bm.from_mesh(me)
    for v in bm.verts: v.co.x = -v.co.x
    bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); q = bpy.data.objects.new(o.name + 'm', me); SC.collection.objects.link(q)
    for k in o.keys(): q[k] = o[k]
    return q
def both(o): mirror(o); return o
def hexa(P, m, name='h'):  # 8 corners: bottom ring then top ring
    bm = bmesh.new(); v = [bm.verts.new(B(p)) for p in P]
    for f in ((0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)): bm.faces.new([v[i] for i in f])
    return link(bm, name, m)
def box(x0, x1, y0, y1, z0, z1, m, bev=0, seg=2, name='box'):
    o = hexa([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), (x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], m, name)
    return bevel(o, bev, seg) if bev else o
def loft(rings, m, name='loft', cap=True, closed=True):  # rings of game points, same count
    bm = bmesh.new(); R = [[bm.verts.new(B(p)) for p in r] for r in rings]; n = len(R[0])
    for a, b in zip(R, R[1:]):
        for i in range(n if closed else n - 1): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    if cap: bm.faces.new(R[0]); bm.faces.new(R[-1])
    return link(bm, name, m)
sym = lambda h: h + [(-x, y) for x, y in reversed(h) if x > 1e-6]  # half outline (x, y) from low outside to top middle
def bar(half, z0, z1, m, name): return loft([[(x, y, z0) for x, y in sym(half)], [(x, y, z1) for x, y in sym(half)]], m, name)
def prismx(poly, x0, x1, m, name='px'): return loft([[(x0, y, z) for z, y in poly], [(x1, y, z) for z, y in poly]], m, name)
def prismz(poly, z0, z1, m, name='pz'): return loft([[(x, y, z0) for x, y in poly], [(x, y, z1) for x, y in poly]], m, name)
def rpoly(P, r, n=5):  # rounds the corners of a polygon
    out = []
    for i, p in enumerate(P):
        a, b = P[i - 1], P[(i + 1) % len(P)]; da, db = [math.dist(p, q) for q in (a, b)]; k = min(r, da * .45, db * .45)
        s = [p[j] + (a[j] - p[j]) * k / da for j in (0, 1)]; e = [p[j] + (b[j] - p[j]) * k / db for j in (0, 1)]
        for t in range(n + 1): u = t / n; out.append(tuple(s[j] * (1 - u) ** 2 + 2 * p[j] * u * (1 - u) + e[j] * u * u for j in (0, 1)))
    return out
rrect = lambda x0, x1, y0, y1, r, n=5: rpoly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], r, n)
def lathe(prof, c, axis, m, n=48, name='lathe', cap=False):  # prof: (along, radius)
    rings = []
    for i in range(n):
        a = i / n * 2 * pi; r = []
        for t, q in prof: r.append((c[0] + t, c[1] + q * sin(a), c[2] + q * cos(a)) if axis == 'x' else (c[0] + q * cos(a), c[1] + q * sin(a), c[2] + t) if axis == 'z' else (c[0] + q * cos(a), c[1] + t, c[2] + q * sin(a)))
        rings.append(r)
    bm = bmesh.new(); R = [[bm.verts.new(B(p)) for p in r] for r in rings]
    for i in range(n):
        a, b = R[i], R[(i + 1) % n]
        for j in range(len(prof) - 1): bm.faces.new((a[j], a[j + 1], b[j + 1], b[j]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6)
    return link(bm, name, m)
def cyl(c, r, l, axis, m, n=24, bev=0): b = bev or .0001; return lathe([(-l / 2, 0), (-l / 2, r - b), (-l / 2 + b, r), (l / 2 - b, r), (l / 2, r - b), (l / 2, 0)], c, axis, m, n)
def tube(path, r, m, n=8):  # round bar along points
    rings = []
    for i, p in enumerate(path):
        a, b = path[max(0, i - 1)], path[min(len(path) - 1, i + 1)]; d = [b[k] - a[k] for k in range(3)]; l = math.hypot(*d); d = [k / l for k in d]
        u = (0, 1, 0) if abs(d[1]) < .9 else (1, 0, 0); s = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]; l = math.hypot(*s); s = [k / l for k in s]; t = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]]
        rings.append([tuple(p[k] + r * (cos(j / n * 2 * pi) * s[k] + sin(j / n * 2 * pi) * t[k]) for k in range(3)) for j in range(n)])
    return loft(rings, m, 'tube')
def star(c, r, m, face, d=.012):  # three-pointed ring badge; face +1 forward, -1 back
    lathe([(0, r), (d * .5, r - .004), (d, r - .008), (d * .5, r - .013), (0, r - .014)], (c[0], c[1], c[2] - (d if face < 0 else 0)), 'z', m, 40)
    for k in range(3):
        a = pi / 2 + k * 2 * pi / 3; ex, ey = cos(a), sin(a); w = r * .13; P = [(ex * r * .95, ey * r * .95), (-ey * w, ex * w), (ey * w, -ex * w)]
        bm = bmesh.new(); t = bm.verts.new(B((c[0], c[1], c[2] + face * d * 1.4))); q = [bm.verts.new(B((c[0] + x, c[1] + y, c[2]))) for x, y in P]; tip = bm.verts.new(B((c[0] + P[0][0], c[1] + P[0][1], c[2] + face * d * .5)))
        for f in ((q[0], q[1], t, tip), (q[0], tip, t, q[2])): bm.faces.new(f)
        link(bm, 'star', m, 10)

# ---- wheel openings: a square-shouldered arch
def arch(R, a0=0, a1=180, n=30, p=2.9):
    out = []
    for i in range(n + 1):
        a = math.radians(a0 + (a1 - a0) * i / n); c, s = cos(a), sin(a); out.append((R * math.copysign(abs(c) ** (2 / p), c), R * math.copysign(abs(s) ** (2 / p), s)))
    return out
def archcut(zc, x0, x1): return prismx([(zc + z, HUB + y) for z, y in arch(.485)] + [(zc - .485, .1), (zc + .485, .1)], x0, x1, BLK, 'ac')
def slot(x0, x1, y0, y1, z0, z1): return box(x0, x1, y0, y1, z0, z1, BLK)

# ---- lower body: cabin block and front wings, straight sided with a slight barrel
side = [(.80, .45), (.890, .455), (.902, .50), (.909, .62), (.914, .80), (.915, .95), (.911, 1.08), (.902, 1.16), (.888, 1.205), (.86, 1.215), (0, 1.215)]
lower = bar(side, -2.14, .944, 'paint', 'lower')
wing = [(.80, .45), (.890, .455), (.902, .50), (.909, .62), (.914, .80), (.915, .95), (.910, 1.06), (.898, 1.105), (.872, 1.130), (.82, 1.140), (0, 1.145)]
front = bar(wing, .950, 2.245, 'paint', 'front')
def round_end(o, z, w, seg=5):  # rounds the outline of one end
    bm = bmesh.new(); bm.from_mesh(o.data); E = [e for e in bm.edges if all(abs(-v.co.y - z) < 1e-4 for v in e.verts)]
    bmesh.ops.bevel(bm, geom=E, offset=w, segments=seg, profile=.5, affect='EDGES'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
round_end(lower, -2.14, .035); round_end(lower, .944, .004, 1); round_end(front, 2.245, .04); round_end(front, .950, .004, 1)
G = .0035
cuts = [archcut(WR, .45, 1.3), archcut(WR, -1.3, -.45)]
for s in (1, -1):
    X = sorted((s * .885, s * 1.0)); cuts += [slot(*X, .50, 1.3, -.105 - G, -.105 + G), slot(*X, .93, 1.3, -1.015 - G, -1.015 + G), slot(*X, .50 - G, .50 + G, -.80, .95), slot(*X, 1.193, 1.199, -2.2, .95)]
    cuts += [slot(*sorted((s * .655 - G, s * .655 + G)), .70, 1.3, -2.2, -2.125)]
cuts += [slot(-.66, .66, .70 - G, .70 + G, -2.2, -2.125), prismx(rrect(-1.86, -1.70, 1.035, 1.17, .02), -.93, -.905, BLK)]
cut(lower, cuts); cut(front, [archcut(WF, .45, 1.3), archcut(WF, -1.3, -.45)] + [prismz([(s * .668 + .1305 * cos(k / 40 * 2 * pi), .962 + .1305 * sin(k / 40 * 2 * pi)) for k in range(40)], 2.16, 2.4, BLK) for s in (1, -1)])
both(prismx(rrect(-1.856, -1.704, 1.039, 1.166, .02), -.9139, -.90, 'paint')) if 0 else prismx(rrect(-1.8565, -1.7035, 1.0385, 1.1665, .018), -.9125, -.895, 'paint')  # fuel flap

# ---- bonnet: flat outer strips, a raised middle with crisp creases
def hood(z, dy, k=1): return [(x, y + dy, z) for x, y in sym([(.742, 1.13 - dy), (.744, 1.176), (.728, 1.190), (.60, 1.196), (.47, 1.200), (.435, 1.222), (.415, 1.228), (.20, 1.236), (0, 1.239)])]
h = loft([hood(.975, .012), hood(1.4, .004), hood(1.85, -.012), hood(2.11, -.028), hood(2.19, -.036), hood(2.222, -.050), hood(2.234, -.072)], 'paint', 'hood')
both(prismz(rrect(.50, .60, 1.186, 1.2075, .008, 2), 1.02, 1.05, BLK))
for x in (.12, .30): both(bevel(box(x - .055, x + .055, 1.225, 1.2455, 1.00, 1.03, BLK), .004))
bevel(box(-.70, .70, 1.14, 1.222, .925, .978, BLK), .006)  # cowl
for s in (-1, 1):  # wipers
    x = -.42 + (.52 if s > 0 else 0); tube([(x, 1.232, .955), (x + .06, 1.262, .905), (x + .36, 1.300, .885)], .007, BLK, 6); bevel(box(x - .02, x + .56, 1.262, 1.272, .893, .905, BLK), .003)

# ---- cabin above the belt: a hollow frame with the windows cut out of it
def frame(d, top=1.80, bot=1.205): # d: how far inside the outer skin
    x0, x1, zr0, zr1, zf0, zf1 = .884 - d, .808 - d, -2.128 + d, -2.095 + d, .940 - d * 1.2, .545 - d * 1.2
    return [(-x0, bot, zr0), (x0, bot, zr0), (x0, bot, zf0), (-x0, bot, zf0), (-x1, top, zr1), (x1, top, zr1), (x1, top, zf1), (-x1, top, zf1)]
cab = hexa(frame(0), 'paint', 'cab'); 
bm = bmesh.new(); bm.from_mesh(cab.data); E = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > .3]; bmesh.ops.bevel(bm, geom=E, offset=.038, segments=5, profile=.5, affect='EDGES'); bm.to_mesh(cab.data); bm.free()
wz = lambda y: .940 + (.545 - .940) * (y - 1.205) / .595  # the windscreen's lean
W1 = rpoly([(-.045, 1.262), (wz(1.262) - .115, 1.262), (wz(1.735) - .095, 1.735), (-.045, 1.735)], .045); W2 = rrect(-.955, -.165, 1.262, 1.735, .045); W3 = rrect(-1.985, -1.075, 1.262, 1.735, .045)
holes = [hexa([(x, y - .01 if y < 1.5 else y + .02, z) for x, y, z in frame(.045)], BLK, 'in')] + [prismx(w, -1.2, 1.2, BLK) for w in (W1, W2, W3)]
holes += [loft([[(x * 1.0, y, z) for x, y in rpoly([(-.775, 1.255), (.775, 1.255), (.712, 1.755), (-.712, 1.755)], .05)] for z in (.3, 1.3)], BLK), prismz(rrect(-.56, .56, 1.275, 1.70, .05), -2.4, -1.8, BLK)]
for s in (1, -1):
    X = sorted((s * .78, s * 1.0)); holes += [slot(*X, 1.2, 1.79, -.105 - G, -.105 + G), slot(*X, 1.2, 1.79, -1.015 - G, -1.015 + G), slot(*sorted((s * .655 - G, s * .655 + G)), 1.2, 1.79, -2.2, -2.085)]
cut(cab, holes)
hexa(frame(.014, 1.785, 1.225), 'glass', 'panes')
for w, x in ((W1, 1), (W2, 1), (W3, 1)):  # bright line along the sill of each window
    z0, z1 = min(p[0] for p in w), max(p[0] for p in w); both(bevel(hexa([(.870, 1.238, z0), (.886, 1.238, z0), (.886, 1.238, z1), (.870, 1.238, z1), (.868, 1.252, z0), (.8835, 1.252, z0), (.8835, 1.252, z1), (.868, 1.252, z1)], SAT), .003, 1))

# ---- roof with its rain gutters
roof = bar([(.795, 1.792), (.826, 1.796), (.838, 1.806), (.838, 1.822), (.826, 1.836), (.795, 1.858), (.72, 1.882), (.55, 1.900), (.30, 1.909), (0, 1.912)], -2.140, .592, 'paint', 'roof'); round_end(roof, .592, .035); round_end(roof, -2.140, .03)
ROOF = lambda x: next(b + (a - b) * (c - abs(x)) / (c - d) for (c, b), (d, a) in (((.795, 1.858), (.72, 1.882)), ((.72, 1.882), (.55, 1.900)), ((.55, 1.900), (.30, 1.909)), ((.30, 1.909), (0, 1.912))) if d <= abs(x) <= c)
cut(roof, [prismx(rrect(-.33, .20, 1.88, 2.0, .01), -.45, .45, BLK)] if 0 else [])
both(tube([(.843, 1.813, z) for z in (-2.09, -1, 0, .53)], .0085, BLK, 6))
XS = [-.44, -.42, -.36, -.30, -.15, 0, .15, .30, .36, .42, .44]; sr = lambda m, e, dy: loft([[(x + math.copysign(e, x) * (abs(x) > .43), ROOF(x) + dy, z) for x in XS] for z in (-.40 - e, .24 + e)], m, 'sunroof', cap=False, closed=False)
sr(BLK, .012, .0012); sr('glass', 0, .0024)
loft([[(x, 1.905, z) for x, z in rrect(-.025, .025, -1.98, -1.82, .024)], [(x * .4, 1.955, z * .6 - .78) for x, z in rrect(-.025, .025, -1.98, -1.82, .024)]], BLK)
bevel(box(-.16, .16, 1.822, 1.842, -2.152, -2.115, 'tail'), .005)

# ---- flared arches in body colour, black inner lip
def flare(zc, half):
    sec = [(-.004, .80), (-.004, .985), (.004, .993), (.020, .996), (.036, .990), (.056, .966), (.074, .935), (.082, .905), (.082, .80)]; P = []; path = arch(.485, .6, 179.4, 44); rings = []
    for i, (z, y) in enumerate(path):
        a, b = path[max(0, i - 1)], path[min(len(path) - 1, i + 1)]; t = (b[0] - a[0], b[1] - a[1]); l = math.hypot(*t); n = (t[1] / l, -t[0] / l); rings.append([(x, HUB + y + n[1] * r, zc + z + n[0] * r) for r, x in sec])
    both(loft(rings, 'paint', 'flare'))
    lip = [[(x, HUB + y * k, zc + z * k) for x, k in ((.70, .986), (.980, .986), (.980, 1.0), (.70, 1.0))] for z, y in path]; both(loft(lip, BLK, 'lip'))
flare(WF, 1); flare(WR, 1)

# ---- side strips with a bright insert, exposed hinges, handles
for z0, z1 in ((-2.09, -1.03), (-1.0, -.12), (-.09, .93), (.965, 2.17)):
    both(bevel(box(.900, .932, .985, 1.040, z0, z1, BLK), .008, 2)); both(bevel(box(.92, .9355, 1.003, 1.022, z0 + .02, z1 - .02, SIL), .002, 1))
for z in (.947, -.105):
    for y in (.66, 1.115): both(cyl((.918, y, z + .012), .0115, .075, 'y', 'paint', 12, .003)); both(bevel(box(.905, .917, y - .028, y + .028, z - .05, z + .06, 'paint'), .003, 1))
for z in (.0, -.915):
    both(bevel(box(.90, .921, 1.072, 1.118, z - .035, z + .175, BLK), .006)); both(bevel(box(.930, .950, 1.083, 1.106, z + .012, z + .165, 'paint'), .007, 2)); both(cyl((.935, 1.0945, z - .008), .0165, .036, 'x', CHR, 18, .003)); both(bevel(box(.91, .945, 1.086, 1.103, z + .148, z + .165, 'paint'), .004, 1))

# ---- running boards, side pipes, underside
both(bevel(box(.78, .965, .395, .448, -.80, 1.02, BLK), .014, 3)); both(bevel(box(.86, .95, .447, .4525, -.72, .94, SIL), .002, 1))
for k in range(9): both(box(.865, .945, .4525, .4555, -.66 + k * .19, -.60 + k * .19, BLK))
for z in (-.505, -.625): 
    both(lathe([(-.16, .030), (.05, .036), (.075, .0385), (.079, .0365), (.076, .0335), (-.05, .0315)], (.915, .352, z), 'x', 'tips', 28))
    both(cyl((.88, .352, z), .0312, .01, 'x', BLK, 20))
box(-.80, .80, .30, .50, -2.05, 2.10, BLK); box(-.45, .45, .24, .32, -1.9, 1.9, BLK)
for z in (WF, WR): cyl((0, HUB, z), .055, 1.4, 'x', DRK, 12); lathe([(-.12, 0), (-.1, .09), (0, .14), (.1, .09), (.12, 0)], (.12, HUB, z), 'z', DRK, 14)

# ---- front: bars grille, round lamps, bumper with three big intakes
g = rrect(-.445, .445, .815, 1.128, .05); prismz(g, 2.18, 2.252, BLK, 'gback')
loft([[(x * k, .9715 + (y - .9715) * k, z) for x, y in g] for k, z in ((1.0, 2.23), (1.0, 2.285), (.985, 2.297), (.962, 2.297), (.955, 2.288), (.955, 2.25))], SAT, 'gframe', cap=False)
for k in range(-8, 9):
    if k == 0: continue
    x = k * .0495; bevel(hexa([(x - .010, .832, 2.25), (x + .010, .832, 2.25), (x + .0045, .832, 2.291), (x - .0045, .832, 2.291), (x - .010, 1.111, 2.25), (x + .010, 1.111, 2.25), (x + .0045, 1.111, 2.291), (x - .0045, 1.111, 2.291)], CHR), .002, 1)
cyl((0, .972, 2.285), .112, .02, 'z', BLK, 40, .005); star((0, .972, 2.296), .106, CHR, 1, .014)
for s in (1,):
    c = (.668, .962, 2.24)
    both(lathe([(-.05, .150), (.020, .150), (.030, .146), (.034, .139), (.030, .133), (.0, .129)], c, 'z', BLK, 48))
    both(lathe([(.0, .131), (-.010, .10), (-.036, .062), (-.05, .0)], c, 'z', 'chrome#.10,.105,.115', 40))
    both(lathe([(.004, .128), (.020, .125), (.026, .117), (.020, .109), (.004, .106)], c, 'z', 'head', 48))
    both(lathe([(-.035, .038), (-.012, .0375), (-.002, .030), (.004, .017), (.006, 0)], c, 'z', 'head', 28)); both(lathe([(-.04, .054), (-.004, .054), (.000, .046), (-.004, .039), (-.03, .037)], c, 'z', SAT, 28))
    for a in (-1, 1): both(bevel(box(.668 + a * .078 - .009, .668 + a * .078 + .009, .938, .986, 2.215, 2.234, 'head'), .003, 1))
    # turn signal on top of the wing
    both(loft([[(.805 + x * k, y, 2.02 + z * k) for x, z in rrect(-.036, .036, -.105, .115, .034)] for k, y in ((.98, 1.128), (.98, 1.144), (.92, 1.146))], BLK)); both(loft([[(.805 + x * k, y, 2.02 + z * k) for x, z in rrect(-.036, .036, -.105, .115, .034)] for k, y in ((.86, 1.14), (.86, 1.153), (.78, 1.163), (.5, 1.168))], 'trim#.50,.15,.02'))
plan = lambda z0, z1, w: [(-w, z0), (w, z0), (w, z1 - .13), (w - .035, z1 - .06), (w - .12, z1 - .012), (w - .22, z1), (-w + .22, z1), (-w + .12, z1 - .012), (-w + .035, z1 - .06), (-w, z1 - .13)]
def deck(z0, z1, w, levels, m, name): return loft([[(x * k, y, z0 + (z - z0) * q) for x, z in rpoly(plan(z0, z1, w), .03, 3)] for y, k, q in levels], m, name)
fb = deck(2.06, 2.425, .945, [(.440, .965, .90), (.452, .985, .955), (.475, .993, .975), (.60, 1, 1), (.735, 1, 1), (.762, .992, .985), (.775, .97, .94)], 'paint', 'bumper')
cc = [prismz(rrect(-.395, .395, .478, .655, .025), 2.30, 2.6, BLK)]
for s in (1, -1): cc += [prismz([(s * x, y) for x, y in rpoly([(.475, .478), (.835, .478), (.850, .600), (.815, .715), (.475, .715)], .03)], 2.27, 2.6, BLK)]
cut(fb, cc)
for y in (.51, .54, .57, .60, .63): bevel(box(-.40, .40, y - .003, y + .003, 2.375, 2.392, DRK), .001, 1)
for k in range(-13, 14): box(k * .03 - .002, k * .03 + .002, .475, .66, 2.372, 2.384, DRK)
for y in (.51, .54, .57, .60, .63, .66, .69): both(box(.47, .84, y - .003, y + .003, 2.325, 2.338, DRK))
for k in range(12): both(box(.49 + k * .03 - .002, .49 + k * .03 + .002, .475, .715, 2.322, 2.334, DRK))
both(bevel(hexa([(.63, .478, 2.33), (.65, .478, 2.33), (.65, .478, 2.405), (.63, .478, 2.415), (.63, .715, 2.33), (.65, .715, 2.33), (.65, .715, 2.405), (.63, .715, 2.415)], SIL), .003, 1))
bevel(box(-.46, .46, .418, .455, 2.12, 2.405, SIL), .012, 2); bevel(box(-.26, .26, .672, .752, 2.41, 2.434, BLK), .004, 1)

# ---- mirrors
both(tube([(.86, 1.262, .735), (.93, 1.272, .725), (1.0, 1.292, .705)], .02, BLK, 8))
mm = lambda z, k: [(1.018 + x * k, 1.355 + y * k, z) for x, y in rrect(-.105, .105, -.082, .078, .038, 4)]
both(loft([mm(.655, .97), mm(.66, 1), mm(.70, 1), mm(.74, .93), mm(.768, .78), mm(.782, .5)], 'paint', 'mir')); both(loft([mm(.653, .9), mm(.6535, .9)], 'chrome#.55,.58,.62')); both(bevel(box(1.075, 1.128, 1.352, 1.366, .67, .745, 'trim#.6,.22,.04'), .004, 1))

# ---- back: spare wheel in its cover, low square lamps, bumper
c = (0, 1.03, -2.14)
lathe([(-.055, .20), (-.055, .372), (-.075, .387), (-.12, .392), (-.185, .390), (-.207, .378), (-.216, .358), (-.216, .0)], c, 'z', 'paint', 72); lathe([(-.112, .391), (-.114, .3965), (-.128, .3965), (-.130, .391)], c, 'z', SAT, 72)
lathe([(-.214, .300), (-.2195, .297), (-.2195, .291), (-.214, .288)], c, 'z', SAT, 72); star((0, 1.03, -2.356), .082, CHR, -1, .012); cyl((0, 1.03, -2.17), .17, .08, 'z', BLK, 24)
for y in (.86, 1.13, 1.55): bevel(box(-.70, -.60, y - .02, y + .02, -2.158, -2.135, 'paint'), .004, 1); cyl((-.655, y, -2.158), .012, .09, 'y', 'paint', 12, .003)
bevel(box(.545, .63, 1.02, 1.11, -2.155, -2.135, BLK), .006); bevel(box(.555, .575, 1.0, 1.13, -2.178, -2.150, 'paint'), .006)
tube([(.10, 1.262, -2.145), (.02, 1.30, -2.150), (-.30, 1.33, -2.146)], .006, BLK, 6)
both(bevel(box(.690, .882, .700, .842, -2.165, -2.10, BLK), .012, 2)); both(bevel(box(.704, .795, .714, .828, -2.182, -2.14, 'tail'), .009, 2)); both(bevel(box(.799, .870, .773, .828, -2.182, -2.14, 'tail'), .009, 2)); both(bevel(box(.799, .870, .714, .768, -2.180, -2.14, 'trim#.62,.60,.58'), .009, 2))
for k in range(4): both(box(.708, .791, .733 + k * .025, .7345 + k * .025, -2.1835, -2.18, 'trim#.10,.004,.004'))
def back(z0, z1, w, levels, m, name): return loft([[(x * k, y, z0 + (z - z0) * q) for x, z in [(a, 2 * z0 - b) for a, b in rpoly(plan(z0, 2 * z0 - z1, w), .03, 3)]] for y, k, q in levels], m, name)
rb = back(-2.02, -2.335, .945, [(.430, .965, .86), (.445, .985, .93), (.47, 1, .97), (.60, 1, 1), (.655, .99, .985), (.668, .97, .94)], 'paint', 'rbump')
bevel(box(-.50, .50, .425, .52, -2.33, -2.20, BLK), .012, 2); both(bevel(box(.64, .80, .555, .578, -2.338, -2.31, 'tail'), .004, 1)); bevel(box(-.30, .30, .6675, .6735, -2.30, -2.16, DRK), .002, 1)

for o in list(SC.objects): o['node'] = 'body'
# ---- wheels: 22 inch, ten twin spokes, black with bright faces; brakes stay with the body
def wheel(s, zc, tag):
    before = set(SC.objects); X = s * .795; c = (X, HUB, zc); R, w = .4, .1475; q = lambda L: [(s * a, b) for a, b in L]
    lathe(q([(-.118, .287), (-.136, .300), (-.1465, .330), (-.1455, .358), (-.137, .379), (-.122, .392), (-.098, .3985), (-.074, R), (-.072, .391), (-.060, .391), (-.058, R), (-.007, R), (-.005, .391), (.007, .391), (.009, R), (.058, R), (.060, .391), (.072, .391), (.074, R), (.098, .3985), (.122, .392), (.137, .379), (.1455, .358), (.1465, .330), (.136, .300), (.118, .287)]), c, 'x', 'trim#.018,.018,.019', 64)
    for k in range(48):  # shoulder blocks
        a = k / 48 * 2 * pi
        for sd in (-1, 1):
            P = [(sd * .1, .3975), (sd * .1385, .379)]; da = .016
            bm = bmesh.new(); v = [bm.verts.new(B((X + x, HUB + r * sin(a + t), zc + r * cos(a + t)))) for (x, r), t in ((P[0], -da), (P[0], da), (P[1], da), (P[1], -da))]; vt = [bm.verts.new(B((X + x * 1.012, HUB + (r + .0045) * sin(a + t), zc + (r + .0045) * cos(a + t)))) for (x, r), t in ((P[0], -da * .9), (P[0], da * .9), (P[1], da * .9), (P[1], -da * .9))]
            for f in ((vt[0], vt[1], vt[2], vt[3]), (v[0], v[1], vt[1], vt[0]), (v[1], v[2], vt[2], vt[1]), (v[2], v[3], vt[3], vt[2]), (v[3], v[0], vt[0], vt[3])): bm.faces.new(f)
            link(bm, 'blk', 'trim#.018,.018,.019', 10)
    lathe(q([(-.125, .292), (-.115, .272), (.02, .262), (.085, .268), (.112, .276), (.120, .283), (.127, .291), (.1235, .2955), (.116, .294)]), c, 'x', DRK, 64); lathe(q([(.1195, .2830), (.1275, .2905), (.1240, .2958)]), c, 'x', SIL, 64)
    for k in range(10):
        a0 = k / 10 * 2 * pi
        for t in (-1, 1):
            def pt(r, off, x): return (X + s * x, HUB + r * sin(a0) + off * cos(a0), zc + r * cos(a0) - off * sin(a0))
            wi, wo = .0125, .0105; oi, oo = t * .0185, t * .036
            P = [pt(.062, oi - wi, .060), pt(.062, oi + wi, .060), pt(.279, oo + wo, .070), pt(.279, oo - wo, .070), pt(.062, oi - wi * .8, .094), pt(.062, oi + wi * .8, .094), pt(.279, oo + wo * .8, .1155), pt(.279, oo - wo * .8, .1155)]
            bevel(hexa(P, DRK), .0025, 1); T = [(p[0] + s * .0008, HUB + (p[1] - HUB), p[2]) for p in P[4:]]; m = [sum(p[k2] for p in T) / 4 for k2 in range(3)]
            bm = bmesh.new(); v = [bm.verts.new(B((p[0], m[1] + (p[1] - m[1]) * .985, m[2] + (p[2] - m[2]) * .985))) for p in T]; 
            f = bm.faces.new(v); o = link(bm, 'face', SIL, 10)
            if (o.data.polygons[0].normal.x > 0) != (s > 0): o.data.flip_normals()
    lathe(q([(.05, .078), (.088, .076), (.098, .066), (.100, .040), (.108, .036), (.111, .030), (.112, 0)]), c, 'x', DRK, 36); lathe(q([(.1085, .0355), (.1125, .032), (.1115, .028)]), c, 'x', CHR, 30)
    for k in range(5): a = (k + .5) / 5 * 2 * pi; cyl((X + s * .097, HUB + .054 * sin(a), zc + .054 * cos(a)), .008, .012, 'x', SAT, 6)
    lathe(q([(.012, .07), (.012, .205), (.018, .207), (.036, .207), (.042, .205), (.042, .07)]), c, 'x', 'chrome#.34,.34,.35', 48)
    for o in set(SC.objects) - before: o['node'] = tag
    # caliper
    a = [math.radians(v) for v in (150, 162, 174, 186, 198, 210)] if zc > 0 else [math.radians(v) for v in (-30, -18, -6, 6, 18, 30)]
    o = loft([[(X + s * x, HUB + r * sin(t), zc + r * cos(t)) for x, r in ((-.005, .135), (.056, .140), (.060, .16), (.058, .215), (.045, .228), (-.005, .228))] for t in a], 'trim#.45,.012,.012', 'cal'); bevel(o, .004, 1); o['node'] = 'body'
for s, l in ((1, 'l'), (-1, 'r')): wheel(s, WF, 'wheel_f' + l); wheel(s, WR, 'wheel_r' + l)

# ---- shade, join per part, write
for o in SC.objects:
    if o.type != 'MESH': continue
    bm = bmesh.new(); bm.from_mesh(o.data); out = 0; c = sum((v.co for v in bm.verts), __import__('mathutils').Vector()) / max(1, len(bm.verts))
    if all(e.is_manifold for e in bm.edges): v = bm.calc_volume(signed=True)
    else: v = sum(f.calc_area() * f.normal.dot(f.calc_center_median() - c) for f in bm.faces)
    if v < 0: print('inside out', o.name, len(bm.faces), [round(x, 2) for x in c]); 
    if v < 0 and all(e.is_manifold for e in bm.edges): bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(o.data)
    bm.free()
groups = {}
for o in list(SC.objects):
    if o.type != 'MESH': continue
    if o.name.startswith(('px', 'pz')) and not o.data.polygons: continue
    groups.setdefault(o['node'], []).append(o); o.data.shade_smooth()
    try: o.data.set_sharp_from_angle(angle=math.radians(o.get('smooth', 32)))
    except Exception as e: print('sharp', e)
    m = o.modifiers.new('n', 'WEIGHTED_NORMAL'); m.keep_sharp = True; m.weight = 60; apply(o)
for k, L in groups.items():
    bpy.ops.object.select_all(action='DESELECT'); 
    for o in L: o.select_set(True)
    bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = k; o.data.name = k
    print(k, sum(len(p.vertices) - 2 for p in o.data.polygons))
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=True, export_texcoords=False, export_yup=True, export_extras=False)
