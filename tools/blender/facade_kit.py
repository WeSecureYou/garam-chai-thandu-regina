# Facade kit for one and two storey commercial buildings: windows, shop bays, entrances, cornice, parapet coping, awning.
# usage: sh studio/mac.sh /opt/homebrew/bin/blender -b -P tools/blender/facade_kit.py
# Coordinates below are the game's: x along the wall, y up, z out of the wall (the wall face is z = 0).
# Each module is one object; material names tell src/facadekit.js which surface and colour to give a part.
import bpy, bmesh, math, os, random

random.seed(711)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'models', 'kit', 'facade.glb')
bpy.ops.wm.read_factory_settings(use_empty=True)
MATS = {n: bpy.data.materials.new(n) for n in ('brick', 'stone', 'paint', 'wood', 'dark', 'brass', 'glass', 'shopglass', 'snow', 'awning', 'lamp')}
B = lambda x, y, z: (x, -z, y)  # game -> Blender, undone by the glTF exporter's Y-up turn


class Mod:
    def __init__(self, name):
        self.name, self.bm, self.slots = name, bmesh.new(), []

    def slot(self, m):
        if m not in self.slots:
            self.slots.append(m)
        return self.slots.index(m)

    def face(self, pts, mat):
        f = self.bm.faces.new([self.bm.verts.new(B(*p)) for p in pts])
        f.material_index = self.slot(mat)
        return f

    # a box with chamfered edges, so that every arris catches a line of light
    def box(self, mat, x0, x1, y0, y1, z0, z1, bev=0.012):
        t = bmesh.new()
        bmesh.ops.create_cube(t, size=1)
        for v in t.verts:
            v.co.x = x0 if v.co.x < 0 else x1
            v.co.y = -z1 if v.co.y < 0 else -z0
            v.co.z = y0 if v.co.z < 0 else y1
        b = min(bev, (x1 - x0) * .3, (y1 - y0) * .3, (z1 - z0) * .3)
        if b > .002:
            bmesh.ops.bevel(t, geom=list(t.edges), offset=b, segments=1, affect='EDGES', profile=.5)
        self.take(t, mat)

    def take(self, t, mat):
        t.verts.ensure_lookup_table()
        new = [self.bm.verts.new(v.co) for v in t.verts]
        t.verts.index_update()
        for f in t.faces:
            g = self.bm.faces.new([new[v.index] for v in f.verts])
            g.material_index = self.slot(mat)
        t.free()

    # a moulding: the profile [(z, y), ...] drawn out along x, a closed solid with its normals turned outward
    def moulding(self, mat, prof, x0, x1):
        n, i = len(prof), self.slot(mat)
        r0 = [self.bm.verts.new(B(x0, y, z)) for z, y in prof]
        r1 = [self.bm.verts.new(B(x1, y, z)) for z, y in prof]
        fs = [self.bm.faces.new([r0[k], r1[k], r1[(k + 1) % n], r0[(k + 1) % n]]) for k in range(n)]
        fs += [self.bm.faces.new(r0[::-1]), self.bm.faces.new(r1)]
        for f in fs:
            f.material_index = i
        bmesh.ops.recalc_face_normals(self.bm, faces=fs)

    # settled snow: a soft ridge with an uneven top, never a flat slab
    def snow(self, x0, x1, z0, z1, y, h, n=None):
        n = n or max(3, int((x1 - x0) / .16))
        rows = [(0, 0), (.12, .7), (.45, 1), (.8, .75), (1, .0)]
        hs = [h * (.55 + .7 * random.random()) for _ in range(n + 1)]
        hs[0] *= .3
        hs[n] *= .3
        P = [[(x0 + (x1 - x0) * i / n, y + hs[i] * k, z0 + (z1 - z0) * t + (.012 * random.random() if t > .9 else 0)) for t, k in rows] for i in range(n + 1)]
        for i in range(n):
            for j in range(len(rows) - 1):
                self.face([P[i][j], P[i][j + 1], P[i + 1][j + 1], P[i + 1][j]], 'snow')

    def done(self):
        me = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(me)
        self.bm.free()
        for m in self.slots:
            me.materials.append(MATS[m])
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.collection.objects.link(ob)


# single sheets are one-sided: each is wound anticlockwise as seen by whoever looks at it
def pane(m, mat, x0, x1, y0, y1, z):
    m.face([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], mat)


# ---------- upper window: sash frame deep in the wall, sloping stone sill, lintel with keystone. Opening 1.1 x 1.75
def window():
    m, w, h = Mod('window'), 1.1, 1.75
    hw = w / 2
    for s in (-1, 1):
        m.box('paint', s * hw - .075 * (s > 0), s * hw + .075 * (s < 0), 0, h, -.24, -.13)
    m.box('paint', -hw, hw, h - .085, h, -.24, -.13)
    m.box('paint', -hw, hw, 0, .085, -.24, -.12)
    m.box('paint', -hw, hw, h * .5 - .035, h * .5 + .035, -.22, -.14)
    m.box('paint', -.018, .018, h * .5, h - .08, -.205, -.165, .006)
    pane(m, 'glass', -hw + .07, hw - .07, .08, h - .08, -.19)
    # sill: sloped top, a drip under its lip
    m.moulding('stone', [(-.14, -.12), (.075, -.12), (.075, -.095), (.105, -.095), (.105, -.045), (-.14, .012)], -hw - .11, hw + .11)
    m.box('stone', -hw - .14, hw + .14, h, h + .23, -.04, .055, .016)
    m.moulding('stone', [(0, h), (.095, h + .03), (.095, h + .29), (0, h + .29)], -.085, .085)
    m.box('stone', -hw - .17, hw + .17, h + .22, h + .265, -.02, .085, .01)
    m.snow(-hw - .09, hw + .09, -.11, .09, -.03, .075)
    m.snow(-hw - .16, hw + .16, .0, .08, h + .26, .045)
    m.done()


# ---------- shop bay: panelled stall riser, deep frames, mullions, transom. Opening 3.4 x 2.95
def riser(m, x0, x1, z=-.08):
    m.box('paint', x0, x1, 0, .55, z - .22, z)
    n = max(1, round((x1 - x0) / 1.1))
    for i in range(n):
        a, b = x0 + (x1 - x0) * i / n + .09, x0 + (x1 - x0) * (i + 1) / n - .09
        for p, q in ((.09, .12), (.43, .46)):
            m.box('paint', a, b, p, q, z, z + .03, .008)
        for p, q in ((a, a + .03), (b - .03, b)):
            m.box('paint', p, q, .12, .43, z, z + .03, .008)
        m.box('paint', a + .08, b - .08, .17, .38, z, z + .018, .012)
    m.box('dark', x0, x1, 0, .07, z - .02, z + .035)


def glazing(m, x0, x1, posts, z=-.27):
    m.moulding('stone', [(z - .06, .55), (-.02, .55), (-.02, .6), (z - .06, .635)], x0, x1)
    for x in posts:
        a = min(max(x - .035, x0), x1 - .07)
        m.box('paint', a, a + .07, .62, 2.95, z - .035, z + .055)
    for p, q in ((.62, .7), (2.3, 2.39), (2.86, 2.95)):
        m.box('paint', x0, x1, p, q, z - .035, z + .048)
    pane(m, 'shopglass', x0 + .04, x1 - .04, .69, 2.31, z)
    pane(m, 'shopglass', x0 + .04, x1 - .04, 2.38, 2.87, z)


def shop():
    m = Mod('shop')
    riser(m, -1.7, 1.7)
    glazing(m, -1.7, 1.7, (-1.7, -.57, .57, 1.7))
    m.done()


# ---------- recessed entrance: splayed glass returns down to a door set back 0.9 m, tiled floor, step
def entry():
    m = Mod('entry')
    for s in (-1, 1):
        a, b = sorted((s * .98, s * 1.7))
        riser(m, a, b)
        glazing(m, a, b, (a, b))
        # the splayed return, from the front post to the door post
        fx, bx, fz, bz = s * .98, s * .63, -.24, -.9
        for mat, p, q in (('paint', 0, .55), ('shopglass', .69, 2.31), ('shopglass', 2.38, 2.87), ('paint', .55, .7), ('paint', 2.3, 2.39), ('paint', 2.86, 2.95)):
            pts = [(bx, p, bz), (fx, p, fz), (fx, q, fz), (bx, q, bz)]
            m.face(pts if s > 0 else pts[::-1], mat)
        m.box('paint', bx - .04, bx + .04, 0, 2.95, bz - .04, bz + .04)
        m.box('paint', fx - .045, fx + .045, 0, 2.95, fz - .02, fz + .08)
    m.box('wood', -.59, -.46, .04, 2.34, -.95, -.88)
    m.box('wood', .46, .59, .04, 2.34, -.95, -.88)
    for p, q in ((.04, .34), (1.0, 1.1), (2.2, 2.34)):
        m.box('wood', -.46, .46, p, q, -.945, -.885)
    m.box('wood', -.4, .4, .42, .94, -.93, -.9, .02)
    pane(m, 'shopglass', -.46, .46, .34, 1.0, -.94)
    pane(m, 'shopglass', -.46, .46, 1.1, 2.2, -.915)
    m.box('brass', -.44, .44, .08, .29, -.885, -.872, .004)
    m.box('brass', .3, .335, .85, 1.3, -.85, -.825, .008)
    for p in (.88, 1.25):
        m.box('brass', .3, .335, p, p + .035, -.88, -.83, .004)
    m.box('paint', -.62, .62, 2.34, 2.46, -.96, -.86)
    pane(m, 'shopglass', -.59, .59, 2.46, 2.87, -.91)
    m.box('paint', -.62, .62, 2.86, 2.95, -.96, -.86)
    m.box('dark', -.7, .7, 0, .045, -.95, -.02, .006)
    m.box('stone', -1.02, 1.02, 0, .085, -.02, .34, .02)
    m.snow(-1.0, -.55, .18, .34, .08, .05)
    m.snow(.5, 1.0, .14, .34, .08, .06)
    m.done()


# ---------- single door with a stone surround, hood and two steps. Opening 1.2 x 2.65
def door():
    m = Mod('door')
    m.box('wood', -.53, .53, .18, 2.2, -.27, -.21)
    for x0, x1 in ((-.42, -.05), (.05, .42)):
        for p, q in ((.35, .95), (1.1, 2.02)):
            m.box('wood', x0, x1, p, q, -.21, -.185, .018)
    for s in (-1, 1):
        a, b = sorted((s * .53, s * .6))
        m.box('paint', a, b, .18, 2.65, -.26, -.15)
    m.box('paint', -.6, .6, 2.2, 2.29, -.26, -.15)
    pane(m, 'glass', -.53, .53, 2.29, 2.6, -.23)
    m.box('paint', -.6, .6, 2.58, 2.65, -.26, -.15)
    m.box('brass', .34, .4, 1.14, 1.2, -.19, -.13, .012)
    for s in (-1, 1):
        a, b = sorted((s * .6, s * .84))
        m.box('stone', a, b, 0, 2.65, -.05, .09, .018)
        m.box('stone', a - .025, b + .025, 0, .34, -.05, .12, .018)
        m.box('stone', a - .025, b + .025, 2.5, 2.65, -.05, .12, .012)
    m.box('stone', -.86, .86, 2.65, 2.93, -.04, .08, .012)
    m.moulding('stone', [(0, 2.93), (.11, 2.93), (.2, 3.0), (.22, 3.07), (0, 3.09)], -.95, .95)
    m.snow(-.93, .93, 0, .2, 3.07, .075)
    m.box('stone', -.95, .95, 0, .09, -.22, .66, .022)
    m.box('stone', -.82, .82, .09, .18, -.22, .34, .022)
    m.snow(-.95, -.5, .42, .66, .085, .07)
    m.snow(.45, .95, .46, .66, .085, .06)
    m.done()


# ---------- cornice (1 m, stretched to fit), dentil, coping, sign frieze mouldings, pilaster base and head
def trims():
    m = Mod('cornice')
    m.moulding('stone', [(-.04, 0), (.055, 0), (.08, .05), (.125, .075), (.125, .12), (.24, .125), (.24, .2), (.265, .215), (.3, .29), (.3, .33), (-.04, .36)], -.5, .5)
    m.done()
    m = Mod('corniceSnow')
    m.snow(-.5, .5, -.02, .3, .335, .09, 5)
    m.done()
    m = Mod('dentil')
    m.box('stone', -.055, .055, 0, .11, -.01, .105, .01)
    m.done()
    m = Mod('coping')
    m.moulding('stone', [(-.34, 0), (.07, 0), (.07, .065), (.045, .1), (-.34, .12)], -.5, .5)
    m.done()
    m = Mod('copingSnow')
    m.snow(-.5, .5, -.32, .06, .1, .14, 5)
    m.done()
    m = Mod('band')
    m.moulding('stone', [(-.02, 0), (.05, 0), (.075, .035), (.075, .07), (.04, .1), (-.02, .11)], -.5, .5)
    m.done()
    m = Mod('plinth')
    m.box('stone', -.31, .31, 0, .12, -.02, .2, .02)
    m.box('stone', -.28, .28, .12, .5, -.02, .17, .016)
    m.moulding('stone', [(0, .5), (.19, .5), (.19, .55), (.14, .6), (0, .6)], -.29, .29)
    m.done()
    m = Mod('capital')
    for p, q, hw, d in ((0, .08, .26, .15), (.08, .2, .24, .12), (.2, .28, .28, .19), (.28, .36, .31, .23)):
        m.box('stone', -hw, hw, p, q, -.02, d, .014)
    m.done()


# ---------- fabric awning, 3.4 wide: sags between its ribs, scalloped valance, iron arms, snow lying in the upper half
def awning():
    m = Mod('awning')
    nx, nz, W = 48, 6, 3.4
    ribs = 4

    def top(i, j, lift=0.0):
        x = -W / 2 + W * i / nx
        t = j / nz
        sag = math.sin(math.pi * ((i * ribs / nx) % 1)) * .045 * math.sin(math.pi * t * .9)
        return (x, .72 - .72 * t ** 1.45 - sag + lift, .03 + 1.05 * t)

    for i in range(nx):
        for j in range(nz):
            m.face([top(i, j), top(i, j + 1), top(i + 1, j + 1), top(i + 1, j)], 'awning')
            m.face([top(i, j, -.018), top(i + 1, j, -.018), top(i + 1, j + 1, -.018), top(i, j + 1, -.018)], 'awning')
        k = lambda i: -.17 - .045 * abs(math.sin(math.pi * i * 8 / nx))
        a, b = top(i, nz), top(i + 1, nz)
        m.face([a, (a[0], a[1] + k(i), a[2] + .012), (b[0], b[1] + k(i + 1), b[2] + .012), b], 'awning')
    for s in (-1, 1):
        x = s * (W / 2 - .02)
        pts = [(x, *top(0, j)[1:]) for j in range(nz + 1)]
        for j in range(nz):
            a, b = pts[j], pts[j + 1]
            q = [a, b, (x, -.02, b[2]), (x, -.02, a[2])]
            m.face(q, 'awning')
            m.face(q[::-1], 'awning')
        for j in range(5):
            y, z = -.02 + .1 * j / 5, 1.06 - 1.03 * j / 5
            m.box('dark', x - .015, x + .015, y - .012, y + .013 + .02, z - .21, z, .004)
        m.box('dark', x - .015, x + .015, -.03, .1, .0, .04, .004)
    # snow: its own lumpy sheet, thickest where the cloth is flattest, ragged at the lower edge
    ex = [random.uniform(.38, .66) for _ in range(nx + 1)]
    hs = [random.uniform(.6, 1.25) for _ in range(nx + 1)]

    def snow(i, r):
        x, y, z = top(i, 0)
        t = ex[i] * r
        y = .72 - .72 * t ** 1.45
        return (x, y + .085 * hs[i] * math.sin(math.pi * (.12 + .88 * r)) + .006, .03 + 1.05 * t)

    for i in range(1, nx - 1):
        for j in range(5):
            m.face([snow(i, j / 5), snow(i, (j + 1) / 5), snow(i + 1, (j + 1) / 5), snow(i + 1, j / 5)], 'snow')
    m.done()


# ---------- gooseneck lamp over a sign frieze
def lamp():
    m = Mod('lamp')
    m.box('dark', -.05, .05, -.06, .06, -.01, .03, .01)
    pts = [(.03 + .34 * t, .16 * math.sin(math.pi * t * .85)) for t in [i / 7 for i in range(8)]]
    for (za, ya), (zb, yb) in zip(pts, pts[1:]):
        m.box('dark', -.012, .012, min(ya, yb) - .012, max(ya, yb) + .012, za, zb, .004)
    z, y = pts[-1]
    ring = lambda r, h: [(r * math.cos(a), y + h, z + r * math.sin(a)) for a in [i * math.pi / 5 for i in range(10)]]
    for r0, h0, r1, h1, mat in ((.03, .04, .06, .0, 'dark'), (.06, .0, .14, -.08, 'dark'), (.12, -.08, .03, -.075, 'lamp')):
        a, b = ring(r0, h0), ring(r1, h1)
        for i in range(10):
            j = (i + 1) % 10
            m.face([a[i], a[j], b[j], b[i]], mat)
            m.face([b[i], b[j], a[j], a[i]], mat)
    m.done()


window()
shop()
entry()
door()
trims()
awning()
lamp()
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_normals=True, export_texcoords=False, export_apply=True, export_yup=True)
for o in bpy.data.objects:
    o.data.calc_loop_triangles()
    print('module', o.name, len(o.data.loop_triangles), 'tris')
print('wrote', os.path.getsize(OUT), 'bytes')
