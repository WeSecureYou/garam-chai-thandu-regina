import bpy, bmesh, sys, os, math, random
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

argv = sys.argv[sys.argv.index('--') + 1:]
in_glb, tex_dir, out_hi, out_mid, render_dir = argv[0], argv[1], argv[2], argv[3], argv[4]
os.makedirs(os.path.dirname(out_hi), exist_ok=True)
os.makedirs(render_dir, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=in_glb)

# Compute centering and uniform scale from original mm coordinates
# Front axle (Object_7, Object_9) y=-1354, Rear axle (Object_4, Object_11) y=1726
# Center X=-241, axle mid Y=186, tyre min Z=-493.4
SCALE = 0.001115  # makes width ~2.00m, length ~5.21m, wheel dia ~0.736m, wheelbase ~3.43m
OFF = Vector((-241.0, 186.0, -493.4))

def norm_obj(o):
    o.parent = None
    mw = o.matrix_world.copy()
    me = o.data
    for v in me.vertices:
        p = mw @ v.co
        v.co = (p - OFF) * SCALE
    o.matrix_world = Matrix.Identity(4)
    me.update()

objs = {o.name: o for o in bpy.context.scene.objects if o.type == 'MESH'}
for o in list(objs.values()):
    norm_obj(o)

# Verify scaled dims
all_pts = [v.co for o in objs.values() for v in o.data.vertices]
xs = [p.x for p in all_pts]; ys = [p.y for p in all_pts]; zs = [p.z for p in all_pts]
print(f'Normalized dims: X=[{min(xs):.3f},{max(xs):.3f}] ({max(xs)-min(xs):.3f}m) Y=[{min(ys):.3f},{max(ys):.3f}] ({max(ys)-min(ys):.3f}m) Z=[{min(zs):.3f},{max(zs):.3f}] ({max(zs)-min(zs):.3f}m)')

# Load textures
def load_img(fname, colorspace='sRGB'):
    p = os.path.join(tex_dir, fname)
    im = bpy.data.images.load(p, check_existing=True)
    im.colorspace_settings.name = colorspace
    im.pack()
    return im

def make_tex_mat(name, img_file, metal=0.0, rough=0.5, coat=0.0, coat_rough=0.1, double=True):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_backface_culling = not double
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = load_img(img_file)
    vc = nt.nodes.new('ShaderNodeVertexColor')
    vc.layer_name = 'Col'
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.blend_type = 'MULTIPLY'
    mix.inputs['Factor'].default_value = 1.0
    nt.links.new(tex.outputs['Color'], mix.inputs[6])
    nt.links.new(vc.outputs['Color'], mix.inputs[7])
    nt.links.new(mix.outputs[2], bsdf.inputs['Base Color'])
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Roughness'].default_value = rough
    if 'Coat Weight' in bsdf.inputs:
        bsdf.inputs['Coat Weight'].default_value = coat
        bsdf.inputs['Coat Roughness'].default_value = coat_rough
    return m

def make_plain_mat(name, color, metal=0.0, rough=0.5, double=True):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_backface_culling = not double
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    vc = nt.nodes.new('ShaderNodeVertexColor')
    vc.layer_name = 'Col'
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.blend_type = 'MULTIPLY'
    mix.inputs['Factor'].default_value = 1.0
    mix.inputs[6].default_value = (*color, 1.0)
    nt.links.new(vc.outputs['Color'], mix.inputs[7])
    nt.links.new(mix.outputs[2], bsdf.inputs['Base Color'])
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Roughness'].default_value = rough
    return m

M_LIVERY = make_tex_mat('tex_livery', 'livery.png', metal=0.30, rough=0.20, coat=1.0, coat_rough=0.04, double=True)
M_CARBON = make_tex_mat('tex_carbon', 'carbon.png', metal=0.14, rough=0.32, coat=0.4, coat_rough=0.16, double=True)
M_TYRE   = make_tex_mat('tex_tyre',   'tyre.png',   metal=0.0,  rough=0.86, coat=0.0, double=True)
M_RIM    = make_tex_mat('tex_rim',    'rim.png',    metal=0.82, rough=0.24, coat=0.2, coat_rough=0.12, double=True)
M_CHROME = make_plain_mat('chrome', (0.85, 0.87, 0.90), metal=0.95, rough=0.18, double=False)
M_TAIL   = make_plain_mat('tail',   (0.55, 0.03, 0.02), metal=0.1,  rough=0.20, double=False)
M_TRIM   = make_plain_mat('trim',   (0.06, 0.065, 0.075), metal=0.1, rough=0.62, double=True)

# Join body parts (Object_2, Object_3, Object_6)
def join_into(name, obj_list):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obj_list:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obj_list[0]
    if len(obj_list) > 1:
        bpy.ops.object.join()
    res = bpy.context.active_object
    res.name = name
    res.data.name = name
    return res

# Identify wheels (Blender: nose = -Y, left = +X)
# Object_4/5: rear-left (x>0, y>0), Object_7/8: front-left (x>0, y<0)
# Object_9/10: front-right (x<0, y<0), Object_11/12: rear-right (x<0, y>0)
wheel_defs = {
    'wheel_rl': (objs['Object_4'], objs['Object_5']),
    'wheel_fl': (objs['Object_7'], objs['Object_8']),
    'wheel_fr': (objs['Object_9'], objs['Object_10']),
    'wheel_rr': (objs['Object_11'], objs['Object_12']),
}

body_objs = [objs['Object_2'], objs['Object_3'], objs['Object_6']]
body_obj = join_into('body', body_objs)

# Add FIA rear rain/brake light block + subtle side mirror glass + driver seat shell
def add_box(bm, center, size, mat_idx):
    m = Matrix.Translation(Vector(center)) @ Matrix.Diagonal((size[0], size[1], size[2], 1.0))
    ret = bmesh.ops.create_cube(bm, size=1.0, matrix=m)
    for v in ret['verts']:
        for f in v.link_faces:
            f.material_index = mat_idx

# Reassign materials on body cleanly via position/normal classification
body_obj.data.materials.clear()
for m in (M_LIVERY, M_CARBON, M_TAIL, M_CHROME, M_TRIM):
    body_obj.data.materials.append(m)
IDX_LIV, IDX_CARB, IDX_TAIL, IDX_CHR, IDX_TRIM = 0, 1, 2, 3, 4

# Keep original clean CAD tessellation untouched (do NOT weld inner/outer skins with remove_doubles — causes z-fighting!)
# Measure body extents
bmin_y = min(v.co.y for v in body_obj.data.vertices)
bmax_y = max(v.co.y for v in body_obj.data.vertices)
bmax_z = max(v.co.z for v in body_obj.data.vertices)
print(f'Body Y=[{bmin_y:.3f},{bmax_y:.3f}] Z_max={bmax_z:.3f}')

bm = bmesh.new()
bm.from_mesh(body_obj.data)
bm.faces.ensure_lookup_table()
bm.verts.ensure_lookup_table()
uv_layer = bm.loops.layers.uv.verify()

# Remember which vertices originally belonged to Object_6 (front wing) by Y < -1.95
# Classify every face into carbon / livery / chrome
for f in bm.faces:
    c = f.calc_center_median()
    n = f.normal
    ax = abs(c.x)
    # 1. Floor / undertray / diffuser / lower bargeboards
    is_floor = (c.z < 0.14 and c.y > -1.80)
    # 2. Front wing assembly (keep the nose cone glossy navy/saffron all the way to tip!)
    is_fw = (c.y < -1.94 and (c.z < 0.27 or ax > 0.18))
    is_fw_accent = is_fw and (c.z > 0.15 and c.z < 0.25 and n.z > 0.45 and ax > 0.28)
    # 3. Exposed suspension arms & brake ducts
    is_front_susp = (-1.92 < c.y < -1.05 and ax > 0.20 and c.z < 0.54)
    is_rear_susp  = (1.35 < c.y < 2.25 and ax > 0.16 and c.z < 0.50)
    # 4. Halo (thin dark carbon hoop & center pillar)
    is_halo = (0.58 < c.z < 0.94 and -0.82 < c.y < 0.30 and ax < 0.36)
    if c.y > 0.06 and c.z > 0.68 and ax < 0.24:
        is_halo = False
    if c.y < -0.50 and c.z < 0.64:
        is_halo = False
    # 5. Rear wing endplates & swan-neck pylon & lower beam
    is_rw = (c.y > 1.98)
    is_rw_endplate = is_rw and (ax > 0.39)
    is_rw_pylon = (1.92 < c.y < 2.48 and ax < 0.095 and c.z > 0.32 and c.z < 0.92)
    is_rw_drs = is_rw and (ax <= 0.39 and c.z > 0.80)
    # 6. T-cam at top of airbox
    is_tcam = (c.z > 1.03)
    # 7. Cockpit interior & seat zone
    is_cockpit_in = (-0.58 < c.y < 0.30 and ax < 0.24 and c.z < 0.62)
    # 8. Rear exhaust exit area
    is_exhaust = (c.y > 2.02 and ax < 0.08 and 0.28 < c.z < 0.48)
    # 9. Mirror stalks
    is_mirror_stalk = (-0.65 < c.y < -0.25 and ax > 0.28 and ax < 0.58 and 0.56 < c.z < 0.66 and n.z < 0.3)

    if is_exhaust:
        f.material_index = IDX_CHR
    elif is_rw_drs:
        f.material_index = IDX_LIV
        for loop in f.loops:
            p = loop.vert.co
            u = 0.51 + (p.x + 0.40) / 0.80 * 0.48
            v = 0.01 + (p.y - 2.02) / 0.44 * 0.18
            loop[uv_layer].uv = (max(0.51, min(0.99, u)), max(0.01, min(0.19, v)))
        continue
    elif is_fw_accent:
        f.material_index = IDX_LIV
        for loop in f.loops:
            loop[uv_layer].uv = (0.75, 0.10)
        continue
    elif is_floor or (is_fw and not is_fw_accent) or is_front_susp or is_rear_susp or is_halo or is_rw_endplate or is_rw_pylon or is_tcam or is_cockpit_in or is_mirror_stalk:
        f.material_index = IDX_CARB
        axn, ayn, azn = abs(n.x), abs(n.y), abs(n.z)
        for loop in f.loops:
            p = loop.vert.co
            if azn >= axn and azn >= ayn:
                loop[uv_layer].uv = (p.x * 7.0, p.y * 7.0)
            elif axn >= ayn:
                loop[uv_layer].uv = (p.y * 7.0, p.z * 7.0)
            else:
                loop[uv_layer].uv = (p.x * 7.0, p.z * 7.0)
        continue
    else:
        f.material_index = IDX_LIV
        # Split top-facing faces (nose top, engine cover spine) vs left/right side bands by POSITION (never noisy normal!)
        if abs(n.z) > 0.68 and ax < 0.34:
            for loop in f.loops:
                p = loop.vert.co
                u = 0.25 + p.x / 1.10 * 0.48
                v = 0.20 - (p.y - (-2.60)) / 4.80 * 0.19
                loop[uv_layer].uv = (max(0.01, min(0.49, u)), max(0.01, min(0.19, v)))
        elif c.x >= 0:
            # LEFT side (+X): PIL y=410..820 -> Blender V in [0.20, 0.60], U=0 nose (-2.60), U=1 rear (+2.40)
            for loop in f.loops:
                p = loop.vert.co
                u = (p.y - (-2.60)) / 5.00
                v = 0.20 + (p.z - 0.04) / 1.06 * 0.39
                loop[uv_layer].uv = (max(0.01, min(0.99, u)), max(0.21, min(0.59, v)))
        else:
            # RIGHT side (-X): PIL y=0..410 -> Blender V in [0.60, 1.00], U=0 rear (+2.40), U=1 nose (-2.60)
            for loop in f.loops:
                p = loop.vert.co
                u = (2.40 - p.y) / 5.00
                v = 0.60 + (p.z - 0.04) / 1.06 * 0.39
                loop[uv_layer].uv = (max(0.01, min(0.99, u)), max(0.61, min(0.99, v)))

# Add crisp FIA rear rain/brake light flush on the rear crash structure (centered, no floating strips!)
add_box(bm, (0.0, 2.38, 0.24), (0.072, 0.055, 0.145), IDX_TAIL)
add_box(bm, (0.0, 2.365, 0.24), (0.098, 0.045, 0.17), IDX_CARB)

# Add simple molded cockpit seat & headrest padding inside tub
add_box(bm, (0.0, -0.02, 0.26), (0.34, 0.48, 0.08), IDX_TRIM)
add_box(bm, (0.0, 0.18, 0.44), (0.34, 0.08, 0.34), IDX_TRIM)
add_box(bm, (0.0, 0.24, 0.61), (0.28, 0.10, 0.13), IDX_TRIM)
for sx in (-1, 1):
    add_box(bm, (sx * 0.175, 0.02, 0.56), (0.052, 0.36, 0.12), IDX_TRIM)

bm.to_mesh(body_obj.data)
bm.free()
body_obj.data.update()

# Fix mirror-side UV readability cleanly: add a quick mirrored copy of the side text?
# Even simpler: verify visually in the render pass!

# Process the 4 wheels: assign radial sidewall UVs on tyres and radial UVs on rims
wheels = {}
for wname, (tyre_o, rim_o) in wheel_defs.items():
    # Measure combined wheel center
    pts = [v.co for v in tyre_o.data.vertices]
    cx = sum(p.x for p in pts) / len(pts)
    cy = sum(p.y for p in pts) / len(pts)
    cz = sum(p.z for p in pts) / len(pts)
    xs_w = [p.x for p in pts]; zs_w = [p.z for p in pts]
    w_ctr = Vector(((min(xs_w)+max(xs_w))/2, (min(p.y for p in pts)+max(p.y for p in pts))/2, (min(zs_w)+max(zs_w))/2))
    rad = (max(zs_w) - min(zs_w)) * 0.5
    rim_pts = [v.co for v in rim_o.data.vertices]
    rim_rad = (max(p.z for p in rim_pts) - min(p.z for p in rim_pts)) * 0.5
    print(f'{wname}: center=({w_ctr.x:.3f},{w_ctr.y:.3f},{w_ctr.z:.3f}) r={rad:.3f}m rim_r={rim_rad:.3f}m')

    # Tyre radial UV
    tyre_o.data.materials.clear()
    tyre_o.data.materials.append(M_TYRE)
    bm = bmesh.new(); bm.from_mesh(tyre_o.data)
    uv = bm.loops.layers.uv.verify()
    side_sign = 1.0 if w_ctr.x > 0 else -1.0
    tyre_hw = (max(xs_w) - min(xs_w)) * 0.5
    for f in bm.faces:
        f.material_index = 0
        fc = f.calc_center_median()
        # Pure geometric outer sidewall test (zero normal dependency!): outer flat wall past 90% half-width
        is_outer_wall = ((fc.x - w_ctr.x) * side_sign > tyre_hw * 0.90)
        for loop in f.loops:
            if is_outer_wall:
                p = loop.vert.co - w_ctr
                dy = p.y / (rad * 1.06)
                dz = p.z / (rad * 1.06)
                u = 0.5 + (dy if side_sign > 0 else -dy) * 0.48
                v = 0.5 + dz * 0.48
                loop[uv].uv = (max(0.01, min(0.99, u)), max(0.01, min(0.99, v)))
            else:
                # Pure dark matte rubber corner (zero orange/white bleed on tread!)
                loop[uv].uv = (0.04, 0.04)
    bm.to_mesh(tyre_o.data); bm.free(); tyre_o.data.update()

    # Rim radial UV
    rim_o.data.materials.clear()
    rim_o.data.materials.append(M_RIM)
    bm = bmesh.new(); bm.from_mesh(rim_o.data)
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        f.material_index = 0
        for loop in f.loops:
            p = loop.vert.co - w_ctr
            u = 0.5 + p.y / (rim_rad * 2.04)
            v = 0.5 + p.z / (rim_rad * 2.04)
            loop[uv].uv = (max(0.01, min(0.99, u)), max(0.01, min(0.99, v)))
    bm.to_mesh(rim_o.data); bm.free(); rim_o.data.update()

    wo = join_into(wname, [tyre_o, rim_o])
    wheels[wname] = wo

# Weld duplicate CAD vertices & unify normals right before decimation (prevents decimate spikes!)
all_parts = [body_obj] + list(wheels.values())
for o in all_parts:
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0002)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data); bm.free()
    for p in o.data.polygons: p.use_smooth = True
    o.data.update()

# Smooth, artifact-free ambient shading baked into vertex colors (ground contact + undercut + cockpit well + wheel arch).
# Avoids inside-out ray hits on CAD double-wall patches while giving rich contact darkening under floor, wings & suspension.
def bake_ao(target_objs, samples=8, dist=0.70):
    def smoothstep(e0, e1, x):
        t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
        return t * t * (3.0 - 2.0 * t)
    for o in target_objs:
        me = o.data
        ca = me.color_attributes.get('Col') or me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
        is_wheel = o.name.startswith('wheel_')
        v_ao = [1.0] * len(me.vertices)
        for vi, v in enumerate(me.vertices):
            p = v.co
            # Height above asphalt ground plane (z=0): darkens undertray, diffuser, lower wishbones, tyre contact patch
            h_ao = 0.56 + 0.44 * smoothstep(0.0, 0.36, p.z)
            if is_wheel:
                # Subtle darkening near contact patch & inner barrel
                inner = 0.72 + 0.28 * smoothstep(0.62, 0.96, abs(p.x))
                ao = h_ao * inner
            else:
                # Subtle deepening inside cockpit well & under sidepod undercut
                cockpit_well = 1.0
                if -0.58 < p.y < 0.28 and abs(p.x) < 0.28 and p.z < 0.64:
                    cockpit_well = 0.62 + 0.38 * smoothstep(0.28, 0.64, p.z)
                undercut = 0.80 + 0.20 * smoothstep(0.14, 0.44, p.z) if abs(p.x) > 0.34 else 1.0
                ao = h_ao * cockpit_well * undercut
            v_ao[vi] = max(0.48, min(1.0, ao))
        for p in me.polygons:
            for li in p.loop_indices:
                a = v_ao[me.loops[li].vertex_index]
                ca.data[li].color = (a, a, a, 1.0)
        me.update()

# Duplicate for MID LOD before decimating HI
def duplicate_obj(o, suffix):
    c = o.copy()
    c.data = o.data.copy()
    c.name = o.name + suffix
    bpy.context.scene.collection.objects.link(c)
    return c

mid_parts = [duplicate_obj(o, '_mid') for o in all_parts]
for o in mid_parts: o.hide_set(True)

# Decimate HI to ~78k tris total (body ~54k, each wheel ~6k)
def decimate_to(o, target_tris):
    cur = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if cur <= target_tris: return cur
    mod = o.modifiers.new('dec', 'DECIMATE')
    mod.decimate_type = 'COLLAPSE'
    mod.ratio = max(0.02, min(1.0, target_tris / float(cur)))
    mod.use_collapse_triangulate = True
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=mod.name)
    return sum(len(p.vertices) - 2 for p in o.data.polygons)

hi_tris = decimate_to(body_obj, 54000)
for wn, wo in wheels.items():
    hi_tris += decimate_to(wo, 5800)
print(f'HI total tris: {hi_tris}')

print('Baking AO on HI...')
bake_ao(all_parts, samples=8, dist=0.70)

# Export HI
bpy.ops.object.select_all(action='DESELECT')
for o in all_parts: o.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=out_hi,
    export_format='GLB',
    use_selection=True,
    export_yup=True,
    export_apply=True,
    export_texcoords=True,
    export_normals=True,
    export_attributes=True,
    export_materials='EXPORT',
    export_image_format='AUTO',
)

# Render verification previews of HI before hiding it!
scene = bpy.context.scene
scene.render.engine = 'BLENDER_EEVEE'
scene.render.resolution_x = 800; scene.render.resolution_y = 450
scene.world = bpy.data.worlds.new('w'); scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.72, 0.78, 0.86, 1.0)
bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, 0))
pm = bpy.data.materials.new('g'); pm.use_nodes = True
pm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.28, 0.29, 0.32, 1.0)
pm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.85
ground = bpy.context.active_object; ground.data.materials.append(pm)
bpy.ops.object.light_add(type='SUN', location=(4, -4, 6))
sun = bpy.context.active_object; sun.data.energy = 3.2
sun.rotation_euler = (math.radians(46), math.radians(12), math.radians(38))
cd = bpy.data.cameras.new('c'); cd.lens = 45; cd.clip_start = 0.05; cd.clip_end = 100
cam = bpy.data.objects.new('c', cd); scene.collection.objects.link(cam); scene.camera = cam

views = [
    ('front3q', Vector((3.4, -4.4, 1.45)), Vector((0, -0.1, 0.42))),
    ('side_r',  Vector((-5.2, 0.0, 0.88)), Vector((0, 0.0, 0.45))),
    ('side_l',  Vector((5.2, 0.0, 0.88)), Vector((0, 0.0, 0.45))),
    ('rear3q',  Vector((-3.2, 4.4, 1.35)), Vector((0, 0.2, 0.45))),
    ('cockpit', Vector((0.0, -0.04, 0.82)), Vector((0, -3.5, 0.56))),
]
for vn, pos, tgt in views:
    cam.location = pos
    cam.rotation_euler = (tgt - pos).to_track_quat('-Z', 'Y').to_euler()
    scene.render.filepath = os.path.join(render_dir, f'f1_hi_{vn}.png')
    bpy.ops.render.render(write_still=True)

# Remove HI objects & mesh datablocks cleanly so MID gets exact names (no .001!)
mid_names = [o.name[:-4] for o in mid_parts]
old_meshes = [o.data for o in all_parts]
for o in all_parts:
    bpy.data.objects.remove(o, do_unlink=True)
for me in old_meshes:
    if me.users == 0: bpy.data.meshes.remove(me)
for o, nm in zip(mid_parts, mid_names):
    o.hide_set(False)
    o.name = nm
    o.data.name = nm

mid_tris = 0
for o in mid_parts:
    t = 4400 if o.name == 'body' else 580
    mid_tris += decimate_to(o, t)
print(f'MID total tris: {mid_tris}')
bake_ao(mid_parts, samples=6, dist=0.70)

bpy.ops.object.select_all(action='DESELECT')
for o in mid_parts: o.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=out_mid,
    export_format='GLB',
    use_selection=True,
    export_yup=True,
    export_apply=True,
    export_texcoords=True,
    export_normals=True,
    export_attributes=True,
    export_materials='EXPORT',
    export_image_format='AUTO',
)
print('EXPORTED:', out_hi, out_mid)
