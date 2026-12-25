# Eight lit, stocked shop interiors, path traced, for the parallax rooms behind shop windows (src/citytex.js).
# usage: sh studio/mac.sh /opt/homebrew/bin/blender -b -P tools/blender/shop_rooms.py -- <empty dir for the pictures>
#        then python3 tools/pack_rooms.py <that dir>
# The room is the shader's box: 4.4 m wide, 3 m high, 4 m deep behind a window at y = 0. The camera stands 4 m in front
# of the window and sees exactly the window, so the shader finds a point of the room at .5 + (hit.xy - .5) / (1 + hit.z).
import bpy, math, os, random, sys
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1]
W, H, D = 4.4, 3.0, 4.0
MATS = {}


def mat(col, rough=.6, metal=0.0, emit=0.0):
    key = (col, rough, metal, emit)
    if key not in MATS:
        m = bpy.data.materials.new('m%d' % len(MATS))
        m.use_nodes = True
        p = m.node_tree.nodes['Principled BSDF']
        lin = tuple(((int(col[i:i + 2], 16) / 255) ** 2.2) for i in (0, 2, 4)) + (1,)
        p.inputs['Base Color'].default_value = lin
        p.inputs['Roughness'].default_value = rough
        p.inputs['Metallic'].default_value = metal
        if emit:
            p.inputs['Emission Color'].default_value = lin
            p.inputs['Emission Strength'].default_value = emit
        MATS[key] = m
    return MATS[key]


def mesh(name, verts, faces, m, bevel=0.0):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.materials.append(m)
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL')
        b.width, b.segments = bevel, 2
    return o


def box(x, y, z, sx, sy, sz, m, bevel=0.01, turn=0.0):
    """centre x, y (into the room), foot z"""
    hx, hy = sx / 2, sy / 2
    v = [(dx * hx, dy * hy, dz * sz) for dz in (0, 1) for dy in (-1, 1) for dx in (-1, 1)]
    f = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]
    o = mesh('box', v, f, m, bevel)
    o.location, o.rotation_euler.z = (x, y, z), turn
    return o


def cyl(x, y, z, r, h, m, seg=20, top=None):
    t = r if top is None else top
    v = [(math.cos(a) * r, math.sin(a) * r, 0) for a in (i * math.tau / seg for i in range(seg))]
    v += [(math.cos(a) * t, math.sin(a) * t, h) for a in (i * math.tau / seg for i in range(seg))]
    f = [(i, (i + 1) % seg, (i + 1) % seg + seg, i + seg) for i in range(seg)]
    f += [tuple(range(seg - 1, -1, -1)), tuple(range(seg, seg * 2))]
    o = mesh('cyl', v, f, m)
    o.location = (x, y, z)
    for p in o.data.polygons:
        p.use_smooth = len(p.vertices) == 4
    return o


def ball(x, y, z, r, m, sz=1.0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=r, location=(x, y, z))
    o = bpy.context.object
    o.scale.z = sz
    o.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    return o


def lamp(x, y, z, watts, col=(1, .82, .62), size=.6):
    l = bpy.data.lights.new('l', 'AREA')
    l.energy, l.color, l.size = watts, col, size
    o = bpy.data.objects.new('l', l)
    o.location = (x, y, z)
    bpy.context.scene.collection.objects.link(o)


def pendant(x, y, z=2.15, shade='2a2a2c'):
    cyl(x, y, z + .12, .006, H - z - .12, mat('111111'), 6)
    cyl(x, y, z, .16, .16, mat(shade, .35, .7), 20, top=.04)
    ball(x, y, z + .01, .055, mat('ffcf8a', .5, 0, 14))


def plant(x, y, z=0, s=1.0):
    cyl(x, y, z, .14 * s, .3 * s, mat('8a5a40', .8), 16, top=.18 * s)
    for _ in range(int(90 * s)):
        a, r, h = random.random() * math.tau, random.random() * .28 * s, .35 * s + random.random() * .6 * s
        o = box(x + math.cos(a) * r, y + math.sin(a) * r, z + h, .13 * s, .06 * s, .012,
                mat(random.choice(('2f5d31', '3f7340', '28502c', '517f3a')), .55), 0, random.random() * 3)
        o.rotation_euler.x, o.rotation_euler.y = random.uniform(-.7, .7), random.uniform(-.7, .7)


def shell(wall, floor, ceil, side=None, boards=True):
    mesh('back', [(-W / 2, D, 0), (W / 2, D, 0), (W / 2, D, H), (-W / 2, D, H)], [(0, 1, 2, 3)], mat(wall, .85))
    mesh('left', [(-W / 2, 0, 0), (-W / 2, D, 0), (-W / 2, D, H), (-W / 2, 0, H)], [(0, 1, 2, 3)], mat(side or wall, .85))
    mesh('right', [(W / 2, D, 0), (W / 2, 0, 0), (W / 2, 0, H), (W / 2, D, H)], [(0, 1, 2, 3)], mat(side or wall, .85))
    mesh('ceil', [(-W / 2, 0, H), (-W / 2, D, H), (W / 2, D, H), (W / 2, 0, H)], [(0, 1, 2, 3)], mat(ceil, .9))
    mesh('floor', [(-W / 2, 0, -.02), (W / 2, 0, -.02), (W / 2, D, -.02), (-W / 2, D, -.02)], [(0, 1, 2, 3)], mat(floor, .35))
    if boards:  # floor boards or tile joints, and a skirting
        n = 16
        for i in range(n):
            box(-W / 2 + (i + .5) * W / n, D / 2, -.02, W / n - .012, D, .021 + random.random() * .002, mat(floor, .3 + random.random() * .25), 0)
    box(0, D - .02, 0, W, .03, .1, mat('2b2521', .5))


def shelves(x, y, w, levels, depth, items, wood='6b4a30', z0=.25, gap=.42, turn=False):
    """a wall unit of shelves along x (or along y when turned), stocked"""
    for k in range(levels + 1):
        z = z0 + k * gap
        box(x, y, z, depth if turn else w, w if turn else depth, .035, mat(wood, .5))
        if k == levels:
            break
        s = -w / 2 + .06
        while s < w / 2 - .06:
            sw, sh, col = random.uniform(*items[0]), random.uniform(*items[1]), random.choice(items[2])
            if random.random() > .08:
                px, py = (x, y + s + sw / 2) if turn else (x + s + sw / 2, y)
                if items[3] == 'round':
                    cyl(px, py, z + .036, sw / 2, sh, mat(col, .3), 14, top=sw * .32)
                else:
                    box(px, py, z + .036, depth * .7 if turn else sw * .92, sw * .92 if turn else depth * .7, sh, mat(col, .45), .006)
            s += sw + .012
    for e in (-1, 1):
        box(x + (0 if turn else e * w / 2), y + (e * w / 2 if turn else 0), 0, depth if turn else .04, .04 if turn else depth, z0 + levels * gap, mat(wood, .5))


def chair(x, y, col='5a3a24', turn=0.0):
    m = mat(col, .45)
    for dx in (-.17, .17):
        for dy in (-.17, .17):
            box(x + dx * math.cos(turn) - dy * math.sin(turn), y + dx * math.sin(turn) + dy * math.cos(turn), 0, .035, .035, .45, m)
    box(x, y, .45, .4, .4, .045, m, .015, turn)
    box(x - math.sin(turn) * .18, y + math.cos(turn) * .18, .49, .38, .035, .42, m, .015, turn)


def table(x, y, top='c9b79a', r=.38):
    cyl(x, y, 0, .22, .03, mat('1c1c1e', .3, .8))
    cyl(x, y, .03, .035, .69, mat('1c1c1e', .3, .8), 12)
    cyl(x, y, .72, r, .04, mat(top, .25), 28)
    cyl(x + .1, y - .05, .76, .045, .09, mat('eeeae2', .2), 14, top=.055)


def cafe():
    shell('7b4a34', '9a6b45', 'd9d0c2', side='cdbfa8')
    box(.5, 3.1, 0, 2.6, .6, 1.02, mat('4a2f1e', .5), .02)
    box(.5, 3.1, 1.02, 2.75, .72, .05, mat('d8d2c8', .2))
    box(1.25, 3.05, 1.07, .62, .42, .38, mat('c7c9cc', .18, .95), .05)
    for i in range(4):
        cyl(1.05 + i * .13, 2.82, 1.07, .035, .08, mat('f2eee6', .2), 12)
    box(-.2, 3.02, 1.07, .9, .4, .3, mat('dfe8ea', .05), .03)
    for i in range(14):
        ball(-.55 + i * .058, 2.95, 1.13, .045, mat(random.choice(('b9722f', '8a4a1f', 'd9a45a')), .6), .7)
    for x in (-1.05, .15, 1.35):
        box(x, D - .03, 1.75, 1.0, .04, .75, mat('15181a', .8), .02)
        for k in range(6):
            box(x - .12 + random.uniform(-.05, .05), D - .06, 1.86 + k * .09, random.uniform(.4, .66), .01, .022, mat('d8d4c8', .9), 0)
    shelves(-1.75, 3.78, .8, 3, .26, ((.07, .11), (.14, .28), ('c8b28a', '7a4a2a', 'e8e0d0', '3d5a48'), 'round'), z0=.9, gap=.36)
    table(-1.15, 1.3), chair(-1.6, 1.3, turn=math.pi / 2), chair(-.72, 1.35, turn=-math.pi / 2)
    table(1.2, 1.0), chair(1.22, 1.45)
    for x in (-1.2, 0, 1.2):
        pendant(x, 1.6 if x else 2.6)
    plant(1.85, 2.3)
    lamp(0, 2.0, H - .05, 42), lamp(0, .5, H - .05, 14, (1, .9, .8))


def clothes():
    shell('e4ddd2', 'b89a76', 'f0ece4')
    for x, col in ((-1.35, '7c2630'), (-.55, '20304c'), (1.45, 'c9b89a')):
        cyl(x, .95, 0, .28, .09, mat('efeae0', .3))
        for dx in (-.08, .08):
            cyl(x + dx, .95, .09, .065, .78, mat('2b2d33', .7), 12, top=.08)
        cyl(x, .95, .85, .17, .55, mat(col, .75), 18, top=.23)
        for dx in (-.25, .25):
            cyl(x + dx, .95, .9, .055, .5, mat(col, .75), 10)
        cyl(x, .95, 1.4, .06, .1, mat('d8c8b4', .5), 12)
        ball(x, .95, 1.62, .11, mat('d8c8b4', .5), 1.25)
    cols = ('8d2f36', '2b4568', 'd8d2c4', '35583f', '1f2226', 'b5823a', '6a4a6e', 'a8b4bd')
    for y, x0, n in ((3.55, -1.9, 17), (3.55, .25, 17)):
        box(x0 + .8, y, 1.72, 1.75, .03, .03, mat('b9bcc0', .2, 1))
        for i in range(n):
            x = x0 + i * .1
            box(x, y, .72 + random.uniform(-.05, .12), .065, .46, .95 - random.uniform(0, .12), mat(random.choice(cols), .85), .025)
    shelves(2.05, 2.1, 1.5, 4, .3, ((.2, .3), (.08, .16), cols, 'box'), wood='d9d2c4', z0=.3, turn=True)
    box(.35, 2.0, 0, 1.1, .7, .62, mat('a98a64', .4), .02)
    for i in range(3):
        box(.0 + i * .34, 2.0, .62, .28, .4, random.uniform(.1, .18), mat(random.choice(cols), .85), .02)
    for x in (-1.3, 0, 1.3):
        cyl(x, 1.4, H - .02, .09, .02, mat('fff2df', .5, 0, 12))
    lamp(0, 1.6, H - .05, 48, (1, .92, .82)), lamp(-1, 3.0, H - .05, 16), lamp(1, .4, 2.6, 8)


def lobby():
    shell('b7bdc0', '4b4f55', 'eef0f2', side='8f969b')
    box(0, D - .06, .3, 2.4, .08, 2.3, mat('8a6844', .4), .01)
    for i in range(12):
        box(-1.1 + i * .2, D - .12, .3, .05, .04, 2.3, mat('6c4f33', .4))
    box(-.2, 2.7, 0, 1.9, .65, 1.05, mat('e9e6e0', .15), .04)
    box(-.2, 2.36, .1, 1.7, .03, .06, mat('bfe4ff', .5, 0, 6))
    for x in (-.6, .3):
        box(x, 2.8, 1.22, .5, .05, .32, mat('111316', .2))
        box(x, 2.8, 1.05, .05, .08, .2, mat('777b80', .3, 1))
    for y in (1.0, 1.8):
        box(1.6, y, .15, .65, .7, .3, mat('2f4658', .8), .08)
        box(1.9, y, .4, .12, .7, .5, mat('2f4658', .8), .05)
    cyl(1.05, 1.4, 0, .28, .42, mat('c9b79a', .3), 24)
    plant(-1.75, 1.5, s=1.35), plant(1.8, 3.4, s=1.2)
    for x in (-1.2, 1.2):
        for y in (1.0, 2.8):
            box(x, y, H - .02, .9, .5, .015, mat('f4f8ff', .5, 0, 5))
    lamp(0, 1.8, H - .06, 40, (.92, .95, 1.0))


def phones():
    shell('eef0f3', 'c9c5bd', 'f6f7f9')
    for x, col in ((-1.25, '2a63d8'), (.0, '14b0c4'), (1.25, '7a3fd0')):
        box(x, D - .05, 1.15, 1.0, .05, 1.25, mat(col, .4, 0, 2.2), .015)
        box(x, D - .09, 1.55, .26, .02, .55, mat('101216', .15), .03)
    for y in (1.2, 2.5):
        for x in (-1.05, 1.05):
            box(x, y, .82, 1.45, .6, .06, mat('c8a67c', .3), .015)
            for dx in (-.65, .65):
                box(x + dx, y, 0, .06, .5, .82, mat('d8dadd', .3, .8))
            for i in range(5):
                o = box(x - .52 + i * .26, y, .9, .09, .18, .012, mat('0c0d10', .1), .006)
                o.rotation_euler.x = .35
                box(x - .52 + i * .26, y - .2, .88, .1, .05, .003, mat('f4f4f2', .6), 0)
    shelves(-2.08, 2.4, 1.6, 3, .2, ((.12, .2), (.16, .28), ('f4f4f2', '1b1d22', '3a6fd0', 'd8dadd'), 'box'), wood='e9eaec', z0=.5, turn=True)
    for x in (-1.2, 1.2):
        box(x, 1.8, H - .02, .12, 2.6, .015, mat('ffffff', .5, 0, 7))
    lamp(0, 1.6, H - .06, 34, (.95, .97, 1.0))


def grocer():
    shell('d9d5cb', 'a7a29a', 'eceae4')
    packs = ('a83a2e', 'd19a2e', '3c7a46', 'd8d2c0', '2d5c8c', 'b8642c', '7a2e48', 'e0c250')
    shelves(0, D - .2, 4.2, 5, .36, ((.09, .2), (.14, .3), packs, 'box'), wood='c9c6bf', z0=.18, gap=.4)
    shelves(-2.02, 2.0, 2.6, 4, .34, ((.07, .11), (.2, .32), ('2f6a3a', '8a3a22', 'd8b23a', 'e8e4d8', '3a2a1e'), 'round'), wood='c9c6bf', z0=.2, turn=True)
    shelves(2.02, 2.3, 2.2, 4, .34, ((.14, .24), (.16, .28), packs, 'box'), wood='e4e8ea', z0=.2, turn=True)
    box(1.82, 2.3, 2.02, .06, 2.2, .06, mat('dff4ff', .5, 0, 9))
    box(-.55, 1.45, 0, 1.6, .75, .55, mat('7a5a38', .6), .02)
    for _ in range(150):
        col = random.choice(('d8641c', 'b82a22', '6a9a2a', 'e0b424', 'c4461e'))
        ball(-.55 + random.uniform(-.72, .72), 1.45 + random.uniform(-.3, .3), .6 + random.uniform(0, .09), .055, mat(col, .4))
    box(1.15, .85, 0, .9, .55, .95, mat('33485c', .5), .03)
    box(1.15, .85, .95, .34, .3, .22, mat('1c1e22', .3), .03)
    for x in (-1.1, 1.1):
        box(x, 2.0, H - .02, .18, 2.8, .015, mat('fbfdff', .5, 0, 7))
    lamp(0, 1.5, H - .06, 44, (.97, .98, 1.0))


def barber():
    shell('cfc6b8', '6d645a', 'e8e3da', side='3f5a58')
    for x in (-1.05, 1.05):
        box(x, D - .04, .95, 1.1, .04, 1.45, mat('6b4a30', .4), .02)
        box(x, D - .075, 1.02, .98, .02, 1.31, mat('aab4b8', .02, 1), 0)
        for k in range(5):
            for dx in (-.6, .6):
                ball(x + dx, D - .09, 1.05 + k * .3, .04, mat('ffd9a0', .5, 0, 11))
        box(x, D - .22, .86, 1.2, .36, .05, mat('e6e2da', .15))
        for i in range(6):
            cyl(x - .4 + i * .16, D - .22, .91, .03, random.uniform(.09, .2), mat(random.choice(('2d5c8c', 'b8642c', 'e8e4d8', '1c1e22', '3c7a46')), .2), 12)
        cyl(x, 2.55, 0, .3, .05, mat('c2c4c8', .15, 1), 28)
        cyl(x, 2.55, .05, .07, .4, mat('c2c4c8', .15, 1), 16)
        box(x, 2.55, .45, .55, .55, .14, mat('5a1f1c', .35), .06)
        box(x, 2.29, .56, .5, .12, .66, mat('5a1f1c', .35), .06)
        for dx in (-.31, .31):
            box(x + dx, 2.55, .68, .07, .45, .06, mat('c2c4c8', .15, 1), .02)
    box(0, 1.0, 0, .5, .4, .42, mat('5a1f1c', .35), .08)
    plant(-1.85, 1.4)
    for x in (-1.05, 1.05):
        pendant(x, 2.3, 2.3, 'b9bcc0')
    lamp(0, 1.4, H - .05, 40, (1, .9, .78))


def restaurant():
    shell('5e2a24', '5c3b26', '3a2a22', side='7a4630')
    box(.1, D - .05, 1.1, 2.6, .06, 1.0, mat('2a1a12', .6), .01)
    box(.1, D - .09, 1.18, 2.4, .02, .84, mat('ffb866', .8, 0, 1.6), 0)
    for i in range(9):
        cyl(-.9 + i * .24, D - .16, 1.2, .045, random.uniform(.16, .34), mat(random.choice(('2f5d31', '6a2a1c', 'caa86a', '1c1e22')), .1), 12)
    for y in (1.0, 2.55):
        for x in (-1.25, 1.25):
            table(x, y, 'ede6da', .42)
            chair(x - .48, y, '3a1f16', math.pi / 2), chair(x + .48, y, '3a1f16', -math.pi / 2)
            cyl(x - .08, y + .1, .76, .035, .16, mat('3a5c3a', .08), 12, top=.012)
            ball(x, y, .82, .025, mat('ffb45a', .5, 0, 25))
            pendant(x, y, 1.85, '8a5a2a')
    for x in (-2.12, 2.12):
        for k in (1.0, 2.6):
            box(x, k, 1.3, .04, .6, .75, mat('b9924f', .3, .8), .01)
            box(x * .985, k, 1.36, .02, .48, .63, mat(random.choice(('2a4a5c', '7a5a30', '35583f')), .8), 0)
    plant(0, 3.5, s=1.1)
    lamp(0, 1.8, H - .05, 22, (1, .7, .45))


def bank():
    shell('c3cbd1', '8b8f94', 'eef1f4', side='9aa6b0')
    box(0, 2.9, 0, 3.6, .55, 1.08, mat('23405c', .4), .02)
    box(0, 2.9, 1.08, 3.75, .68, .05, mat('e4e2dc', .15))
    for x in (-.9, 0, .9):
        box(x, 2.9, 1.13, .03, .5, .62, mat('b9bcc0', .2, 1))
    for x in (-1.35, -.45, .45, 1.35):
        box(x, 3.05, 1.3, .42, .04, .28, mat('2a6ad0', .3, 0, 1.4), .008)
    box(0, D - .05, 1.85, 2.2, .05, .55, mat('1d3a54', .4), .01)
    for i in range(3):
        box(-.7 + i * .7, D - .09, 2.02, .42, .02, .2, mat('e8ecf0', .6, 0, .8), 0)
    for x in (-1.3, -.55):
        cyl(x, 1.3, 0, .13, .03, mat('c2c4c8', .15, 1))
        cyl(x, 1.3, .03, .025, .92, mat('c2c4c8', .15, 1), 10)
    box(-.92, 1.3, .86, .75, .025, .06, mat('a3242c', .6), 0)
    plant(1.8, 1.6, s=1.25)
    box(1.75, .8, 0, .5, .45, 1.35, mat('d8dadd', .3, .4), .04)
    box(1.75, .56, .9, .34, .03, .25, mat('2a6ad0', .3, 0, 2), .005)
    for x in (-1.2, 1.2):
        for y in (1.0, 2.4):
            box(x, y, H - .02, .7, .7, .015, mat('f4f8ff', .5, 0, 5))
    lamp(0, 1.6, H - .06, 36, (.93, .95, 1.0))


os.makedirs(OUT, exist_ok=True)
for n, room in enumerate((cafe, clothes, lobby, phones, grocer, barber, restaurant, bank)):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()
    random.seed(40 + n)
    room()
    sc = bpy.context.scene
    cam = bpy.data.cameras.new('c')
    cam.sensor_fit, cam.angle = 'HORIZONTAL', 2 * math.atan(W / 2 / D)
    c = bpy.data.objects.new('c', cam)
    c.location, c.rotation_euler = Vector((0, -D, H / 2)), (math.pi / 2, 0, 0)
    sc.collection.objects.link(c)
    sc.camera = c
    sc.world = bpy.data.worlds.new('w')
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'METAL'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    sc.cycles.device, sc.cycles.samples, sc.cycles.use_denoising = 'GPU', 48, True
    sc.render.resolution_x, sc.render.resolution_y = 528, 360
    sc.view_settings.view_transform = 'Standard'
    sc.render.filepath = os.path.join(OUT, 'room%d.png' % n)
    bpy.ops.render.render(write_still=True)
    print('room', n, room.__name__, flush=True)
