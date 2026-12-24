"""Procedural weathered Cycles materials, AO shader baking, and shared glTF export PBR materials."""

import bpy

# Mapping from bake material name -> export roughness tier
TIER_MAP = {}


def _clear_nodes(mat):
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    return nt, nt.nodes, nt.links


def _add_ao_dirt_emit(nt, nodes, links, color_socket, dirt_strength=0.45, dirt_height=0.38, ao_dist=0.42, ao_dark=0.30, z_bias=0.0):
    """Multiply procedural albedo by raytraced AO, vertical hemi shade, and ground dirt -> Emission output."""
    out = nodes.new("ShaderNodeOutputMaterial")
    emit = nodes.new("ShaderNodeEmission")
    emit.inputs["Strength"].default_value = 1.0
    links.new(emit.outputs["Emission"], out.inputs["Surface"])

    tex_coord = nodes.new("ShaderNodeTexCoord")
    geom = nodes.new("ShaderNodeNewGeometry")

    # 1. Ground dirt towards bottom (Object Z)
    sep_z = nodes.new("ShaderNodeSeparateXYZ")
    links.new(tex_coord.outputs["Object"], sep_z.inputs["Vector"])

    dirt_noise = nodes.new("ShaderNodeTexNoise")
    dirt_noise.inputs["Scale"].default_value = 7.5
    dirt_noise.inputs["Detail"].default_value = 5.0
    links.new(tex_coord.outputs["Object"], dirt_noise.inputs["Vector"])

    math_add = nodes.new("ShaderNodeMath")
    math_add.operation = "MULTIPLY_ADD"
    math_add.inputs[1].default_value = 0.14
    links.new(dirt_noise.outputs["Fac"], math_add.inputs[0])
    links.new(sep_z.outputs["Z"], math_add.inputs[2])

    ramp_dirt = nodes.new("ShaderNodeValToRGB")
    ramp_dirt.color_ramp.elements[0].position = max(0.0, z_bias)
    ramp_dirt.color_ramp.elements[0].color = (dirt_strength, dirt_strength, dirt_strength, 1.0)
    ramp_dirt.color_ramp.elements[1].position = max(0.05, dirt_height + z_bias)
    ramp_dirt.color_ramp.elements[1].color = (0.0, 0.0, 0.0, 1.0)
    links.new(math_add.outputs["Value"], ramp_dirt.inputs["Fac"])

    mix_dirt = nodes.new("ShaderNodeMix")
    mix_dirt.data_type = "RGBA"
    mix_dirt.blend_type = "MIX"
    mix_dirt.inputs[7].default_value = (0.14, 0.11, 0.08, 1.0)  # warm street grime
    links.new(ramp_dirt.outputs["Color"], mix_dirt.inputs[0])
    links.new(color_socket, mix_dirt.inputs[6])

    # 2. Raytraced Ambient Occlusion
    ao = nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 12
    ao.only_local = True
    ao.inputs["Distance"].default_value = ao_dist

    ramp_ao = nodes.new("ShaderNodeValToRGB")
    ramp_ao.color_ramp.elements[0].position = 0.08
    ramp_ao.color_ramp.elements[0].color = (ao_dark, ao_dark, ao_dark, 1.0)
    ramp_ao.color_ramp.elements[1].position = 0.92
    ramp_ao.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    links.new(ao.outputs["AO"], ramp_ao.inputs["Fac"])

    # 3. Gentle upward sky-bounce gradient (Normal.z -> 0.84..1.04) so undersides look grounded
    sep_n = nodes.new("ShaderNodeSeparateXYZ")
    links.new(geom.outputs["Normal"], sep_n.inputs["Vector"])
    hemi_map = nodes.new("ShaderNodeMapRange")
    hemi_map.inputs["From Min"].default_value = -1.0
    hemi_map.inputs["From Max"].default_value = 1.0
    hemi_map.inputs["To Min"].default_value = 0.82
    hemi_map.inputs["To Max"].default_value = 1.04
    links.new(sep_n.outputs["Z"], hemi_map.inputs["Value"])

    mul_ao = nodes.new("ShaderNodeMix")
    mul_ao.data_type = "RGBA"
    mul_ao.blend_type = "MULTIPLY"
    mul_ao.inputs[0].default_value = 1.0
    links.new(mix_dirt.outputs[2], mul_ao.inputs[6])
    links.new(ramp_ao.outputs["Color"], mul_ao.inputs[7])

    mul_hemi = nodes.new("ShaderNodeMix")
    mul_hemi.data_type = "RGBA"
    mul_hemi.blend_type = "MULTIPLY"
    mul_hemi.inputs[0].default_value = 1.0
    links.new(mul_ao.outputs[2], mul_hemi.inputs[6])
    links.new(hemi_map.outputs["Result"], mul_hemi.inputs[7])

    links.new(mul_hemi.outputs[2], emit.inputs["Color"])
    return tex_coord, geom


def deep(c):
    """Palette colours are written as seen on screen; the bake wants linear."""
    return tuple(v ** 1.9 for v in c)


def make_wood(name, col_a, col_b, scale=10.0, dirt=0.45):
    """Procedural wood grain with edge wear and ground dirt."""
    mat = bpy.data.materials.new(name)
    TIER_MAP[name] = "matte"
    nt, nodes, links = _clear_nodes(mat)

    tc = nodes.new("ShaderNodeTexCoord")
    mp = nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1.5, 10.0, 10.0)
    links.new(tc.outputs["Object"], mp.inputs["Vector"])

    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = scale
    noise.inputs["Detail"].default_value = 6.0
    noise.inputs["Distortion"].default_value = 1.4
    links.new(mp.outputs["Vector"], noise.inputs["Vector"])

    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.30
    ramp.color_ramp.elements[0].color = (*col_a, 1.0)
    ramp.color_ramp.elements[1].position = 0.72
    ramp.color_ramp.elements[1].color = (*col_b, 1.0)
    links.new(noise.outputs["Fac"], ramp.inputs["Fac"])

    _add_ao_dirt_emit(nt, nodes, links, ramp.outputs["Color"], dirt_strength=dirt)
    return mat


def make_chipped_paint(name, paint_col, under_col=(0.24, 0.14, 0.08), chip_amt=0.24, tier="paint", dirt=0.42):
    """Painted wood/metal with chipped edges and surface flaking."""
    paint_col = deep(paint_col)
    mat = bpy.data.materials.new(name)
    TIER_MAP[name] = tier
    nt, nodes, links = _clear_nodes(mat)

    tc = nodes.new("ShaderNodeTexCoord")
    geom = nodes.new("ShaderNodeNewGeometry")

    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 14.0
    noise.inputs["Detail"].default_value = 8.0
    noise.inputs["Roughness"].default_value = 0.65
    links.new(tc.outputs["Object"], noise.inputs["Vector"])

    # Slight sun fade variation across paint
    fade = nodes.new("ShaderNodeTexNoise")
    fade.inputs["Scale"].default_value = 3.2
    links.new(tc.outputs["Object"], fade.inputs["Vector"])
    mix_fade = nodes.new("ShaderNodeMix")
    mix_fade.data_type = "RGBA"
    mix_fade.inputs[6].default_value = (*paint_col, 1.0)
    mix_fade.inputs[7].default_value = (min(1, paint_col[0] * 1.18 + 0.04), min(1, paint_col[1] * 1.18 + 0.04), min(1, paint_col[2] * 1.18 + 0.04), 1.0)
    links.new(fade.outputs["Fac"], mix_fade.inputs[0])

    # Combine Pointiness + Noise for edge chipping
    math_edge = nodes.new("ShaderNodeMath")
    math_edge.operation = "ADD"
    math_edge.inputs[0].default_value = 0.5  # pointiness marks every box corner, so noise alone does the flaking

    mul_n = nodes.new("ShaderNodeMath")
    mul_n.operation = "MULTIPLY"
    mul_n.inputs[1].default_value = 0.35
    links.new(noise.outputs["Fac"], mul_n.inputs[0])
    links.new(mul_n.outputs["Value"], math_edge.inputs[1])

    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.99 - chip_amt
    ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    ramp.color_ramp.elements[1].position = 1.02 - chip_amt
    ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    links.new(math_edge.outputs["Value"], ramp.inputs["Fac"])

    mix_chip = nodes.new("ShaderNodeMix")
    mix_chip.data_type = "RGBA"
    mix_chip.inputs[7].default_value = (*under_col, 1.0)
    links.new(ramp.outputs["Color"], mix_chip.inputs[0])
    links.new(mix_fade.outputs[2], mix_chip.inputs[6])

    _add_ao_dirt_emit(nt, nodes, links, mix_chip.outputs[2], dirt_strength=dirt)
    return mat


def make_rust_metal(name, base_col=(0.54, 0.56, 0.58), rust_col=(0.34, 0.14, 0.06), rust_amt=0.28, dirt=0.32):
    """Dented/weathered steel or galvanized iron with edge rust and streaks."""
    mat = bpy.data.materials.new(name)
    TIER_MAP[name] = "metal"
    nt, nodes, links = _clear_nodes(mat)

    tc = nodes.new("ShaderNodeTexCoord")
    geom = nodes.new("ShaderNodeNewGeometry")

    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 9.0
    noise.inputs["Detail"].default_value = 7.0
    links.new(tc.outputs["Object"], noise.inputs["Vector"])

    # Brushed metal mottled variation
    mix_m = nodes.new("ShaderNodeMix")
    mix_m.data_type = "RGBA"
    mix_m.inputs[6].default_value = (base_col[0] * 0.82, base_col[1] * 0.82, base_col[2] * 0.82, 1.0)
    mix_m.inputs[7].default_value = (*base_col, 1.0)
    links.new(noise.outputs["Fac"], mix_m.inputs[0])

    # Rust mask from pointiness + noise
    add_r = nodes.new("ShaderNodeMath")
    add_r.operation = "MULTIPLY_ADD"
    add_r.inputs[1].default_value = 0.45
    links.new(noise.outputs["Fac"], add_r.inputs[0])
    links.new(geom.outputs["Pointiness"], add_r.inputs[2])

    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = max(0.35, 0.90 - rust_amt)
    ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    ramp.color_ramp.elements[1].position = min(0.98, 0.96 - rust_amt)
    ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    links.new(add_r.outputs["Value"], ramp.inputs["Fac"])

    mix_rust = nodes.new("ShaderNodeMix")
    mix_rust.data_type = "RGBA"
    mix_rust.inputs[7].default_value = (*rust_col, 1.0)
    links.new(ramp.outputs["Color"], mix_rust.inputs[0])
    links.new(mix_m.outputs[2], mix_rust.inputs[6])

    _add_ao_dirt_emit(nt, nodes, links, mix_rust.outputs[2], dirt_strength=dirt)
    return mat


def make_cloth(name, col_a, col_b=None, striped=False, stripe_scale=5.0, dirt=0.22):
    """Faded woven cloth, striped awning, or patterned saree fabric."""
    col_a, col_b = deep(col_a), deep(col_b) if col_b else None
    mat = bpy.data.materials.new(name)
    TIER_MAP[name] = "matte"
    nt, nodes, links = _clear_nodes(mat)

    tc = nodes.new("ShaderNodeTexCoord")
    weave = nodes.new("ShaderNodeTexNoise")
    weave.inputs["Scale"].default_value = 28.0
    weave.inputs["Detail"].default_value = 4.0
    links.new(tc.outputs["Object"], weave.inputs["Vector"])

    c2 = col_b if col_b else (min(1, col_a[0] * 1.15 + 0.06), min(1, col_a[1] * 1.15 + 0.06), min(1, col_a[2] * 1.15 + 0.06))

    if striped:
        wave = nodes.new("ShaderNodeTexWave")
        wave.wave_type = "BANDS"
        wave.bands_direction = "X"
        wave.wave_profile = "SAW"
        wave.inputs["Scale"].default_value = stripe_scale
        wave.inputs["Distortion"].default_value = 0.25
        links.new(tc.outputs["Object"], wave.inputs["Vector"])

        ramp_s = nodes.new("ShaderNodeValToRGB")
        ramp_s.color_ramp.interpolation = "CONSTANT"
        ramp_s.color_ramp.elements[0].position = 0.0
        ramp_s.color_ramp.elements[0].color = (*col_a, 1.0)
        ramp_s.color_ramp.elements[1].position = 0.5
        ramp_s.color_ramp.elements[1].color = (*c2, 1.0)
        links.new(wave.outputs["Fac"], ramp_s.inputs["Fac"])
        base_sock = ramp_s.outputs["Color"]
    else:
        mix_w = nodes.new("ShaderNodeMix")
        mix_w.data_type = "RGBA"
        mix_w.inputs[6].default_value = (*col_a, 1.0)
        mix_w.inputs[7].default_value = (*c2, 1.0)
        links.new(weave.outputs["Fac"], mix_w.inputs[0])
        base_sock = mix_w.outputs[2]

    # Subtle dusty sun-fade modulation
    fade_mix = nodes.new("ShaderNodeMix")
    fade_mix.data_type = "RGBA"
    fade_mix.inputs[0].default_value = 0.06
    fade_mix.inputs[7].default_value = (0.85, 0.80, 0.74, 1.0)
    links.new(base_sock, fade_mix.inputs[6])

    _add_ao_dirt_emit(nt, nodes, links, fade_mix.outputs[2], dirt_strength=dirt, ao_dark=0.35)
    return mat


def make_plastic(name, col, tier="paint", dirt=0.35):
    """Worn moulded plastic or painted fibreglass."""
    col = deep(col)
    mat = bpy.data.materials.new(name)
    TIER_MAP[name] = tier
    nt, nodes, links = _clear_nodes(mat)

    tc = nodes.new("ShaderNodeTexCoord")
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 11.0
    noise.inputs["Detail"].default_value = 4.0
    links.new(tc.outputs["Object"], noise.inputs["Vector"])

    mix = nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs[6].default_value = (col[0] * 0.86, col[1] * 0.86, col[2] * 0.86, 1.0)
    mix.inputs[7].default_value = (min(1, col[0] * 1.08 + 0.02), min(1, col[1] * 1.08 + 0.02), min(1, col[2] * 1.08 + 0.02), 1.0)
    links.new(noise.outputs["Fac"], mix.inputs[0])

    _add_ao_dirt_emit(nt, nodes, links, mix.outputs[2], dirt_strength=dirt)
    return mat


def make_decal(name, img, tier="paint", dirt=0.22):
    """Texture-mapped decal/sign/menu board reading from UV_DECAL and baking onto UVMap."""
    mat = bpy.data.materials.new(name)
    TIER_MAP[name] = tier
    nt, nodes, links = _clear_nodes(mat)

    uv = nodes.new("ShaderNodeUVMap")
    uv.uv_map = "UV_DECAL"

    tex = nodes.new("ShaderNodeTexImage")
    tex.image = img
    links.new(uv.outputs["UV"], tex.inputs["Vector"])

    _add_ao_dirt_emit(nt, nodes, links, tex.outputs["Color"], dirt_strength=dirt, ao_dark=0.45)
    return mat


def make_glass(name="bake_glass"):
    """Tinted glass material for showcase & chai glasses."""
    mat = bpy.data.materials.new(name)
    TIER_MAP[name] = "glass"
    nt, nodes, links = _clear_nodes(mat)
    val = nodes.new("ShaderNodeRGB")
    val.outputs["Color"].default_value = (0.58, 0.76, 0.80, 1.0)
    _add_ao_dirt_emit(nt, nodes, links, val.outputs["Color"], dirt_strength=0.1, ao_dark=0.65)
    return mat


def make_glow(name, col=(1.0, 0.68, 0.25), tier="glow"):
    """Warm paper lantern or bulb glow material."""
    mat = bpy.data.materials.new(name)
    TIER_MAP[name] = tier
    nt, nodes, links = _clear_nodes(mat)

    tc = nodes.new("ShaderNodeTexCoord")
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 16.0
    links.new(tc.outputs["Object"], noise.inputs["Vector"])

    mix = nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs[6].default_value = (col[0] * 0.82, col[1] * 0.76, col[2] * 0.70, 1.0)
    mix.inputs[7].default_value = (min(1, col[0] * 1.08), min(1, col[1] * 1.08), min(1, col[2] * 1.05), 1.0)
    links.new(noise.outputs["Fac"], mix.inputs[0])

    _add_ao_dirt_emit(nt, nodes, links, mix.outputs[2], dirt_strength=0.0, ao_dark=0.62)
    return mat


def make_export_materials(atlas_img, sign_img):
    """Create the 5 shared PBR glTF export materials referencing the ONE baked atlas."""
    specs = {
        "matte": ("kit_matte", 0.88, 0.00, 1.0, False),
        "paint": ("kit_paint", 0.50, 0.05, 1.0, False),
        "metal": ("kit_metal", 0.30, 0.68, 1.0, False),
        "glass": ("kit_glass", 0.10, 0.15, 0.40, True),
        "glow": ("glow", 0.45, 0.00, 1.0, False),
        "soft": ("glow_soft", 0.60, 0.00, 1.0, False),
        "sign": ("kit_sign", 0.55, 0.00, 1.0, False),
    }
    out = {}
    for key, (mname, rough, metal, alpha, blend) in specs.items():
        if mname in bpy.data.materials:
            bpy.data.materials.remove(bpy.data.materials[mname])
        mat = bpy.data.materials.new(mname)
        mat.use_nodes = True
        nt = mat.node_tree
        nt.nodes.clear()
        output = nt.nodes.new("ShaderNodeOutputMaterial")
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        bsdf.inputs["Roughness"].default_value = rough
        bsdf.inputs["Metallic"].default_value = metal
        bsdf.inputs["Alpha"].default_value = alpha
        if blend:
            mat.blend_method = "BLEND"

        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = sign_img if key == "sign" else atlas_img
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])

        if key in ("glow", "soft", "sign"):
            nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
            bsdf.inputs["Emission Strength"].default_value = 1.0

        nt.links.new(bsdf.outputs["BSDF"], output.inputs["Surface"])
        out[key] = mat
    return out
