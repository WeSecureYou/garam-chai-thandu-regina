"""Master Blender script: builds 26 street props, bakes shared 2048 atlas, exports kit.glb and kit_s.glb."""

import os
import sys
import subprocess
import tempfile
import bpy

KIT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(KIT_DIR, "..", "..", ".."))
if KIT_DIR not in sys.path:
    sys.path.insert(0, os.path.dirname(KIT_DIR))

from kit.text_gen import build_menu_image, build_stall_signs_image, build_elec_stickers_image
from kit.materials import (
    TIER_MAP,
    make_wood,
    make_chipped_paint,
    make_rust_metal,
    make_cloth,
    make_plastic,
    make_decal,
    make_glass,
    make_glow,
    make_export_materials,
)
from kit.geom import tri_count, make_lo_copy
from kit.props_stalls import (
    build_food_cart,
    build_tea_stall,
    build_veg_stand,
    build_cloth_stall,
    build_handcart,
    build_menu_board,
    build_stools_table,
)
from kit.props_street import (
    build_awning_striped,
    build_awning_tarp,
    build_crate_stack,
    build_box_pile,
    build_rubbish_bin,
    build_gas_cylinders,
    build_sacks,
    build_wall_ac,
    build_balcony,
    build_clothes_line,
    build_sat_dish,
    build_water_tank,
    build_wall_pipes,
    build_scaffold,
    build_lantern,
    build_lantern_o,
    build_lantern_y,
    build_cable,
    build_bulb,
    build_flags,
    build_flower_pots,
    build_elec_box,
)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


SIGN = [None]


def build_palette():
    """Create procedural weathered materials and HarfBuzz decal images."""
    TIER_MAP.clear()
    menu_img = build_menu_image()
    stall_img = build_stall_signs_image()
    SIGN[0] = stall_img
    elec_img = build_elec_stickers_image()

    return {
        "wood": make_wood("m_wood", (0.28, 0.16, 0.08), (0.44, 0.27, 0.14), scale=10.0, dirt=0.45),
        "wood_dark": make_wood("m_wood_dark", (0.14, 0.08, 0.04), (0.25, 0.14, 0.07), scale=11.0, dirt=0.50),
        "wood_light": make_wood("m_wood_light", (0.42, 0.29, 0.16), (0.58, 0.42, 0.25), scale=9.0, dirt=0.36),
        "bamboo": make_wood("m_bamboo", (0.45, 0.36, 0.17), (0.62, 0.50, 0.24), scale=16.0, dirt=0.32),

        "paint_red": make_chipped_paint("m_paint_red", (0.64, 0.13, 0.09), (0.22, 0.12, 0.07), chip_amt=0.25),
        "paint_yellow": make_chipped_paint("m_paint_yellow", (0.85, 0.60, 0.10), (0.24, 0.15, 0.08), chip_amt=0.22),
        "paint_teal": make_chipped_paint("m_paint_teal", (0.10, 0.38, 0.36), (0.18, 0.14, 0.11), chip_amt=0.24),
        "paint_olive": make_chipped_paint("m_paint_olive", (0.28, 0.33, 0.29), (0.26, 0.13, 0.07), chip_amt=0.28),
        "ac_white": make_chipped_paint("m_ac_white", (0.72, 0.70, 0.65), (0.34, 0.21, 0.12), chip_amt=0.26, dirt=0.22),
        "lpg_red": make_chipped_paint("m_lpg_red", (0.62, 0.10, 0.08), (0.26, 0.12, 0.08), chip_amt=0.30, tier="metal"),
        "lpg_blue": make_chipped_paint("m_lpg_blue", (0.10, 0.26, 0.55), (0.24, 0.13, 0.08), chip_amt=0.26, tier="metal"),

        "steel": make_rust_metal("m_steel", (0.68, 0.70, 0.72), (0.36, 0.18, 0.09), rust_amt=0.14, dirt=0.20),
        "metal_galv": make_rust_metal("m_galv", (0.50, 0.53, 0.55), (0.34, 0.15, 0.07), rust_amt=0.28, dirt=0.34),
        "iron": make_rust_metal("m_iron", (0.18, 0.19, 0.21), (0.30, 0.12, 0.05), rust_amt=0.30, dirt=0.36),
        "brass": make_rust_metal("m_brass", (0.70, 0.52, 0.18), (0.36, 0.24, 0.08), rust_amt=0.16, dirt=0.18),

        "cloth_striped_red": make_cloth("m_stripe_red", (0.65, 0.13, 0.10), (0.86, 0.80, 0.68), striped=True, stripe_scale=4.5, dirt=0.16),
        "cloth_striped_green": make_cloth("m_stripe_green", (0.14, 0.42, 0.22), (0.85, 0.82, 0.70), striped=True, stripe_scale=4.5, dirt=0.16),
        "cloth_tarp_blue": make_cloth("m_tarp_blue", (0.12, 0.34, 0.68), (0.18, 0.44, 0.76), dirt=0.22),
        "cloth_tarp_orange": make_cloth("m_tarp_orange", (0.82, 0.40, 0.08), (0.68, 0.30, 0.06), dirt=0.20),
        "saree_crimson": make_cloth("m_saree_crimson", (0.68, 0.08, 0.16), (0.86, 0.62, 0.14), dirt=0.12),
        "saree_saffron": make_cloth("m_saree_saffron", (0.88, 0.46, 0.06), (0.94, 0.68, 0.16), dirt=0.12),
        "saree_peacock": make_cloth("m_saree_peacock", (0.06, 0.36, 0.52), (0.12, 0.52, 0.60), dirt=0.12),
        "saree_magenta": make_cloth("m_saree_magenta", (0.66, 0.10, 0.42), (0.84, 0.28, 0.56), dirt=0.12),
        "saree_emerald": make_cloth("m_saree_emerald", (0.08, 0.44, 0.24), (0.16, 0.56, 0.32), dirt=0.12),

        "burlap": make_cloth("m_burlap", (0.48, 0.36, 0.21), (0.36, 0.26, 0.14), dirt=0.45),
        "burlap_light": make_cloth("m_burlap_light", (0.58, 0.46, 0.28), (0.44, 0.34, 0.20), dirt=0.42),
        "cardboard": make_cloth("m_cardboard", (0.52, 0.38, 0.22), (0.44, 0.31, 0.17), dirt=0.44),
        "cardboard_dark": make_cloth("m_cardboard_dark", (0.42, 0.30, 0.17), (0.34, 0.23, 0.12), dirt=0.48),
        "tape": make_plastic("m_tape", (0.72, 0.60, 0.36), tier="paint", dirt=0.2),

        "plastic_red": make_plastic("m_plastic_red", (0.72, 0.14, 0.12), tier="paint", dirt=0.35),
        "plastic_blue": make_plastic("m_plastic_blue", (0.14, 0.34, 0.72), tier="paint", dirt=0.35),
        "plastic_green": make_plastic("m_plastic_green", (0.15, 0.50, 0.24), tier="paint", dirt=0.35),
        "bag_black": make_plastic("m_bag_black", (0.08, 0.09, 0.10), tier="paint", dirt=0.30),
        "bag_blue": make_plastic("m_bag_blue", (0.10, 0.24, 0.42), tier="paint", dirt=0.30),
        "rubber": make_plastic("m_rubber", (0.09, 0.09, 0.10), tier="matte", dirt=0.45),
        "tank_black": make_plastic("m_tank_black", (0.09, 0.11, 0.13), tier="paint", dirt=0.20),
        "tank_lid": make_plastic("m_tank_lid", (0.75, 0.42, 0.08), tier="paint", dirt=0.10),
        "pipe_pvc": make_plastic("m_pipe_pvc", (0.58, 0.60, 0.62), tier="paint", dirt=0.22),
        "pipe_insul": make_cloth("m_pipe_insul", (0.74, 0.72, 0.66), (0.56, 0.54, 0.48), dirt=0.15),
        "drip_stain": make_cloth("m_drip_stain", (0.16, 0.18, 0.12), (0.24, 0.22, 0.16), dirt=0.30),
        "concrete": make_cloth("m_concrete", (0.50, 0.48, 0.44), (0.38, 0.36, 0.33), dirt=0.48),
        "terracotta": make_cloth("m_terracotta", (0.58, 0.26, 0.15), (0.46, 0.19, 0.10), dirt=0.42),

        "veg_tomato": make_plastic("m_veg_tomato", (0.78, 0.14, 0.09), tier="paint", dirt=0.05),
        "veg_orange": make_plastic("m_veg_orange", (0.90, 0.46, 0.06), tier="paint", dirt=0.05),
        "veg_banana": make_plastic("m_veg_banana", (0.88, 0.74, 0.14), tier="paint", dirt=0.05),
        "veg_green": make_cloth("m_veg_green", (0.16, 0.46, 0.14), (0.24, 0.58, 0.18), dirt=0.05),
        "veg_brinjal": make_plastic("m_veg_brinjal", (0.28, 0.08, 0.32), tier="paint", dirt=0.05),
        "veg_onion": make_cloth("m_veg_onion", (0.64, 0.28, 0.34), (0.74, 0.48, 0.36), dirt=0.08),
        "plant_leaf": make_cloth("m_plant_leaf", (0.14, 0.42, 0.13), (0.22, 0.54, 0.18), dirt=0.10),
        "plant_flower": make_cloth("m_plant_flower", (0.92, 0.38, 0.14), (0.96, 0.62, 0.12), dirt=0.0),

        "snack_gold": make_cloth("m_snack_gold", (0.86, 0.58, 0.16), (0.72, 0.44, 0.10), dirt=0.0),
        "snack_orange": make_cloth("m_snack_orange", (0.92, 0.42, 0.08), (0.80, 0.30, 0.05), dirt=0.0),
        "snack_brown": make_cloth("m_snack_brown", (0.58, 0.32, 0.12), (0.44, 0.22, 0.08), dirt=0.0),

        "decal_menu": make_decal("m_decal_menu", menu_img, tier="paint", dirt=0.18),
        "decal_stall": make_decal("m_decal_stall", stall_img, tier="sign", dirt=0.10),
        "decal_elec": make_decal("m_decal_elec", elec_img, tier="paint", dirt=0.35),

        "glass": make_glass("m_glass"),
        "glow_warm": make_glow("m_glow_warm", (1.0, 0.78, 0.36)),
        "glow_red": make_glow("m_glow_red", (0.85, 0.05, 0.03), tier="soft"),
        "glow_orange": make_glow("m_glow_orange", (0.98, 0.34, 0.02), tier="soft"),
        "glow_yellow": make_glow("m_glow_yellow", (1.0, 0.72, 0.05), tier="soft"),

        "cream": make_cloth("m_cream", (0.90, 0.84, 0.68), (0.84, 0.77, 0.60), dirt=0.12),
        "jalebi": make_plastic("m_jalebi", (0.98, 0.42, 0.02), tier="paint", dirt=0.0),
        "khaman": make_cloth("m_khaman", (0.99, 0.80, 0.10), (0.95, 0.72, 0.06), dirt=0.0),
        "fafda": make_cloth("m_fafda", (0.90, 0.66, 0.24), (0.80, 0.52, 0.14), dirt=0.0),
        "chai": make_plastic("m_chai", (0.62, 0.36, 0.17), tier="paint", dirt=0.0),
        "chutney": make_plastic("m_chutney", (0.22, 0.44, 0.05), tier="paint", dirt=0.0),
    }


def atlas_rects():
    """Return 26 non-overlapping (u0, v0, u1, v1) cells filling 2048x2048."""
    rects = {}
    # Row 0 (top 512px -> v in [1536/2048 .. 1.0]): 4 hero stalls
    row0 = ["food_cart", "tea_stall", "veg_stand", "cloth_stall"]
    for i, name in enumerate(row0):
        rects[name] = (i * 0.25, 1536.0 / 2048.0, (i + 1) * 0.25, 1.0)

    # Row 1 (400px -> v in [1136/2048 .. 1536/2048]): 5 medium/text props
    row1 = ["menu_board", "balcony", "awning_striped", "awning_tarp", "scaffold"]
    for i, name in enumerate(row1):
        rects[name] = (i * 0.20, 1136.0 / 2048.0, (i + 1) * 0.20, 1536.0 / 2048.0)

    # Row 2 (384px -> v in [752/2048 .. 1136/2048]): 6 props
    row2 = ["handcart", "elec_box", "wall_ac", "wall_pipes", "water_tank", "clothes_line"]
    for i, name in enumerate(row2):
        rects[name] = (i / 6.0, 752.0 / 2048.0, (i + 1) / 6.0, 1136.0 / 2048.0)

    # Row 3 (384px -> v in [368/2048 .. 752/2048]): 6 props
    row3 = ["stools_table", "crate_stack", "box_pile", "rubbish_bin", "sacks", "flower_pots"]
    for i, name in enumerate(row3):
        rects[name] = (i / 6.0, 368.0 / 2048.0, (i + 1) / 6.0, 752.0 / 2048.0)

    # Row 4 (368px -> v in [0 .. 368/2048]): 5 props
    for i, name in enumerate(["gas_cylinders", "sat_dish"]):
        rects[name] = (i * 0.20, 0.0, (i + 1) * 0.20, 368.0 / 2048.0)
    for i, name in enumerate(["lantern", "lantern_o", "lantern_y", "cable", "bulb", "flags"]):
        rects[name] = (0.40 + i * 0.10, 0.0, 0.40 + (i + 1) * 0.10, 368.0 / 2048.0)

    return rects


BUILDERS = {
    "food_cart": build_food_cart,
    "tea_stall": build_tea_stall,
    "veg_stand": build_veg_stand,
    "cloth_stall": build_cloth_stall,
    "handcart": build_handcart,
    "menu_board": build_menu_board,
    "stools_table": build_stools_table,
    "awning_striped": build_awning_striped,
    "awning_tarp": build_awning_tarp,
    "crate_stack": build_crate_stack,
    "box_pile": build_box_pile,
    "rubbish_bin": build_rubbish_bin,
    "gas_cylinders": build_gas_cylinders,
    "sacks": build_sacks,
    "wall_ac": build_wall_ac,
    "balcony": build_balcony,
    "clothes_line": build_clothes_line,
    "sat_dish": build_sat_dish,
    "water_tank": build_water_tank,
    "wall_pipes": build_wall_pipes,
    "scaffold": build_scaffold,
    "lantern": build_lantern,
    "lantern_o": build_lantern_o,
    "lantern_y": build_lantern_y,
    "cable": build_cable,
    "bulb": build_bulb,
    "flags": build_flags,
    "flower_pots": build_flower_pots,
    "elec_box": build_elec_box,
}


def bake_atlas(objs, atlas_img):
    """Attach bake target Image Texture node to every bake material and bake EMIT in Cycles."""
    # Ensure UVMap is active on every object
    for o in objs:
        o.data.uv_layers.active = o.data.uv_layers["UVMap"]

    for mat in bpy.data.materials:
        if not mat.use_nodes:
            continue
        nt = mat.node_tree
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = atlas_img
        nt.nodes.active = tex

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 4  # AO node already traces 12 rays/sample -> smooth
    scene.cycles.use_denoising = False
    scene.render.bake.use_pass_direct = False
    scene.render.bake.use_pass_indirect = False
    scene.render.bake.use_clear = True
    scene.render.bake.margin = 6
    scene.render.bake.margin_type = "EXTEND"

    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]

    print("Baking 2048x2048 kit atlas...")
    bpy.ops.object.bake(type="EMIT")
    print("Bake complete.")


def remap_to_export_materials(objs, export_mats, collapse_glass=False):
    """Replace procedural bake materials with shared export PBR materials using TIER_MAP."""
    for obj in objs:
        mesh = obj.data
        # Name boards keep their own sharp picture: their UVs come from UV_DECAL
        if "UV_DECAL" in mesh.uv_layers:
            signs = {i for i, m in enumerate(mesh.materials) if m and TIER_MAP.get(m.name) == "sign"}
            src, dst = mesh.uv_layers["UV_DECAL"].data, mesh.uv_layers["UVMap"].data
            for poly in mesh.polygons:
                if poly.material_index in signs:
                    for li in poly.loop_indices:
                        dst[li].uv = src[li].uv
        # Remove UV_DECAL so only UVMap remains
        if "UV_DECAL" in mesh.uv_layers:
            mesh.uv_layers.remove(mesh.uv_layers["UV_DECAL"])

        old_mats = [m.name if m else "" for m in mesh.materials]
        # Map old slot index -> tier key
        slot_tier = []
        for mname in old_mats:
            tier = TIER_MAP.get(mname, "matte")
            if collapse_glass and tier == "glass":
                tier = "paint"
            slot_tier.append(tier)

        # Deduplicate tiers used by this object
        used_tiers = []
        tier_to_new_idx = {}
        for t in slot_tier:
            if t not in tier_to_new_idx:
                tier_to_new_idx[t] = len(used_tiers)
                used_tiers.append(t)

        # Compute remapped face indices BEFORE clearing materials (clear() resets material_index to 0)
        new_indices = [
            tier_to_new_idx[slot_tier[poly.material_index] if poly.material_index < len(slot_tier) else "matte"]
            for poly in mesh.polygons
        ]

        mesh.materials.clear()
        for t in used_tiers:
            mesh.materials.append(export_mats[t])
        for poly, idx in zip(mesh.polygons, new_indices):
            poly.material_index = idx


def export_glb(objs, out_path, atlas_img, is_small=False):
    """Export selected objects to out_path and apply meshopt compression."""
    tmp_raw = out_path + ".raw.glb"
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.hide_set(False)
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]

    bpy.ops.export_scene.gltf(
        filepath=tmp_raw,
        use_selection=True,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_image_format="WEBP",
        export_image_quality=78 if is_small else 84,
        export_materials="EXPORT",
    )

    # Compress geometry with meshopt (keeps WebP texture intact)
    cmd = ["npx", "-y", "@gltf-transform/cli", "meshopt", tmp_raw, out_path]
    subprocess.run(cmd, check=True)
    if os.path.exists(tmp_raw):
        os.remove(tmp_raw)


def main():
    clear_scene()
    M = build_palette()
    rects = atlas_rects()

    hi_objs = []
    for i, (name, fn) in enumerate(BUILDERS.items()):
        obj = fn(M, rects[name])
        # Space apart during bake so props never cast false AO on neighbors
        obj.location = (i * 8.0, 0.0, 0.0)
        hi_objs.append(obj)

    bpy.context.view_layer.update()

    # Create 2048x2048 atlas image
    atlas_2048 = bpy.data.images.new("kit_atlas", width=2048, height=2048, alpha=False, float_buffer=False)
    atlas_2048.colorspace_settings.name = "sRGB"
    bake_atlas(hi_objs, atlas_2048)

    out_dir = os.path.join(REPO_ROOT, "public", "models", "street")
    os.makedirs(out_dir, exist_ok=True)
    debug_png = "/tmp/kit_atlas_2048.png"
    atlas_2048.filepath_raw = debug_png
    atlas_2048.file_format = "PNG"
    atlas_2048.save()

    # Build _lo objects (~15% triangles) before resetting positions
    lo_objs = []
    print("\n--- PROP TRIANGLE REPORT ---")
    total_hi = 0
    total_lo = 0
    for hi in hi_objs:
        t_hi = tri_count(hi)
        # Keep small props above ~100 tris in lo so silhouettes hold
        ratio = max(0.14, min(0.22, 140.0 / max(t_hi, 1))) if t_hi < 950 else 0.15
        if hi.name in ("food_cart", "tea_stall", "veg_stand", "cloth_stall", "handcart"):
            ratio = 0.25
        if hi.name in ("bulb", "lantern", "lantern_o", "lantern_y"):
            ratio = 0.3
        lo = make_lo_copy(hi, target_ratio=ratio, held=hi.name in ("food_cart", "tea_stall", "veg_stand", "cloth_stall", "handcart"))
        t_lo = tri_count(lo)
        total_hi += t_hi
        total_lo += t_lo
        print(f"  {hi.name:16s} hi={t_hi:5d}  lo={t_lo:4d} ({100.0 * t_lo / max(1, t_hi):4.1f}%)")
        lo_objs.append(lo)
    print(f"TOTAL hi={total_hi}  lo={total_lo}")

    # Reset all locations to origin for clean instance export
    for o in hi_objs + lo_objs:
        o.location = (0.0, 0.0, 0.0)

    # Export full kit.glb (2048 atlas, hi + lo)
    export_mats_hi = make_export_materials(atlas_2048, SIGN[0])
    remap_to_export_materials(hi_objs, export_mats_hi, collapse_glass=False)
    remap_to_export_materials(lo_objs, export_mats_hi, collapse_glass=True)

    kit_glb = os.path.join(out_dir, "kit.glb")
    export_glb(hi_objs + lo_objs, kit_glb, atlas_2048, is_small=False)

    # Downscale atlas to 1024x1024 for phone kit_s.glb (lo only)
    atlas_1024 = atlas_2048.copy()
    atlas_1024.name = "kit_atlas_1024"
    atlas_1024.scale(1024, 1024)
    for key, mat in export_mats_hi.items():
        for n in mat.node_tree.nodes:
            if n.type == "TEX_IMAGE" and key != "sign":
                n.image = atlas_1024

    kit_s_glb = os.path.join(out_dir, "kit_s.glb")
    export_glb(lo_objs, kit_s_glb, atlas_1024, is_small=True)

    sz_full = os.path.getsize(kit_glb) / 1024.0
    sz_small = os.path.getsize(kit_s_glb) / 1024.0
    print(f"\nExported:\n  {kit_glb}: {sz_full:.1f} KB\n  {kit_s_glb}: {sz_small:.1f} KB")


if __name__ == "__main__":
    import traceback
    try:
        main()
    except Exception:
        for line in traceback.format_exc().splitlines():
            print("ERR:", line)
        sys.exit(1)
