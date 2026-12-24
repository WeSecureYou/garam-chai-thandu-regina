"""Hero market stall and furniture builders (food_cart, tea_stall, veg_stand, cloth_stall, handcart, menu_board, stools_table)."""

import math
from .geom import PropBuilder


def _boards(b, M, row, z, w=1.9, y=0.45, frame="wood_dark"):
    """Painted name board on both long sides, row 0..4 of the sign sheet."""
    h = w / 8.0
    uv = (0.0, 1.0 - (row + 1) / 5.0, 1.0, 1.0 - row / 5.0)
    for sd in (-1, 1):
        b.box((w + 0.07, 0.03, h + 0.07), loc=(0, sd * y, z), mat=M[frame])
        b.decal_quad(w, h, loc=(0, sd * (y + 0.018), z), rot=(0, 0, 0.0 if sd < 0 else math.pi), mat=M["decal_stall"], uv_rect=uv)


def _bulbs(b, M, z, xs=(-0.45, 0.45)):
    for x in xs:
        b.tube([(x, 0, z + 0.22), (x, 0, z + 0.04)], radius=0.006, segs=4, mat=M["rubber"])
        b.sphere(0.065, u_segs=8, v_segs=6, loc=(x, 0, z), scale=(0.9, 0.9, 1.2), mat=M["glow_warm"])


def _poles(b, M, hx, hy, top, mat="iron"):
    for sx in (-hx, hx):
        for sy in (-hy, hy):
            b.cyl(0.02, 0.02, top, segs=6, loc=(sx, sy, top / 2), mat=M[mat])


def _heap(b, mat, x, y, z, nx, ny, r, sq=(1, 1, 0.92), jitter=0.12):
    """Fruit pyramid: each layer one fewer each way."""
    layer = 0
    while nx > 0 and ny > 0:
        for i in range(nx):
            for j in range(ny):
                p = (x + (i - (nx - 1) / 2) * r * 1.95 * sq[0] + b.rng.uniform(-0.008, 0.008), y + (j - (ny - 1) / 2) * r * 1.9, z + r * 0.9 + layer * r * 1.45)
                b.sphere(r, u_segs=6, v_segs=4, loc=p, scale=sq, mat=mat, jitter=jitter, rot=(0, 0, b.rng.uniform(-0.3, 0.3)))
        nx, ny, layer = nx - 1, ny - 1, layer + 1


def _pot(b, M, x, y, z, r, h, mat="steel", lid=True):
    """Bellied steel or brass pot with rim and knobbed lid."""
    b.cyl(r * 0.82, r, h * 0.55, segs=14, loc=(x, y, z + h * 0.275), mat=M[mat])
    b.cyl(r, r * 0.78, h * 0.45, segs=14, loc=(x, y, z + h * 0.775), mat=M[mat])
    b.cyl(r * 0.86, r * 0.86, 0.018, segs=14, loc=(x, y, z + h + 0.009), mat=M["steel"])
    if lid:
        b.cyl(r * 0.7, r * 0.18, 0.045, segs=12, loc=(x, y, z + h + 0.04), mat=M[mat])
        b.sphere(0.024, u_segs=6, v_segs=4, loc=(x, y, z + h + 0.075), mat=M["brass"])


def _tray(b, M, x, y, z, r=0.16):
    b.cyl(r * 0.92, r, 0.025, segs=14, loc=(x, y, z + 0.012), mat=M["steel"])


def _jalebi(b, M, x, y, z):
    """Heap of orange coils on a tray."""
    _tray(b, M, x, y, z)
    for layer, (n, rr) in enumerate(((6, 0.095), (3, 0.05), (1, 0.0))):
        for k in range(n):
            a = k / n * math.tau + layer
            cx, cy, cz = x + math.cos(a) * rr, y + math.sin(a) * rr, z + 0.04 + layer * 0.035
            pts = [(cx + math.cos(t * 1.15) * (0.012 + t * 0.0036), cy + math.sin(t * 1.15) * (0.012 + t * 0.0036), cz) for t in range(11)]
            b.tube(pts, radius=0.011, segs=4, mat=M["jalebi"], closed_ends=False)


def _khaman(b, M, x, y, z):
    """Stacked yellow sponge squares with green chilli bits."""
    _tray(b, M, x, y, z)
    for layer, n in enumerate((3, 2, 1)):
        for i in range(n):
            for j in range(n):
                p = (x + (i - (n - 1) / 2) * 0.075, y + (j - (n - 1) / 2) * 0.075, z + 0.055 + layer * 0.058)
                b.box((0.068, 0.068, 0.055), loc=p, mat=M["khaman"], jitter=0.004)
    b.sphere(0.02, u_segs=5, v_segs=4, loc=(x, y, z + 0.22), scale=(2.2, 0.7, 0.7), mat=M["chutney"])


def _fafda(b, M, x, y, z):
    """Crossed stacks of long ribbed strips."""
    _tray(b, M, x, y, z, 0.17)
    for layer in range(7):
        a = (layer % 2) * 1.25 - 0.6
        for k in (-1, 0, 1):
            b.box((0.26 - layer * 0.012, 0.042, 0.016), loc=(x - math.sin(a) * k * 0.055, y + math.cos(a) * k * 0.055, z + 0.035 + layer * 0.019), rot=(0, 0, a + b.rng.uniform(-0.12, 0.12)), mat=M["fafda"], jitter=0.003)


def build_food_cart(M, rect):
    """Farsan laari: painted cart on bicycle wheels, snack trays piled high, hot pan, striped roof, name boards."""
    b = PropBuilder("food_cart", seed=101)
    for sy in (-0.50, 0.50):
        b.spoked_wheel(0.34, width=0.05, spokes=10, loc=(-0.48, sy, 0.36), rot=(0, 0, math.pi * 0.5), tire_mat=M["rubber"], rim_mat=M["steel"])
    for sy in (-0.36, 0.36):
        b.box((0.06, 0.06, 0.42), loc=(0.82, sy, 0.21), mat=M["wood_dark"])
    # Closed painted body with framed panels
    b.box((1.90, 0.84, 0.56), loc=(0, 0, 0.66), mat=M["paint_red"])
    for sd in (-1, 1):
        for x in (-0.62, 0.0, 0.62):
            b.box((0.52, 0.014, 0.40), loc=(x, sd * 0.426, 0.66), mat=M["paint_yellow"])
            b.box((0.40, 0.016, 0.28), loc=(x, sd * 0.430, 0.66), mat=M["paint_teal"])
            b.sphere(0.075, u_segs=8, v_segs=5, loc=(x, sd * 0.436, 0.66), scale=(1, 0.12, 1), mat=M["paint_yellow"])
    b.box((2.04, 0.96, 0.05), loc=(0, 0, 0.965), mat=M["steel"], bevel=0.01)
    # Trays of jalebi, fafda and khaman down the front and back
    _jalebi(b, M, -0.74, -0.24, 0.99)
    _fafda(b, M, -0.35, -0.23, 0.99)
    _khaman(b, M, 0.05, -0.24, 0.99)
    b.box((0.80, 0.34, 0.22), loc=(-0.45, 0.20, 1.10), mat=M["wood"], bevel=0.008)
    _khaman(b, M, -0.66, 0.20, 1.21)
    _jalebi(b, M, -0.26, 0.20, 1.21)
    # Kadai on the fire, pots and chutney
    b.box((0.40, 0.40, 0.08), loc=(0.50, -0.08, 1.03), mat=M["iron"], bevel=0.008)
    b.cyl(0.12, 0.25, 0.09, segs=16, loc=(0.50, -0.08, 1.115), mat=M["iron"])
    b.cyl(0.22, 0.22, 0.012, segs=16, loc=(0.50, -0.08, 1.165), mat=M["snack_orange"])
    for k in range(9):
        b.sphere(0.04, u_segs=6, v_segs=4, loc=(0.50 + math.cos(k * 2.4) * 0.02 * k, -0.08 + math.sin(k * 2.4) * 0.02 * k, 1.18), scale=(1.2, 1, 0.6), mat=M["snack_brown"], jitter=0.15)
    _pot(b, M, 0.82, 0.18, 0.99, 0.15, 0.26)
    _pot(b, M, 0.45, 0.27, 0.99, 0.11, 0.17, "brass")
    for x, m in ((0.74, "chutney"), (0.89, "veg_tomato")):
        b.cyl(0.06, 0.07, 0.09, segs=10, loc=(x, -0.30, 1.035), mat=M["steel"])
        b.cyl(0.058, 0.058, 0.008, segs=10, loc=(x, -0.30, 1.085), mat=M[m])
    _poles(b, M, 0.98, 0.45, 2.16)
    b.canopy(2.36, -0.66, 0.66, 2.17, 2.17, [M["paint_red"], M["cream"]], cols=9, sag=0.06)
    _boards(b, M, 0, 2.36, w=1.9, y=0.46)
    _bulbs(b, M, 1.84)
    return b.finish(rect)


def build_tea_stall(M, rect):
    """Kitli stall: panelled counter, big kettle on the stove, rows of full chai glasses, pots, tarp roof."""
    b = PropBuilder("tea_stall", seed=102)
    for sx in (-0.78, 0.78):
        for sy in (-0.36, 0.36):
            b.box((0.06, 0.06, 0.14), loc=(sx, sy, 0.07), mat=M["iron"])
    b.box((1.66, 0.80, 0.78), loc=(0, 0, 0.52), mat=M["paint_teal"])
    for sd in (-1, 1):
        for x in (-0.54, 0.0, 0.54):
            b.box((0.44, 0.014, 0.56), loc=(x, sd * 0.406, 0.50), mat=M["cream"])
            b.box((0.34, 0.016, 0.44), loc=(x, sd * 0.410, 0.50), mat=M["paint_yellow" if x else "paint_red"])
    b.box((1.80, 0.92, 0.05), loc=(0, 0, 0.935), mat=M["steel"], bevel=0.008)
    b.box((0.38, 0.38, 0.09), loc=(-0.55, -0.08, 1.005), mat=M["iron"], bevel=0.008)
    b.cyl(0.13, 0.13, 0.02, segs=12, loc=(-0.55, -0.08, 1.06), mat=M["glow_warm"])
    # The kitli: fat kettle with spout and arched handle
    kx, ky, kz = -0.55, -0.08, 1.07
    b.sphere(0.18, u_segs=14, v_segs=9, loc=(kx, ky, kz + 0.14), scale=(1, 1, 0.82), mat=M["steel"])
    b.cyl(0.09, 0.08, 0.035, segs=12, loc=(kx, ky, kz + 0.29), mat=M["steel"])
    b.sphere(0.03, u_segs=7, v_segs=5, loc=(kx, ky, kz + 0.33), mat=M["rubber"])
    b.tube([(kx + 0.14, ky, kz + 0.11), (kx + 0.24, ky, kz + 0.21), (kx + 0.28, ky, kz + 0.28)], radius=[0.032, 0.022, 0.014], segs=7, mat=M["steel"])
    b.tube([(kx - 0.13, ky, kz + 0.24), (kx - 0.09, ky, kz + 0.40), (kx + 0.07, ky, kz + 0.41), (kx + 0.13, ky, kz + 0.25)], radius=0.015, segs=6, mat=M["rubber"])
    # Glasses of cutting chai in rows on trays, both sides
    for y in (-0.30, 0.28):
        b.box((0.58, 0.22, 0.018), loc=(0.08, y, 0.97), mat=M["brass"])
        for i in range(6):
            for j in (-0.052, 0.052):
                x = -0.15 + i * 0.092
                b.cyl(0.027, 0.034, 0.07, segs=8, loc=(x, y + j, 1.015), mat=M["chai"])
                b.cyl(0.036, 0.034, 0.028, segs=8, loc=(x, y + j, 1.064), mat=M["glass"])
    _pot(b, M, 0.62, 0.17, 0.96, 0.17, 0.30)
    _pot(b, M, 0.62, 0.17, 1.31, 0.11, 0.17, "brass")
    _pot(b, M, -0.14, 0.02, 0.96, 0.10, 0.20, "brass")
    for x, m in ((0.50, "snack_gold"), (0.73, "snack_brown")):
        b.cyl(0.085, 0.085, 0.16, segs=12, loc=(x, -0.26, 1.04), mat=M[m])
        b.cyl(0.095, 0.095, 0.21, segs=12, loc=(x, -0.26, 1.065), mat=M["glass"])
        b.cyl(0.10, 0.10, 0.035, segs=12, loc=(x, -0.26, 1.19), mat=M["paint_red"])
    _poles(b, M, 0.88, 0.45, 2.16, "bamboo")
    b.canopy(2.14, -0.66, 0.66, 2.19, 2.12, [M["cloth_tarp_blue"], M["cloth_tarp_blue"], M["paint_yellow"]], cols=9, sag=0.10)
    _boards(b, M, 1, 2.35, w=1.75, y=0.46)
    _bulbs(b, M, 1.84, (-0.3, 0.5))
    return b.finish(rect)


def build_veg_stand(M, rect):
    """Fruit and vegetable stand: skirted rack, six heaped pyramids, bananas hanging, green roof."""
    b = PropBuilder("veg_stand", seed=103)
    b.box((2.00, 0.80, 0.50), loc=(0, 0, 0.45), mat=M["wood_dark"])
    for sd in (-1, 1):
        for k in range(8):
            x = -0.875 + k * 0.25
            b.box((0.23, 0.016, 0.46), loc=(x, sd * 0.408, 0.45), mat=M["burlap_light" if k % 2 else "wood_light"], rot=(0, b.rng.uniform(-0.02, 0.02), 0))
    for sx in (-0.94, 0.94):
        for sy in (-0.36, 0.36):
            b.box((0.07, 0.07, 0.22), loc=(sx, sy, 0.11), mat=M["wood_dark"])
    b.box((2.12, 0.94, 0.04), loc=(0, 0, 0.72), mat=M["wood"])
    kinds = [("veg_tomato", 0.062), ("veg_orange", 0.066), ("veg_green", 0.058), ("veg_brinjal", 0.058), ("veg_onion", 0.060), ("khaman", 0.054)]
    for n, (m, r) in enumerate(kinds):
        x, y = (-0.68 + (n % 3) * 0.68), (-0.24 if n < 3 else 0.24)
        z = 0.74 if n < 3 else 0.90
        if n >= 3:
            b.box((0.60, 0.40, 0.16), loc=(x, y, 0.82), mat=M["wood"])
        for dy in (-0.21, 0.21):
            b.box((0.64, 0.025, 0.11), loc=(x, y + dy, z + 0.055), mat=M["wood_light"])
        for dx in (-0.31, 0.31):
            b.box((0.025, 0.42, 0.11), loc=(x + dx, y, z + 0.055), mat=M["wood_light"])
        _heap(b, M[m], x, y, z + 0.01, 4, 3, r, (1.0, 1.0, 1.35) if m == "veg_brinjal" else (1, 1, 0.92))
    _poles(b, M, 1.02, 0.45, 2.14, "bamboo")
    # Bunches of bananas hung at the corners
    for sx in (-0.82, 0.82):
        b.tube([(sx, -0.40, 2.14), (sx, -0.40, 1.82)], radius=0.008, segs=4, mat=M["burlap"])
        for tier in range(3):
            for k in range(6):
                a = k / 6 * math.tau + tier
                p0 = (sx, -0.40, 1.86 - tier * 0.11)
                b.tube([p0, (sx + math.cos(a) * 0.09, -0.40 + math.sin(a) * 0.09, p0[2] - 0.05), (sx + math.cos(a) * 0.10, -0.40 + math.sin(a) * 0.10, p0[2] + 0.06)], radius=[0.02, 0.028, 0.008], segs=5, mat=M["veg_banana"])
    b.canopy(2.40, -0.68, 0.68, 2.15, 2.15, [M["veg_green"], M["cream"]], cols=9, sag=0.08)
    _boards(b, M, 2, 2.35, w=1.95, y=0.46)
    _bulbs(b, M, 1.84, (-0.35, 0.35))
    return b.finish(rect)


def build_cloth_stall(M, rect):
    """Saree stall: skirted table, tall folded stacks, sarees with gold borders hanging at the ends and front."""
    b = PropBuilder("cloth_stall", seed=104)
    silk = [M["saree_crimson"], M["saree_saffron"], M["saree_peacock"], M["saree_magenta"], M["saree_emerald"]]
    b.box((1.92, 0.78, 0.04), loc=(0, 0, 0.78), mat=M["wood"])
    b.box((1.86, 0.72, 0.76), loc=(0, 0, 0.38), mat=M["saree_peacock"])
    for sd in (-1, 1):
        for k in range(12):
            x = -0.88 + k * 0.16
            b.box((0.15, 0.03, 0.70), loc=(x, sd * (0.375 + (k % 2) * 0.02), 0.43), mat=M["saree_magenta" if k % 2 else "saree_saffron"])
    for i, x in enumerate((-0.74, -0.37, 0.0, 0.37, 0.74)):
        for y in (-0.20, 0.19):
            for layer in range(3 + (i + (y > 0)) % 3):
                b.box((0.31, 0.33, 0.062), loc=(x + b.rng.uniform(-0.012, 0.012), y, 0.83 + layer * 0.066), rot=(0, 0, b.rng.uniform(-0.07, 0.07)), mat=silk[(i + layer // 2 + (y > 0) * 2) % 5], bevel=0.012)
    _poles(b, M, 1.04, 0.45, 2.18)

    def saree(x, y, turn, k, w, drop):
        b.drape(x, y, turn, 2.10, drop, w, silk[k % 5], M["khaman"])

    for sx in (-1.03, 1.03):
        for k, y in enumerate((-0.23, 0.10)):
            saree(sx + (k * 0.03 - 0.015), y, math.pi * 0.5, k + (sx > 0) * 2, 0.34, 1.35 - k * 0.2)
    for k, x in enumerate((-0.84, -0.58, 0.58, 0.84)):
        saree(x, -0.47, 0.0, k + 1, 0.25, 1.22 - (k % 2) * 0.18)
    for k, x in enumerate((-0.86, 0.86)):
        saree(x, 0.47, 0.0, k + 3, 0.22, 0.82)
    b.canopy(2.34, -0.66, 0.66, 2.20, 2.20, [M["saree_magenta"], M["paint_yellow"]], cols=9, sag=0.07)
    _boards(b, M, 3, 2.40, w=1.95, y=0.50)
    _bulbs(b, M, 1.86, (-0.35, 0.35))
    return b.finish(rect)


def build_handcart(M, rect):
    """Panipuri laari: plank bed on big wheels, glass case heaped with puris, spiced water pots, umbrella."""
    b = PropBuilder("handcart", seed=105)
    for k in range(5):
        b.box((1.72, 0.165, 0.04), loc=(0, -0.36 + k * 0.18, 0.72), mat=M["wood" if k % 2 == 0 else "wood_light"])
    for sy in (-0.43, 0.43):
        b.box((1.74, 0.035, 0.24), loc=(0, sy, 0.62), mat=M["paint_teal"])
        b.box((1.60, 0.040, 0.06), loc=(0, sy, 0.62), mat=M["paint_yellow"])
    for sx in (-0.86, 0.86):
        b.box((0.035, 0.86, 0.24), loc=(sx, 0, 0.62), mat=M["paint_red"])
    for sy in (-0.34, 0.34):
        b.box((0.06, 0.06, 0.62), loc=(-0.65, sy, 0.31), mat=M["wood_dark"])
        b.tube([(0.86, sy, 0.66), (1.12, sy, 0.80), (1.18, sy, 0.84)], radius=0.018, segs=6, mat=M["iron"])
    b.cyl(0.026, 0.026, 1.06, segs=8, loc=(0.30, 0, 0.38), rot=(math.pi * 0.5, 0, 0), mat=M["iron"])
    for sy in (-0.51, 0.51):
        b.spoked_wheel(0.37, width=0.055, spokes=10, loc=(0.30, sy, 0.38), rot=(0, 0, math.pi * 0.5), tire_mat=M["rubber"], rim_mat=M["paint_red"])
    # Puri case
    for x in (-0.80, -0.14):
        for y in (-0.30, 0.30):
            b.box((0.03, 0.03, 0.52), loc=(x, y, 1.0), mat=M["steel"])
    b.box((0.70, 0.64, 0.03), loc=(-0.47, 0, 1.27), mat=M["steel"])
    for y in (-0.305, 0.305):
        b.box((0.66, 0.008, 0.48), loc=(-0.47, y, 1.0), mat=M["glass"])
    _heap(b, M["fafda"], -0.47, 0.0, 0.74, 6, 5, 0.052, (1, 1, 0.9), 0.06)
    _pot(b, M, 0.08, -0.08, 0.74, 0.16, 0.30, "brass", lid=False)
    b.cyl(0.13, 0.13, 0.01, segs=12, loc=(0.08, -0.08, 1.06), mat=M["chutney"])
    _pot(b, M, 0.44, 0.10, 0.74, 0.15, 0.27, lid=False)
    b.cyl(0.12, 0.12, 0.01, segs=12, loc=(0.44, 0.10, 1.03), mat=M["veg_tomato"])
    _pot(b, M, 0.70, -0.18, 0.74, 0.11, 0.18)
    for x, m in ((0.40, "veg_onion"), (0.20, "chutney")):
        _heap(b, M[m], x, -0.30, 0.74, 3, 2, 0.045)
    b.cyl(0.022, 0.022, 1.72, segs=8, loc=(0.0, 0.28, 1.6), mat=M["bamboo"])
    b.umbrella(1.18, 2.52, 0.34, [M["paint_red"], M["paint_yellow"]], gores=12, loc=(0.0, 0.12))
    _boards(b, M, 4, 1.93, w=1.3, y=0.36)
    for sx in (-0.62, 0.62):
        b.tube([(0, 0.2, 2.42), (sx, -0.36, 2.0)], radius=0.007, segs=4, mat=M["iron"])
    b.sphere(0.065, u_segs=8, v_segs=6, loc=(0.35, -0.05, 1.68), scale=(0.9, 0.9, 1.2), mat=M["glow_warm"])
    b.tube([(0.35, -0.05, 1.76), (0.35, -0.05, 2.34)], radius=0.005, segs=4, mat=M["rubber"])
    return b.finish(rect)


def build_menu_board(M, rect):
    """Standing wooden A-frame menu board with shaped Gujarati and English text on both faces."""
    b = PropBuilder("menu_board", seed=106)
    tilt = 0.20
    # Front (-Y) and Back (+Y) panel frames
    for sd in (-1, 1):
        ang = sd * tilt
        cy = sd * 0.14
        cz = 0.56
        # Left & right stiles + top & bottom rails + chalk tray
        for sx in (-0.28, 0.28):
            b.box((0.05, 0.04, 1.12), loc=(sx, cy, cz), rot=(ang, 0, 0), mat=M["wood_dark"], bevel=0.006, segs=2)
        b.box((0.60, 0.04, 0.06), loc=(0, cy + sd * 0.10, 1.07), rot=(ang, 0, 0), mat=M["wood_dark"], bevel=0.006, segs=2)
        b.box((0.60, 0.04, 0.06), loc=(0, cy - sd * 0.08, 0.22), rot=(ang, 0, 0), mat=M["wood_dark"], bevel=0.006, segs=2)
        # Chalk ledge + wooden chalk sticks & eraser block
        b.box((0.52, 0.05, 0.025), loc=(0, cy + sd * (-0.065), 0.25), rot=(ang, 0, 0), mat=M["wood_light"], bevel=0.004)
        b.cyl(0.008, 0.008, 0.07, segs=6, loc=(-0.12, cy + sd * (-0.075), 0.27), rot=(0, math.pi * 0.5, 0.1), mat=M["ac_white"])
        b.box((0.10, 0.032, 0.025), loc=(0.14, cy + sd * (-0.075), 0.27), rot=(ang, 0, 0.12), mat=M["wood"], bevel=0.003)
        b.box((0.52, 0.022, 0.80), loc=(0, cy, 0.64), rot=(ang, 0, 0), mat=M["wood"], bevel=0.003)
        # Menu decal quad slightly proud of backing
        rot_z = 0.0 if sd < 0 else math.pi
        b.decal_quad(0.50, 0.76, loc=(0, cy + sd * 0.015, 0.64), rot=(ang if sd < 0 else -ang, 0, rot_z), mat=M["decal_menu"], uv_rect=(0.0, 0.0, 1.0, 1.0))

    # Brass hinges at top & side chain stay with links
    for sx in (-0.24, 0.24):
        b.cyl(0.018, 0.018, 0.08, segs=10, loc=(sx, 0, 1.11), rot=(0, math.pi * 0.5, 0), mat=M["brass"])
        b.box((0.036, 0.024, 0.06), loc=(sx, 0, 1.08), mat=M["brass"], bevel=0.003)
    for sx in (-0.27, 0.27):
        pts = [(sx, -0.18 + k * 0.045, 0.36 - math.sin(k / 8.0 * math.pi) * 0.05) for k in range(9)]
        b.tube(pts, radius=0.007, segs=6, mat=M["iron"])

    return b.finish(rect)


def build_stools_table(M, rect):
    """Small stainless/painted folding tea table with 3 plastic monoblock stools & steel cups."""
    b = PropBuilder("stools_table", seed=107)
    # Table top + rim + 4 folding tubular legs
    b.cyl(0.36, 0.36, 0.028, segs=18, loc=(0, 0, 0.68), mat=M["steel"])
    b.cyl(0.34, 0.34, 0.020, segs=16, loc=(0, 0, 0.66), mat=M["iron"])
    for k in range(4):
        a = k * math.pi * 0.5 + 0.4
        b.tube([(math.cos(a) * 0.26, math.sin(a) * 0.26, 0.66), (math.cos(a) * 0.31, math.sin(a) * 0.31, 0.01)], radius=0.014, segs=6, mat=M["iron"])
    # Kettle & 2 chai glasses on table
    b.cyl(0.05, 0.05, 0.014, segs=10, loc=(0.08, -0.06, 0.70), mat=M["steel"])
    b.cyl(0.025, 0.030, 0.08, segs=10, loc=(-0.10, 0.08, 0.73), mat=M["glass"])
    b.cyl(0.025, 0.030, 0.08, segs=10, loc=(0.11, 0.12, 0.73), mat=M["glass"])

    # 3 moulded plastic stools around the table
    stool_specs = [
        (-0.52, -0.26, 0.3, M["plastic_red"]),
        (0.50, -0.22, -0.6, M["plastic_blue"]),
        (0.04, 0.54, 1.1, M["plastic_green"]),
    ]
    for sx, sy, yaw, pm in stool_specs:
        # Seat slab with rounded bevel & recessed grip slot
        b.box((0.28, 0.28, 0.042), loc=(sx, sy, 0.42), rot=(0, 0, yaw), mat=pm, bevel=0.015)
        b.box((0.24, 0.24, 0.045), loc=(sx, sy, 0.39), rot=(0, 0, yaw), mat=pm, bevel=0.008)
        # 4 flared legs
        for lx in (-0.10, 0.10):
            for ly in (-0.10, 0.10):
                rx = sx + lx * math.cos(yaw) - ly * math.sin(yaw)
                ry = sy + lx * math.sin(yaw) + ly * math.cos(yaw)
                ox = sx + lx * 1.28 * math.cos(yaw) - ly * 1.28 * math.sin(yaw)
                oy = sy + lx * 1.28 * math.sin(yaw) + ly * 1.28 * math.cos(yaw)
                b.tube([(rx, ry, 0.40), (ox, oy, 0.01)], radius=0.018, segs=6, mat=pm)

    return b.finish(rect)
