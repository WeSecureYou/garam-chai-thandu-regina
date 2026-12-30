// Snowed-in parked cars: three body shapes as cheap instanced meshes. Getting into one swaps it for a real vehicle.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
const paint = (g, hex) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); const c = new THREE.Color(hex), N = n.attributes.position.count, a = new Float32Array(N * 3); for (let i = 0; i < N; i++) c.toArray(a, i * 3); n.setAttribute('color', new THREE.BufferAttribute(a, 3)); return n; };
// skin over a row of cross sections, each [z, [x, y, x, y ...]] running from the left sill over the top to the right sill
const loft = (rows, hex, crease = .55) => { const p = [], ix = [], n = rows[0][1].length / 2; for (const [z, q] of rows) for (let i = 0; i < n; i++) p.push(q[i * 2], q[i * 2 + 1], z); for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + (i + 1) % n, c = a + n, d = b + n; ix.push(a, c, b, b, c, d); } for (let i = 1; i < n - 1; i++) { ix.push(0, i, i + 1); const s = (rows.length - 1) * n; ix.push(s, s + i + 1, s + i); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return paint(toCreasedNormals(g, crease), hex); };
const box = (w, h, d, x, y, z, hex) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex);
const wheel = (x, z, r) => [paint(new THREE.CylinderGeometry(r, r, .22, 14).rotateZ(Math.PI / 2).translate(x, r, z), '#17181a'), paint(new THREE.CylinderGeometry(r * .56, r * .56, .235, 10).rotateZ(Math.PI / 2).translate(x, r, z), '#777c82')];
const mirror = h => { const o = [...h]; for (let i = h.length - 2; i >= 0; i -= 2) o.push(-h[i], h[i + 1]); return o; };
const low = (w, y0, y1) => mirror([-w * .9, y0, -w, y0 + .16, -w, y0 + (y1 - y0) * .62, -w * .93, y1 - .05, -w * .82, y1]);
const cab = (w, y0, hw, y1) => mirror([-w, y0, -hw, y1 - .07, -hw * .86, y1]);
const pad = (w, y, t) => mirror([-w, y, -w * .9, y + t * .75, -w * .6, y + t]);
// door pillar: the cabin section at z, drawn a touch larger in dark trim
const ring = (s, z, d) => { const g = s.glass; let i = 0; while (i < g.length - 2 && g[i + 1][0] > z) i++; const at = q => { const t = (g[i][0] - q) / (g[i][0] - g[i + 1][0]); return [q, cab(...[1, 2, 3, 4].map(k => g[i][k] + (g[i + 1][k] - g[i][k]) * t + (k === 2 ? 0 : .012)))]; }; return [loft([at(z - d / 2), at(z + d / 2)], '#1d2026')]; };
const SHAPES = {
  sedan: { len: 4.45, w: .88, r: .33, ax: [1.35, -1.32], body: [[2.22, .7, .34, .6], [2.05, .82, .26, .74], [1.5, .88, .22, .86], [.95, .88, .2, .95], [-1.45, .88, .2, .98], [-2.02, .84, .26, .97], [-2.22, .74, .36, .84]], glass: [[1.0, .74, .93, .7, .97], [.28, .77, .94, .6, 1.42], [-.95, .77, .96, .6, 1.44], [-1.72, .72, .96, .68, .99]], top: [[.3, .56, 1.4], [-.3, .57, 1.455], [-.98, .56, 1.42]], hood: [[2.02, .66, .72], [1.45, .72, .845], [1.02, .7, .94]], boot: [[-1.7, .66, .965], [-2.12, .64, .9]] },
  suv: { len: 4.4, w: .92, r: .37, ax: [1.34, -1.32], body: [[2.2, .76, .44, .84], [2.05, .87, .34, .97], [1.4, .92, .3, 1.07], [.95, .92, .28, 1.12], [-1.9, .92, .28, 1.14], [-2.2, .86, .38, 1.1]], glass: [[1.05, .8, 1.1, .76, 1.14], [.5, .83, 1.11, .68, 1.72], [-1.85, .83, 1.12, .68, 1.74], [-2.14, .78, 1.1, .7, 1.2]], top: [[.52, .64, 1.7], [-.6, .65, 1.765], [-1.9, .63, 1.72]], hood: [[2.02, .7, .955], [1.4, .76, 1.055], [1.06, .74, 1.105]] },
  pickup: { len: 5.2, w: .95, r: .39, ax: [1.62, -1.55], body: [[2.6, .8, .48, .92], [2.42, .91, .38, 1.04], [1.6, .95, .34, 1.12], [-2.5, .95, .36, 1.14], [-2.6, .9, .44, 1.12]], glass: [[1.3, .82, 1.1, .78, 1.14], [.78, .85, 1.11, .7, 1.76], [-.52, .85, 1.12, .7, 1.77], [-.7, .83, 1.12, .76, 1.2]], top: [[.8, .66, 1.74], [.1, .67, 1.795], [-.56, .65, 1.75]], hood: [[2.4, .74, 1.02], [1.6, .79, 1.105], [1.3, .77, 1.125]], boot: [[-.8, .8, 1.13], [-1.6, .82, 1.2], [-2.48, .8, 1.13]] } };
export const KINDS = { sedan: 'sedan', suv: 'suv', pickup: 'pickup' };
export const PAINT = ['#d8dbdc', '#a6abb0', '#676d73', '#33373d', '#121519', '#5c1b19', '#1c2c44', '#2f4036', '#6e6253', '#2a4a68'];
export function parkedShapes() { const out = {}; for (const [id, s] of Object.entries(SHAPES)) { const f = s.len / 2;
  const body = mergeGeometries([loft(s.body.map(([z, w, a, b]) => [z, low(w, a, b)]).reverse(), '#ffffff'), loft(s.glass.map(([z, w, a, h, b]) => [z, cab(w, a, h, b)]).reverse(), '#20262c', .9), ...s.ax.flatMap(z => [-1, 1].flatMap(x => wheel(x * (s.w - .09), z, s.r))), ...ring(s, s.glass[1][0] - (id === 'pickup' ? .75 : .62), .075), ...(id === 'pickup' ? [] : ring(s, s.glass[2][0] + .42, .075)),
    box(s.w * 1.72, .15, .12, 0, s.body[0][2] + .1, f + .01, '#25272a'), box(s.w * 1.72, .15, .12, 0, s.body.at(-1)[2] + .06, -f - .01, '#25272a'), box(s.w * .72, .13, .05, 0, s.body[0][3] - .12, f + .005, '#1b1d20'), box(.3, .13, .03, 0, s.body.at(-1)[3] - .22, -f - .01, '#dfe6dc'),
    ...[-1, 1].flatMap(x => [box(.34, .13, .09, x * s.w * .64, s.body[0][3] - .12, f - .01, '#ffffff'), box(.24, .18, .09, x * s.w * .72, s.body.at(-1)[3] - .16, -f + .01, '#b3170e'), box(.16, .11, .12, x * (s.w + .05), s.glass[0][2] + .1, s.glass[0][0] - .32, '#222529'), box(.012, .035, .16, x * (s.w + .004), s.body[2][3] - .14, -.2, '#2a2c2f'), box(.01, .5, .014, x * (s.w + .002), s.body[2][2] + .34, .42, '#1c1e20'), box(.01, .5, .014, x * (s.w + .002), s.body[2][2] + .34, -.42, '#1c1e20')])]);
  const snow = mergeGeometries([['top', .13], ['hood', .07], ['boot', .08]].filter(q => s[q[0]]).map(([k, t]) => loft(s[k].map(([z, w, y]) => [z, pad(w, y - .02, t)]).reverse(), '#ffffff', 1.4)));
  out[id] = { body, snow }; } return out; }

// Snow lying on a car: a smooth blanket over a height map of the model, so it fits every skin and has no ragged triangle edges.
// Where the metal is steep the blanket dips just under it, which cuts a soft edge; glass gets only a thin dusting.
export function snowFrom(src, cell = .075) {
  const P = src.attributes.position, I = src.index, n = I ? I.count : P.count;
  src.computeBoundingBox(); const bb = src.boundingBox, floor = bb.min.y + (bb.max.y - bb.min.y) * .46;
  const W = Math.ceil((bb.max.x - bb.min.x) / cell) + 1, D = Math.ceil((bb.max.z - bb.min.z) / cell) + 1, H = new Float32Array(W * D).fill(-1e9);
  const q = [0, 0, 0].map(() => new THREE.Vector3());
  for (let k = 0; k + 2 < n; k += 3) {
    q.forEach((v, j) => v.fromBufferAttribute(P, I ? I.getX(k + j) : k + j));
    const [a, b, c] = q, det = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z); if (Math.abs(det) < 1e-9) continue;
    const i0 = Math.max(0, Math.ceil((Math.min(a.x, b.x, c.x) - bb.min.x) / cell)), i1 = Math.floor((Math.max(a.x, b.x, c.x) - bb.min.x) / cell);
    const j0 = Math.max(0, Math.ceil((Math.min(a.z, b.z, c.z) - bb.min.z) / cell)), j1 = Math.floor((Math.max(a.z, b.z, c.z) - bb.min.z) / cell);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = bb.min.x + i * cell, z = bb.min.z + j * cell;
      const u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / det, v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / det, w = 1 - u - v;
      if (u < -.01 || v < -.01 || w < -.01) continue;
      const y = u * a.y + v * b.y + w * c.y; if (y > H[j * W + i]) H[j * W + i] = y;
    }
  }
  const at = (i, j) => i < 0 || j < 0 || i >= W || j >= D ? -1e9 : H[j * W + i];
  let T = new Float32Array(W * D);
  const sideDrop = new Uint8Array(W * D);
  const sideLimit = cell * 0.65, zLimit = cell * 1.6;
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, h = at(i, j); if (h < floor) continue;
    // slope from the neighbours; reject steep lateral drops strictly so snow never drapes over open side glass or pillars
    let gx = 0, gz = 0, edge = 0, sdrop = 0;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const o = at(i + di, j + dj), d = o - h;
      if (o < floor || (di ? d < -sideLimit : d < -zLimit)) { edge = 1; if (di) sdrop = 1; }
      else if (di) { gx = Math.max(gx, Math.abs(d)); if (Math.abs(d) > cell * 0.90) sdrop = 1; }
      else gz = Math.max(gz, Math.abs(d));
    }
    sideDrop[k] = sdrop;
    const ny = 1 / Math.hypot(1, gx / cell, gz / cell), flat = THREE.MathUtils.smoothstep(ny, .72, .94);
    T[k] = edge || sdrop ? 0 : flat;
  }
  const allowed = new Uint8Array(W * D);
  for (let k = 0; k < W * D; k++) allowed[k] = T[k] > 0.01 ? 1 : 0;
  for (let pass = 0; pass < 3; pass++) { // round the blanket off without bleeding past roof rails or window openings
    const o = T.slice();
    for (let j = 1; j < D - 1; j++) for (let i = 1; i < W - 1; i++) {
      const k = j * W + i;
      if (allowed[k]) o[k] = (T[k] * 4 + (T[k - 1] + T[k + 1] + T[k - W] + T[k + W]) * 2 + T[k - W - 1] + T[k - W + 1] + T[k + W - 1] + T[k + W + 1]) / 16;
    }
    T = o;
  }
  // Build safe quads first so we know the exact topological boundary ring of the emitted pillow.
  // Pinning every boundary vertex to T=0 guarantees the snow meets the metal on all sides with zero gap.
  const rawActive = [], maxStep = Math.max(.085, cell * 1.15);
  for (let j = 0; j + 1 < D; j++) for (let i = 0; i + 1 < W; i++) {
    const k = j * W + i, c = [k, k + W, k + 1, k + W + 1];
    if (c.some(v => H[v] < floor || sideDrop[v])) continue;
    const hs = c.map(v => H[v]); if (Math.max(...hs) - Math.min(...hs) > maxStep || Math.max(...c.map(v => T[v])) < .08) continue;
    rawActive.push(c);
  }
  // Drop small detached islands on near meshes (e.g. pickup cab-to-toolbox bridge ear & tiny tailgate slivers).
  let active = rawActive;
  if (cell < 0.12 && rawActive.length > 100) {
    const par = new Int32Array(W * D); for (let i = 0; i < par.length; i++) par[i] = i;
    const find = x => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; };
    const union = (a, b) => { a = find(a); b = find(b); if (a !== b) par[a] = b; };
    for (const [a, b, d, e] of rawActive) { union(a, b); union(a, d); union(a, e); }
    const sz = new Map();
    for (const c of rawActive) { const r = find(c[0]); sz.set(r, (sz.get(r) || 0) + 1); }
    active = rawActive.filter(c => sz.get(find(c[0])) >= 100);
  }
  const edgeCnt = new Map(), ek = (u, v) => u < v ? u * W * D + v : v * W * D + u;
  const nbrs = new Map(), addNbr = (u, v) => { let s = nbrs.get(u); if (!s) nbrs.set(u, s = new Set()); s.add(v); };
  for (const [a, b, d, e] of active) {
    for (const [u, v] of [[a, b], [b, d], [d, a], [d, b], [b, e], [e, d]]) {
      const key = ek(u, v);
      edgeCnt.set(key, (edgeCnt.get(key) || 0) + 1);
      addNbr(u, v); addNbr(v, u);
    }
  }
  const isBound = new Uint8Array(W * D), bNbr = new Map();
  for (const [key, cnt] of edgeCnt) {
    if (cnt !== 1) continue;
    const u = Math.floor(key / (W * D)), v = key % (W * D);
    isBound[u] = isBound[v] = 1;
    let su = bNbr.get(u); if (!su) bNbr.set(u, su = []); su.push(v);
    let sv = bNbr.get(v); if (!sv) bNbr.set(v, sv = []); sv.push(u);
  }
  // Drop isolated tiny spike quads that leave degenerate boundary vertices, keeping only real pillows.
  for (let k = 0; k < W * D; k++) if (isBound[k]) T[k] = 0;
  // Soften the slope just inside the pinned rim so the pillow rounds smoothly down to zero like real snow.
  const used = new Uint8Array(W * D);
  for (const c of active) for (const v of c) used[v] = 1;
  for (let pass = 0; pass < 2; pass++) {
    const o = T.slice();
    for (let k = 0; k < W * D; k++) {
      if (!used[k] || isBound[k]) continue;
      const ns = nbrs.get(k); if (!ns) continue;
      let sum = T[k] * 2, w = 2;
      for (const n of ns) { sum += T[n]; w += 1; }
      o[k] = sum / w;
    }
    T = o;
  }
  // Smooth the outer rim curve tangentially (never expanding onto side glass) and resample H so it stays flush on the metal.
  const vx = new Float32Array(W * D), vz = new Float32Array(W * D), vh = new Float32Array(W * D);
  for (let k = 0; k < W * D; k++) {
    const i = k % W, j = (k / W) | 0;
    vx[k] = bb.min.x + i * cell; vz[k] = bb.min.z + j * cell; vh[k] = H[k];
  }
  const sampleH = (x, z, fallback) => {
    const fx = (x - bb.min.x) / cell, fz = (z - bb.min.z) / cell;
    const i0 = Math.floor(fx), j0 = Math.floor(fz), tx = fx - i0, tz = fz - j0;
    if (i0 < 0 || j0 < 0 || i0 + 1 >= W || j0 + 1 >= D) return fallback;
    const h00 = H[j0 * W + i0], h10 = H[j0 * W + i0 + 1], h01 = H[(j0 + 1) * W + i0], h11 = H[(j0 + 1) * W + i0 + 1];
    if (h00 < floor || h10 < floor || h01 < floor || h11 < floor) return fallback;
    return (h00 * (1 - tx) + h10 * tx) * (1 - tz) + (h01 * (1 - tx) + h11 * tx) * tz;
  };
  for (let pass = 0; pass < (cell < 0.12 ? 2 : 0); pass++) {
    const nx = vx.slice(), nz = vz.slice();
    for (const [k, bs] of bNbr) {
      if (bs.length !== 2) continue;
      const [u, v] = bs;
      const cx = (vx[u] + vx[v]) * 0.5, cz = (vz[u] + vz[v]) * 0.5;
      // Blend toward midpoint only when moving slightly inward/tangentially (no outward flare past the roof rail)
      const mx = vx[k] * 0.5 + cx * 0.5, mz = vz[k] * 0.5 + cz * 0.5;
      if (Math.abs(mx) > Math.abs(vx[k]) + 0.002) continue;
      const nh = sampleH(mx, mz, -1e9);
      if (nh < floor || Math.abs(nh - H[k]) > maxStep * 0.5) continue;
      nx[k] = mx; nz[k] = mz; vh[k] = nh;
    }
    vx.set(nx); vz.set(nz);
  }
  const pos = [], lie = [], idx = [], id = new Int32Array(W * D).fill(-1);
  // Boundary vertices lie right on the metal (slight lift avoids z-fighting and convex far-chord poke-through).
  const rimLift = cell < 0.12 ? .004 : .008;
  const vert = k => {
    if (id[k] < 0) {
      const x = vx[k], z = vz[k], t = T[k];
      const lump = Math.sin(x * 9.1 + z * 4.3) * Math.sin(z * 7.7 - x * 3.1);
      const crumb = Math.sin(x * 23.3 - z * 17.9) * Math.sin(z * 29.1 + x * 11.7);
      const h = vh[k] + (isBound[k] ? rimLift : rimLift + .002 + t * (.115 + .028 * lump + .008 * crumb));
      id[k] = pos.length / 3;
      pos.push(x, h, z);
      lie.push(1 + t);
    }
    return id[k];
  };
  for (const c of active) {
    const [a, b, d, e] = c.map(vert);
    idx.push(a, b, d, d, b, e);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aLie', new THREE.Float32BufferAttribute(lie, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
