"""Street, wall, roof, and overhead prop builders (19 props)."""

import math
from mathutils import Vector
from .geom import PropBuilder


def build_awning_striped(M, rect):
    """Wall-mounted sagging striped shop awning (flush at Y=0, extends to -Y)."""
    b = PropBuilder("awning_striped", seed=201)
    # Wall ledger bar
    b.box((3.34, 0.06, 0.06), loc=(0, -0.03, 0.0), mat=M["iron"], bevel=0.004)
    # Side & center support arms
    for sx in (-1.58, 0.0, 1.58):
        b.tube([(sx, -0.03, 0.0), (sx, -1.28, -0.34)], radius=0.018, segs=6, mat=M["iron"])
        b.tube([(sx, -0.03, -0.52), (sx, -0.92, -0.24)], radius=0.014, segs=6, mat=M["iron"])
    # Sagging sloped striped canvas
    b.grid_cloth(3.30, 1.32, nx=14, ny=8, sag=0.10, wave_amp=0.016, loc=(0, -0.68, -0.15), rot=(-0.26, 0, 0), mat=M["cloth_striped_red"], thickness=0.014)
    # Front scalloped valance flap
    b.grid_cloth(3.30, 0.24, nx=14, ny=3, sag=0.03, wave_amp=0.014, loc=(0, -1.30, -0.42), rot=(-math.pi * 0.48, 0, 0), mat=M["cloth_striped_red"], thickness=0.012)
    return b.finish(rect)


def build_awning_tarp(M, rect):
    """Improvised sagging tarpaulin awning tied to crooked bamboo/iron poles (flush at Y=0)."""
    b = PropBuilder("awning_tarp", seed=202)
    for sx, dz in ((-1.55, -0.32), (0.04, -0.38), (1.58, -0.28)):
        b.bamboo_pole((sx, -0.02, 0.04), (sx + 0.04, -1.38, dz), radius=0.024, nodes=3, mat=M["bamboo"])
    # Sagging blue poly tarpaulin
    b.grid_cloth(3.26, 1.36, nx=12, ny=8, sag=0.16, wave_amp=0.026, loc=(0, -0.70, -0.16), rot=(-0.23, 0, 0.02), mat=M["cloth_tarp_blue"], thickness=0.010)
    # Tie ropes at front corners
    for sx in (-1.52, 1.54):
        b.tube([(sx, -1.34, -0.34), (sx - sx * 0.05, -1.05, -0.58)], radius=0.007, segs=5, mat=M["burlap"])
    return b.finish(rect)


def build_crate_stack(M, rect):
    """Stack of 4 slatted wooden & slotted plastic crates."""
    b = PropBuilder("crate_stack", seed=203)

    def slatted_crate(cx, cy, cz, w, d, h, yaw, mat):
        cs, sn = math.cos(yaw), math.sin(yaw)
        pt = lambda lx, ly: (cx + lx * cs - ly * sn, cy + lx * sn + ly * cs)
        # Base + corner posts + 2 horizontal slat tiers
        b.box((w, d, 0.022), loc=(cx, cy, cz + 0.011), rot=(0, 0, yaw), mat=mat)
        for sx in (-w * 0.45, w * 0.45):
            for sy in (-d * 0.45, d * 0.45):
                px, py = pt(sx, sy)
                b.box((0.035, 0.035, h), loc=(px, py, cz + h * 0.5), rot=(0, 0, yaw), mat=mat)
        for zf in (0.30, 0.62, 0.90):
            sz = cz + h * zf
            for sy in (-d * 0.47, d * 0.47):
                px, py = pt(0, sy)
                b.box((w, 0.018, h * 0.22), loc=(px, py, sz), rot=(0, 0, yaw), mat=mat)
            for sx in (-w * 0.47, w * 0.47):
                px, py = pt(sx, 0)
                b.box((0.018, d, h * 0.22), loc=(px, py, sz), rot=(0, 0, yaw), mat=mat)

    slatted_crate(-0.18, -0.06, 0.0, 0.56, 0.42, 0.32, 0.08, M["wood"])
    slatted_crate(0.32, 0.08, 0.0, 0.46, 0.38, 0.30, -0.22, M["plastic_blue"])
    slatted_crate(-0.12, -0.02, 0.32, 0.52, 0.40, 0.30, -0.14, M["wood_light"])
    slatted_crate(0.06, 0.03, 0.62, 0.46, 0.36, 0.28, 0.26, M["plastic_red"])
    # Stray bottles/mangoes in top crate
    for k in range(5):
        b.sphere(0.045, u_segs=7, v_segs=5, loc=(0.06 + (k - 2) * 0.07, 0.03 + (k % 2) * 0.06, 0.72), mat=M["veg_orange"], jitter=0.1)
    return b.finish(rect)


def build_box_pile(M, rect):
    """Pile of 6 corrugated cardboard boxes with tape strips, strapping, crushed corners, and open flaps."""
    b = PropBuilder("box_pile", seed=204)
    specs = [
        ((-0.20, -0.05, 0.21), (0.56, 0.44, 0.42), 0.12, M["cardboard"]),
        ((0.30, 0.06, 0.17), (0.44, 0.38, 0.34), -0.28, M["cardboard_dark"]),
        ((-0.14, -0.02, 0.57), (0.46, 0.38, 0.30), -0.08, M["cardboard_dark"]),
        ((0.26, -0.08, 0.47), (0.36, 0.32, 0.26), 0.34, M["cardboard"]),
        ((-0.16, 0.02, 0.84), (0.34, 0.28, 0.24), 0.22, M["cardboard"]),
        ((0.34, -0.30, 0.03), (0.48, 0.32, 0.03), 0.42, M["cardboard_dark"]),
    ]
    for loc, sz, yaw, cm in specs:
        b.box(sz, loc=loc, rot=(0, 0, yaw), mat=cm, bevel=0.012, segs=2, jitter=0.005)
        # Packing tape strip across top + down sides
        b.box((sz[0] * 0.96, 0.060, 0.010), loc=(loc[0], loc[1], loc[2] + sz[2] * 0.5 + 0.003), rot=(0, 0, yaw), mat=M["tape"], bevel=0.002)
        b.box((0.024, sz[1] + 0.012, sz[2] + 0.012), loc=loc, rot=(0, 0, yaw), mat=M["plastic_blue"])
    # Open cardboard flaps on top box + crumpled paper packing inside
    b.box((0.34, 0.16, 0.014), loc=(-0.16, -0.17, 1.00), rot=(-0.65, 0, 0.22), mat=M["cardboard"], bevel=0.003)
    b.box((0.34, 0.16, 0.014), loc=(-0.16, 0.21, 1.01), rot=(0.55, 0, 0.22), mat=M["cardboard"], bevel=0.003)
    b.box((0.15, 0.28, 0.014), loc=(-0.34, 0.02, 0.99), rot=(0, -0.7, 0.22), mat=M["cardboard_dark"], bevel=0.003)
    for k in range(3):
        b.sphere(0.065, u_segs=6, v_segs=4, loc=(-0.16 + (k - 1) * 0.07, 0.02, 0.96), mat=M["burlap_light"], jitter=0.25)
    return b.finish(rect)


def build_rubbish_bin(M, rect):
    """Dented galvanized/green drum bin with crooked lid and 3 tied rubbish bags slumped beside it."""
    b = PropBuilder("rubbish_bin", seed=205)
    # Metal bin body with reinforcement ribs + handles + crooked lid
    b.cyl(0.24, 0.27, 0.78, segs=16, loc=(-0.20, 0.0, 0.39), mat=M["metal_galv"], dent=0.008)
    for rz in (0.20, 0.52, 0.76):
        b.cyl(0.26 + rz * 0.03, 0.26 + rz * 0.03, 0.025, segs=16, loc=(-0.20, 0.0, rz), mat=M["iron"])
    b.cyl(0.29, 0.28, 0.05, segs=16, loc=(-0.17, 0.03, 0.80), rot=(0.12, -0.10, 0), mat=M["metal_galv"], dent=0.006)
    b.box((0.12, 0.025, 0.045), loc=(-0.17, 0.03, 0.84), rot=(0.12, -0.10, 0), mat=M["iron"])

    # 3 crinkled black/blue tied rubbish bags
    bag_specs = [
        ((0.26, -0.12, 0.19), (0.24, 0.22, 0.22), M["bag_black"]),
        ((0.34, 0.18, 0.16), (0.21, 0.19, 0.19), M["bag_blue"]),
        ((0.12, 0.28, 0.15), (0.19, 0.18, 0.18), M["bag_black"]),
    ]
    for (bx, by, bz), sc, bm in bag_specs:
        b.sphere(0.95, u_segs=11, v_segs=8, loc=(bx, by, bz), scale=sc, mat=bm, jitter=0.18)
        # Tied neck & crinkled top ears
        b.cyl(0.055, 0.035, 0.07, segs=8, loc=(bx, by, bz + sc[2] * 0.95), mat=bm)
        b.sphere(0.065, u_segs=6, v_segs=4, loc=(bx + 0.02, by, bz + sc[2] * 1.18), scale=(1.2, 0.8, 0.7), mat=bm, jitter=0.2)
    return b.finish(rect)


def build_gas_cylinders(M, rect):
    """Pair of classic Indian red & blue LPG cylinders with protective collars and brass valves."""
    b = PropBuilder("gas_cylinders", seed=206)
    for cx, cy, cm in ((-0.19, -0.02, M["lpg_red"]), (0.19, 0.03, M["lpg_blue"])):
        # Base foot ring
        b.cyl(0.145, 0.155, 0.04, segs=16, loc=(cx, cy, 0.02), mat=cm)
        # Main welded cylinder
        b.cyl(0.16, 0.16, 0.36, segs=16, loc=(cx, cy, 0.22), mat=cm, dent=0.004)
        # Welded dome top
        b.sphere(0.16, u_segs=16, v_segs=7, loc=(cx, cy, 0.40), scale=(1.0, 1.0, 0.68), mat=cm)
        # Protective collar struts & top ring
        for k in range(3):
            a = k * math.tau / 3.0
            b.box((0.022, 0.018, 0.14), loc=(cx + math.cos(a) * 0.095, cy + math.sin(a) * 0.095, 0.54), rot=(0, 0, a), mat=cm)
        b.tube([(cx + math.cos(k * 0.52) * 0.095, cy + math.sin(k * 0.52) * 0.095, 0.61) for k in range(13)], radius=0.013, segs=6, mat=cm, closed_ends=False)
        # Brass regulator valve
        b.cyl(0.022, 0.018, 0.07, segs=8, loc=(cx, cy, 0.53), mat=M["brass"])
    # Rubber hose curving off the red cylinder
    b.tube([(-0.19, -0.02, 0.55), (-0.19, -0.16, 0.52), (-0.10, -0.20, 0.30), (-0.04, -0.14, 0.04)], radius=0.010, segs=6, mat=M["rubber"])
    return b.finish(rect)


def build_sacks(M, rect):
    """Pyramid stack of 4 plump tied burlap grain/spice sacks."""
    b = PropBuilder("sacks", seed=207)
    sacks = [
        ((-0.24, -0.06, 0.16), (0.34, 0.25, 0.16), 0.15, M["burlap"]),
        ((0.26, 0.02, 0.15), (0.33, 0.24, 0.15), -0.25, M["burlap_light"]),
        ((-0.02, 0.22, 0.15), (0.32, 0.23, 0.15), 0.95, M["burlap"]),
        ((0.02, -0.02, 0.40), (0.31, 0.22, 0.15), 0.40, M["burlap_light"]),
    ]
    for (sx, sy, sz), sc, yaw, sm in sacks:
        b.sphere(1.0, u_segs=12, v_segs=8, loc=(sx, sy, sz), scale=sc, rot=(0, 0, yaw), mat=sm, jitter=0.10)
        # Pinched tied corners ("ears")
        cs, sn = math.cos(yaw), math.sin(yaw)
        for ex in (-sc[0] * 0.85, sc[0] * 0.85):
            for ey in (-sc[1] * 0.68, sc[1] * 0.68):
                px = sx + ex * cs - ey * sn
                py = sy + ex * sn + ey * cs
                b.sphere(0.052, u_segs=6, v_segs=4, loc=(px, py, sz), scale=(1.2, 0.9, 0.7), mat=sm)
    return b.finish(rect)


def build_wall_ac(M, rect):
    """Wall air conditioner outdoor unit on brackets with recessed fan, copper pipe, and drip stain (flush Y=0)."""
    b = PropBuilder("wall_ac", seed=208)
    # Two L-brackets mounted to wall at Y=0 with bolt heads
    for sx in (-0.32, 0.32):
        b.box((0.04, 0.40, 0.04), loc=(sx, -0.20, 0.02), mat=M["iron"], bevel=0.004)
        b.box((0.04, 0.04, 0.36), loc=(sx, -0.02, -0.16), mat=M["iron"], bevel=0.004)
        b.tube([(sx, -0.03, -0.28), (sx, -0.34, 0.01)], radius=0.015, segs=6, mat=M["iron"])
        for bz in (-0.06, -0.26):
            b.cyl(0.012, 0.012, 0.016, segs=6, loc=(sx, -0.04, bz), rot=(math.pi * 0.5, 0, 0), mat=M["steel"])
    # Main AC casing + top lid overhang
    b.box((0.86, 0.34, 0.58), loc=(0, -0.20, 0.33), mat=M["ac_white"], bevel=0.014, segs=2)
    b.box((0.88, 0.36, 0.03), loc=(0, -0.20, 0.62), mat=M["ac_white"], bevel=0.006)
    # Recessed circular fan hub & 5 curved blades on front (-Y)
    b.cyl(0.21, 0.21, 0.04, segs=20, loc=(-0.14, -0.37, 0.33), rot=(math.pi * 0.5, 0, 0), mat=M["iron"])
    b.cyl(0.055, 0.055, 0.05, segs=12, loc=(-0.14, -0.38, 0.33), rot=(math.pi * 0.5, 0, 0), mat=M["steel"])
    for k in range(5):
        a = k * math.tau / 5.0
        b.box((0.075, 0.015, 0.17), loc=(-0.14 + math.cos(a) * 0.095, -0.37, 0.33 + math.sin(a) * 0.095), rot=(0.28, a, 0), mat=M["iron"])
    # Protective concentric fan rings + vertical & horizontal grille bars
    for rr in (0.11, 0.17, 0.22):
        b.tube([(-0.14 + math.cos(k / 16 * math.tau) * rr, -0.395, 0.33 + math.sin(k / 16 * math.tau) * rr) for k in range(17)], radius=0.005, segs=4, mat=M["steel"], closed_ends=False)
    for gz in (-0.12, -0.04, 0.04, 0.12):
        b.box((0.42, 0.010, 0.010), loc=(-0.14, -0.398, 0.33 + gz), mat=M["steel"])
    # Side louver slots + service valve cover
    for lz in range(5):
        b.box((0.18, 0.018, 0.024), loc=(0.24, -0.375, 0.20 + lz * 0.065), rot=(0.25, 0, 0), mat=M["ac_white"])
    b.box((0.08, 0.10, 0.18), loc=(0.45, -0.18, 0.18), mat=M["plastic_blue"], bevel=0.006)
    # Insulated refrigerant copper pipe curving into wall + wall flange + vertical algae drip stain
    b.tube([(0.44, -0.20, 0.22), (0.53, -0.20, 0.18), (0.53, -0.04, 0.14), (0.50, -0.02, -0.45)], radius=0.024, segs=8, mat=M["pipe_insul"])
    b.tube([(0.44, -0.24, 0.14), (0.51, -0.24, 0.11), (0.51, -0.05, 0.08), (0.48, -0.02, -0.35)], radius=0.014, segs=6, mat=M["brass"])
    b.box((0.28, 0.014, 1.15), loc=(0.08, -0.01, -0.58), mat=M["drip_stain"])
    return b.finish(rect)


def build_balcony(M, rect):
    """Small balcony with concrete slab, iron railing, flower pots, and drying clothes (flush Y=0)."""
    b = PropBuilder("balcony", seed=209)
    # Concrete slab + underside corbel brackets
    b.box((2.76, 1.04, 0.16), loc=(0, -0.52, 0.08), mat=M["concrete"], bevel=0.012)
    for sx in (-1.15, 0.0, 1.15):
        b.box((0.12, 0.85, 0.22), loc=(sx, -0.44, -0.08), rot=(-0.22, 0, 0), mat=M["concrete"], bevel=0.008)
    # Iron railing posts + top rail + mid rail + balusters
    b.box((2.70, 0.045, 0.045), loc=(0, -1.00, 1.02), mat=M["iron"], bevel=0.005)
    for sy_side in (-1.35, 1.35):
        b.box((0.045, 0.98, 0.045), loc=(sy_side, -0.51, 1.02), mat=M["iron"])
        for py in (-0.25, -0.60, -0.95):
            b.box((0.025, 0.025, 0.88), loc=(sy_side, py, 0.58), mat=M["iron"])
    for k in range(13):
        bx = -1.30 + k * (2.60 / 12.0)
        b.box((0.025, 0.025, 0.88), loc=(bx, -1.00, 0.58), mat=M["iron"])

    # Two terracotta pots with bushy plants on balcony
    for px, pm in ((-0.88, M["plant_leaf"]), (0.95, M["plant_flower"])):
        b.cyl(0.11, 0.15, 0.24, segs=10, loc=(px, -0.78, 0.28), mat=M["terracotta"])
        b.sphere(0.16, u_segs=8, v_segs=6, loc=(px, -0.78, 0.48), scale=(1.1, 1.1, 1.2), mat=M["plant_leaf"], jitter=0.22)
        if pm is M["plant_flower"]:
            for fx, fy, fz in ((0.06, -0.05, 0.58), (-0.06, 0.04, 0.55), (0.02, 0.06, 0.62)):
                b.sphere(0.045, u_segs=6, v_segs=4, loc=(px + fx, -0.78 + fy, fz), mat=pm)

    # Drying colourful clothes draped over the front rail
    b.grid_cloth(0.56, 0.62, nx=6, ny=6, sag=0.04, wave_amp=0.015, loc=(-0.22, -1.03, 0.78), rot=(math.pi * 0.5, 0, 0.04), mat=M["saree_saffron"], thickness=0.012)
    b.grid_cloth(0.48, 0.55, nx=5, ny=6, sag=0.04, wave_amp=0.014, loc=(0.42, -1.03, 0.80), rot=(math.pi * 0.5, 0, -0.05), mat=M["saree_peacock"], thickness=0.012)
    return b.finish(rect)


def build_clothes_line(M, rect):
    """Wall-mounted brackets with sagging cords and hanging drying clothes (flush Y=0)."""
    b = PropBuilder("clothes_line", seed=210)
    for sx in (-1.35, 1.35):
        b.tube([(sx, 0.0, 0.16), (sx, -0.58, 0.12), (sx, 0.0, -0.08)], radius=0.016, segs=6, mat=M["iron"])
    # Two sagging cords
    for cy, cz in ((-0.32, 0.14), (-0.54, 0.12)):
        pts = []
        for k in range(13):
            t = k / 12.0
            x = -1.35 + t * 2.70
            z = cz - math.sin(t * math.pi) * 0.16
            pts.append((x, cy, z))
        b.tube(pts, radius=0.006, segs=5, mat=M["burlap"])
    # 4 hanging garments on the cords
    garments = [
        (-0.85, -0.32, -0.26, 0.44, 0.62, M["saree_crimson"]),
        (-0.20, -0.54, -0.34, 0.52, 0.68, M["cloth_tarp_blue"]),
        (0.42, -0.32, -0.28, 0.40, 0.54, M["saree_saffron"]),
        (0.92, -0.54, -0.24, 0.46, 0.58, M["saree_emerald"]),
    ]
    for gx, gy, gz, gw, gh, gm in garments:
        b.grid_cloth(gw, gh, nx=5, ny=6, sag=0.03, wave_amp=0.018, loc=(gx, gy, gz), rot=(math.pi * 0.5, 0, b.rng.uniform(-0.08, 0.08)), mat=gm, thickness=0.010)
    return b.finish(rect)


def build_sat_dish(M, rect):
    """Wall-mounted parabolic satellite dish with L-bracket, rear clamp, coax loop, and LNB feed arm (flush Y=0)."""
    b = PropBuilder("sat_dish", seed=211)
    # Wall plate with 4 anchor bolts + bent galvanized mounting pole
    b.box((0.20, 0.025, 0.24), loc=(0, -0.012, 0.0), mat=M["metal_galv"], bevel=0.005, segs=2)
    for bx in (-0.07, 0.07):
        for bz in (-0.08, 0.08):
            b.cyl(0.011, 0.011, 0.024, segs=6, loc=(bx, -0.025, bz), rot=(math.pi * 0.5, 0, 0), mat=M["iron"])
    b.tube([(0, -0.02, 0.0), (0, -0.22, 0.0), (0, -0.28, 0.04), (0, -0.28, 0.36)], radius=0.024, segs=10, mat=M["metal_galv"])
    # Parabolic dish (solidified front & back) tilted outward (-Y) and upward (+Z)
    dish_c = Vector((0, -0.34, 0.42))
    tilt = 0.55
    cs, sn = math.cos(tilt), math.sin(tilt)
    rings_f, rings_b = [], []
    n_rad, n_ang = 7, 26
    cf = b.bm.verts.new(dish_c + Vector((0, -0.03 * cs, 0.03 * sn)))
    cb = b.bm.verts.new(dish_c + Vector((0, -0.015 * cs, 0.015 * sn)))
    for r_i in range(1, n_rad + 1):
        frac = r_i / n_rad
        rad = frac * 0.39
        depth = (frac * frac) * 0.115
        rf, rb = [], []
        for a_i in range(n_ang):
            ang = a_i / n_ang * math.tau
            lx = math.cos(ang) * rad
            lz = math.sin(ang) * rad
            wy = -depth * cs - lz * sn
            wz = -depth * sn + lz * cs
            rf.append(b.bm.verts.new(dish_c + Vector((lx, wy, wz))))
            rb.append(b.bm.verts.new(dish_c + Vector((lx, wy + 0.016 * cs, wz - 0.016 * sn))))
        rings_f.append(rf)
        rings_b.append(rb)
    faces = []
    for a_i in range(n_ang):
        a2 = (a_i + 1) % n_ang
        faces.append(b.bm.faces.new((cf, rings_f[0][a_i], rings_f[0][a2])))
        faces.append(b.bm.faces.new((cb, rings_b[0][a2], rings_b[0][a_i])))
    for r_i in range(n_rad - 1):
        for a_i in range(n_ang):
            a2 = (a_i + 1) % n_ang
            faces.append(b.bm.faces.new((rings_f[r_i][a_i], rings_f[r_i + 1][a_i], rings_f[r_i + 1][a2], rings_f[r_i][a2])))
            faces.append(b.bm.faces.new((rings_b[r_i][a2], rings_b[r_i + 1][a2], rings_b[r_i + 1][a_i], rings_b[r_i][a_i])))
    for a_i in range(n_ang):
        a2 = (a_i + 1) % n_ang
        faces.append(b.bm.faces.new((rings_f[-1][a_i], rings_b[-1][a_i], rings_b[-1][a2], rings_f[-1][a2])))
    b._tag(faces, b.mat(M["ac_white"]), smooth=True)
    # Rear elevation bracket + U-bolt clamp
    b.box((0.12, 0.09, 0.14), loc=(0, -0.28, 0.40), mat=M["iron"], bevel=0.005)
    # LNB feed arm + horn + coaxial cable loop
    b.tube([dish_c + Vector((0, -0.05, -0.22)), dish_c + Vector((0, -0.34, -0.10)), dish_c + Vector((0, -0.36, 0.06))], radius=0.015, segs=8, mat=M["iron"])
    b.cyl(0.038, 0.024, 0.10, segs=12, loc=dish_c + Vector((0, -0.34, 0.08)), rot=(0.8, 0, 0), mat=M["plastic_blue"])
    b.tube([dish_c + Vector((0, -0.34, 0.02)), dish_c + Vector((0.05, -0.30, -0.12)), (0.04, -0.24, 0.08), (0.02, -0.03, -0.12)], radius=0.007, segs=6, mat=M["bag_black"])
    return b.finish(rect)


def build_water_tank(M, rect):
    """Sintex-style ribbed roof water tank on steel stand with PVC pipes and lid."""
    b = PropBuilder("water_tank", seed=212)
    # Welded angle-iron stand (0.45m tall)
    for sx in (-0.42, 0.42):
        for sy in (-0.42, 0.42):
            b.box((0.05, 0.05, 0.46), loc=(sx, sy, 0.23), mat=M["iron"], bevel=0.004)
    b.box((0.92, 0.92, 0.05), loc=(0, 0, 0.46), mat=M["iron"], bevel=0.005)
    # Ribbed black/dark-blue tank cylinder
    b.cyl(0.50, 0.50, 1.06, segs=18, loc=(0, 0, 1.01), mat=M["tank_black"])
    for rz in (0.64, 0.84, 1.04, 1.24, 1.44):
        b.cyl(0.525, 0.525, 0.045, segs=18, loc=(0, 0, rz), mat=M["tank_black"])
    # Domed top + screw lid
    b.cyl(0.49, 0.44, 0.10, segs=18, loc=(0, 0, 1.56), mat=M["tank_black"])
    b.cyl(0.22, 0.22, 0.07, segs=14, loc=(0.06, -0.04, 1.63), mat=M["tank_lid"])
    # PVC outlet & inlet plumbing
    b.tube([(0.48, -0.10, 0.62), (0.64, -0.10, 0.62), (0.64, -0.10, 0.04)], radius=0.026, segs=8, mat=M["pipe_pvc"])
    b.tube([(-0.48, 0.12, 1.42), (-0.64, 0.12, 1.42), (-0.64, 0.12, 0.04)], radius=0.022, segs=8, mat=M["pipe_pvc"])
    return b.finish(rect)


def build_wall_pipes(M, rect):
    """Wall HVAC duct and clustered plumbing pipes with clamps, valve wheel, and elbow bends (flush Y=0)."""
    b = PropBuilder("wall_pipes", seed=213)
    # Rectangular galvanized sheet-metal duct with flange collars & bolts
    b.box((0.38, 0.28, 2.35), loc=(-0.22, -0.16, 1.18), mat=M["metal_galv"], bevel=0.008, segs=2)
    for fz in (0.45, 1.20, 1.95):
        b.box((0.44, 0.34, 0.045), loc=(-0.22, -0.16, fz), mat=M["iron"], bevel=0.005)
        for bx in (-0.39, -0.05):
            b.cyl(0.012, 0.012, 0.06, segs=6, loc=(bx, -0.32, fz), mat=M["steel"])
    # Top elbow bending into wall + louver hood
    b.box((0.38, 0.34, 0.32), loc=(-0.22, -0.17, 2.48), mat=M["metal_galv"], bevel=0.008)
    # 3 vertical plumbing/conduit pipes beside duct with 90-deg elbows & clamps
    for px, r, pm in ((0.14, 0.044, M["pipe_pvc"]), (0.30, 0.034, M["iron"]), (0.44, 0.028, M["pipe_pvc"])):
        b.tube([(px, -0.09, 0.0), (px, -0.09, 1.95), (px, -0.06, 2.15), (px, -0.01, 2.26)], radius=r, segs=10, mat=pm)
        for cz in (0.35, 0.90, 1.45, 2.00):
            b.box((r * 3.0, 0.12, 0.038), loc=(px, -0.06, cz), mat=M["iron"], bevel=0.004)
            b.cyl(r * 1.18, r * 1.18, 0.06, segs=10, loc=(px, -0.09, cz + 0.25), mat=pm)
    # Shutoff valve wheel on iron pipe
    b.cyl(0.07, 0.07, 0.018, segs=12, loc=(0.30, -0.15, 1.25), rot=(math.pi * 0.5, 0, 0), mat=M["lpg_red"])
    # Electrical junction box + armoured conduit
    b.box((0.26, 0.13, 0.32), loc=(0.58, -0.07, 1.05), mat=M["metal_galv"], bevel=0.008, segs=2)
    b.tube([(0.58, -0.07, 1.21), (0.58, -0.07, 1.75), (0.44, -0.07, 1.85)], radius=0.014, segs=6, mat=M["iron"])
    return b.finish(rect)


def build_scaffold(M, rect):
    """Stackable 3.0m x 3.0m bamboo-and-plank scaffold bay with rope lashings and cross braces."""
    b = PropBuilder("scaffold", seed=214)
    # Exact 3.0m width (X: -1.5..+1.5), 3.0m height (Z: 0..3.0), depth 1.1m (Y: -0.15..-1.25)
    y_back, y_front = -0.15, -1.25
    # 4 vertical bamboo standards
    for sx in (-1.45, 1.45):
        for sy in (y_back, y_front):
            b.bamboo_pole((sx, sy, 0.0), (sx, sy, 3.00), radius=0.042, nodes=5, mat=M["bamboo"], knot_mat=M["burlap"])
    # Horizontal ledgers at 1.45m and 2.82m
    for sz in (1.45, 2.82):
        for sy in (y_back, y_front):
            b.bamboo_pole((-1.50, sy, sz), (1.50, sy, sz), radius=0.034, nodes=4, mat=M["bamboo"], knot_mat=M["burlap"])
        for sx in (-1.45, 0.0, 1.45):
            b.bamboo_pole((sx, y_back + 0.05, sz + 0.05), (sx, y_front - 0.05, sz + 0.05), radius=0.030, nodes=2, mat=M["bamboo"])
    # Diagonal cross braces on front face
    b.bamboo_pole((-1.45, y_front - 0.04, 0.15), (1.45, y_front - 0.04, 2.80), radius=0.028, nodes=4, mat=M["bamboo"])
    b.bamboo_pole((1.45, y_front - 0.04, 0.15), (-1.45, y_front - 0.04, 2.80), radius=0.028, nodes=4, mat=M["bamboo"])
    # 3 weathered timber planks forming walkway platform at z=2.89m + toe board
    for k, py in enumerate((-0.36, -0.70, -1.04)):
        b.box((2.96, 0.28, 0.048), loc=(0, py, 2.89), rot=(0, 0, (k - 1) * 0.008), mat=M["wood" if k % 2 == 0 else "wood_dark"], bevel=0.005)
    b.box((2.94, 0.035, 0.16), loc=(0, y_front + 0.03, 2.98), mat=M["wood_light"], bevel=0.004)
    return b.finish(rect)


def build_lantern(M, rect):
    """Hanging ribbed paper lantern with brass collars, tassel, and glowing body (origin at top hang loop)."""
    b = PropBuilder("lantern", seed=215)
    # Hanging wire bail at Z=0
    b.tube([(0, 0, 0.0), (0, 0, -0.10)], radius=0.006, segs=5, mat=M["iron"])
    # Top brass collar
    b.cyl(0.085, 0.075, 0.035, segs=14, loc=(0, 0, -0.115), mat=M["brass"])
    # Glowing ribbed paper body (stacked slight bulge ribs)
    b.sphere(0.20, u_segs=16, v_segs=10, loc=(0, 0, -0.29), scale=(1.0, 1.0, 0.92), mat=M["glow_lantern"])
    for rz, rr in ((-0.20, 0.175), (-0.25, 0.198), (-0.30, 0.205), (-0.35, 0.195), (-0.40, 0.168)):
        b.tube([(math.cos(k / 16 * math.tau) * rr, math.sin(k / 16 * math.tau) * rr, rz) for k in range(17)], radius=0.005, segs=4, mat=M["iron"], closed_ends=False)
    # Bottom brass collar + hanging crimson silk tassel
    b.cyl(0.075, 0.085, 0.035, segs=14, loc=(0, 0, -0.465), mat=M["brass"])
    b.cyl(0.024, 0.038, 0.12, segs=8, loc=(0, 0, -0.54), mat=M["saree_crimson"])
    return b.finish(rect)


def build_bulb_string(M, rect):
    """4.0m sagging cable with 7 hanging warm glowing bulbs (endpoints at X=+-2.0, Z=0)."""
    b = PropBuilder("bulb_string", seed=216)
    pts = []
    n_pts = 20
    for i in range(n_pts + 1):
        t = i / n_pts
        x = (t - 0.5) * 4.0
        z = -math.sin(t * math.pi) * 0.42
        pts.append((x, 0.0, z))
    b.tube(pts, radius=0.012, segs=6, mat=M["iron"])
    # 7 hanging sockets + glowing Edison bulbs
    for k in range(7):
        t = (k + 0.5) / 7.0
        x = (t - 0.5) * 4.0
        z = -math.sin(t * math.pi) * 0.42
        b.cyl(0.016, 0.014, 0.06, segs=8, loc=(x, 0.0, z - 0.04), mat=M["iron"])
        b.sphere(0.042, u_segs=9, v_segs=6, loc=(x, 0.0, z - 0.105), scale=(0.85, 0.85, 1.3), mat=M["glow_warm"])
    return b.finish(rect)


def build_bunting(M, rect):
    """4.0m sagging festive cloth bunting cable with ruffled triangular pennants & 3 glowing lanterns."""
    b = PropBuilder("bunting", seed=217)
    pts = []
    for i in range(25):
        t = i / 24.0
        x = (t - 0.5) * 4.0
        z = -math.sin(t * math.pi) * 0.44
        pts.append((x, 0.0, z))
    b.tube(pts, radius=0.011, segs=6, mat=M["iron"])

    flag_mats = [M["saree_saffron"], M["saree_magenta"], M["saree_emerald"], M["saree_crimson"], M["saree_peacock"]]
    for k in range(13):
        t = (k + 0.5) / 13.0
        x = (t - 0.5) * 4.0
        z = -math.sin(t * math.pi) * 0.44
        fm = flag_mats[k % len(flag_mats)]
        # Ruffled pennant cloth with fold crease
        b.grid_cloth(0.22, 0.28, nx=3, ny=4, sag=0.02, wave_amp=0.016, loc=(x, 0.0, z - 0.14), rot=(math.pi * 0.5, 0, (k % 3 - 1) * 0.08), mat=fm, thickness=0.008)
    # Three glowing lanterns along the sag
    for t in (0.25, 0.50, 0.75):
        x = (t - 0.5) * 4.0
        z = -math.sin(t * math.pi) * 0.44
        b.cyl(0.038, 0.034, 0.02, segs=8, loc=(x, 0.0, z - 0.04), mat=M["brass"])
        b.sphere(0.085, u_segs=10, v_segs=7, loc=(x, 0.0, z - 0.14), scale=(1.0, 1.0, 1.25), mat=M["glow_lantern"])
        b.cyl(0.034, 0.038, 0.02, segs=8, loc=(x, 0.0, z - 0.24), mat=M["brass"])
    return b.finish(rect)


def build_flower_pots(M, rect):
    """Cluster of 3 terracotta & painted clay pots with soil, foliage, and marigold/hibiscus blooms."""
    b = PropBuilder("flower_pots", seed=218)
    pots = [
        ((-0.24, -0.08, 0.0), 0.16, 0.34, M["terracotta"], M["saree_saffron"]),
        ((0.22, 0.10, 0.0), 0.13, 0.28, M["paint_teal"], M["saree_magenta"]),
        ((0.06, -0.22, 0.0), 0.11, 0.22, M["terracotta"], M["saree_saffron"]),
    ]
    for (px, py, pz), rad, h, pm, fm in pots:
        b.cyl(rad * 0.72, rad, h, segs=12, loc=(px, py, h * 0.5), mat=pm)
        b.cyl(rad * 1.08, rad * 1.04, 0.045, segs=12, loc=(px, py, h - 0.015), mat=pm)
        b.cyl(rad * 0.90, rad * 0.90, 0.02, segs=10, loc=(px, py, h - 0.02), mat=M["wood_dark"])
        # Bushy plant spheres + bright flowers
        for k in range(5):
            ang = k * math.tau / 5.0
            ox = math.cos(ang) * rad * 0.45
            oy = math.sin(ang) * rad * 0.45
            b.sphere(rad * 0.55, u_segs=7, v_segs=5, loc=(px + ox, py + oy, h + rad * 0.55), scale=(1.0, 1.0, 1.25), mat=M["plant_leaf"], jitter=0.22)
        b.sphere(rad * 0.65, u_segs=8, v_segs=5, loc=(px, py, h + rad * 0.95), scale=(1.0, 1.0, 1.2), mat=M["plant_leaf"], jitter=0.20)
        for k in range(4):
            ang = k * 1.57 + px * 3.0
            b.sphere(0.038, u_segs=6, v_segs=4, loc=(px + math.cos(ang) * rad * 0.5, py + math.sin(ang) * rad * 0.5, h + rad * 1.15), mat=fm)
    return b.finish(rect)


def build_elec_box(M, rect):
    """Street electrical transformer/junction box on concrete plinth with stickers, vents, hinges, and conduits."""
    b = PropBuilder("elec_box", seed=219)
    # Concrete base plinth + chamfered top
    b.box((0.76, 0.52, 0.14), loc=(0, 0, 0.07), mat=M["concrete"], bevel=0.014, segs=2)
    # Main steel cabinet body + overhanging rain hood + rear mounting flanges
    b.box((0.68, 0.44, 1.12), loc=(0, 0, 0.70), mat=M["paint_olive"], bevel=0.016, segs=2)
    b.box((0.74, 0.50, 0.055), loc=(0, -0.02, 1.28), rot=(0.05, 0, 0), mat=M["metal_galv"], bevel=0.010, segs=2)
    # Sticker/poster front door face (-Y) + recessed door seam frame
    b.decal_quad(0.60, 0.98, loc=(0, -0.224, 0.70), mat=M["decal_elec"], uv_rect=(0.0, 0.0, 1.0, 1.0))
    for hz in (0.35, 0.70, 1.05):
        b.cyl(0.015, 0.015, 0.06, segs=8, loc=(-0.33, -0.22, hz), mat=M["iron"])
    # Handle latch + padlock on front right
    b.box((0.045, 0.035, 0.16), loc=(0.24, -0.235, 0.72), mat=M["iron"], bevel=0.006, segs=2)
    b.cyl(0.022, 0.022, 0.02, segs=10, loc=(0.24, -0.255, 0.65), rot=(math.pi * 0.5, 0, 0), mat=M["brass"])
    # Side ventilation louver slots (both sides)
    for sx in (-0.345, 0.345):
        for lz in range(6):
            b.box((0.018, 0.26, 0.030), loc=(sx, 0, 0.36 + lz * 0.10), rot=(0, 0.25 if sx > 0 else -0.25, 0), mat=M["iron"])
    # Twin galvanized conduit pipes rising from ground into side with clamp collars
    for py in (-0.10, 0.08):
        b.tube([(0.39, py, 0.0), (0.39, py, 0.92), (0.33, py, 0.96)], radius=0.022, segs=8, mat=M["metal_galv"])
        for cz in (0.30, 0.70):
            b.cyl(0.030, 0.030, 0.035, segs=8, loc=(0.39, py, cz), mat=M["iron"])
    return b.finish(rect)
