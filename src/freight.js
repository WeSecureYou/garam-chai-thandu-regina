// Freight yards: which car parks beside the big sheds are one, and the parked semi trailers that stand in them.
import * as THREE from 'three';
import { hash, pip } from './world.js';
import { LEAN } from './lean.js';
import { PAINT, STEEL, IRON, PLASTIC, WOOD, SNOW, isLo, bx, cy, tube, snow, paint } from './roadkit.js';

export const polyArea = p => { let s = 0; for (let i = 0, n = p.length; i < n; i += 2) { const j = (i + 2) % n; s += p[i] * p[j + 1] - p[j] * p[i + 1]; } return s / 2; };
const box = a => a.bb ||= a.p.reduce((b, v, n) => (n % 2 ? (b[1] = Math.min(b[1], v), b[3] = Math.max(b[3], v)) : (b[0] = Math.min(b[0], v), b[2] = Math.max(b[2], v)), b), [1e9, 1e9, -1e9, -1e9]);
const found = new WeakMap();
// Car parks of 2500 m2 and more, at least 30 m wide, close to a big shed (k 5). Worked out once for a map, not for every square.
export function freightYards(M) {
  let L = found.get(M); if (L) return L;
  const sheds = M.blds.filter(b => b.k === 5); L = [];
  for (const a of M.areas) {
    if (a.k !== 'k') continue;
    const b = box(a), w = b[2] - b[0], d = b[3] - b[1], x = (b[0] + b[2]) / 2, z = (b[1] + b[3]) / 2;
    if (Math.min(w, d) >= 30 && Math.abs(polyArea(a.p)) >= 2500 && sheds.some(s => Math.hypot(x - s.x, z - s.z) < s.r + 95)) L.push(a);
  }
  found.set(M, L); return L;
}
export const inYard = (M, x, z) => freightYards(M).some(a => x >= a.bb[0] && x <= a.bb[2] && z >= a.bb[1] && z <= a.bb[3] && pip(x, z, a.p));

// Low and phones keep the plain car park they always had.
export const yardsOn = G => !LEAN && (G.q.view || 700) > 550;

// ---------- a dry van trailer, 11.8 m, doors at -z, landing legs near +z. No logos, no numbers.
const RGB = c => { const q = new THREE.Color(c); return [q.r, q.g, q.b]; };
const mix = (a, b, t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
const DIRT = RGB('#5d5347'), SLUSH = RGB('#8b857b'), RUST = RGB('#6a3a20'), RED = RGB('#8f2119'), TAPE = RGB('#c9c7c0'), STEELC = RGB('#4b4f52');
const LOW = 1.14, TOP = 3.98, HW = 1.28, TAIL = -5.88;
// flat pieces whose colour changes from corner to corner: dirt, rust and faded paint without a picture
class Skin {
  constructor() { this.P = []; this.N = []; this.C = []; this.I = []; }
  // four corners in a ring, which way is out, colour of a corner; lean tilts the light a little, so that no two sheets shine alike
  quad(q, out, tone, lean = 0) {
    const [a, b, c] = q, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const turn = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0, l = Math.hypot(...n) * (turn ? -1 : 1) || 1, k = this.P.length / 3;
    n = [n[0] / l + (Math.abs(out[2]) > .5 ? lean : 0), n[1] / l + lean * .5, n[2] / l + (Math.abs(out[0]) > .5 ? lean : 0)]; const m = Math.hypot(...n);
    for (const p of q) { this.P.push(...p); this.N.push(n[0] / m, n[1] / m, n[2] / m); this.C.push(...tone(p)); }
    this.I.push(...(turn ? [k, k + 2, k + 1, k, k + 3, k + 2] : [k, k + 1, k + 2, k, k + 2, k + 3]));
  }
  done(surf) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setIndex(this.I);
    paint(g, '#ffffff', surf); g.attributes.color.array.set(this.C); return g;
  }
}
// road film: thick by the rail, gone at head height, uneven along the wall; thin streaks run down from the roof
const film = (col, u, y, seed, much = 1) => {
  const n = hash(Math.round(u * 3.1), seed, 41), n2 = hash(Math.round(u * 9), seed, 42), low = Math.max(0, 1 - (y - LOW) / (.75 + n * .75));
  let c = mix(col, DIRT, low * low * (.62 + n * .3) * much); c = mix(c, SLUSH, Math.max(0, 1 - (y - LOW) / .3) * .4 * n2 * much);
  const down = n2 > .8 ? Math.max(0, (y - 2.5) / 1.5) * .3 : 0; return mix(c, DIRT, down + .05 * n);
};
// a plain box, for what is small or out of the light: no bevels
const bar = (w, h, d, x, y, z, col, surf) => isLo() && Math.max(w, h, d) < .13 ? null : paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), col, surf);
// a wheel lying along x: [radius, how far out] pairs, coloured by radius
function turned(pts, seg, x, z, side, tone, surf) {
  const g = new THREE.LatheGeometry(pts.map(([r, o]) => new THREE.Vector2(r, o)), seg).rotateZ(-side * Math.PI / 2).translate(x, .5, z), n = pts.length;
  paint(g, '#ffffff', surf); const c = g.attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, ...tone(pts[i % n][0], Math.floor(i / n))); return g;
}
const RUBBER = RGB('#191a1b'), DUST = RGB('#4a443c'), RIM = RGB('#8f8d86'), HUB = RGB('#3d3833');
function wheels(z, seed) {
  const L = [], lo = isLo();
  for (const s of [-1, 1]) {
    const x = s * 1.12;
    const tyre = lo ? [[.29, -.13], [.5, -.12], [.5, .08], [.45, .13], [.29, .11]] : [[.29, -.13], [.45, -.13], [.5, -.08], [.5, .07], [.465, .125], [.33, .125], [.29, .1]];
    const rim = lo ? [[.29, .1], [.25, .02], [.12, -.03], [.09, .09], [0, .09]] : [[.295, .1], [.28, .118], [.24, .01], [.13, -.035], [.1, .08], [.075, .1], [0, .1]];
    L.push(turned(tyre, lo ? 10 : 18, x, z, s, (r, i) => mix(RUBBER, DUST, r > .47 ? .75 : r > .4 ? .25 + .3 * hash(i, seed, 3) : .35), [.92, 0, 0]));
    L.push(turned(rim, lo ? 10 : 16, x, z, s, (r, i) => r > .27 ? mix(RIM, RUST, .25 * hash(i, seed, 5)) : r > .2 ? mix(RIM, DIRT, .55) : r > .11 ? mix(HUB, RUST, .3 + .4 * hash(i, seed, 6)) : mix(HUB, RUST, .35), [.6, .3, 0]));
    if (lo) continue;
    // hand holes in the disc, wheel nuts round the hub, and the inner wheel of the pair
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283, h = new THREE.CircleGeometry(.03, 6).rotateY(s * Math.PI / 2).translate(x + s * .008, .5 + Math.sin(a) * .185, z + Math.cos(a) * .185); L.push(paint(h, '#0c0c0d', PLASTIC)); }
    L.push(turned([[.29, -.12], [.5, -.1], [.5, .1], [.29, .12]], 10, s * .8, z, s, r => mix(RUBBER, DUST, r > .4 ? .6 : .2), [.92, 0, 0]));
  }
  L.push(cy(.065, .065, 2.0, 0, .5, z, '#2c2b2a', IRON, 8, 0, 0, Math.PI / 2));
  return L;
}
// kind 0: painted sheet, posts outside. 1: bare aluminium, close posts. 2: smooth plate with a cooling unit on the nose
export function trailer(kind) {
  const lo = isLo(), seed = kind * 17 + 5, L = [], col = RGB(['#a5a297', '#878c8f', '#aeada6'][kind]), skin = [[.5, .12, 0], [.4, .5, 0], [.46, .1, 0]][kind];
  const nose = kind === 2 ? 5.42 : 5.88, step = [.94, .62, 1.2][kind], out = lo ? .012 : [.026, .022, .008][kind], half = [.034, .028, .03][kind];
  // the two long walls: sheets between upright posts
  const body = new Skin(), rows = lo ? [LOW, 1.7, 2.6, TOP] : [LOW, 1.32, 1.62, 2.15, 2.95, TOP];
  for (const s of [-1, 1]) {
    const cols = [[TAIL, 0, 0]]; for (let z = TAIL + step * .6; z < nose - .25; z += step) cols.push(...(lo ? [[z - half, 0, 1], [z + half, 0, 0]] : [[z - half - .012, 0, 1], [z - half, out, 1], [z + half, out, 1], [z + half + .012, 0, 0]])); cols.push([nose - .1, 0, 0], [nose, -.1, 0]);
    for (let i = 0; i + 1 < cols.length; i++) {
      const [z0, o0, post] = cols[i], [z1, o1] = cols[i + 1], h = hash(i, seed + s, 9), own = mix(mix(col, [0, 0, 0], post ? .16 : .1 * h), RGB('#b9b09a'), !post && h > .82 ? .3 : 0), rust = hash(i, seed + s, 12);
      for (let r = 0; r + 1 < rows.length; r++) body.quad([[s * (HW + o0), rows[r], z0], [s * (HW + o1), rows[r], z1], [s * (HW + o1), rows[r + 1], z1], [s * (HW + o0), rows[r + 1], z0]], [s, 0, 0],
        p => { let c = film(own, p[2] * s, p[1], seed); if (post && rust > .35) c = mix(c, RUST, p[1] < 1.35 ? .3 + rust * .35 : p[1] > 3.9 && rust > .7 ? .4 : 0); return c; }, post ? 0 : (h - .5) * .09);
    }
  }
  // the nose, with less dirt, and the plain roof
  const nx = lo ? [-1.18, 1.18] : [-1.18, -.6, 0, .6, 1.18];
  for (let i = 0; i + 1 < nx.length; i++) for (let r = 0; r + 1 < rows.length; r++) body.quad([[nx[i], rows[r], nose], [nx[i + 1], rows[r], nose], [nx[i + 1], rows[r + 1], nose], [nx[i], rows[r + 1], nose]], [0, 0, 1], p => film(mix(col, [0, 0, 0], .07 * hash(i, seed, 8)), p[0] * 2 + 40, p[1], seed, .8), (hash(i, seed, 7) - .5) * .06);
  body.quad([[-HW, TOP + .05, TAIL], [HW, TOP + .05, TAIL], [HW, TOP + .05, nose - .06], [-HW, TOP + .05, nose - .06]], [0, 1, 0], () => mix(col, DIRT, .3));
  L.push(body.done(skin));
  // roof edge, floor rail with worn reflector tape, floor and its beams
  const edge = kind === 1 ? '#8d9295' : '#7e817f', long = nose - TAIL, mid = (nose + TAIL) / 2;
  for (const s of [-1, 1]) L.push(bx(.07, .13, long - .06, s * (HW - .01), TOP, mid - .02, edge, STEEL));
  L.push(bx(2.4, .13, .07, 0, TOP, nose - .03, edge, STEEL));
  const rail = new Skin(), dz = lo ? .6 : .3, X = HW + .035;
  for (const s of [-1, 1]) for (let i = 0, z = TAIL; z < nose - .11; i++, z += dz) {
    const z1 = Math.min(nose - .1, z + dz), h = hash(i, seed + s, 21), taped = Math.floor(i * dz / 1.8) % 2 === 0 && h < .93, base = mix(STEELC, RUST, h > .5 ? (h - .5) * 1.5 : 0);
    for (const [y0, y1, tape] of lo ? [[.98, 1.07], [1.07, 1.16, 1]] : [[.98, 1.055], [1.055, 1.105, 1], [1.105, 1.16]]) rail.quad([[s * X, y0, z], [s * X, y0, z1], [s * X, y1, z1], [s * X, y1, z]], [s, 0, 0], p => mix(tape && taped ? mix(i % 2 ? RED : TAPE, DIRT, .25 + .3 * h) : base, DIRT, p[1] < 1 ? .55 : .2));
    rail.quad([[s * (X - .06), 1.18, z], [s * (X - .06), 1.18, z1], [s * X, 1.16, z1], [s * X, 1.16, z]], [s * .3, 1, 0], () => mix(base, SLUSH, .4));
  }
  L.push(rail.done(IRON));
  L.push(bar(2.52, .07, long - .1, 0, 1.03, mid, '#26272a', IRON));
  for (const s of [-1, 1]) L.push(bar(.09, .26, long - 1.2, s * .5, .88, mid - .1, '#2b2a29', IRON), bar(.1, .2, 2.3, s * .5, .66, -3.72, '#33302d', IRON));
  if (!lo) for (let z = -2.2; z < nose - .6; z += .85) L.push(bar(2.4, .09, .05, 0, .955, z, '#2f2e2d', IRON));
  L.push(...wheels(-4.36, seed), ...wheels(-3.08, seed + 1));
  // ----- the back: steel frame, two doors, hinges, lock bars, lamps, bumper, flaps
  const Z = TAIL, FR = '#6b6a66', doors = new Skin(), dr = lo ? [1.2, 2.2, 3.86] : [1.2, 1.4, 1.75, 2.3, 3.1, 3.86];
  for (const s of [-1, 1]) {
    const xs = lo ? [.012, 1.16] : [.012, .4, .78, 1.16], dc = mix(col, s > 0 ? RGB('#8d8a80') : [0, 0, 0], s > 0 ? .4 : .06);
    for (let i = 0; i + 1 < xs.length; i++) for (let r = 0; r + 1 < dr.length; r++) doors.quad([[s * xs[i], dr[r], Z + .02], [s * xs[i + 1], dr[r], Z + .02], [s * xs[i + 1], dr[r + 1], Z + .02], [s * xs[i], dr[r + 1], Z + .02]], [0, 0, -1], p => film(dc, p[0] * 3 + 90, p[1], seed + 3, 1.15));
    L.push(bx(.13, 2.9, .12, s * 1.225, 2.56, Z + .01, FR, IRON), bar(.07, 2.66, .02, s * .035, 2.53, Z + .008, '#1c1d1e', PLASTIC));
    for (const x of [.3, .86]) {
      L.push(cy(.019, .019, 2.78, s * x, 2.52, Z - .035, '#8b8f91', STEEL, 6));
      if (!lo) for (const y of [1.24, 2.05, 3.0, 3.8]) L.push(bar(.09, .06, .05, s * x, y, Z - .02, y < 1.5 ? '#6b4a35' : '#7d8082', IRON));
      L.push(bar(.34, .035, .03, s * (x + (x < .5 ? .15 : -.15)), 1.92, Z - .065, '#8b8f91', STEEL));
    }
    for (const y of lo ? [] : [1.42, 2.1, 2.9, 3.62]) L.push(bar(.22, .055, .035, s * 1.1, y, Z - .02, hash(y, s, seed) < .5 ? '#6b4a35' : '#77797a', IRON), cy(.02, .02, .11, s * 1.19, y, Z - .06, '#55575a', IRON, 6));
    L.push(bar(.2, .09, .03, s * .98, 1.1, Z - .075, '#7a1610', PLASTIC), bar(.12, .09, .03, s * .74, 1.1, Z - .075, '#7a1610', PLASTIC), bar(.18, .3, .1, s * .42, 1.02, Z - .1, '#151617', PLASTIC));
    L.push(bar(.07, .5, .07, s * .58, .74, Z + .12, '#4b4a48', IRON), bar(.62, .64, .016, s * .97, .5, -5.0, '#17181a', [.85, 0, 0]), bar(.62, .05, .05, s * .97, .85, -5.0, '#3a3a3a', IRON));
    if (!lo) for (let k = 0; k < 4; k++) L.push(bar(.27, .055, .012, s * (.14 + k * .28), .52, Z + .062, k % 2 ? '#b8b5ad' : '#7d1d16', PLASTIC));
  }
  L.push(doors.done(skin), bx(2.56, .17, .12, 0, 3.945, Z + .01, FR, IRON), bx(2.56, .2, .13, 0, 1.08, Z, '#5b5852', IRON), bx(2.3, .1, .09, 0, .52, Z + .12, '#55534f', IRON));
  if (!lo) for (const x of [-.22, 0, .22]) L.push(bar(.1, .035, .02, x, 3.95, Z - .06, '#7a1610', PLASTIC));
  // ----- the front: landing legs on their shoes, air and light plugs, corner lamps
  const lz = nose - 2.5;
  for (const s of [-1, 1]) {
    L.push(bx(.14, .52, .14, s * .72, .74, lz, '#3f403f', IRON), bar(.1, .42, .1, s * .72, .32, lz, '#77736b', IRON), bar(.27, .045, .27, s * .72, .1, lz, '#4d4038', IRON), bar(.34, .075, .34, s * .72, .038, lz, '#5c4c3b', WOOD));
    if (!lo) L.push(tube([[s * .72, .55, lz], [s * .5, .92, lz - .8]], .025, '#3f403f', IRON, 2), bar(.12, .045, .03, s * 1.05, 3.86, nose + .012, '#a8641c', PLASTIC));
  }
  L.push(bar(1.44, .07, .07, 0, .6, lz, '#3f403f', IRON));
  if (!lo) L.push(tube([[.72, .72, lz], [1.12, .72, lz], [1.14, .5, lz]], .016, '#8b8f91', STEEL, 6), bar(.5, .2, .05, -.1, 1.32, nose + .02, '#2b2c2e', IRON), bar(.07, .07, .06, -.24, 1.32, nose + .06, '#7d1d16', PLASTIC), bar(.07, .07, .06, .02, 1.32, nose + .06, '#23456e', PLASTIC));
  if (kind === 2) { // the cooling unit
    const u = nose + .23; L.push(bx(2.0, 1.75, .44, 0, 2.95, u, '#a3a29b', PAINT), bx(1.5, .62, .02, 0, 3.4, u + .225, '#1d1f21', PLASTIC), bx(1.7, .26, .4, 0, 1.96, u - .01, '#35373a', PLASTIC));
    if (!lo) for (let k = 0; k < 6; k++) L.push(bar(1.5, .025, .03, 0, 3.14 + k * .105, u + .235, '#6c6f70', PLASTIC));
    L.push(bx(.02, 1.0, .02, .0, 2.55, u + .225, '#5d5e5c', IRON));
  }
  // ----- snow on the roof, thin and blown to one side, and a little round the wheels
  const cap = new THREE.PlaneGeometry(2.5, long - .1, lo ? 3 : 6, lo ? 6 : 14).rotateX(-Math.PI / 2), p = cap.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), e = Math.min(1, Math.min(1.25 - Math.abs(x), long / 2 - .05 - Math.abs(z)) / .3); p.setXYZ(i, x * (1 - .05 * hash(Math.round(z * 9), seed)), TOP + .052 + e * (.05 + .05 * (1 + Math.sin(z * 1.3 + seed + x)) + .04 * hash(Math.round(x * 9), Math.round(z * 9), seed)), z + mid); }
  cap.computeVertexNormals(); L.push(paint(cap, SNOW, PLASTIC));
  for (const s of [-1, 1]) L.push(snow(.9, .13, 2.7, s * 1.08, 0, -3.7, 0, seed + s));
  return L;
}
