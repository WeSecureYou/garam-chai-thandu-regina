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
    if (b.k === 1 && !fine) return;
    const o = obb(p); if (!o) return; const w = Math.min(o.a1 - o.a0, o.b1 - o.b0), h3 = hash(b.x, b.z, 21 + (b.i || 0) * .13), h4 = hash(b.z, b.x, 33 + (b.i || 0) * .29), { l, col, hipK, hue } = houseSkin(b, r, r2, h3, h4);
    for (let i = 0; i < n; i++) { const [a, le] = side(i); if (le < 1) continue; g.wall(...a, 0, b.h, col, l, 3.3, 2.9);
      if (!fine || b.k || le < 4.5) continue; const nx = (a[3] - a[1]) / le, nz = -(a[2] - a[0]) / le, tx = (a[2] - a[0]) / le, tz = (a[3] - a[1]) / le; // one lit pane or dark one a side: at this distance that is what a window is
      for (const u of le > 9 ? [.28, .7] : [.5]) { const x = a[0] + tx * le * u + nx * .14, z = a[1] + tz * le * u + nz * .14, id = Math.floor(hash(x, z, 11) * 97), v = (s, y, q, t) => g.v(x + tx * s, y, z + tz * s, nx, 0, nz, WHITE, id + q, id * 7 % 13 + t, L.pane), A = v(.7, 1.3, .02, .02), B = v(-.7, 1.3, .98, .02), C = v(-.7, 2.6, .98, .98), D = v(.7, 2.6, .02, .98); g.i.push(A, B, C, A, C, D); } }
    const rc = r > .45 ? [SNOW[0], SNOW[1], 1 - .1 * hue] : [.62, .66, .7 - .1 * hue]; gable(g, o, b.h, b.k ? .9 : Math.min(3.4, w * (.24 + r2 * .14)), .5, b.k ? 0 : w * hipK, col, l, rc, b.k || r2 > .35 ? L.snow : L.shingle); return;
  }
  if (b.k > 1 && farLandmark(g, b, obb(p), CTX)) return;
  const { ley, col, fh, cw, sh, ov, style } = blockSkin(b, r, r2, b.name), pale = STONY.has(keyOf(b));
  for (let i = 0; i < n; i++) { const [a, le] = side(i); if (le < .6) continue; const front = i === b.f || b.k === 4, y0 = sh && front && b.h - sh > 2.4 ? sh : 0; if (y0) g.wall(...a, 0, sh, WHITE, L.shop, 3.6, 3.6, i, ov, 1); g.wall(...a, y0, b.h, pale ? PALE : col, styled(ley, style), cw, fh, Math.floor(hash(b.x + i * 3.7, b.z, 19) * 32), ov); g.wall(...a, b.h, b.h + .35, TRIM, L.plain, 4, 4); }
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

export class FarCity {
  constructor(city) { this.city = city; this.tiles = new Map(); this.queue = []; this.group = new THREE.Group(); city.group.add(this.group); this.n = 0; }
  get busy() { return !!(this.job || this.queue.length); }
  // a few buildings at a time, the finished square on the next turn
  step(end) {
    const J = this.job ||= { k: this.queue.shift()[1], g: new GB(), n: 0 }, list = (J.d ||= this.city.peek(J.k)).b;
    do { if (J.n >= list.length) { this.job = null; this.finish(J.k, J.g); return; } solid(J.g, list[J.n++], !LEAN && !LITE); } while (performance.now() < end);
  }
  finish(k, g) {
    if (!g.i.length) return this.tiles.set(k, null);
    const m = new THREE.Mesh(pack(g), this.city.mat), [i, j] = k.split(',').map(Number); m.matrixAutoUpdate = false; m.castShadow = false; m.receiveShadow = true; m.userData.at = [i, j]; m.visible = false; this.group.add(m); this.tiles.set(k, m);
  }
  update(x, z, whole) {
    const c = this.city, R = farReach(c.view), cx = Math.floor(x / TILE), cz = Math.floor(z / TILE);
    if (this.cx !== cx || this.cz !== cz || this.R !== R) { this.cx = cx; this.cz = cz; this.R = R; this.queue = []; const n = Math.ceil(R / TILE);
      for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const k = (cx + i) + ',' + (cz + j), d = Math.hypot(i, j); if (d * TILE <= R && !this.tiles.has(k) && this.job?.k !== k && c.T.has(k)) this.queue.push([d, k]); }
      this.queue.sort((a, b) => a[0] - b[0]); for (const [k, m] of this.tiles) { const [i, j] = k.split(',').map(Number); if (Math.hypot(i - cx, j - cz) * TILE > R + 600) { if (m) { this.group.remove(m); m.geometry.dispose(); } this.tiles.delete(k); } }
      this.n = 0; }
    // about half a millisecond a frame, and hardly ever while the streets near by are being built: those come first.
    // While the game opens, all that is near and no longer than a blink
    this.turn = (this.turn || 0) + 1; this.worked = false; const wait = !whole && (c.job || c.back?.length || c.queue.length) && this.turn % 5;
    if (this.busy && !wait) { this.worked = true; const end = performance.now() + (whole ? 60 : .5); do this.step(end); while (whole && this.busy && performance.now() < end); this.n = 0; }
    if (this.n++ % 6) return; const fog = c.group.parent?.fog?.density || 0, S = Math.min(R, fog ? 2.5 / fog : 1e9); // past this the air hides everything
    for (const [k, m] of this.tiles) if (m) { const [i, j] = m.userData.at, dx = Math.max(i * TILE - x, 0, x - (i + 1) * TILE), dz = Math.max(j * TILE - z, 0, z - (j + 1) * TILE); m.visible = !c.tiles.has(k) && dx * dx + dz * dz < S * S; }
  }
}
