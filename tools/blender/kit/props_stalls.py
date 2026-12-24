"""Hero market stall and furniture builders (food_cart, tea_stall, veg_stand, cloth_stall, handcart, menu_board, stools_table)."""

import math
from .geom import PropBuilder


def build_food_cart(M, rect):
    """Gujarati laari: wooden/painted cart, bicycle wheels, glass showcase with snacks, gas ring, steel pots, canopy."""
    b = PropBuilder("food_cart", seed=101)
    # Authentic laari undercarriage: 2 big spoked bicycle wheels on the sides (sy=+-0.46) + 2 leg props at handle end
    for sy in (-0.46, 0.46):
        b.spoked_wheel(0.32, width=0.048, spokes=10, loc=(-0.22, sy, 0.32), rot=(0, 0, math.pi * 0.5), tire_mat=M["rubber"], rim_mat=M["steel"])
    b.cyl(0.022, 0.022, 1.00, segs=8, loc=(-0.22, 0.0, 0.32), rot=(math.pi * 0.5, 0, 0), mat=M["iron"])
    for sy in (-0.36, 0.36):
        b.box((0.055, 0.055, 0.42), loc=(0.78, sy, 0.21), mat=M["wood_dark"], bevel=0.005)
        b.cyl(0.055, 0.055, 0.04, segs=8, loc=(0.78, sy, 0.05), rot=(0, 0, math.pi * 0.5), mat=M["rubber"])
    # Lower storage plank shelf
    b.box((1.92, 0.84, 0.04), loc=(0, 0, 0.36), mat=M["wood"], bevel=0.006)
    # Spare gas cylinder tucked under cart
    b.cyl(0.14, 0.14, 0.42, segs=10, loc=(-0.52, 0.05, 0.59), mat=M["lpg_red"], dent=0.004)
    b.cyl(0.09, 0.09, 0.08, segs=8, loc=(-0.52, 0.05, 0.82), mat=M["lpg_red"])

    # Main cart body box with corner posts & chipped painted panels
    b.box((1.96, 0.88, 0.52), loc=(0, 0, 0.66), mat=M["paint_red"], bevel=0.012)
    # Trim ribs & corner angles
    for sx in (-0.98, 0.98):
        for sy in (-0.44, 0.44):
            b.box((0.05, 0.05, 0.56), loc=(sx, sy, 0.66), mat=M["paint_yellow"], bevel=0.005)
    # Push handles on right (+X) side
    for sy in (-0.32, 0.32):
        b.tube([(0.98, sy, 0.88), (1.24, sy, 0.90), (1.28, sy, 0.94)], radius=0.018, segs=6, mat=M["iron"])
    b.tube([(1.28, -0.34, 0.94), (1.28, 0.34, 0.94)], radius=0.020, segs=6, mat=M["wood_dark"])

    # Stainless steel counter top
    b.box((2.04, 0.94, 0.045), loc=(0, 0, 0.94), mat=M["steel"], bevel=0.008)

    # Glass display case on left half (-X) facing -Y (front)
    # Frame posts
    for gx in (-0.92, -0.06):
        for gy in (-0.40, 0.22):
            b.box((0.026, 0.026, 0.54), loc=(gx, gy, 1.23), mat=M["steel"])
    b.box((0.90, 0.66, 0.024), loc=(-0.49, -0.09, 1.50), mat=M["steel"], bevel=0.004)
    # Middle shelf inside glass case
    b.box((0.84, 0.58, 0.018), loc=(-0.49, -0.09, 1.22), mat=M["steel"])
    # Glass panes (front, top-slope, sides)
    b.box((0.84, 0.014, 0.50), loc=(-0.49, -0.39, 1.23), mat=M["glass"])
    b.box((0.014, 0.60, 0.50), loc=(-0.91, -0.09, 1.23), mat=M["glass"])
    b.box((0.014, 0.60, 0.50), loc=(-0.07, -0.09, 1.23), mat=M["glass"])

    # Stacked golden snacks inside showcase (samosa pyramids, jalebi plates, vada mounds)
    for px in (-0.70, -0.48, -0.26):
        b.cyl(0.11, 0.10, 0.018, segs=10, loc=(px, -0.10, 0.98), mat=M["steel"])
        b.cyl(0.10, 0.10, 0.018, segs=10, loc=(px, -0.10, 1.24), mat=M["steel"])
    for k in range(6):
        ang = k * 1.05
        b.sphere(0.042, u_segs=7, v_segs=5, loc=(-0.70 + math.cos(ang) * 0.05, -0.10 + math.sin(ang) * 0.05, 1.02), scale=(1, 1, 0.75), mat=M["snack_gold"], jitter=0.12)
        b.sphere(0.038, u_segs=7, v_segs=5, loc=(-0.48 + math.cos(ang) * 0.04, -0.10 + math.sin(ang) * 0.04, 1.28), scale=(1.1, 1.1, 0.65), mat=M["snack_orange"], jitter=0.14)
    # Top row snacks
    for k in range(4):
        b.sphere(0.045, u_segs=7, v_segs=5, loc=(-0.28 + (k % 2) * 0.07, -0.12 + (k // 2) * 0.07, 1.02), scale=(1, 1, 0.8), mat=M["snack_brown"], jitter=0.15)
        b.sphere(0.040, u_segs=7, v_segs=5, loc=(-0.70 + (k % 2) * 0.06, -0.12 + (k // 2) * 0.06, 1.28), scale=(1, 1, 0.75), mat=M["snack_gold"], jitter=0.12)

    # Gas burner ring + steel pots & tawa on right half (+X)
    b.box((0.46, 0.46, 0.06), loc=(0.45, -0.05, 0.99), mat=M["iron"], bevel=0.005)
    b.cyl(0.14, 0.14, 0.03, segs=12, loc=(0.45, -0.05, 1.03), mat=M["brass"])
    # Large steel kadai / patila pot with lid & handles
    b.cyl(0.16, 0.21, 0.16, segs=14, loc=(0.45, -0.05, 1.12), mat=M["steel"], dent=0.003)
    b.cyl(0.22, 0.05, 0.04, segs=14, loc=(0.45, -0.05, 1.21), mat=M["steel"])
    b.sphere(0.025, u_segs=6, v_segs=4, loc=(0.45, -0.05, 1.24), mat=M["wood_dark"])
    # Second smaller pot + chutney bowls + plate stack
    b.cyl(0.12, 0.13, 0.14, segs=12, loc=(0.82, 0.12, 1.03), mat=M["steel"])
    b.cyl(0.065, 0.055, 0.05, segs=10, loc=(0.14, -0.24, 0.99), mat=M["steel"])
    b.cyl(0.065, 0.055, 0.05, segs=10, loc=(0.28, -0.24, 0.99), mat=M["steel"])
    b.cyl(0.095, 0.095, 0.09, segs=10, loc=(0.84, -0.24, 1.01), mat=M["steel"])

    # Canopy poles + pitched sagging striped roof + Gujarati fascia board + warm bulb
    for sx in (-0.95, 0.95):
        for sy in (-0.41, 0.41):
            b.cyl(0.016, 0.016, 1.15, segs=6, loc=(sx, sy, 1.52), mat=M["iron"])
    b.box((1.96, 0.03, 0.03), loc=(0, -0.41, 2.08), mat=M["iron"])
    b.box((1.96, 0.03, 0.03), loc=(0, 0.41, 2.08), mat=M["iron"])
    b.grid_cloth(2.18, 1.12, nx=10, ny=6, sag=0.05, wave_amp=0.012, loc=(0, 0, 2.13), rot=(0.06, 0, 0), mat=M["cloth_striped_red"], thickness=0.014)
    # Gujarati fascia sign on front (-Y)
    b.box((1.84, 0.025, 0.24), loc=(0, -0.43, 1.94), mat=M["paint_red"], bevel=0.004)
    b.decal_quad(1.80, 0.21, loc=(0, -0.445, 1.94), mat=M["decal_stall"], uv_rect=(0.02, 0.52, 0.98, 0.98))
    # Hanging stall bulb under canopy
    b.cyl(0.012, 0.012, 0.14, segs=6, loc=(0.0, -0.05, 2.01), mat=M["iron"])
    b.sphere(0.045, u_segs=8, v_segs=6, loc=(0.0, -0.05, 1.92), scale=(0.85, 0.85, 1.25), mat=M["glow_warm"])

    return b.finish(rect)


def build_tea_stall(M, rect):
    """Kitli chai stall: painted sheet-metal counter, stove, aluminium kettles, glass rack with chai glasses, roof."""
    b = PropBuilder("tea_stall", seed=102)
    # 4 legs + lower shelf + counter body
    for sx in (-0.72, 0.72):
        for sy in (-0.34, 0.34):
            b.box((0.05, 0.05, 0.88), loc=(sx, sy, 0.44), mat=M["iron"], bevel=0.005)
    b.box((1.44, 0.68, 0.035), loc=(0, 0, 0.24), mat=M["wood"], bevel=0.004)
    b.box((1.50, 0.74, 0.56), loc=(0, 0, 0.60), mat=M["paint_teal"], bevel=0.012)
    # Stainless steel top
    b.box((1.58, 0.82, 0.04), loc=(0, 0, 0.90), mat=M["steel"], bevel=0.006)

    # Single-burner gas stove + simmering pan + kettle (kitli)
    b.box((0.36, 0.36, 0.07), loc=(-0.38, -0.04, 0.955), mat=M["iron"], bevel=0.006)
    b.cyl(0.11, 0.11, 0.025, segs=12, loc=(-0.38, -0.04, 1.00), mat=M["brass"])
    # Milk boiling pot (tapeli)
    b.cyl(0.13, 0.145, 0.13, segs=14, loc=(-0.38, -0.04, 1.075), mat=M["steel"], dent=0.002)
    # Aluminium kitli (tea kettle) beside stove
    kx, ky, kz = 0.04, -0.10, 0.92
    b.cyl(0.10, 0.075, 0.17, segs=14, loc=(kx, ky, kz + 0.085), mat=M["steel"])
    b.cyl(0.065, 0.065, 0.025, segs=12, loc=(kx, ky, kz + 0.18), mat=M["brass"])
    b.tube([(kx - 0.08, ky, kz + 0.07), (kx - 0.16, ky, kz + 0.14), (kx - 0.18, ky, kz + 0.18)], radius=0.015, segs=6, mat=M["steel"])
    b.tube([(kx + 0.04, ky, kz + 0.16), (kx + 0.11, ky, kz + 0.21), (kx + 0.11, ky, kz + 0.09), (kx + 0.07, ky, kz + 0.05)], radius=0.011, segs=6, mat=M["iron"])

    # Second brass/steel kettle
    kx2, ky2 = 0.30, 0.14
    b.cyl(0.085, 0.065, 0.14, segs=12, loc=(kx2, ky2, kz + 0.07), mat=M["brass"])
    b.tube([(kx2 - 0.07, ky2, kz + 0.06), (kx2 - 0.14, ky2, kz + 0.13)], radius=0.012, segs=6, mat=M["brass"])

    # Wire glass rack + 6 cutting chai glasses
    b.box((0.30, 0.20, 0.02), loc=(0.48, -0.14, 0.93), mat=M["iron"])
    for gx in (0.39, 0.48, 0.57):
        for gy in (-0.19, -0.09):
            b.cyl(0.026, 0.032, 0.085, segs=10, loc=(gx, gy, 0.985), mat=M["glass"])
    # Biscuit / maska-bun jar
    b.cyl(0.075, 0.075, 0.20, segs=12, loc=(0.66, 0.14, 1.02), mat=M["glass"])
    b.cyl(0.078, 0.078, 0.03, segs=12, loc=(0.66, 0.14, 1.13), mat=M["paint_red"])

    # LPG tank under counter
    b.cyl(0.14, 0.14, 0.42, segs=10, loc=(-0.38, 0.02, 0.46), mat=M["lpg_blue"])

    # Tin roof canopy on poles + Gujarati tea stall sign + warm bulb
    for sx in (-0.72, 0.72):
        for sy in (-0.34, 0.34):
            b.cyl(0.016, 0.016, 1.12, segs=6, loc=(sx, sy, 1.46), mat=M["iron"])
    b.box((1.72, 0.98, 0.028), loc=(0, -0.03, 2.02), rot=(0.08, 0, 0), mat=M["metal_galv"], bevel=0.005)
    b.box((1.48, 0.024, 0.22), loc=(0, -0.37, 1.88), mat=M["paint_teal"], bevel=0.004)
    b.decal_quad(1.44, 0.19, loc=(0, -0.385, 1.88), mat=M["decal_stall"], uv_rect=(0.02, 0.02, 0.98, 0.48))
    b.sphere(0.042, u_segs=8, v_segs=6, loc=(0.0, -0.06, 1.92), scale=(0.85, 0.85, 1.25), mat=M["glow_warm"])

    return b.finish(rect)


def build_veg_stand(M, rect):
    """Vegetable and fruit stand with wooden racks and 6 crates packed with produce."""
    b = PropBuilder("veg_stand", seed=103)
    # A-frame timber rack legs + crossbars
    for sx in (-0.98, 0.0, 0.98):
        b.box((0.06, 0.06, 0.82), loc=(sx, -0.40, 0.41), mat=M["wood_dark"], bevel=0.005)
        b.box((0.06, 0.06, 1.18), loc=(sx, 0.38, 0.59), mat=M["wood_dark"], bevel=0.005)
        b.box((0.05, 0.86, 0.05), loc=(sx, -0.01, 0.35), mat=M["wood"])
    # Slanted display shelf planks
    b.box((2.12, 0.92, 0.04), loc=(0, -0.02, 0.84), rot=(0.28, 0, 0), mat=M["wood"], bevel=0.006)
    # Burlap sack under table
    b.sphere(0.24, u_segs=9, v_segs=6, loc=(-0.55, 0.0, 0.16), scale=(1.4, 1.0, 0.65), mat=M["burlap"], jitter=0.14)

    # 6 tilted wooden produce crates in 3x2 grid
    produce_mats = [M["veg_tomato"], M["veg_orange"], M["veg_banana"], M["veg_green"], M["veg_brinjal"], M["veg_onion"]]
    idx = 0
    for row, (ry, rz) in enumerate([(-0.22, 0.82), (0.18, 0.94)]):
        for col, rx in enumerate((-0.66, 0.0, 0.66)):
            ang = 0.28
            # Crate box walls (base + 4 slatted rims)
            b.box((0.58, 0.36, 0.03), loc=(rx, ry, rz), rot=(ang, 0, 0), mat=M["wood_light"], bevel=0.004)
            for dy in (-0.16, 0.16):
                b.box((0.58, 0.025, 0.13), loc=(rx, ry + dy * math.cos(ang), rz + 0.06 + dy * math.sin(ang)), rot=(ang, 0, 0), mat=M["wood"], bevel=0.003)
            for dx in (-0.28, 0.28):
                b.box((0.025, 0.36, 0.13), loc=(rx + dx, ry, rz + 0.06), rot=(ang, 0, 0), mat=M["wood"], bevel=0.003)
            # Heap of produce items inside each crate
            pm = produce_mats[idx % len(produce_mats)]
            for k in range(9):
                ox = ((k % 3) - 1.0) * 0.14 + b.rng.uniform(-0.02, 0.02)
                oy = ((k // 3) - 1.0) * 0.095 + b.rng.uniform(-0.015, 0.015)
                oz = 0.065 + (0.04 if (k % 3) == 1 and (k // 3) == 1 else 0.01)
                sc = (1.3, 0.85, 0.75) if idx == 2 else (1.0, 1.0, 0.92)
                b.sphere(0.056, u_segs=6, v_segs=4, loc=(rx + ox, ry + oy * math.cos(ang), rz + oz + oy * math.sin(ang)), scale=sc, mat=pm, jitter=0.14)
            idx += 1

    # Canopy poles + light tarp shade overhead
    for sx in (-1.0, 1.0):
        b.cyl(0.018, 0.018, 1.45, segs=6, loc=(sx, 0.38, 1.38), mat=M["bamboo"])
        b.tube([(sx, 0.38, 2.08), (sx, -0.45, 1.94)], radius=0.018, segs=6, mat=M["bamboo"])
    b.grid_cloth(2.16, 1.05, nx=8, ny=5, sag=0.06, wave_amp=0.012, loc=(0, -0.02, 2.03), rot=(0.14, 0, 0), mat=M["cloth_striped_green"], thickness=0.012)

    return b.finish(rect)


def build_cloth_stall(M, rect):
    """Cloth & saree stall with bamboo/iron rack, folded fabric bolts, and hanging pleated sarees."""
    b = PropBuilder("cloth_stall", seed=104)
    # Table base
    for sx in (-0.98, 0.98):
        for sy in (-0.38, 0.38):
            b.box((0.055, 0.055, 0.76), loc=(sx, sy, 0.38), mat=M["wood_dark"], bevel=0.005)
    b.box((2.10, 0.88, 0.045), loc=(0, 0, 0.77), mat=M["wood"], bevel=0.006)

    # Folded fabric stacks on display table
    bolt_mats = [M["saree_crimson"], M["saree_saffron"], M["saree_peacock"], M["saree_magenta"], M["saree_emerald"]]
    for i, bx in enumerate((-0.72, -0.36, 0.0, 0.38, 0.74)):
        for layer in range(3):
            b.box((0.28, 0.38, 0.065), loc=(bx, -0.10 + (layer % 2) * 0.03, 0.83 + layer * 0.068), rot=(0, 0, (layer - 1) * 0.06), mat=bolt_mats[(i + layer) % len(bolt_mats)], bevel=0.012)

    # Overhead pipe rack frame
    for sx in (-1.04, 1.04):
        b.cyl(0.020, 0.020, 2.24, segs=8, loc=(sx, 0.30, 1.12), mat=M["iron"])
        b.tube([(sx, 0.30, 2.22), (sx, -0.35, 2.15)], radius=0.018, segs=6, mat=M["iron"])
    b.cyl(0.020, 0.020, 2.14, segs=8, loc=(0, -0.32, 2.15), rot=(0, math.pi * 0.5, 0), mat=M["iron"])
    b.cyl(0.020, 0.020, 2.14, segs=8, loc=(0, 0.30, 2.22), rot=(0, math.pi * 0.5, 0), mat=M["iron"])

    # Hanging pleated sarees along front and back bars
    for i in range(6):
        sx = -0.84 + i * 0.335
        sm = bolt_mats[i % len(bolt_mats)]
        # Draped hanging sheet (vertical cloth with ripple pleats)
        b.grid_cloth(0.28, 1.15, nx=5, ny=8, sag=0.03, wave_amp=0.018, loc=(sx, -0.32, 1.56), rot=(math.pi * 0.5, 0, (i - 2.5) * 0.03), mat=sm, thickness=0.010)
    # Canopy top cloth
    b.grid_cloth(2.24, 0.88, nx=8, ny=5, sag=0.05, wave_amp=0.012, loc=(0, -0.01, 2.20), rot=(0.08, 0, 0), mat=M["cloth_tarp_orange"], thickness=0.012)

    return b.finish(rect)


def build_handcart(M, rect):
    """Wooden push handcart (haath-laari) with plank bed, side rails, prop leg, and spoked wheels."""
    b = PropBuilder("handcart", seed=105)
    # Plank bed (slightly tilted forward or level)
    for k in range(5):
        py = -0.36 + k * 0.18
        b.box((1.72, 0.165, 0.04), loc=(0, py, 0.52), mat=M["wood" if k % 2 == 0 else "wood_light"], bevel=0.005)
    # Side rails & corner stakes
    for sy in (-0.43, 0.43):
        b.box((1.74, 0.04, 0.14), loc=(0, sy, 0.62), mat=M["wood_dark"], bevel=0.004)
    for sx in (-0.82, 0.0, 0.82):
        for sy in (-0.43, 0.43):
            b.box((0.05, 0.05, 0.28), loc=(sx, sy, 0.60), mat=M["wood_dark"], bevel=0.004)
    b.box((0.04, 0.88, 0.14), loc=(-0.85, 0, 0.62), mat=M["wood_dark"], bevel=0.004)
    # Front prop legs + rear curved push handles
    for sy in (-0.34, 0.34):
        b.box((0.05, 0.05, 0.50), loc=(-0.65, sy, 0.25), mat=M["wood_dark"], bevel=0.004)
        b.tube([(0.82, sy, 0.54), (1.14, sy, 0.72), (1.20, sy, 0.78)], radius=0.018, segs=6, mat=M["iron"])
    b.tube([(1.20, -0.36, 0.78), (1.20, 0.36, 0.78)], radius=0.020, segs=6, mat=M["wood_dark"])
    # Heavy axle + 2 big spoked wheels
    b.cyl(0.026, 0.026, 1.06, segs=8, loc=(0.12, 0, 0.36), rot=(math.pi * 0.5, 0, 0), mat=M["iron"])
    for sy in (-0.50, 0.50):
        b.spoked_wheel(0.36, width=0.055, spokes=10, loc=(0.12, sy, 0.36), rot=(0, 0, math.pi * 0.5), tire_mat=M["rubber"], rim_mat=M["wood_dark"])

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
