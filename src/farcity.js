// The city beyond the streets that are drawn in full. Until now it ended there: a tower or the Legislative Building
// further off stood alone on bare snow. Every square further out gets its real houses and blocks as plain solids (walls,
// roof, a few panes that light up) in the same colours as the full ones, and gives way to them when they are built.
// One mesh per square and one shader, the city's own. No shadows: they would be thinner than a pixel.
import * as THREE from 'three';
import { L } from './citytex.js';
import { styled } from './glazing.js';
import { LEAN } from './lean.js';
import { LITE } from './power.js';
import { GB, TILE, CTX, hash, obb, houseSkin, blockSkin } from './world.js';
import { keyOf, farLandmark } from './landmarks.js';

const SNOW = [.93, .955, 1], TRIM = [.89, .87, .83], WHITE = [1, 1, 1], PALE = [.9, .81, .64];
const STONY = new Set(['legis', 'casino', 'canadalife', 'cityhall', 'avord', 'leader', 'dominion', 'museum', 'hotelsask', 'saskpower', 'delta', 'archertower', 'conexus']); // landmarks of pale stone; the others keep the colour of the open map
export const farReach = view => LITE > 1 ? 0 : view > 900 ? 2100 : view > 600 ? 1700 : view > 400 ? 1150 : 800;

const gable = (g, o, y, H, e, hip, col, l, rc, rl) => {
  let { ux, uz, a0, a1, b0, b1 } = o; if (a1 - a0 < b1 - b0) { [a0, a1, b0, b1] = [b0, b1, -a1, -a0]; [ux, uz] = [-uz, ux]; }
  const P = (a, h, q) => [a * ux - q * uz, h, a * uz + q * ux], bm = (b0 + b1) / 2, A = P(a0 - e, y, b0 - e), B = P(a1 + e, y, b0 - e), C = P(a1 + e, y, b1 + e), D = P(a0 - e, y, b1 + e), R0 = P(a0 - e + hip, y + H, bm), R1 = P(a1 + e - hip, y + H, bm);
  g.quad([D, C, R1, R0], rc, rl); g.quad([B, A, R0, R1], rc, rl);
  if (hip) { g.quad([A, D, R0], rc, rl); g.quad([C, B, R1], rc, rl); } else { g.quad([P(a0, y, b0), P(a0, y, b1), P(a0, y + H, bm)], col, l); g.quad([P(a1, y, b1), P(a1, y, b0), P(a1, y + H, bm)], col, l); }
};
export function solid(g, b, fine) {
  const p = b.p, n = p.length / 2, r = hash(b.x, b.z), r2 = hash(b.z, b.x, 3), side = i => { const j = (i + 1) % n, a = [p[i * 2], p[i * 2 + 1], p[j * 2], p[j * 2 + 1]]; return [a, Math.hypot(a[2] - a[0], a[3] - a[1])]; };
  if (b.k < 2) {
    if (b.k === 1) return; // garages: a pixel or two high out here, behind their houses
    const o = obb(p); if (!o) return; const w = Math.min(o.a1 - o.a0, o.b1 - o.b0), h3 = hash(b.x, b.z, 21 + (b.i || 0) * .13), h4 = hash(b.z, b.x, 33 + (b.i || 0) * .29), { l, col, hipK, hue } = houseSkin(b, r, r2, h3, h4);
    for (let i = 0; i < n; i++) { const [a, le] = side(i); if (le < 1) continue; g.wall(...a, 0, b.h, col, l, 3.3, 2.9);
      if (!fine || le < 4.5) continue; const nx = (a[3] - a[1]) / le, nz = -(a[2] - a[0]) / le, tx = (a[2] - a[0]) / le, tz = (a[3] - a[1]) / le; // one lit pane or dark one a side: at this distance that is what a window is
      for (const u of le > 14 ? [.28, .7] : [.5]) { const x = a[0] + tx * le * u + nx * .14, z = a[1] + tz * le * u + nz * .14, id = Math.floor(hash(x, z, 11) * 97), v = (s, y, q, t) => g.v(x + tx * s, y, z + tz * s, nx, 0, nz, WHITE, id + q, id * 7 % 13 + t, L.pane), A = v(.7, 1.3, .02, .02), B = v(-.7, 1.3, .98, .02), C = v(-.7, 2.6, .98, .98), D = v(.7, 2.6, .02, .98); g.i.push(A, B, C, A, C, D); } }
    const rc = r > .45 ? [SNOW[0], SNOW[1], 1 - .1 * hue] : [.62, .66, .7 - .1 * hue]; gable(g, o, b.h, Math.min(3.4, w * (.24 + r2 * .14)), .5, w * hipK, col, l, rc, r2 > .35 ? L.snow : L.shingle); return;
  }
  if (b.k > 1 && farLandmark(g, b, obb(p), CTX)) return;
  const { ley, col, fh, cw, sh, ov, style } = blockSkin(b, r, r2, b.name), pale = STONY.has(keyOf(b));
  for (let i = 0; i < n; i++) { const [a, le] = side(i); if (le < .6) continue; const front = i === b.f || b.k === 4, y0 = sh && front && b.h - sh > 2.4 ? sh : 0; if (y0) g.wall(...a, 0, sh, WHITE, L.shop, 3.6, 3.6, i, ov, 1); g.wall(...a, y0, b.h, pale ? PALE : col, styled(ley, style), cw, fh, Math.floor(hash(b.x + i * 3.7, b.z, 19) * 32), ov); if (b.h > 11) g.wall(...a, b.h, b.h + .35, TRIM, L.plain, 4, 4); } // the edge of a low roof is thinner than a pixel out here
  g.flat(p, b.h + .1, SNOW, L.snow);
}

// packed: a far square takes half the memory of a near one
const drop = function () { this.array = new this.array.constructor(0); };
function pack(g) {
  const q = new THREE.BufferGeometry(), n = g.p.length / 3, N = new Int8Array(n * 4), C = new Uint8Array(n * 4); let hi = 1; for (let i = 1; i < g.p.length; i += 3) hi = Math.max(hi, g.p[i]);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { N[i * 4 + k] = Math.round(g.n[i * 3 + k] * 127); C[i * 4 + k] = Math.round(Math.min(1, g.c[i * 3 + k]) * 255); }
  for (const [k, a] of [['position', new THREE.BufferAttribute(new Float32Array(g.p), 3)], ['normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(N, 4), 3, 0, true)], ['color', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(C, 4), 3, 0, true)], ['aT', new THREE.BufferAttribute(new Float32Array(g.t), 3)]]) q.setAttribute(k, a);
  q.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(g.i) : new Uint16Array(g.i), 1)); q.computeBoundingBox(); q.computeBoundingSphere(); q.attributes.position.onUpload(drop); q.attributes.aT.onUpload(drop); q.index.onUpload(drop); return q;
}

// Four squares share one mesh, which saves two draw calls in three. Where some of the four are already built in full,
// only the ranges of the others are drawn.
const BLOCK = 2;
export class FarCity {
  constructor(city) { this.city = city; this.tiles = new Map(); this.queue = []; this.group = new THREE.Group(); city.group.add(this.group); this.n = 0; }
  get busy() { return !!(this.job || this.queue.length); }
  // a few buildings at a time, the finished block on the next turn
  step(end) {
    const J = this.job ||= { k: this.queue.shift()[1], g: new GB(), q: 0, n: 0, parts: [] }, c = this.city;
    do {
      if (J.q === BLOCK * BLOCK) { this.job = null; this.finish(J.k, J.g, J.parts); return; }
      if (!J.list) { const [I, K] = J.k.split(',').map(Number), i = I * BLOCK + J.q % BLOCK, j = K * BLOCK + Math.floor(J.q / BLOCK), k = i + ',' + j; J.list = c.T.has(k) ? c.peek(k).b : []; J.part = { k, i, j, start: J.g.i.length }; }
      if (J.n < J.list.length) solid(J.g, J.list[J.n++], !LEAN && !LITE);
      else { J.part.count = J.g.i.length - J.part.start; if (J.part.count) J.parts.push(J.part); J.list = null; J.n = 0; J.q++; }
    } while (performance.now() < end);
  }
  finish(k, g, parts) {
    if (!parts.length) return this.tiles.set(k, null);
    const mat = this.city.mat, m = new THREE.Mesh(pack(g), mat); m.userData = { parts, some: [mat], mask: 0 }; m.matrixAutoUpdate = false; m.castShadow = false; m.receiveShadow = true; m.visible = false; this.group.add(m); this.tiles.set(k, m);
  }
  update(x, z, whole) {
    const c = this.city, R = farReach(c.view), B = TILE * BLOCK, cx = Math.floor(x / TILE), cz = Math.floor(z / TILE);
    if (this.cx !== cx || this.cz !== cz || this.R !== R) { this.cx = cx; this.cz = cz; this.R = R; this.queue = []; const far = (I, J) => Math.hypot(Math.max(I * B - x, 0, x - (I + 1) * B), Math.max(J * B - z, 0, z - (J + 1) * B)), X = Math.floor(x / B), Z = Math.floor(z / B), n = R ? Math.ceil(R / B) : -1;
      for (let i = X - n; i <= X + n; i++) for (let j = Z - n; j <= Z + n; j++) { const k = i + ',' + j, d = far(i, j); if (d < R && !this.tiles.has(k) && this.job?.k !== k) this.queue.push([d, k]); }
      this.queue.sort((a, b) => a[0] - b[0]); for (const [k, m] of this.tiles) { const [i, j] = k.split(',').map(Number); if (far(i, j) > R + 600) { if (m) { this.group.remove(m); m.geometry.dispose(); } this.tiles.delete(k); } }
      this.n = 0; }
    // about half a millisecond a frame, and hardly ever while the streets near by are being built: those come first.
    // While the game opens, all that is near and no longer than a blink
    this.turn = (this.turn || 0) + 1; this.worked = false; const wait = !whole && (c.job || c.back?.length || c.queue.length) && this.turn % 5;
    if (this.busy && !wait) { this.worked = true; const end = performance.now() + (whole ? 60 : .5); do this.step(end); while (whole && this.busy && performance.now() < end); this.n = 0; }
    if (this.n++ % 6) return; const fog = c.group.parent?.fog?.density || 0, S = Math.min(R, fog ? 2.5 / fog : 1e9); // past this the air hides everything
    for (const m of this.tiles.values()) if (m) {
      const u = m.userData, P = u.parts; let mask = 0;
      for (let q = 0; q < P.length; q++) { const p = P[q], dx = Math.max(p.i * TILE - x, 0, x - (p.i + 1) * TILE), dz = Math.max(p.j * TILE - z, 0, z - (p.j + 1) * TILE); if (!c.tiles.has(p.k) && dx * dx + dz * dz < S * S) mask |= 1 << q; }
      if (mask === u.mask) continue; u.mask = mask; m.visible = mask > 0; const G = m.geometry; G.clearGroups();
      if (mask === (1 << P.length) - 1) { m.material = c.mat; continue; }
      m.material = u.some; let last = null; for (let q = 0; q < P.length; q++) if (mask >> q & 1) { if (last && last.start + last.count === P[q].start) last.count += P[q].count; else { G.addGroup(P[q].start, P[q].count, 0); last = G.groups[G.groups.length - 1]; } }
    }
  }
}
