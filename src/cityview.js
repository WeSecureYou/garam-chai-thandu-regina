// Occlusion in a level view through the current eye. Pitch and roll change which rays are
// on screen but never what blocks them. A column holds a solid vertical span of one wall,
// including its farthest depth. No GPU readback or decisions carried over from the last view.
import { Matrix4, Sphere } from 'three';

const N = 768, SCALE = N / 5, MID = N / 2, RANGE = 240;
const PAD = .75; // extra metres around silhouettes, including small animation and wind offsets
const { abs, min, max, ceil, floor } = Math;
const identity = new Matrix4();

export class CityView {
  constructor(group) {
    this.group = group;
    this.depth = new Float32Array(N);
    this.bottom = new Float32Array(N);
    this.top = new Float32Array(N);
    this.instance = new Matrix4();
    this.ball = new Sphere();
  }

  // Called from projectObject's finished list in vite.config.js, for the player camera only.
  // Keep the actual scene intact for the shadow map, mirrors, reflections and other players.
  filter(scene, camera, list, frustum) {
    if (this.group.parent !== scene || !this.group.visible || scene.overrideMaterial || camera.view?.enabled) return;
    const m = camera.matrixWorld.elements, len = Math.sqrt(m[8] * m[8] + m[10] * m[10]);
    if (len < .1 || camera.far < 600) return;
    this.x = m[12]; this.y = m[13]; this.z = m[14];
    this.fx = -m[8] / len; this.fz = -m[10] / len;
    const p = camera.projectionMatrix.elements;
    this.near = max(1, camera.near * (2 + abs(1 / p[0]) + abs(1 / p[5])));
    this.depth.fill(Infinity);
    const items = list.opaque;
    for (let i = 0; i < items.length; i++) {
      const o = items[i].object, lod = o.userData.lod;
      if (!lod?.e?.walls || !o.drawn || !o.frustumCulled || !o.matrixWorld.equals(identity) || o.geometry.drawRange.start || o.geometry.drawRange.count < lod.cut[0]) continue;
      const e = lod.e;
      if (e.lo[0] > this.x + RANGE || e.hi[0] < this.x - RANGE || e.lo[2] > this.z + RANGE || e.hi[2] < this.z - RANGE) continue;
      this.paint(e.walls);
    }
    this.trim(items, frustum);
    this.trim(list.transparent, frustum);
  }

  paint(w) {
    const { x, y, z, fx, fz, depth, bottom, top } = this;
    for (let i = 0; i < w.length; i += 6) {
      const ax = w[i] - x, az = w[i + 1] - z, bx = w[i + 2] - x, bz = w[i + 3] - z;
      const a = fx * ax + fz * az, b = fx * bx + fz * bz;
      if (min(a, b) <= this.near || max(a, b) > RANGE) continue;
      const l = MID + SCALE * (fx * az - fz * ax) / a, r = MID + SCALE * (fx * bz - fz * bx) / b;
      // The two triangles wind left to right on a front face. Only fill whole columns.
      const start = max(0, ceil(l + .25)), end = min(N, floor(r - .25));
      if (start >= end) continue;
      const low = w[i + 4] - y + .03, high = w[i + 5] - y - .03;
      // Reciprocal depth is linear across a wall. Intersect the spans at both ends of each column.
      const slope = (1 / b - 1 / a) / (r - l);
      let q = 1 / a + slope * (start - l);
      for (let j = start; j < end; j++, q += slope) {
        const far = min(q, q + slope), near = max(q, q + slope), d = 1 / far;
        if (d >= depth[j]) continue;
        depth[j] = d;
        bottom[j] = low * (low < 0 ? far : near);
        top[j] = high * (high > 0 ? far : near);
      }
    }
  }

  // Outer bounds of the object in the same coordinates. Keep wide and near objects, and
  // require coverage of every touched column with clearance at the sides, roof and ground.
  covered(x, y, z, w, h, l) {
    const { fx, fz } = this;
    x -= this.x; y -= this.y; z -= this.z;
    const d = fx * x + fz * z, extent = abs(fx) * w + abs(fz) * l, near = d - extent;
    if (near < 2) return false;
    const u = fx * z - fz * x, side = abs(fx) * l + abs(fz) * w, far = d + extent;
    const left = floor(MID + SCALE * (u - side) / (u < side ? near : far));
    const right = floor(MID + SCALE * (u + side) / (u > -side ? near : far));
    if (left < 0 || right >= N) return false;
    const low = (y - h) / (y < h ? near : far), high = (y + h) / (y > -h ? near : far);
    for (let i = left; i <= right; i++) {
      if (this.depth[i] + 1 >= near || this.bottom[i] >= low || this.top[i] <= high) return false;
    }
    return true;
  }

  hidden(o, g, frustum) {
    if (o.isInstancedMesh) {
      // Street props rewrite the CPU array over several frames while the GPU still draws
      // the last upload. Only test batches that publish all positions in one frame.
      if (!o.userData.cullInstances) return false;
      // A batch can straddle several streets. Stop on the first surviving instance, never
      // shorten the shared buffer (shadow and mirror passes need all the instances).
      if (!g.boundingSphere || o.count > 96 || !o.matrixWorld.equals(identity)) return false;
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, this.instance);
        const s = this.ball.copy(g.boundingSphere).applyMatrix4(this.instance), c = s.center;
        s.radius += PAD;
        if (frustum.intersectsSphere(s) && !this.covered(c.x, c.y, c.z, s.radius, s.radius, s.radius)) return false;
      }
      return true;
    }
    const box = g.boundingBox;
    if (box && o.matrixWorld.equals(identity)) {
      // Long, low blocks have very loose bounding spheres.
      if (!frustum.intersectsBox(box)) return true;
      const a = box.min, b = box.max;
      return this.covered((a.x + b.x) * .5, (a.y + b.y) * .5, (a.z + b.z) * .5,
        (b.x - a.x) * .5 + PAD, (b.y - a.y) * .5 + PAD, (b.z - a.z) * .5 + PAD);
    }
    if (!g.boundingSphere) return false;
    const s = this.ball.copy(g.boundingSphere).applyMatrix4(o.matrixWorld), c = s.center, r = s.radius + PAD;
    return this.covered(c.x, c.y, c.z, r, r, r);
  }

  trim(items, frustum) {
    let n = 0;
    for (let i = 0; i < items.length; i++) {
      const item = items[i], o = item.object, m = item.material;
      if (o.isMesh && o.drawn && (o.frustumCulled || o.userData.cullInstances) && !o.isSkinnedMesh && !o.isBatchedMesh &&
          m.depthTest && !m.isShaderMaterial && !m.stencilWrite && !o.morphTargetInfluences && this.hidden(o, item.geometry, frustum)) continue;
      items[n++] = item;
    }
    items.length = n;
  }
}
