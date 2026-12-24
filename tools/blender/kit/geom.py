"""BMesh geometry helpers for building detailed street props and generating _lo LODs."""

import math
import random
import bpy
import bmesh
from mathutils import Matrix, Vector


class PropBuilder:
    """Accumulates detailed multi-material geometry into a single Blender mesh object."""

    def __init__(self, name, seed=1):
        self.name = name
        self.rng = random.Random(seed)
        self.bm = bmesh.new()
        self.uv_decal = self.bm.loops.layers.uv.new("UV_DECAL")
        self.mats = []
        self.mat_idx = {}

    def mat(self, material):
        if material.name not in self.mat_idx:
            self.mat_idx[material.name] = len(self.mats)
            self.mats.append(material)
        return self.mat_idx[material.name]

    def _tag(self, faces, m_idx, smooth=False):
        for f in faces:
            f.material_index = m_idx
            f.smooth = smooth

    def box(self, size, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.0, segs=1, smooth=False, jitter=0.0):
        """Box centered at loc, optionally beveled and jittered."""
        sx, sy, sz = size
        m = Matrix.Translation(loc) @ Matrix.Rotation(rot[2], 4, "Z") @ Matrix.Rotation(rot[1], 4, "Y") @ Matrix.Rotation(rot[0], 4, "X")
        res = bmesh.ops.create_cube(self.bm, size=1.0)
        verts = res["verts"]
        for v in verts:
            v.co.x *= sx
            v.co.y *= sy
            v.co.z *= sz
            if jitter > 0:
                v.co.x += self.rng.uniform(-jitter, jitter)
                v.co.y += self.rng.uniform(-jitter, jitter)
                v.co.z += self.rng.uniform(-jitter, jitter)
        faces = list({f for v in verts for f in v.link_faces})
        if bevel > 0:
            edges = list({e for f in faces for e in f.edges})
            b_res = bmesh.ops.bevel(self.bm, geom=edges, offset=min(bevel, min(sx, sy, sz) * 0.25), segments=segs, affect="EDGES", clamp_overlap=True)
            faces = [f for f in (set(b_res["faces"]) | set(faces)) if f.is_valid]
            verts = list({v for f in faces for v in f.verts})
        for v in verts:
            v.co = m @ v.co
        if mat is not None:
            self._tag(faces, self.mat(mat), smooth=smooth or bevel > 0)
        return faces

    def decal_quad(self, w, h, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, uv_rect=(0, 0, 1, 1)):
        """Single planar quad facing -Y in local space (Three.js +Z), with explicit UV_DECAL coords."""
        hw, hh = w * 0.5, h * 0.5
        m = Matrix.Translation(loc) @ Matrix.Rotation(rot[2], 4, "Z") @ Matrix.Rotation(rot[1], 4, "Y") @ Matrix.Rotation(rot[0], 4, "X")
        # Local X is width, local Z is height, facing -Y
        coords = [(-hw, 0, -hh), (hw, 0, -hh), (hw, 0, hh), (-hw, 0, hh)]
        verts = [self.bm.verts.new(m @ Vector(c)) for c in coords]
        f = self.bm.faces.new(verts)
        u0, v0, u1, v1 = uv_rect
        uvs = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
        for loop, uv in zip(f.loops, uvs):
            loop[self.uv_decal].uv = uv
        if mat is not None:
            self._tag([f], self.mat(mat), smooth=False)
        return [f]

    def cyl(self, r1, r2, depth, segs=12, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, cap=True, smooth=True, dent=0.0):
        """Cylinder/cone centered at loc along Z."""
        m = Matrix.Translation(loc) @ Matrix.Rotation(rot[2], 4, "Z") @ Matrix.Rotation(rot[1], 4, "Y") @ Matrix.Rotation(rot[0], 4, "X")
        res = bmesh.ops.create_cone(self.bm, cap_ends=cap, cap_tris=False, segments=segs, radius1=r1, radius2=r2, depth=depth)
        verts = res["verts"]
        for v in verts:
            if dent > 0:
                v.co.x += self.rng.uniform(-dent, dent)
                v.co.y += self.rng.uniform(-dent, dent)
            v.co = m @ v.co
        faces = list({f for v in verts for f in v.link_faces})
        if mat is not None:
            self._tag(faces, self.mat(mat), smooth=smooth)
        return faces

    def sphere(self, r, u_segs=12, v_segs=8, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0), mat=None, jitter=0.0, smooth=True):
        """UV sphere with optional anisotropic scale and organic jitter."""
        m = Matrix.Translation(loc) @ Matrix.Rotation(rot[2], 4, "Z") @ Matrix.Rotation(rot[1], 4, "Y") @ Matrix.Rotation(rot[0], 4, "X")
        res = bmesh.ops.create_uvsphere(self.bm, u_segments=u_segs, v_segments=v_segs, radius=r)
        verts = res["verts"]
        for v in verts:
            v.co.x *= scale[0]
            v.co.y *= scale[1]
            v.co.z *= scale[2]
            if jitter > 0:
                n = math.sin(v.co.x * 9.3 + v.co.z * 7.1) * math.cos(v.co.y * 11.7)
                v.co *= 1.0 + n * jitter
            v.co = m @ v.co
        faces = list({f for v in verts for f in v.link_faces})
        if mat is not None:
            self._tag(faces, self.mat(mat), smooth=smooth)
        return faces

    def tube(self, points, radius=0.02, segs=8, mat=None, closed_ends=True, smooth=True):
        """Sweep a circular profile along a 3D polyline."""
        if len(points) < 2:
            return []
        rings = []
        pts = [Vector(p) for p in points]
        n_pts = len(pts)
        prev_u = None
        for i, p in enumerate(pts):
            if i == 0:
                t = (pts[1] - pts[0]).normalized()
            elif i == n_pts - 1:
                t = (pts[-1] - pts[-2]).normalized()
            else:
                t = (pts[i + 1] - pts[i - 1]).normalized()
            if t.length < 1e-6:
                t = Vector((0, 0, 1))
            if prev_u is None:
                up = Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0))
                u = t.cross(up).normalized()
            else:
                u = (prev_u - t * prev_u.dot(t))
                if u.length < 1e-5:
                    up = Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0))
                    u = t.cross(up)
                u.normalize()
            v = t.cross(u).normalized()
            prev_u = u
            r = radius[i] if isinstance(radius, (list, tuple)) else radius
            ring = []
            for k in range(segs):
                ang = k / segs * math.tau
                co = p + (u * math.cos(ang) + v * math.sin(ang)) * r
                ring.append(self.bm.verts.new(co))
            rings.append(ring)

        faces = []
        for i in range(n_pts - 1):
            r0, r1 = rings[i], rings[i + 1]
            for k in range(segs):
                k2 = (k + 1) % segs
                faces.append(self.bm.faces.new((r0[k], r0[k2], r1[k2], r1[k])))
        if closed_ends:
            faces.append(self.bm.faces.new(list(reversed(rings[0]))))
            faces.append(self.bm.faces.new(rings[-1]))
        if mat is not None:
            self._tag(faces, self.mat(mat), smooth=smooth)
        return faces

    def grid_cloth(self, w, d, nx=10, ny=8, sag=0.12, wave_amp=0.02, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, thickness=0.012):
        """Build a sagging/rippled double-sided or solidified cloth grid."""
        m = Matrix.Translation(loc) @ Matrix.Rotation(rot[2], 4, "Z") @ Matrix.Rotation(rot[1], 4, "Y") @ Matrix.Rotation(rot[0], 4, "X")
        top = []
        bot = []
        for j in range(ny + 1):
            v_frac = j / ny
            row_t, row_b = [], []
            for i in range(nx + 1):
                u_frac = i / nx
                x = (u_frac - 0.5) * w
                y = (v_frac - 0.5) * d
                # Catenary sag in center + subtle ripple folds
                s_x = math.sin(u_frac * math.pi)
                s_y = math.sin(v_frac * math.pi)
                z = -sag * (s_x * 0.5 + s_y * 0.5) + math.sin(u_frac * math.pi * 5.0 + v_frac * 2.0) * wave_amp * s_y
                row_t.append(self.bm.verts.new(m @ Vector((x, y, z + thickness * 0.5))))
                row_b.append(self.bm.verts.new(m @ Vector((x, y, z - thickness * 0.5))))
            top.append(row_t)
            bot.append(row_b)

        faces = []
        for j in range(ny):
            for i in range(nx):
                faces.append(self.bm.faces.new((top[j][i], top[j][i + 1], top[j + 1][i + 1], top[j + 1][i])))
                faces.append(self.bm.faces.new((bot[j][i], bot[j + 1][i], bot[j + 1][i + 1], bot[j][i + 1])))
        # Stitch outer border
        for i in range(nx):
            faces.append(self.bm.faces.new((top[0][i], bot[0][i], bot[0][i + 1], top[0][i + 1])))
            faces.append(self.bm.faces.new((top[ny][i + 1], bot[ny][i + 1], bot[ny][i], top[ny][i])))
        for j in range(ny):
            faces.append(self.bm.faces.new((top[j + 1][0], bot[j + 1][0], bot[j][0], top[j][0])))
            faces.append(self.bm.faces.new((top[j][nx], bot[j][nx], bot[j + 1][nx], top[j + 1][nx])))

        if mat is not None:
            self._tag(faces, self.mat(mat), smooth=True)
        return faces

    def spoked_wheel(self, radius, width=0.05, spokes=10, loc=(0, 0, 0), rot=(0, 0, 0), tire_mat=None, rim_mat=None):
        """Detailed spoked wheel (axis along X by default before rot)."""
        m = Matrix.Translation(loc) @ Matrix.Rotation(rot[2], 4, "Z") @ Matrix.Rotation(rot[1], 4, "Y") @ Matrix.Rotation(rot[0], 4, "X")
        # Outer rim ring via tube circle
        n_ring = 20
        ring_pts = []
        for k in range(n_ring + 1):
            a = k / n_ring * math.tau
            ring_pts.append(m @ Vector((0, math.cos(a) * radius, math.sin(a) * radius)))
        self.tube(ring_pts, radius=width * 0.5, segs=6, mat=tire_mat, closed_ends=False)
        # Hub
        self.cyl(0.038, 0.038, width * 1.6, segs=10, loc=loc, rot=(rot[0], rot[1] + math.pi * 0.5, rot[2]), mat=rim_mat)
        # Spokes
        for k in range(spokes):
            a = k / spokes * math.tau
            p0 = m @ Vector((0, 0, 0))
            p1 = m @ Vector((0, math.cos(a) * (radius - width * 0.35), math.sin(a) * (radius - width * 0.35)))
            self.tube([p0, p1], radius=0.008, segs=4, mat=rim_mat, closed_ends=False)

    def bamboo_pole(self, p0, p1, radius=0.035, nodes=4, mat=None, knot_mat=None):
        """Segmented bamboo pole with raised node rings."""
        v0, v1 = Vector(p0), Vector(p1)
        pts = []
        rads = []
        segs = nodes * 3
        for i in range(segs + 1):
            t = i / segs
            p = v0.lerp(v1, t)
            # Slight natural bow
            p.x += math.sin(t * math.pi) * 0.015 * (self.rng.random() - 0.5)
            pts.append(p)
            is_node = (i % 3 == 0 and 0 < i < segs)
            rads.append(radius * (1.16 if is_node else 1.0))
        self.tube(pts, radius=rads, segs=8, mat=mat, closed_ends=True)
        if knot_mat:
            for i in range(1, nodes):
                t = i / nodes
                p = v0.lerp(v1, t)
                self.sphere(radius * 1.25, u_segs=8, v_segs=5, loc=p, scale=(1, 1, 0.5), mat=knot_mat)

    def finish(self, atlas_rect=None, collection=None):
        """Create Blender object, clean normals, unwrap UVMap into atlas_rect (u0, v0, u1, v1)."""
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        mesh = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(mesh)
        self.bm.free()

        for mat in self.mats:
            mesh.materials.append(mat)

        obj = bpy.data.objects.new(self.name, mesh)
        if collection is None:
            collection = bpy.context.scene.collection
        collection.objects.link(obj)

        if atlas_rect is not None:
            unwrap_into_rect(obj, atlas_rect)
        return obj


def unwrap_into_rect(obj, rect):
    """Smart-UV unwrap object into UVMap and pack all islands cleanly inside rect=(u0,v0,u1,v1)."""
    mesh = obj.data
    if "UVMap" not in mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    mesh.uv_layers.active = mesh.uv_layers["UVMap"]

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.025, area_weight=0.5, correct_aspect=True)
    bpy.ops.object.mode_set(mode="OBJECT")

    # Rescale UVMap from [0..1] into rect with 6 px safety gutter
    u0, v0, u1, v1 = rect
    pad_u = 6.0 / 2048.0
    pad_v = 6.0 / 2048.0
    ru0, rv0 = u0 + pad_u, v0 + pad_v
    rw = max(1e-4, (u1 - u0) - 2.0 * pad_u)
    rh = max(1e-4, (v1 - v0) - 2.0 * pad_v)

    uv_layer = mesh.uv_layers["UVMap"].data
    if len(uv_layer) > 0:
        min_u = min(d.uv[0] for d in uv_layer)
        max_u = max(d.uv[0] for d in uv_layer)
        min_v = min(d.uv[1] for d in uv_layer)
        max_v = max(d.uv[1] for d in uv_layer)
        span_u = max(1e-5, max_u - min_u)
        span_v = max(1e-5, max_v - min_v)
        for d in uv_layer:
            nu = (d.uv[0] - min_u) / span_u
            nv = (d.uv[1] - min_v) / span_v
            d.uv[0] = ru0 + nu * rw
            d.uv[1] = rv0 + nv * rh


def tri_count(obj):
    """Return exact triangulated polygon count of a mesh object."""
    return sum(max(1, len(p.vertices) - 2) for p in obj.data.polygons)


def make_lo_copy(hi_obj, target_ratio=0.15, collection=None):
    """Create `<name>_lo` LOD with ~15% triangles while keeping UVMap and materials."""
    lo_mesh = hi_obj.data.copy()
    lo_mesh.name = hi_obj.name + "_lo"
    lo_obj = bpy.data.objects.new(hi_obj.name + "_lo", lo_mesh)
    lo_obj.location = hi_obj.location.copy()
    if collection is None:
        collection = bpy.context.scene.collection
    collection.objects.link(lo_obj)

    bpy.ops.object.select_all(action="DESELECT")
    lo_obj.select_set(True)
    bpy.context.view_layer.objects.active = lo_obj

    # Decimate cleanly while preserving boundaries & UVs
    mod = lo_obj.modifiers.new("DecimateLO", "DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.ratio = target_ratio
    mod.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=mod.name)
    lo_obj.data.validate(verbose=False)

    return lo_obj
