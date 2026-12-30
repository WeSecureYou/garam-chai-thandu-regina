// Buildings carry every ledge, pipe and window bar, but from far away nobody can see them. The triangles of a block are
// sorted by size, so a mesh far off simply draws the first part of its list: walls and roofs, without the small things.
// Dense blocks are cut into squares, so what stands behind you or far down the road is not drawn at all.
import * as THREE from 'three';
import { LEAN, leanGeo } from './lean.js';

// what add() needs to know about a mesh: P positions, I triangles. Plain numbers, so the background builder can do it too.
export function sortBlocks(P, I, cell = 0, tags) {
  const N = I.length / 3, key = new Int32Array(N), bins = new Map();
  for (let t = 0; t < N; t++) {
    const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, s = Math.sqrt(x * x + y * y + z * z);
    const l = s >= AREA[0] ? 0 : s >= AREA[1] ? 1 : s >= AREA[2] ? 2 : 3, k = cell ? (Math.floor((P[a] + P[b] + P[c]) / 3 / cell) + 512) * 1024 + Math.floor((P[a + 2] + P[b + 2] + P[c + 2]) / 3 / cell) + 512 : 0; key[t] = k * 4 + l; const q = bins.get(k); if (q) q[l]++; else { const n = [0, 0, 0, 0]; n[l]++; bins.set(k, n); }
  }
  const at = new Map(); for (const [k, n] of bins) { const ix = new Uint32Array((n[0] + n[1] + n[2] + n[3]) * 3), o = [0, n[0], n[0] + n[1], n[0] + n[1] + n[2]]; at.set(k, { ix, o, n, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }); }
  for (let t = 0; t < N; t++) { const l = key[t] & 3, e = at.get(key[t] >> 2), w = e.o[l]++ * 3; for (let j = 0; j < 3; j++) { const v = e.ix[w + j] = I[t * 3 + j]; for (let d = 0; d < 3; d++) { const p = P[v * 3 + d]; if (p < e.lo[d]) e.lo[d] = p; if (p > e.hi[d]) e.hi[d] = p; } } }
  // Keep only complete vertical GB.wall quads in the coarsest cut. A door, a wall split between
  // cells, or a missing detail level must never count as solid. Do this before leanGeo drops P.
  if (tags) for (const e of at.values()) {
    const ix = e.ix, walls = [];
    for (let i = 0; i + 5 < e.n[0] * 3; i += 3) {
      if (ix[i] !== ix[i + 3] || ix[i + 2] !== ix[i + 4]) continue;
      const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, d = ix[i + 5] * 3;
      if (P[c + 1] <= P[a + 1] || P[a + 1] !== P[b + 1] || P[c + 1] !== P[d + 1] ||
          P[a] !== P[d] || P[a + 2] !== P[d + 2] || P[b] !== P[c] || P[b + 2] !== P[c + 2]) continue;
      const t = tags[a + 2]; // exclude cutout ads and seasonal faces hidden by the vertex shader
      if (t >= 21.5 || t % 1 > .19 || t !== tags[b + 2] || t !== tags[c + 2] || t !== tags[d + 2]) continue;
      if ((P[b] - P[a]) ** 2 + (P[b + 2] - P[a + 2]) ** 2 < 9) continue;
      // Join stacked courses (foundation, siding, eaves) only on an exact shared edge.
      const j = walls.length - 6;
      if (j >= 0 && walls[j] === P[a] && walls[j + 1] === P[a + 2] && walls[j + 2] === P[b] &&
          walls[j + 3] === P[b + 2] && walls[j + 5] === P[a + 1]) walls[j + 5] = P[c + 1];
      else walls.push(P[a], P[a + 2], P[b], P[b + 2], P[a + 1], P[c + 1]);
    }
    let n = 0;
    for (let j = 0; j < walls.length; j += 6) if (walls[j + 5] - walls[j + 4] >= 2) {
      for (let d = 0; d < 6; d++) walls[n++] = walls[j + d];
    }
    if (n) { walls.length = n; e.walls = new Float32Array(walls); }
  }
  return [...at.values()];
}
// split only very dense squares: each piece costs a draw call per pass. Phones keep the finer cut, so they draw no more than before
export const cellFor = n => n > (LEAN ? 150000 : 700000) ? 125 : 0;
const AREA = [2.6, .7, .15], REACH = LEAN ? [240, 105, 38] : [430, 185, 68]; // metres up to which each next size is drawn
// window bars and pipes are too fine for the shadow picture, so they are left out of it
function thin() { const l = this.userData.lod, r = this.geometry.drawRange; l.full = r.count; r.count = Math.min(r.count, l.cut[2]); }
function whole() { this.geometry.drawRange.count = this.userData.lod.full; }
export class Lod {
  constructor(clusters = false) { this.clusters = clusters; this.list = []; this.n = 0; this.far = 1; }
  // cell: size of the squares in metres (0 = keep in one piece). The pieces share one vertex buffer.
  add(geo, mat, parent, cell = 0, bins = null) {
    const out = [];
    for (const e of bins || sortBlocks(geo.attributes.position.array, geo.index.array, cell, geo.attributes.aT?.array)) {
      const g = new THREE.BufferGeometry(); for (const n in geo.attributes) g.setAttribute(n, geo.attributes[n]); g.setIndex(new THREE.BufferAttribute(e.ix, 1));
      g.boundingBox = new THREE.Box3(new THREE.Vector3(...e.lo), new THREE.Vector3(...e.hi)); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); leanGeo(g);
      const m = new THREE.Mesh(g, mat), n = e.n; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.lod = { e, cut: [n[0] * 3, (n[0] + n[1]) * 3, (n[0] + n[1] + n[2]) * 3, Infinity] }; delete e.ix; g.setDrawRange(0, m.userData.lod.cut[1]); m.onBeforeShadow = thin; m.onAfterShadow = whole; parent.add(m); this.list.push(m); out.push(m);
      if (this.clusters) m.cityClusters = e.bounds || clusterBounds(g.attributes.position.array, g.index.array);
    }
    this.now = true; return out;
  }
  drop(m) { const i = this.list.indexOf(m); if (i >= 0) { this.list[i] = this.list.at(-1); this.list.pop(); } }
  update(x, z) {
    if (this.n++ % 8 && !this.now) return; this.now = false; const f = this.far;
    for (const m of this.list) { const { e, cut } = m.userData.lod, dx = Math.max(e.lo[0] - x, 0, x - e.hi[0]), dz = Math.max(e.lo[2] - z, 0, z - e.hi[2]), d = Math.hypot(dx, dz) / f; m.geometry.drawRange.count = d < REACH[2] ? Infinity : cut[d < REACH[1] ? 2 : d < REACH[0] ? 1 : 0]; }
  }
}

// CPU adaptation of the bounded cluster selection in CoveRT / ThreeRT virtual geometry (MIT,
// © 2026 CoveRT contributors and Meshy LLC, see public/models/CREDITS.md). Keep our size bands,
// one index buffer and the existing shaders. Larger runs than GPU meshlets keep JS work bounded.
const MIN_INDICES = 8000 * 3, STRIDE = 256 * 3;
// Keep the existing index order. Within each size band, neighbours usually belong to the same
// building. Scan once in the worker (or here for the initial city), before leanGeo drops the arrays.
export function clusterBounds(P, ix) {
  if (ix.length < MIN_INDICES) return null;
  const b = new Float32Array(6 * Math.ceil(ix.length / STRIDE));
  for (let i = 0, k = 0; i < ix.length; i += STRIDE, k += 6) {
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    const end = Math.min(ix.length, i + STRIDE);
    for (let j = i; j < end; j++) {
      const v = ix[j] * 3, x = P[v], y = P[v + 1], z = P[v + 2];
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); z0 = Math.min(z0, z);
      x1 = Math.max(x1, x); y1 = Math.max(y1, y); z1 = Math.max(z1, z);
    }
    b[k] = x0; b[k + 1] = y0; b[k + 2] = z0;
    b[k + 3] = x1; b[k + 4] = y1; b[k + 5] = z1;
  }
  return b;
}

export function installBlockClusters(game) {
  const r = game.r;
  if (!r.extensions.has('WEBGL_multi_draw')) return false;
  const frustum = new THREE.Frustum(), matrix = new THREE.Matrix4(), box = new THREE.Box3();
  const ranges = { starts: new Int32Array(0), counts: new Int32Array(0), length: 0 };
  // Called only for ordinary indexed block meshes after Three binds the VAO and clips drawRange.
  // Reflection and mirror cameras retain their own unmodified draws. A shadow picture leaves out the runs outside the light's
  // box and nothing else, so it stays the same.
  r.blockRanges = (mesh, camera, count) => {
    if (game.dial?.clusters === false || game.set?.q === 'low' || count < MIN_INDICES) return null;
    const sun = camera === game.sky?.sun.shadow.camera || camera === game.sky?.cascade.light.shadow.camera;
    if (sun ? r.shortlist?.shadows === false : camera !== game.cam) return null;
    const b = mesh.cityClusters, cut = mesh.userData.lod.cut;
    if (ranges.starts.length < b.length / 6) {
      ranges.starts = new Int32Array(b.length / 6);
      ranges.counts = new Int32Array(b.length / 6);
    }
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld));
    const near = frustum.planes[5], focal = r.inner * camera.projectionMatrix.elements[5] * .5;
    const { starts, counts } = ranges;
    let n = 0, last = -1;
    for (let i = 0, k = 0; i < count; i += STRIDE, k += 6) {
      box.min.fromArray(b, k); box.max.fromArray(b, k + 3);
      box.expandByScalar(.1);
      if (!frustum.intersectsBox(box)) continue;
      // The parent drawRange caps detail. Thin a band further only when even its largest triangle
      // projects to roughly half a pixel at the nearest corner. Runs crossing a cut use the coarser band.
      if (!sun && i >= cut[0]) {
        const v = near.normal, a = box.min, h = box.max;
        const depth = near.constant + v.x * (v.x > 0 ? a.x : h.x) + v.y * (v.y > 0 ? a.y : h.y) + v.z * (v.z > 0 ? a.z : h.z);
        const area = AREA[i >= cut[2] ? 2 : i >= cut[1] ? 1 : 0];
        if (depth > focal * Math.sqrt(area)) continue;
      }
      const end = Math.min(i + STRIDE, count);
      if (last === i) counts[n - 1] += end - i;
      else { starts[n] = i * 4; counts[n++] = end - i; } // block indices are always Uint32
      last = end;
    }
    if (n === 1 && counts[0] === count) return null;
    ranges.length = n;
    return ranges;
  };
  return true;
}
