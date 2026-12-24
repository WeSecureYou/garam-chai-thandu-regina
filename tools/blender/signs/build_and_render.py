"""Build all 52 photo-real neon signs in Blender 5.3 Cycles and render night + day sheets.

Usage via bl.sh:
  $S/bl.sh tools/blender/signs/build_and_render.py --mode test --res 1024 --samples 48
  $S/bl.sh tools/blender/signs/build_and_render.py --mode night --res 4096 --samples 64
  $S/bl.sh tools/blender/signs/build_and_render.py --mode day --res 4096 --samples 64
"""
import argparse
import json
import math
import random
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

SCRIPT_DIR = Path(__file__).resolve().parent
LAYOUT_JSON = SCRIPT_DIR / "layout_data.json"
SHEET_W = 4096
SHEET_H = 4096
PX_TO_M = 1.0 / 320.0  # 1024 px wide sign = 3.2 m, 4096 px sheet = 12.8 m
SHEET_M = SHEET_W * PX_TO_M

# Global lists so we can swap night <-> day cleanly if rendering both
NIGHT_MAT_UPDATES = []
DIVIDER_OBJS = []


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    p = argparse.ArgumentParser()
    p.add_argument("--mode", choices=["test", "night", "day", "both"], default="test")
    p.add_argument("--res", type=int, default=1024)
    p.add_argument("--samples", type=int, default=48)
    p.add_argument("--out-dir", type=str, default=str(SCRIPT_DIR / "renders"))
    p.add_argument("--save-blend", type=str, default="")
    p.add_argument("--exposure-night", type=float, default=-0.38)
    p.add_argument("--exposure-day", type=float, default=0.12)
    return p.parse_args(argv)


def srgb_to_lin(c):
    if c <= 0.04045:
        return c / 12.92
    return ((c + 0.055) / 1.055) ** 2.4


def hex_to_lin(h):
    h = h.lstrip("#")
    return tuple(srgb_to_lin(int(h[i : i + 2], 16) / 255.0) for i in (0, 2, 4))


def hex_to_rgba(h, a=1.0):
    r, g, b = hex_to_lin(h)
    return (r, g, b, a)


def px_to_world(x_px, y_px, z_m=0.0):
    """Map image px (y-down) to Blender world coords (X right, Y up)."""
    return Vector((x_px * PX_TO_M, -y_px * PX_TO_M, z_m))


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def get_or_create_collection(name, parent=None):
    if name in bpy.data.collections:
        return bpy.data.collections[name]
    col = bpy.data.collections.new(name)
    if parent is None:
        bpy.context.scene.collection.children.link(col)
    else:
        parent.children.link(col)
    return col


def link_obj(obj, col):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)


def setup_render(res, samples, mode):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "GPU"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = (d.type == "METAL")
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.025 if res >= 4096 else 0.03
    scene.cycles.use_denoising = True
    try:
        scene.cycles.denoiser = "OPENIMAGEDENOISE"
        scene.cycles.denoising_input_passes = "RGB_ALBEDO_NORMAL"
    except Exception:
        pass
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 2
    scene.cycles.transmission_bounces = 2
    scene.cycles.volume_bounces = 0
    scene.cycles.transparent_max_bounces = 2
    scene.cycles.sample_clamp_direct = 18.0
    scene.cycles.sample_clamp_indirect = 8.0

    scene.render.resolution_x = res
    scene.render.resolution_y = res
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.render.image_settings.compression = 15

    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Medium High Contrast" if mode == "night" else "None"
    except Exception:
        scene.view_settings.look = "None"
    scene.view_settings.gamma = 1.0


def setup_camera():
    cam_data = bpy.data.cameras.new("OrthoCam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = SHEET_M
    cam_data.clip_start = 0.05
    cam_data.clip_end = 20.0
    cam_obj = bpy.data.objects.new("OrthoCam", cam_data)
    bpy.context.scene.collection.objects.link(cam_obj)
    cam_obj.location = (SHEET_M * 0.5, -SHEET_M * 0.5, 4.0)
    cam_obj.rotation_euler = (0.0, 0.0, 0.0)
    bpy.context.scene.camera = cam_obj


def setup_world_and_sun(mode, exposure):
    scene = bpy.context.scene
    if not scene.world:
        scene.world = bpy.data.worlds.new("World")
    w = scene.world
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    bg = nt.nodes.new("ShaderNodeBackground")
    out = nt.nodes.new("ShaderNodeOutputWorld")
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])

    # Remove old lamps
    for o in list(bpy.data.objects):
        if o.type == "LIGHT":
            bpy.data.objects.remove(o, do_unlink=True)

    if mode == "night":
        bg.inputs["Color"].default_value = (0.0, 0.0, 0.0, 1.0)
        bg.inputs["Strength"].default_value = 0.0
        for lk in ("AgX - Punchy", "AgX - Medium High Contrast", "None"):
            try:
                scene.view_settings.look = lk
                break
            except Exception:
                pass
    else:
        # Soft overcast upper-left sky fill + soft sun from upper-left (-X, +Y, +Z)
        bg.inputs["Color"].default_value = (0.76, 0.84, 0.96, 1.0)
        bg.inputs["Strength"].default_value = 0.58
        sun_d = bpy.data.lights.new("DaySun", type="SUN")
        sun_d.energy = 3.0
        sun_d.angle = math.radians(14.0)  # Soft realistic cloud-filtered sunlight
        sun_d.color = (1.0, 0.96, 0.90)
        sun_o = bpy.data.objects.new("DaySun", sun_d)
        bpy.context.scene.collection.objects.link(sun_o)
        sun_o.location = (-4.0, 4.0, 10.0)
        # Point from upper-left (-X, +Y, +Z) toward board (+X, -Y, -Z)
        direction = Vector((0.55, -0.55, -0.68)).normalized()
        sun_o.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        try:
            scene.view_settings.look = "None"
        except Exception:
            pass

    scene.view_settings.exposure = exposure


def setup_compositor(mode, res):
    """Keep compositor off so ray-traced texture atlas stays razor sharp with zero cross-cell bleed."""
    scene = bpy.context.scene
    try:
        scene.use_nodes = False
    except Exception:
        pass


# --- PROCEDURAL MATERIALS ---

def make_board_material(name, hex_col, style, seed, w_px, h_px):
    """Photo-real weathered painted metal/enamel board with unique grime, drip streaks, chips & rust."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    # Local UV (0..1 across sign cell)
    texcoord = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(texcoord.outputs["UV"], sep.inputs["Vector"])

    # Seeded mapping for multi-scale wear
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Location"].default_value = (seed * 1.73, seed * 2.91, seed * 0.67)
    aspect = w_px / max(h_px, 1.0)
    mapping.inputs["Scale"].default_value = (aspect * 2.2, 2.2, 1.0)
    nt.links.new(texcoord.outputs["UV"], mapping.inputs["Vector"])

    # Edge distance mask (0 at cell border, 1 inside) -> rust/grime concentrates near edges/corners, leaving outer safety border clean
    dx = nt.nodes.new("ShaderNodeMath"); dx.operation = "SUBTRACT"; dx.inputs[1].default_value = 0.5
    nt.links.new(sep.outputs["X"], dx.inputs[0])
    adx = nt.nodes.new("ShaderNodeMath"); adx.operation = "ABSOLUTE"
    nt.links.new(dx.outputs["Value"], adx.inputs[0])

    dy = nt.nodes.new("ShaderNodeMath"); dy.operation = "SUBTRACT"; dy.inputs[1].default_value = 0.5
    nt.links.new(sep.outputs["Y"], dy.inputs[0])
    ady = nt.nodes.new("ShaderNodeMath"); ady.operation = "ABSOLUTE"
    nt.links.new(dy.outputs["Value"], ady.inputs[0])

    edge_max = nt.nodes.new("ShaderNodeMath"); edge_max.operation = "MAXIMUM"
    nt.links.new(adx.outputs["Value"], edge_max.inputs[0])
    nt.links.new(ady.outputs["Value"], edge_max.inputs[1])

    # Normalize edge proximity (0 center -> 1 near border, softened)
    edge_ramp = nt.nodes.new("ShaderNodeValToRGB")
    edge_ramp.color_ramp.elements[0].position = 0.24
    edge_ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    edge_ramp.color_ramp.elements[1].position = 0.49
    edge_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(edge_max.outputs["Value"], edge_ramp.inputs["Fac"])

    # Broad blotch noise (paint fading & soot)
    n_blotch = nt.nodes.new("ShaderNodeTexNoise")
    n_blotch.inputs["Scale"].default_value = 2.6
    n_blotch.inputs["Detail"].default_value = 5.0
    n_blotch.inputs["Roughness"].default_value = 0.58
    nt.links.new(mapping.outputs["Vector"], n_blotch.inputs["Vector"])

    # Stretched vertical rain/rust drip streaks
    m_streak = nt.nodes.new("ShaderNodeMapping")
    m_streak.inputs["Location"].default_value = (seed * 0.91, seed * 3.17, 0.0)
    m_streak.inputs["Scale"].default_value = (aspect * 11.0, 1.15, 1.0)
    nt.links.new(texcoord.outputs["UV"], m_streak.inputs["Vector"])
    n_streak = nt.nodes.new("ShaderNodeTexNoise")
    n_streak.inputs["Scale"].default_value = 3.2
    n_streak.inputs["Detail"].default_value = 4.0
    n_streak.inputs["Roughness"].default_value = 0.65
    nt.links.new(m_streak.outputs["Vector"], n_streak.inputs["Vector"])

    # Fine metal/paint grain for bump
    n_fine = nt.nodes.new("ShaderNodeTexNoise")
    n_fine.inputs["Scale"].default_value = 38.0
    n_fine.inputs["Detail"].default_value = 6.0
    n_fine.inputs["Roughness"].default_value = 0.62
    nt.links.new(mapping.outputs["Vector"], n_fine.inputs["Vector"])

    # Base colour + slightly darker soot corners & lighter faded center (boost reflectance slightly for richer night spill)
    r0, g0, b0 = hex_to_lin(hex_col)
    dark_col = (r0 * 0.56, g0 * 0.54, b0 * 0.54, 1.0)
    bright_col = (min(1.0, r0 * 1.55 + 0.018), min(1.0, g0 * 1.50 + 0.018), min(1.0, b0 * 1.46 + 0.018), 1.0)
    rust_col = (0.145, 0.048, 0.018, 1.0) if style == "enamel_rusty" else (0.105, 0.036, 0.015, 1.0)

    mix_var = nt.nodes.new("ShaderNodeMix")
    mix_var.data_type = "RGBA"
    mix_var.inputs["A"].default_value = dark_col
    mix_var.inputs["B"].default_value = bright_col
    nt.links.new(n_blotch.outputs["Fac"], mix_var.inputs["Factor"])

    # Combine streaks with edge proximity for rust/grime mask
    streak_ramp = nt.nodes.new("ShaderNodeValToRGB")
    streak_ramp.color_ramp.elements[0].position = 0.56 if style == "enamel_rusty" else 0.67
    streak_ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    streak_ramp.color_ramp.elements[1].position = 0.74 if style == "enamel_rusty" else 0.84
    streak_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(n_streak.outputs["Fac"], streak_ramp.inputs["Fac"])

    rust_mul = nt.nodes.new("ShaderNodeMath"); rust_mul.operation = "MULTIPLY"
    nt.links.new(edge_ramp.outputs["Color"], rust_mul.inputs[0])
    nt.links.new(n_blotch.outputs["Fac"], rust_mul.inputs[1])

    rust_ramp = nt.nodes.new("ShaderNodeValToRGB")
    rust_ramp.color_ramp.elements[0].position = 0.22 if style == "enamel_rusty" else 0.36
    rust_ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    rust_ramp.color_ramp.elements[1].position = 0.44 if style == "enamel_rusty" else 0.55
    rust_ramp.color_ramp.elements[1].color = (0.90 if style == "enamel_rusty" else 0.62, 0.90 if style == "enamel_rusty" else 0.62, 0.90 if style == "enamel_rusty" else 0.62, 1.0)
    nt.links.new(rust_mul.outputs["Value"], rust_ramp.inputs["Fac"])

    # Mix edge rust + drip streaks
    rust_fac = nt.nodes.new("ShaderNodeMath"); rust_fac.operation = "MAXIMUM"
    nt.links.new(rust_ramp.outputs["Color"], rust_fac.inputs[0])
    s_scale = nt.nodes.new("ShaderNodeMath"); s_scale.operation = "MULTIPLY"
    s_scale.inputs[1].default_value = 0.62 if style == "enamel_rusty" else 0.34
    nt.links.new(streak_ramp.outputs["Color"], s_scale.inputs[0])
    nt.links.new(s_scale.outputs["Value"], rust_fac.inputs[1])

    mix_rust = nt.nodes.new("ShaderNodeMix")
    mix_rust.data_type = "RGBA"
    mix_rust.inputs["B"].default_value = rust_col
    nt.links.new(rust_fac.outputs["Value"], mix_rust.inputs["Factor"])
    nt.links.new(mix_var.outputs["Result"], mix_rust.inputs["A"])

    # Edge soot vignette (subtle, realistic darkening around perimeter — keeps outer 6 px clean uniform colour)
    vign_mix = nt.nodes.new("ShaderNodeMix")
    vign_mix.data_type = "RGBA"
    vign_mix.inputs["B"].default_value = (r0 * 0.48, g0 * 0.46, b0 * 0.46, 1.0)
    vign_mul = nt.nodes.new("ShaderNodeMath"); vign_mul.operation = "MULTIPLY"
    vign_mul.inputs[1].default_value = 0.28
    nt.links.new(edge_ramp.outputs["Color"], vign_mul.inputs[0])
    nt.links.new(vign_mul.outputs["Value"], vign_mix.inputs["Factor"])
    nt.links.new(mix_rust.outputs["Result"], vign_mix.inputs["A"])

    nt.links.new(vign_mix.outputs["Result"], bsdf.inputs["Base Color"])

    # Metallic & Roughness: painted enamel is mildly glossy so neon spills beautifully across it!
    rough_map = nt.nodes.new("ShaderNodeMapRange")
    rough_map.inputs["From Min"].default_value = 0.0
    rough_map.inputs["From Max"].default_value = 1.0
    rough_map.inputs["To Min"].default_value = 0.30 if style == "enamel_rusty" else 0.34
    rough_map.inputs["To Max"].default_value = 0.86 if style == "enamel_rusty" else 0.66
    nt.links.new(rust_fac.outputs["Value"], rough_map.inputs["Value"])
    nt.links.new(rough_map.outputs["Result"], bsdf.inputs["Roughness"])

    bsdf.inputs["Metallic"].default_value = 0.32 if style != "enamel_rusty" else 0.22
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.55

    # Subtle bump (flaking rust + micro sheet-metal ripple)
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.14 if style == "enamel_rusty" else 0.06
    bump.inputs["Distance"].default_value = 0.008
    bump_add = nt.nodes.new("ShaderNodeMath"); bump_add.operation = "ADD"
    b_fine = nt.nodes.new("ShaderNodeMath"); b_fine.operation = "MULTIPLY"; b_fine.inputs[1].default_value = 0.25
    nt.links.new(n_fine.outputs["Fac"], b_fine.inputs[0])
    nt.links.new(b_fine.outputs["Value"], bump_add.inputs[0])
    nt.links.new(rust_fac.outputs["Value"], bump_add.inputs[1])
    nt.links.new(bump_add.outputs["Value"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def make_lightbox_material(name, hex_col, seed, w_px, h_px):
    """Translucent backlit acrylic face with subtle internal fluorescent tube banding & grime."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    texcoord = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(texcoord.outputs["UV"], sep.inputs["Vector"])

    # Horizontal fluorescent tube banding behind acrylic (2 soft warm tubes)
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = "BANDS"
    wave.bands_direction = "Y"
    wave.inputs["Scale"].default_value = 1.45 if w_px > h_px else 2.2
    wave.inputs["Distortion"].default_value = 0.35
    nt.links.new(texcoord.outputs["UV"], wave.inputs["Vector"])

    # Subtle grime / dust blotches
    noise = nt.nodes.new("ShaderNodeTexNoise")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Location"].default_value = (seed * 1.1, seed * 2.3, 0.0)
    nt.links.new(texcoord.outputs["UV"], mapping.inputs["Vector"])
    noise.inputs["Scale"].default_value = 4.5
    noise.inputs["Detail"].default_value = 5.0
    nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])

    # Soft vignette toward frame edges
    dx = nt.nodes.new("ShaderNodeMath"); dx.operation = "SUBTRACT"; dx.inputs[1].default_value = 0.5
    nt.links.new(sep.outputs["X"], dx.inputs[0])
    adx = nt.nodes.new("ShaderNodeMath"); adx.operation = "ABSOLUTE"
    nt.links.new(dx.outputs["Value"], adx.inputs[0])
    dy = nt.nodes.new("ShaderNodeMath"); dy.operation = "SUBTRACT"; dy.inputs[1].default_value = 0.5
    nt.links.new(sep.outputs["Y"], dy.inputs[0])
    ady = nt.nodes.new("ShaderNodeMath"); ady.operation = "ABSOLUTE"
    nt.links.new(dy.outputs["Value"], ady.inputs[0])
    em = nt.nodes.new("ShaderNodeMath"); em.operation = "MAXIMUM"
    nt.links.new(adx.outputs["Value"], em.inputs[0])
    nt.links.new(ady.outputs["Value"], em.inputs[1])

    vign = nt.nodes.new("ShaderNodeMapRange")
    vign.inputs["From Min"].default_value = 0.25
    vign.inputs["From Max"].default_value = 0.50
    vign.inputs["To Min"].default_value = 1.0
    vign.inputs["To Max"].default_value = 0.55
    nt.links.new(em.outputs["Value"], vign.inputs["Value"])

    # Combine banding + dirt + vignette
    band_map = nt.nodes.new("ShaderNodeMapRange")
    band_map.inputs["From Min"].default_value = 0.0
    band_map.inputs["From Max"].default_value = 1.0
    band_map.inputs["To Min"].default_value = 0.80
    band_map.inputs["To Max"].default_value = 1.08
    nt.links.new(wave.outputs["Fac"], band_map.inputs["Value"])

    dirt_map = nt.nodes.new("ShaderNodeMapRange")
    dirt_map.inputs["From Min"].default_value = 0.25
    dirt_map.inputs["From Max"].default_value = 0.80
    dirt_map.inputs["To Min"].default_value = 1.0
    dirt_map.inputs["To Max"].default_value = 0.78
    nt.links.new(noise.outputs["Fac"], dirt_map.inputs["Value"])

    m1 = nt.nodes.new("ShaderNodeMath"); m1.operation = "MULTIPLY"
    nt.links.new(band_map.outputs["Result"], m1.inputs[0])
    nt.links.new(dirt_map.outputs["Result"], m1.inputs[1])
    m2 = nt.nodes.new("ShaderNodeMath"); m2.operation = "MULTIPLY"
    nt.links.new(m1.outputs["Value"], m2.inputs[0])
    nt.links.new(vign.outputs["Result"], m2.inputs[1])

    r, g, b = hex_to_lin(hex_col)
    col_mul = nt.nodes.new("ShaderNodeMix")
    col_mul.data_type = "RGBA"
    col_mul.blend_type = "MULTIPLY"
    col_mul.inputs["Factor"].default_value = 1.0
    col_mul.inputs["A"].default_value = (r, g, b, 1.0)
    nt.links.new(m2.outputs["Value"], col_mul.inputs["B"])

    nt.links.new(col_mul.outputs["Result"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.16
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.55
        bsdf.inputs["Coat Roughness"].default_value = 0.08

    # Emission driven by the same internal tube/dirt map (switched off in day mode!)
    nt.links.new(col_mul.outputs["Result"], bsdf.inputs["Emission Color"])
    em_strength_val = nt.nodes.new("ShaderNodeValue")
    em_strength_val.outputs[0].default_value = 2.75
    em_mul = nt.nodes.new("ShaderNodeMath"); em_mul.operation = "MULTIPLY"
    nt.links.new(m2.outputs["Value"], em_mul.inputs[0])
    nt.links.new(em_strength_val.outputs[0], em_mul.inputs[1])
    nt.links.new(em_mul.outputs["Value"], bsdf.inputs["Emission Strength"])

    NIGHT_MAT_UPDATES.append(("lightbox", em_strength_val, 2.75))
    return mat


def make_painted_fill_material(hex_col, is_dark_text=False):
    key = f"paint_{hex_col}_{'d' if is_dark_text else 'p'}"
    if key in bpy.data.materials:
        return bpy.data.materials[key]
    mat = bpy.data.materials.new(key)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    r, g, b = hex_to_lin(hex_col)
    if is_dark_text:
        bsdf.inputs["Base Color"].default_value = (r, g, b, 1.0)
        bsdf.inputs["Roughness"].default_value = 0.24
    else:
        # Painted backing behind neon tube is slightly deeper/richer so bright neon pops above it
        bsdf.inputs["Base Color"].default_value = (r * 0.62, g * 0.62, b * 0.62, 1.0)
        bsdf.inputs["Roughness"].default_value = 0.34
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.35
        bsdf.inputs["Coat Roughness"].default_value = 0.14
    return mat


def make_metal_material(name, hex_col, roughness=0.45, metallic=0.72):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = hex_to_rgba(hex_col)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    return mat


def make_neon_tube_material(hex_col, boost=1.0):
    """Photo-real glass neon tube: near-white luminous core + vivid saturated rim (night); frosted glass (day)."""
    key = f"neon_{hex_col}_{boost:.2f}"
    if key in bpy.data.materials:
        return bpy.data.materials[key]
    mat = bpy.data.materials.new(key)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    r, g, b = hex_to_lin(hex_col)
    # Day frosted milky-glass appearance tinted subtly toward the phosphor gas colour
    day_col = (r * 0.24 + 0.66, g * 0.24 + 0.66, b * 0.24 + 0.66, 1.0)
    bsdf.inputs["Base Color"].default_value = day_col
    bsdf.inputs["Roughness"].default_value = 0.18
    bsdf.inputs["Metallic"].default_value = 0.0
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.72
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.90
        bsdf.inputs["Coat Roughness"].default_value = 0.05

    # LayerWeight Facing: 0 straight at camera (hot luminous core!), 1 at grazing edges (rich neon hue!)
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.24

    # Keep neon core strongly coloured (only ~18% white) so glass tubes & board spill stay vivid, never blown-out flat white!
    core_col = (
        min(1.0, r * 0.82 + 0.18),
        min(1.0, g * 0.82 + 0.18),
        min(1.0, b * 0.82 + 0.18),
        1.0,
    )
    edge_col = (r, g, b, 1.0)

    em_mix = nt.nodes.new("ShaderNodeMix")
    em_mix.data_type = "RGBA"
    em_mix.inputs["A"].default_value = core_col
    em_mix.inputs["B"].default_value = edge_col
    nt.links.new(lw.outputs["Facing"], em_mix.inputs["Factor"])
    nt.links.new(em_mix.outputs["Result"], bsdf.inputs["Emission Color"])

    # Normalize perceived brightness so blue/red/magenta/yellow all emit harmoniously!
    luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
    comp = max(0.78, min(1.50, 0.88 / max(luma + 0.22, 0.42)))
    str_core = 11.8 * boost * comp
    str_edge = 5.6 * boost * comp

    em_str_map = nt.nodes.new("ShaderNodeMapRange")
    em_str_map.inputs["From Min"].default_value = 0.0
    em_str_map.inputs["From Max"].default_value = 1.0
    em_str_map.inputs["To Min"].default_value = str_core
    em_str_map.inputs["To Max"].default_value = str_edge
    nt.links.new(lw.outputs["Facing"], em_str_map.inputs["Value"])

    sw = nt.nodes.new("ShaderNodeValue")
    sw.outputs[0].default_value = 1.0
    em_mul = nt.nodes.new("ShaderNodeMath"); em_mul.operation = "MULTIPLY"
    nt.links.new(em_str_map.outputs["Result"], em_mul.inputs[0])
    nt.links.new(sw.outputs[0], em_mul.inputs[1])
    nt.links.new(em_mul.outputs["Value"], bsdf.inputs["Emission Strength"])

    NIGHT_MAT_UPDATES.append(("neon", sw, 1.0))
    return mat


def make_bulb_material(dim=False):
    key = "bulb_dim" if dim else "bulb_warm"
    if key in bpy.data.materials:
        return bpy.data.materials[key]
    mat = bpy.data.materials.new(key)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.92, 0.84, 0.68, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.14
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.85
        bsdf.inputs["Coat Roughness"].default_value = 0.04
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.34
    cm = nt.nodes.new("ShaderNodeMix")
    cm.data_type = "RGBA"
    cm.inputs["A"].default_value = (1.0, 0.86, 0.46, 1.0)
    cm.inputs["B"].default_value = (1.0, 0.42, 0.06, 1.0)
    nt.links.new(lw.outputs["Facing"], cm.inputs["Factor"])
    nt.links.new(cm.outputs["Result"], bsdf.inputs["Emission Color"])
    val = nt.nodes.new("ShaderNodeValue")
    strength = 3.0 if dim else 12.0
    val.outputs[0].default_value = strength
    nt.links.new(val.outputs[0], bsdf.inputs["Emission Strength"])
    NIGHT_MAT_UPDATES.append(("bulb", val, strength))
    return mat


def set_lighting_mode(mode):
    is_night = (mode == "night")
    for kind, val_node, on_val in NIGHT_MAT_UPDATES:
        val_node.outputs[0].default_value = on_val if is_night else 0.0
    for obj in DIVIDER_OBJS:
        obj.hide_render = not is_night
        obj.hide_viewport = not is_night


# --- GEOMETRY BUILDERS ---

def create_board(sign, col):
    x0, y0, w, h = sign["x"], sign["y"], sign["w"], sign["h"]
    bm = bmesh.new()
    v0 = bm.verts.new(px_to_world(x0, y0, 0.0))
    v1 = bm.verts.new(px_to_world(x0 + w, y0, 0.0))
    v2 = bm.verts.new(px_to_world(x0 + w, y0 + h, 0.0))
    v3 = bm.verts.new(px_to_world(x0, y0 + h, 0.0))
    face = bm.faces.new((v0, v3, v2, v1))  # Normal +Z
    uv_layer = bm.loops.layers.uv.new("UVMap")
    uvs = [(0.0, 1.0), (0.0, 0.0), (1.0, 0.0), (1.0, 1.0)]
    for loop, uv in zip(face.loops, uvs):
        loop[uv_layer].uv = uv
    mesh = bpy.data.meshes.new(f"board_{sign['id']}")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(f"board_{sign['id']}", mesh)
    if sign["style"] == "lightbox":
        mat = make_lightbox_material(f"lb_{sign['id']}", sign["board"], sign["seed"], w, h)
    else:
        mat = make_board_material(f"bd_{sign['id']}", sign["board"], sign["style"], sign["seed"], w, h)
    obj.data.materials.append(mat)
    link_obj(obj, col)


def create_bezel_frame(sign, col, mat_bezel):
    """Raised dark steel perimeter bezel frame starting at cell edge (keeps outer 6 px pure uniform frame colour)."""
    bz = sign.get("bezel", 0)
    if bz <= 0:
        return
    x0, y0, w, h = sign["x"], sign["y"], sign["w"], sign["h"]
    z_bot, z_top = 0.0, 0.042 if sign["style"] == "lightbox" else 0.032
    strips = [
        (x0, y0, x0 + w, y0 + bz),
        (x0, y0 + h - bz, x0 + w, y0 + h),
        (x0, y0 + bz, x0 + bz, y0 + h - bz),
        (x0 + w - bz, y0 + bz, x0 + w, y0 + h - bz),
    ]
    bm = bmesh.new()
    for sx0, sy0, sx1, sy1 in strips:
        p00 = px_to_world(sx0, sy0, z_bot)
        p10 = px_to_world(sx1, sy0, z_bot)
        p11 = px_to_world(sx1, sy1, z_bot)
        p01 = px_to_world(sx0, sy1, z_bot)
        q00 = px_to_world(sx0, sy0, z_top)
        q10 = px_to_world(sx1, sy0, z_top)
        q11 = px_to_world(sx1, sy1, z_top)
        q01 = px_to_world(sx0, sy1, z_top)
        vs = [bm.verts.new(p) for p in (p00, p10, p11, p01, q00, q10, q11, q01)]
        bm.faces.new((vs[4], vs[7], vs[6], vs[5]))  # top
        bm.faces.new((vs[0], vs[1], vs[5], vs[4]))  # north
        bm.faces.new((vs[1], vs[2], vs[6], vs[5]))  # east
        bm.faces.new((vs[2], vs[3], vs[7], vs[6]))  # south
        bm.faces.new((vs[3], vs[0], vs[4], vs[7]))  # west
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(f"bezel_{sign['id']}")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(f"bezel_{sign['id']}", mesh)
    obj.data.materials.append(mat_bezel)
    link_obj(obj, col)


def create_fills(sign, col):
    """Create crisp 2D extruded curves for painted letters, dark lightbox vinyl, and split accent panels."""
    ox, oy = sign["x"], sign["y"]
    for fi, fill in enumerate(sign["fills"]):
        role = fill["role"]
        z = 0.002 if role == "panel" else (0.003 if role == "dark_text" else 0.004)
        ext_h = 0.0015 if role == "panel" else 0.003
        cdata = bpy.data.curves.new(f"fill_{sign['id']}_{fi}", "CURVE")
        cdata.dimensions = "2D"
        cdata.fill_mode = "BOTH"
        cdata.extrude = ext_h
        cdata.resolution_u = 4

        for poly in fill["polys"]:
            rings = [poly["ext"]] + poly["holes"]
            for ring in rings:
                if len(ring) < 3:
                    continue
                pts = ring[:-1] if ring[0] == ring[-1] else ring
                if len(pts) < 3:
                    continue
                sp = cdata.splines.new("POLY")
                sp.use_cyclic_u = True
                sp.points.add(len(pts) - 1)
                for i, p in enumerate(pts):
                    wp = px_to_world(ox + p[0], oy + p[1], 0.0)
                    sp.points[i].co = (wp.x, wp.y, 0.0, 1.0)

        obj = bpy.data.objects.new(f"fill_{sign['id']}_{fi}", cdata)
        obj.location = (0.0, 0.0, z)
        if role == "panel":
            mat = make_board_material(f"pnl_{sign['id']}_{fi}", fill["color"], "tube_dark", sign["seed"] + 41, sign["w"], sign["h"])
        else:
            mat = make_painted_fill_material(fill["color"], is_dark_text=(role == "dark_text"))
        obj.data.materials.append(mat)
        link_obj(obj, col)


def create_pinstripes(sign, col):
    ox, oy = sign["x"], sign["y"]
    for pi, ps in enumerate(sign["pinstripes"]):
        pts = ps["pts"]
        if len(pts) < 2:
            continue
        cdata = bpy.data.curves.new(f"pin_{sign['id']}_{pi}", "CURVE")
        cdata.dimensions = "3D"
        cdata.bevel_depth = 1.6 * PX_TO_M
        cdata.bevel_resolution = 2
        sp = cdata.splines.new("POLY")
        closed = ps["closed"]
        use_pts = pts[:-1] if (closed and pts[0] == pts[-1]) else pts
        sp.use_cyclic_u = closed
        sp.points.add(len(use_pts) - 1)
        for i, p in enumerate(use_pts):
            wp = px_to_world(ox + p[0], oy + p[1], 0.002)
            sp.points[i].co = (wp.x, wp.y, wp.z, 1.0)
        obj = bpy.data.objects.new(f"pin_{sign['id']}_{pi}", cdata)
        obj.data.materials.append(make_painted_fill_material(ps["color"], is_dark_text=True))
        link_obj(obj, col)


def _add_cylinder_bm(bm, p0, p1, r, segs=8):
    vec = p1 - p0
    length = vec.length
    if length < 1e-5:
        return
    z_axis = vec.normalized()
    up = Vector((0, 0, 1)) if abs(z_axis.z) < 0.9 else Vector((1, 0, 0))
    x_axis = up.cross(z_axis).normalized()
    y_axis = z_axis.cross(x_axis).normalized()
    ring0 = []
    ring1 = []
    for i in range(segs):
        a = 2.0 * math.pi * i / segs
        off = (x_axis * math.cos(a) + y_axis * math.sin(a)) * r
        ring0.append(bm.verts.new(p0 + off))
        ring1.append(bm.verts.new(p1 + off))
    for i in range(segs):
        j = (i + 1) % segs
        bm.faces.new((ring0[i], ring0[j], ring1[j], ring1[i]))
    bm.faces.new(list(reversed(ring0)))
    bm.faces.new(ring1)


def create_tubes_and_hardware(sign, col, mat_black_boot, mat_standoff, mat_wire, mat_bolt):
    """Build real 3D neon glass tubes, black electrode boots, standoffs/clips, GTO jumper wires, and corner rivets."""
    ox, oy = sign["x"], sign["y"]
    rng = random.Random(sign["seed"])

    # Group tubes by (color, role) to minimize object count & speed up Cycles BVH!
    grouped = {}
    bm_boots = bmesh.new()
    bm_stands = bmesh.new()
    bm_bolts = bmesh.new()
    wire_paths = []
    prev_end = None

    for t in sign["tubes"]:
        pts = t["pts"]
        if len(pts) < 2:
            continue
        closed = t["closed"]
        role = t.get("role", "letter")
        z_tube = 0.044 if role == "border" else 0.056
        rad_px = t["radius"] * (1.16 if sign["id"] in ("w02", "w08", "w17") and role == "letter" else 1.0)
        rad = rad_px * PX_TO_M
        col_hex = t["color"]
        key = (col_hex, role, round(rad, 5))
        grouped.setdefault(key, []).append((pts, closed, z_tube))

        use_pts = pts[:-1] if (closed and pts[0] == pts[-1]) else pts
        # Standoffs evenly along tube (every ~64 px)
        acc = 0.0
        step_px = 68.0 if role == "border" else 58.0
        for i in range(len(use_pts)):
            p_cur = use_pts[i]
            p_nxt = use_pts[(i + 1) % len(use_pts)] if (closed or i < len(use_pts) - 1) else None
            if p_nxt is None:
                break
            seg_d = math.hypot(p_nxt[0] - p_cur[0], p_nxt[1] - p_cur[1])
            acc += seg_d
            if i == 0 or acc >= step_px:
                acc = 0.0
                wp_bot = px_to_world(ox + p_cur[0], oy + p_cur[1], 0.0)
                wp_top = px_to_world(ox + p_cur[0], oy + p_cur[1], z_tube - rad * 0.5)
                _add_cylinder_bm(bm_stands, wp_bot, wp_top, 2.0 * PX_TO_M, segs=6)

        # Black painted electrode ends + rubber boots ONLY on genuine border tube breaks (never on skeleton T-junctions!)
        if not closed and len(use_pts) >= 2 and t.get("electrode_ends", False) and role == "border":
            for ei in (0, -1):
                pa = use_pts[0] if ei == 0 else use_pts[-1]
                pb = use_pts[1] if ei == 0 else use_pts[-2]
                wa = px_to_world(ox + pa[0], oy + pa[1], z_tube)
                wb = px_to_world(ox + pb[0], oy + pb[1], z_tube)
                dvec = (wb - wa)
                if dvec.length > 1e-4:
                    dvec.normalize()
                    _add_cylinder_bm(bm_boots, wa - dvec * (2.5 * PX_TO_M), wa + dvec * (5.5 * PX_TO_M), rad * 1.32, segs=8)
                # Return leg diving back into board grommet
                _add_cylinder_bm(bm_boots, px_to_world(ox + pa[0], oy + pa[1], 0.0), wa, rad * 0.92, segs=6)

            # Subtle dark GTO jumper wire connecting nearby letter ends (stays close to board!)
            wa_end = px_to_world(ox + use_pts[-1][0], oy + use_pts[-1][1], 0.011)
            wa_start = px_to_world(ox + use_pts[0][0], oy + use_pts[0][1], 0.011)
            if role != "border" and prev_end is not None:
                dist_m = (wa_start - prev_end).length
                if 0.025 < dist_m < 0.34:
                    mid = (prev_end + wa_start) * 0.5
                    mid.z = 0.008
                    mid.y -= rng.uniform(0.005, 0.022)
                    wire_paths.append([prev_end, mid, wa_start])
            if role != "border":
                prev_end = wa_end

    # Corner mounting bolts / rivets (stay >= 12 px inside edge so outer 6 px is clean!)
    w, h = sign["w"], sign["h"]
    bpad = 14 if sign.get("bezel", 0) == 0 else max(7, sign["bezel"] * 0.5)
    bolt_pts = [(bpad, bpad), (w - bpad, bpad), (bpad, h - bpad), (w - bpad, h - bpad)]
    if w >= 900:
        bolt_pts.extend([(w * 0.5, bpad), (w * 0.5, h - bpad)])
    if h >= 900:
        bolt_pts.extend([(bpad, h * 0.5), (w - bpad, h * 0.5)])
    for bx, by in bolt_pts:
        bp0 = px_to_world(ox + bx, oy + by, 0.0)
        bp1 = px_to_world(ox + bx, oy + by, 0.014 if sign.get("bezel", 0) == 0 else 0.048)
        _add_cylinder_bm(bm_bolts, bp0, bp1, 3.8 * PX_TO_M, segs=8)

    # Create grouped neon curve objects
    for gi, ((col_hex, role, rad), paths) in enumerate(grouped.items()):
        cdata = bpy.data.curves.new(f"neon_{sign['id']}_{gi}", "CURVE")
        cdata.dimensions = "3D"
        cdata.bevel_depth = rad
        cdata.bevel_resolution = 5
        cdata.use_fill_caps = True
        cdata.resolution_u = 3
        for pts, closed, z_tube in paths:
            use_pts = pts[:-1] if (closed and pts[0] == pts[-1]) else pts
            if len(use_pts) < 2:
                continue
            sp = cdata.splines.new("POLY")
            sp.use_cyclic_u = closed
            sp.points.add(len(use_pts) - 1)
            for i, p in enumerate(use_pts):
                wp = px_to_world(ox + p[0], oy + p[1], z_tube)
                sp.points[i].co = (wp.x, wp.y, wp.z, 1.0)
        obj = bpy.data.objects.new(f"neon_{sign['id']}_{gi}", cdata)
        boost = 0.88 if role == "border" else 1.05
        obj.data.materials.append(make_neon_tube_material(col_hex, boost=boost))
        link_obj(obj, col)

    # Boots mesh
    if len(bm_boots.verts) > 0:
        m = bpy.data.meshes.new(f"boots_{sign['id']}")
        bm_boots.to_mesh(m)
        o = bpy.data.objects.new(f"boots_{sign['id']}", m)
        o.data.materials.append(mat_black_boot)
        link_obj(o, col)
    bm_boots.free()

    # Standoffs mesh
    if len(bm_stands.verts) > 0:
        m = bpy.data.meshes.new(f"stands_{sign['id']}")
        bm_stands.to_mesh(m)
        o = bpy.data.objects.new(f"stands_{sign['id']}", m)
        o.data.materials.append(mat_standoff)
        link_obj(o, col)
    bm_stands.free()

    # Bolts mesh
    if len(bm_bolts.verts) > 0:
        m = bpy.data.meshes.new(f"bolts_{sign['id']}")
        bm_bolts.to_mesh(m)
        o = bpy.data.objects.new(f"bolts_{sign['id']}", m)
        o.data.materials.append(mat_bolt)
        link_obj(o, col)
    bm_bolts.free()

    # Jumper wires curve
    if wire_paths:
        cdata = bpy.data.curves.new(f"wire_{sign['id']}", "CURVE")
        cdata.dimensions = "3D"
        cdata.bevel_depth = 1.15 * PX_TO_M
        cdata.bevel_resolution = 2
        for wp_list in wire_paths:
            sp = cdata.splines.new("POLY")
            sp.points.add(len(wp_list) - 1)
            for i, wp in enumerate(wp_list):
                sp.points[i].co = (wp.x, wp.y, wp.z, 1.0)
        o = bpy.data.objects.new(f"wire_{sign['id']}", cdata)
        o.data.materials.append(mat_wire)
        link_obj(o, col)


def create_bulbs(sign, col, mat_bulb_on, mat_bulb_dim, mat_socket):
    bulbs = sign.get("bulbs", [])
    if not bulbs:
        return
    ox, oy = sign["x"], sign["y"]
    rng = random.Random(sign["seed"] + 77)
    bm_sock = bmesh.new()
    bm_on = bmesh.new()
    bm_dim = bmesh.new()

    r_sock = 6.4 * PX_TO_M
    r_bulb = 6.2 * PX_TO_M

    for bx, by in bulbs:
        p0 = px_to_world(ox + bx, oy + by, 0.0)
        p1 = px_to_world(ox + bx, oy + by, 0.022)
        _add_cylinder_bm(bm_sock, p0, p1, r_sock, segs=8)
        tgt = bm_dim if rng.random() < 0.07 else bm_on
        m_loc = bmesh.ops.create_uvsphere(tgt, u_segments=10, v_segments=7, radius=r_bulb)
        bmesh.ops.translate(tgt, verts=m_loc["verts"], vec=px_to_world(ox + bx, oy + by, 0.036))

    for bm, suf, mat in ((bm_sock, "sock", mat_socket), (bm_on, "on", mat_bulb_on), (bm_dim, "dim", mat_bulb_dim)):
        if len(bm.verts) > 0:
            m = bpy.data.meshes.new(f"bulbs_{sign['id']}_{suf}")
            bm.to_mesh(m)
            o = bpy.data.objects.new(f"bulbs_{sign['id']}_{suf}", m)
            o.data.materials.append(mat)
            link_obj(o, col)
        bm.free()


def create_cell_dividers(signs, col):
    """Zero-thickness pure-black vertical walls on exact cell boundaries so signs never bleed light onto neighbours."""
    mat = bpy.data.materials.new("CellDividerBlack")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (0.0, 0.0, 0.0, 1.0)
    bsdf.inputs["Roughness"].default_value = 1.0
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.0
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    # Deduplicate shared cell edges
    edges = set()
    for s in signs:
        x0, y0, x1, y1 = s["x"], s["y"], s["x"] + s["w"], s["y"] + s["h"]
        edges.add(("h", y0, x0, x1))
        edges.add(("h", y1, x0, x1))
        edges.add(("v", x0, y0, y1))
        edges.add(("v", x1, y0, y1))

    bm = bmesh.new()
    z0, z1 = -0.02, 0.52
    for kind, c, a, b in edges:
        if kind == "h":
            p0, p1 = px_to_world(a, c, z0), px_to_world(b, c, z0)
            q0, q1 = px_to_world(a, c, z1), px_to_world(b, c, z1)
        else:
            p0, p1 = px_to_world(c, a, z0), px_to_world(c, b, z0)
            q0, q1 = px_to_world(c, a, z1), px_to_world(c, b, z1)
        vs = [bm.verts.new(p) for p in (p0, p1, q1, q0)]
        bm.faces.new(vs)
    mesh = bpy.data.meshes.new("CellDividers")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new("CellDividers", mesh)
    obj.data.materials.append(mat)
    link_obj(obj, col)
    DIVIDER_OBJS.append(obj)


def build_scene():
    data = json.loads(LAYOUT_JSON.read_text())
    signs = data["signs"]
    print(f"Building {len(signs)} signs in Blender...")

    clear_scene()
    col_boards = get_or_create_collection("Boards")
    col_tubes = get_or_create_collection("Tubes")
    col_div = get_or_create_collection("Dividers")

    mat_bezel = make_metal_material("BezelSteel", "#1c1f24", roughness=0.42, metallic=0.78)
    mat_black_boot = make_metal_material("ElectrodeBoot", "#0d0e10", roughness=0.68, metallic=0.05)
    mat_standoff = make_metal_material("StandoffMetal", "#2a2d33", roughness=0.38, metallic=0.82)
    mat_wire = make_metal_material("GTOWire", "#101114", roughness=0.62, metallic=0.05)
    mat_bolt = make_metal_material("BoltSteel", "#5e636b", roughness=0.34, metallic=0.90)
    mat_socket = make_metal_material("BrassSocket", "#4a3c22", roughness=0.36, metallic=0.86)
    mat_bulb_on = make_bulb_material(dim=False)
    mat_bulb_dim = make_bulb_material(dim=True)

    # Dark backing plane slightly behind boards so unused bottom strip (y=3968..4096) is dark
    bm_bg = bmesh.new()
    vs = [bm_bg.verts.new(px_to_world(x, y, -0.015)) for x, y in ((0, 0), (SHEET_W, 0), (SHEET_W, SHEET_H), (0, SHEET_H))]
    bm_bg.faces.new((vs[0], vs[3], vs[2], vs[1]))
    m_bg = bpy.data.meshes.new("Backplate")
    bm_bg.to_mesh(m_bg)
    bm_bg.free()
    o_bg = bpy.data.objects.new("Backplate", m_bg)
    o_bg.data.materials.append(make_metal_material("BackplateMat", "#0f1012", roughness=0.85, metallic=0.1))
    link_obj(o_bg, col_boards)

    for s in signs:
        create_board(s, col_boards)
        create_bezel_frame(s, col_boards, mat_bezel)
        create_fills(s, col_boards)
        create_pinstripes(s, col_boards)
        create_tubes_and_hardware(s, col_tubes, mat_black_boot, mat_standoff, mat_wire, mat_bolt)
        create_bulbs(s, col_tubes, mat_bulb_on, mat_bulb_dim, mat_socket)

    create_cell_dividers(signs, col_div)
    setup_camera()
    print(f"Scene ready: {len(bpy.data.objects)} objects, {len(bpy.data.materials)} materials.")


def render_pass(mode, res, samples, exposure, out_path):
    setup_render(res, samples, mode)
    set_lighting_mode(mode)
    setup_world_and_sun(mode, exposure)
    setup_compositor(mode, res)
    bpy.context.scene.render.filepath = str(out_path)
    print(f"Rendering {mode} @ {res}px, {samples} samples -> {out_path}")
    bpy.ops.render.render(write_still=True)


def main():
    args = parse_args()
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    build_scene()
    if args.save_blend:
        bpy.ops.wm.save_as_mainfile(filepath=args.save_blend)

    if args.mode in ("test", "both"):
        render_pass("night", args.res, args.samples, args.exposure_night, out_dir / f"signs_night_{args.res}.png")
        render_pass("day", args.res, args.samples, args.exposure_day, out_dir / f"signs_day_{args.res}.png")
    elif args.mode == "night":
        render_pass("night", args.res, args.samples, args.exposure_night, out_dir / f"signs_night_{args.res}.png")
    elif args.mode == "day":
        render_pass("day", args.res, args.samples, args.exposure_day, out_dir / f"signs_day_{args.res}.png")


if __name__ == "__main__":
    main()
