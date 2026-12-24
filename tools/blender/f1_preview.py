import bpy, sys, os, math
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
in_glb, out_dir, tag = argv[0], argv[1], argv[2]
os.makedirs(out_dir, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=in_glb)

meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
total_tris = 0
min_v = Vector((1e9, 1e9, 1e9))
max_v = Vector((-1e9, -1e9, -1e9))
deps = bpy.context.evaluated_depsgraph_get()
mats = set()
for o in meshes:
    me = o.data
    total_tris += sum(len(p.vertices) - 2 for p in me.polygons)
    for m in me.materials:
        if m: mats.add(m.name)
    for c in o.bound_box:
        wc = o.matrix_world @ Vector(c)
        min_v.x = min(min_v.x, wc.x); min_v.y = min(min_v.y, wc.y); min_v.z = min(min_v.z, wc.z)
        max_v.x = max(max_v.x, wc.x); max_v.y = max(max_v.y, wc.y); max_v.z = max(max_v.z, wc.z)

size = max_v - min_v
center = (min_v + max_v) * 0.5
radius = max(size.x, size.y, size.z) * 0.5 or 1.0
print(f'[{tag}] meshes={len(meshes)} tris={total_tris} mats={len(mats)} size=({size.x:.3f},{size.y:.3f},{size.z:.3f}) min=({min_v.x:.3f},{min_v.y:.3f},{min_v.z:.3f}) max=({max_v.x:.3f},{max_v.y:.3f},{max_v.z:.3f})')
print(f'[{tag}] mat_names={sorted(list(mats))[:25]}')

# Ground plane
bpy.ops.mesh.primitive_plane_add(size=radius*10, location=(center.x, center.y, min_v.z))
plane = bpy.context.active_object
pm = bpy.data.materials.new('ground')
pm.use_nodes = True
pm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.35, 0.36, 0.38, 1.0)
pm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.85
plane.data.materials.append(pm)

# World + lighting
scene = bpy.context.scene
scene.render.engine = 'BLENDER_EEVEE'
scene.render.resolution_x = 640
scene.render.resolution_y = 360
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
world = bpy.data.worlds.new('w')
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes['Background']
bg.inputs['Color'].default_value = (0.72, 0.78, 0.86, 1.0)
bg.inputs['Strength'].default_value = 1.0

bpy.ops.object.light_add(type='SUN', location=(center.x+radius*2, center.y-radius*2, center.z+radius*3))
sun = bpy.context.active_object
sun.data.energy = 3.0
sun.rotation_euler = (math.radians(48), math.radians(15), math.radians(38))

cam_data = bpy.data.cameras.new('cam')
cam_data.lens = 42
cam_data.clip_start = radius * 0.01
cam_data.clip_end = radius * 50
cam = bpy.data.objects.new('cam', cam_data)
scene.collection.objects.link(cam)
scene.camera = cam

def look_at(pos, target):
    cam.location = pos
    direction = target - pos
    cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()

dist = radius * 2.75
# Pick views relative to longest horizontal axis
long_x = size.x >= size.y
views = [
    ('3q_a', Vector((dist*0.72, dist*0.72, dist*0.32))),
    ('side', Vector((0, dist*0.95, dist*0.14)) if long_x else Vector((dist*0.95, 0, dist*0.14))),
    ('3q_b', Vector((-dist*0.72, -dist*0.72, dist*0.32))),
]
tgt = center + Vector((0, 0, -size.z * 0.05))
for vname, off in views:
    look_at(tgt + off, tgt)
    scene.render.filepath = os.path.join(out_dir, f'{tag}_{vname}.png')
    bpy.ops.render.render(write_still=True)
print(f'[{tag}] DONE')
