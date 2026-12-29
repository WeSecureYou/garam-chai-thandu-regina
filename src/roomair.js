// Where the camera may be in a room: everything standing there is marked in cells of ten centimetres, from the very
// shapes that are drawn, and the camera is drawn in towards the player until it hangs in free air, seen past nothing.
import { MathUtils, Vector3 } from 'three';
const C = .1, R = .16, A = new Vector3(), B = new Vector3(), D = new Vector3(), H = new Vector3(), F = new Vector3(), P0 = new Vector3();
const NEAR = [[0, 0, 0], [0, .13, 0], [0, -.13, 0]]; for (let k = 0; k < 8; k++) NEAR.push([Math.cos(k * .7854) * R, 0, Math.sin(k * .7854) * R]);

export class Air {
  constructor(I) { this.I = I; this.w = I.w; this.d = I.d; this.h = I.h; this.nx = Math.ceil(I.w / C); this.nz = Math.ceil(I.d / C); this.ny = Math.ceil(Math.min(I.h, 5) / C); this.bits = new Uint8Array((this.nx * this.ny * this.nz >> 3) + 1); }
  mark(x, y, z) { const i = (x + this.w / 2) / C | 0, j = y / C | 0, k = (z + this.d / 2) / C | 0; if (i < 0 || j < 0 || k < 0 || i >= this.nx || j >= this.ny || k >= this.nz) return; const n = (j * this.nz + k) * this.nx + i; this.bits[n >> 3] |= 1 << (n & 7); }
  full(x, y, z) { const i = Math.floor((x + this.w / 2) / C), j = Math.floor(y / C), k = Math.floor((z + this.d / 2) / C); if (i < 0 || k < 0 || i >= this.nx || k >= this.nz || j < 0) return true; if (j >= this.ny) return false; const n = (j * this.nz + k) * this.nx + i; return !!(this.bits[n >> 3] & 1 << (n & 7)); }
  shut(p) { for (const [a, b, c] of NEAR) if (this.full(p.x + a, p.y + b, p.z + c)) return true; return false; }
  brick(x, y, z, w, h, d) { const n = q => Math.max(1, Math.ceil(q / C)), a = n(w), b = n(h), c = n(d); for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) for (let k = 0; k <= c; k++) this.mark(x + (i / a - .5) * w, y + (j / b - .5) * h, z + (k / c - .5) * d); }
  // called before the shapes are melted together
  *fill() {
    const I = this.I, K = I.kit; let n = 0;
    for (const lists of [I.geo, K?.parts]) if (lists) for (const l of lists.values()) for (const g of l) {
      const p = g.attributes.position.array, N = p.length; g.computeBoundingBox(); const b = g.boundingBox, s = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z].sort((a, b) => a - b);
      if (b.max.y < .3 || b.min.y > this.h - .1 || s[1] < .07) continue; // the floor, the ceiling, and wires and rails thinner than an arm
      for (let i = 0; i < N; i += 9) {
        A.set(p[i], p[i + 1], p[i + 2]); B.set(p[i + 3], p[i + 4], p[i + 5]).sub(A); D.set(p[i + 6], p[i + 7], p[i + 8]).sub(A); const u = Math.max(1, Math.ceil(B.length() / .07)), v = Math.max(1, Math.ceil(D.length() / .07)); n += u * v;
        for (let q = 0; q <= u; q++) for (let r = 0; r <= v; r++) { const e = q / u, f = r / v; if (e + f > 1.0001) break; this.mark(A.x + B.x * e + D.x * f, A.y + B.y * e + D.y * f, A.z + B.z * e + D.z * f); }
        if (n > 2500) { n = 0; yield; }
      }
    }
    const goods = (x, y, z, w, h, d, ry) => { const c = Math.abs(Math.cos(ry || 0)), s = Math.abs(Math.sin(ry || 0)); this.brick(x, y, z, w * c + d * s, h, w * s + d * c); n += 12; if (n > 2500) { n = 0; return 1; } };
    if (K) for (const l of K.items.values()) for (const [x, y, z, w, h, d, , ry] of l) if (goods(x, y, z, w, h, d, ry)) yield;
    for (const l of I.inst?.values() || []) for (const [x, y, z, w, h, d, , ry] of l) if (goods(x, y, z, w, h, d, ry)) yield;
  }
  // how far one can go from a towards b
  free(a, b) { const L = a.distanceTo(b), n = Math.ceil(L / .06); for (let i = 0; i <= n; i++) if (this.shut(P0.lerpVectors(a, b, n ? i / n : 0))) return Math.max(0, (i - 1) * L / n); return L; }
  // moves the wanted place `to` (seen from the player's head, over the shoulder at `side`) to a free one, only ever nearer; k: how fast it goes back out
  clear(head, side, to, k) {
    H.copy(head); F.copy(side); const back = D.copy(to).sub(side).clone(), L = back.length(), S = H.distanceTo(F); let s = this.free(H, F);
    // the less room behind, the less to the side: close up it stands straight behind, the player whole and in the middle, not half a head at the edge
    s = Math.min(s, S * MathUtils.smoothstep(this.free(H, to.copy(H).add(back)), .7, 1.7));
    this.s = Math.min(s, (this.s ?? s) + (s - (this.s ?? s)) * k); F.lerpVectors(H, side, S ? this.s / S : 0); to.copy(F).add(back); const r = this.free(F, to); this.r = Math.min(r, (this.r ?? r) + (r - (this.r ?? r)) * k); to.copy(F).addScaledVector(back, L ? this.r / L : 0); return to;
  }
}

// where someone who comes in is put: about three metres in, with nothing on the spot, nobody near it, and free air behind for the camera.
// n: the how-manieth player, each a place of their own. The answer is in the room's own metres.
export function startAt(I, n = 0) {
  if (I.start) return [I.start[0] + BESIDE[n % 8], I.start[1] - (n > 4 ? .9 : 0), I.start[2]];
  const at = [], air = I.air, o = I.g.position, D2 = I.d / 2; if (air) for (const want of [2.3, 1.7, 1.1]) for (const z of [3, 2.7, 3.3, 2.4, 2.1, 1.8, 1.5]) for (const x of [0, .4, -.4, .9, -.9, 1.4, -1.4, 1.9, -1.9]) {
    if (at.length > n) break; const Z = D2 - z; if (Z < 0 || at.some(q => Math.hypot(q[0] - x, q[1] - Z) < .85)) continue;
    if (I.seg.some(s => away(x + o.x, Z + o.z, s) < .45) || I.npc.some(p => Math.hypot(p.x - o.x - x, p.z - o.z - Z) < 1)) continue;
    let full = false; for (let y = .35; y < 1.8 && !full; y += .2) for (let a = 0; a < 9 && !full; a++) full = air.full(x + (a && Math.cos(a * .7854) * .3), y, Z + (a && Math.sin(a * .7854) * .3)); if (full) continue;
    H.set(x, 1.52, Z); if (air.free(H, P1.set(x, 1.52 + want * .16, Z + want)) < want - .01 && want > 1.1) continue; at.push([x, Z, Math.PI]);
  }
  return at[n] || at[0] || [BESIDE[n % 8], D2 - 1.5 - (n > 4 ? .9 : 0), Math.PI];
}
const BESIDE = [0, .9, -.9, 1.8, -1.8, .5, -.5, 0], P1 = new Vector3(), away = (x, z, [a, b, c, d]) => { const u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); return Math.hypot(x - a - u * t, z - b - v * t); };

// after the camera has chosen its place in a room. So near that the player's own back would fill the picture, the player is left out of it.
export function keepClear(G, dt) {
  const I = G.inside, air = I?.air, me = G.me.group; let near = false;
  if (air) { const o = I.g.position, P = G.player, p = G.cam.position, y = Math.min(P.y + 1.52, I.h - .24), side = G.talk?.person ? 0 : .38; A.set(P.x - o.x, y, P.z - o.z); B.set(A.x - Math.cos(G.cy) * side, y, A.z + Math.sin(G.cy) * side); const q = V.copy(p).sub(o); air.clear(A.clone(), B.clone(), q, 1 - Math.exp(-dt * 4)); p.copy(q).add(o); const l = Math.hypot(p.x - P.x, p.z - P.z); near = Math.abs(p.y - y) < .6 && l < (G.tight ? .72 : .62); }
  if (near !== !!G.tight) { G.tight = near; me.visible = !near; }
}
const V = new Vector3();
