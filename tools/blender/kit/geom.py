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
        self.keep = self.bm.faces.layers.int.new("keep")  # flat or thin parts the far copy must not thin out
        self.mats = []
        self.mat_idx = {}

    def hold(self, faces):
        for f in faces:
            f[self.keep] = 1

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
        self.hold(faces)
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
        self.hold([f])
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
        if depth > 0.5:
            self.hold(faces)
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
        if not isinstance(radius, (list, tuple)) and radius >= 0.013:
            self.hold(faces)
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
        self.hold(faces)
        return faces

    def spoked_wheel(self, radius, width=0.05, spokes=10, loc=(0, 0, 0), rot=(0, 0, 0), tire_mat=None, rim_mat=None):
        """Detailed spoked wheel (axis along X by default before rot)."""
        first = len(self.bm.faces)
        m = Matrix.Translation(loc) @ Matrix.Rotation(rot[2], 4, "Z") @ Matrix.Rotation(rot[1], 4, "Y") @ Matrix.Rotation(rot[0], 4, "X")
        # Outer rim ring via tube circle
        n_ring = 14
        ring_pts = []
        for k in range(n_ring + 1):
            a = k / n_ring * math.tau
            ring_pts.append(m @ Vector((0, math.cos(a) * radius, math.sin(a) * radius)))
        self.tube(ring_pts, radius=width * 0.5, segs=5, mat=tire_mat, closed_ends=False)
        # Hub
        self.cyl(0.038, 0.038, width * 1.6, segs=10, loc=loc, rot=(rot[0], rot[1] + math.pi * 0.5, rot[2]), mat=rim_mat)
        # Spokes
        for k in range(spokes):
            a = k / spokes * math.tau
            p0 = m @ Vector((0, 0, 0))
            p1 = m @ Vector((0, math.cos(a) * (radius - width * 0.35), math.sin(a) * (radius - width * 0.35)))
            self.tube([p0, p1], radius=0.008, segs=4, mat=rim_mat, closed_ends=False)
        self.bm.faces.ensure_lookup_table()
        self.hold([self.bm.faces[i] for i in range(first, len(self.bm.faces))])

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

    def tri(self, a, b, c, mat=None):
        f = self.bm.faces.new([self.bm.verts.new(Vector(p)) for p in (a, b, c)])
        self._tag([f], self.mat(mat))
        self.hold([f])

    def drape(self, x, y, turn, top, drop, w, mat, border):
        """Hanging saree: gathered at the rail, pleats opening downwards, a gold border at the hem."""
        c, s = math.cos(turn), math.sin(turn)
        levels = [(0.0, 0.55, 0.006), (0.3, 0.85, 0.022), (0.78, 1.0, 0.035), (0.86, 1.02, 0.036), (0.93, 1.03, 0.038), (1.0, 1.04, 0.04)]
        rows = []
        for f, wide, pleat in levels:
            row = []
            for i in range(9):
                u, d = (i / 8 - 0.5) * w * wide, (pleat if i % 2 else -pleat)
                row.append(self.bm.verts.new((x + u * c - d * s, y + u * s + d * c, top - drop * f - (0.015 if f == 1.0 and i % 2 else 0))))
            rows.append(row)
        for j in range(5):
            self._tag([self.bm.faces.new((rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i])) for i in range(8)], self.mat(border if j in (2, 4) else mat))
        self.hold([f for row in rows for v in row for f in v.link_faces])

    def canopy(self, w, y0, y1, z0, z1, mats, cols=9, sag=0.08, valance=0.18, rows=4):
        """Sagging striped cloth from edge y0,z0 to edge y1,z1: one material per stripe, scalloped flaps on both edges."""
        def pt(u, v):
            belly = math.sin(v * math.pi) * sag + abs(math.sin(u * math.pi * 3)) * sag * 0.45
            return Vector(((u - 0.5) * w, y0 + (y1 - y0) * v, z0 + (z1 - z0) * v - belly))
        for i in range(cols):
            m = self.mat(mats[i % len(mats)])
            us = (i / cols, (i + 0.5) / cols, (i + 1) / cols)
            grid = [[self.bm.verts.new(pt(u, j / rows)) for u in us] for j in range(rows + 1)]
            faces = [self.bm.faces.new((grid[j][k], grid[j][k + 1], grid[j + 1][k + 1], grid[j + 1][k])) for j in range(rows) for k in range(2)]
            if valance:
                for j in (0, rows):
                    low = [self.bm.verts.new(grid[j][k].co + Vector((0, 0, -valance * (1.0 if k == 1 else 0.62)))) for k in range(3)]
                    faces += [self.bm.faces.new((grid[j][k], grid[j][k + 1], low[k + 1], low[k])) for k in range(2)]
            self._tag(faces, m, smooth=True)
            self.hold(faces)

    def umbrella(self, r, z, drop, mats, gores=12, loc=(0, 0), valance=0.14):
        """Market umbrella: gores in turn colours, ribs sagging between, hanging edge."""
        cx, cy = loc
        def at(a, f, dz=0.0):
            return (cx + math.cos(a) * r * f, cy + math.sin(a) * r * f, z - drop * f * f + dz)
        for i in range(gores):
            m = self.mat(mats[i % len(mats)])
            a0, a1 = i / gores * math.tau, (i + 1) / gores * math.tau
            am = (a0 + a1) / 2
            top = self.bm.verts.new((cx, cy, z))
            mid = [self.bm.verts.new(at(a, 0.55, d)) for a, d in ((a0, 0), (am, -0.03), (a1, 0))]
            rim = [self.bm.verts.new(at(a, f, d)) for a, f, d in ((a0, 1.0, 0), (am, 0.95, -0.03), (a1, 1.0, 0))]
            low = [self.bm.verts.new(v.co + Vector((0, 0, -valance * (1.0 if k == 1 else 0.6)))) for k, v in enumerate(rim)]
            faces = [self.bm.faces.new((top, mid[0], mid[1])), self.bm.faces.new((top, mid[1], mid[2]))]
            for k in range(2):
                faces += [self.bm.faces.new((mid[k], rim[k], rim[k + 1], mid[k + 1])), self.bm.faces.new((rim[k], low[k], low[k + 1], rim[k + 1]))]
            self._tag(faces, m, smooth=True)
            self.hold(faces)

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
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.003, area_weight=0.5, correct_aspect=True)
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


def _only(mesh, keep):
    """Cut a mesh down to the faces flagged keep (or to the others)."""
    bm = bmesh.new()
    bm.from_mesh(mesh)
    layer = bm.faces.layers.int.get("keep")
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if bool(f[layer]) != keep], context="FACES")
    bm.to_mesh(mesh)
    bm.free()


def make_lo_copy(hi_obj, target_ratio=0.15, collection=None, held=False):
    """Create `<name>_lo` LOD with ~15% triangles while keeping UVMap and materials."""
    lo_mesh = hi_obj.data.copy()
    target_ratio = 1.0 if tri_count(hi_obj) < 60 else target_ratio
    lo_mesh.name = hi_obj.name + "_lo"
    lo_obj = bpy.data.objects.new(hi_obj.name + "_lo", lo_mesh)
    lo_obj.location = hi_obj.location.copy()
    if collection is None:
        collection = bpy.context.scene.collection
    collection.objects.link(lo_obj)

    if held:
        solid = hi_obj.data.copy()
        _only(solid, True)
        _only(lo_mesh, False)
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
    if held:
        bm = bmesh.new()
        bm.from_mesh(lo_obj.data)
        bm.from_mesh(solid)
        bm.to_mesh(lo_obj.data)
        bm.free()
        bpy.data.meshes.remove(solid)

    return lo_obj
