// Fixtures several shops own: shelving, fridge doors, baskets, hanging signs. Each room dresses them its own way.
import * as THREE from 'three';
import { RoundedBoxGeometry as RoundedBox } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTex, write } from './roomkit.js';

// product: shape, front, width, height, depth, how many stand on top of each other
export const P = {
  cereal: [0, 1, 2, 3, 4, 5].map(i => ['box', 'cereal' + i, .19, .29, .2, 1]), can: [0, 1, 2, 3, 4, 5].map(i => ['can', 'can' + i, .078, .11, .078, 2]), bottle: [0, 1, 2, 3, 4, 5, 6].map(i => ['bottle', 'bottle' + i, .09, .3, .09, 1]),
  crisps: [0, 1, 2, 3, 4, 5].map(i => ['pouch', 'bag' + i, .2, .28, .1, 1]), jar: [0, 1, 2].map(i => ['jar', 'jar' + i, .085, .13, .085, 2]), house: [0, 1, 2, 3].map(i => ['box', 'house' + i, .2, .27, .18, 1]), paper: [['box', 'roll', .36, .3, .24, 1]],
  bread: [0, 1, 2].map(i => ['loaf', 'bread' + i, .13, .13, .28, 1]), med: [0, 1, 2, 3, 4, 5, 6, 7].map(i => ['box', 'med' + i, .11, .085, .1, 2]), pill: [0, 1, 2].map(i => ['jar', 'pill' + i, .07, .13, .07, 1]), lotion: [0, 1, 2, 3].map(i => ['bottle', 'lotion' + i, .07, .2, .07, 1]),
  glam: [0, 1, 2, 3, 4].map(i => ['box', 'glam' + i, .07, .1, .06, 1]), perfume: [0, 1, 2, 3, 4].map(i => ['jar', 'glam' + i, .07, .12, .05, 1]), stick: [0, 1, 2, 3, 4, 5].map(i => ['tube', 'stick' + i, .022, .075, .022, 1]), milk: [['box', 'milkcarton', .095, .24, .095, 1], ['bottle', 'bottle4', .12, .27, .12, 1]], yogurt: [['jar', 'yogurt', .09, .1, .09, 2]], pop: [0, 1, 2].map(i => ['box', 'case' + i, .4, .13, .26, 2]),
};
// one shelf's worth: runs of the same product side by side, now and then a gap or one pulled forward.
// at(u, out) gives the place along the shelf and how far out from its back; ry turns the fronts to the aisle
export function stock(K, list, len, room, depth, y, at, ry, { tags = true, full = .96 } = {}) {
  const r = K.r; let u = -len / 2 + .03;
  while (u < len / 2 - .05) {
    const [shape, cell, w0, h0, d, up] = list[r() * list.length | 0], h = Math.min(h0, room - .03), wide = K.few && w0 < .15 ? 1.7 : 1, w = w0 * wide, n = 2 + (r() * 4 | 0), t0 = u;
    for (let k = 0; k < n && u + w < len / 2; k++, u += w + .006) {
      if (r() > full) continue; const pulled = r() < .1 ? .04 : 0, out = depth - d / 2 - .025 - r() * .02 + pulled * .4, [x, z] = at(u + w / 2, out), m = Math.min(up, Math.floor((room - .02) / h));
      for (let j = 0; j < m; j++) if (!j || r() < .8) K.goods(shape, cell, x, y + j * h, z, w, h, d, ry + (r() - .5) * (shape === 'box' ? .05 : 2));
    }
    if (tags) { const [x, z] = at((t0 + Math.min(u, len / 2)) / 2, depth + .012); K.goods('box', 'tag' + (r() < .16 ? 1 : r() < .1 ? 2 : 0), x, y - .042, z, .065, .036, .004, ry); }
    u += r() < .1 ? .09 : .012;
  }
}
// back-to-back shelving running north to south
export function gondola(K, x, z0, z1, { h = 1.85, levels = 5, depth = .42, steel = 'gloss:#e3e5e4', back = 'paint:#c9cccb', foot = '#3a3d40', want, rail = '#d9dbda', sides = [-1, 1] }) {
  const I = K.I, len = z1 - z0, zc = (z0 + z1) / 2; K.box(.05, h, len, back, x, 0, zc, 0, 0); for (const [z, u] of [[z0, -1], [z1, 1]]) K.box(sides.length > 1 ? depth * 2 + .02 : depth, h + .02, .035, steel, x + (sides.length > 1 ? 0 : sides[0] * depth / 2), 0, z + u * .012, 0, .006);
  for (const s of sides) for (let l = 0; l < levels; l++) {
    const y = .13 + l * (h - .2) / levels, dp = l ? depth - .05 : depth; if (!l) I.box(dp, .13, len, I.mat(foot, .6), x + s * dp / 2, 0, zc, 0, 0); K.box(dp, .022, len - .02, steel, x + s * dp / 2, y, zc, 0, 0); I.box(.014, .042, len - .02, I.mat(rail, .45, .1), x + s * (dp + .004), y - .02, zc, 0, 0);
    for (let k = 1, n = Math.round(len / 1.2); k < n && l; k++) I.box(dp * .9, .05, .012, I.mat('#aeb2b3', .5, .3), x + s * dp * .45, y - .05, z0 + k * len / n, 0, 0);
    stock(K, want(s, l), len - .08, (h - .2) / levels - .03, dp, y + .022, (u, out) => [x + s * out, zc + u], s * Math.PI / 2);
  }
  K.solid(x, zc, sides.length > 1 ? depth * 2 + .06 : depth + .06, len);
}
// the end of a run of shelves, facing south at z: four short shelves of what is on offer
export function endcap(K, x, z, list, { w = .86, levels = 4, h = 1.9, steel = 'gloss:#e3e5e4', text, bg = '#ffd91f', fg = '#b01217' } = {}) {
  const I = K.I, r = K.r; K.box(w, .14, .44, 'gloss:#3c4043', x, 0, z + .22, 0, 0); for (let l = 0; l < levels; l++) { const p = list[l % list.length], gap = (h - .2) / levels, y = .16 + l * gap; if (l) K.box(w, .022, .42, steel, x, y - .022, z + .21, 0, 0); const n = Math.floor((w - .04) / (p[2] + .008)); for (let k = 0; k < n; k++) for (let j = 0; j < Math.min(p[5], Math.floor((gap - .04) / p[3])); j++) K.goods(p[0], p[1], x + (k - (n - 1) / 2) * (p[2] + .008), y + j * p[3], z + .42 - p[4] / 2 - .02, p[2], p[3], p[4], p[0] === 'box' ? (r() - .5) * .06 : r() * 6); }
  for (const s of [-1, 1]) K.box(.025, h, .44, steel, x + s * (w / 2 + .012), 0, z + .22, 0, 0); if (text) board(K, w + .04, .24, text, bg, fg, x, h + .1, z + .43, 0, .1); K.solid(x, z + .22, w + .05, .46);
}
// shelves against a wall: ry is the way they face
export function wallBay(K, x, z, len, ry, { h = 2.1, levels = 5, depth = .4, steel = 'gloss:#e3e5e4', back = 'paint:#c9cccb', foot = '#3a3d40', want, rail = '#d9dbda', glow, tags = true }) {
  const I = K.I, c = Math.cos(ry), s = Math.sin(ry), at = (u, out) => [x + u * c + out * s, z - u * s + out * c], b = (w, hh, d, m, u, y, out, kit, r = 0) => { const [a, e] = at(u, out); (kit ? K : I).box(w, hh, d, m, a, y, e, ry, r); };
  b(len, h, .04, back, 0, 0, .02, 1); b(len, .13, depth, I.mat(foot, .6), 0, 0, depth / 2);
  for (const u of [-len / 2, len / 2]) b(.04, h + .04, depth, steel, u, 0, depth / 2, 1);
  for (let l = 0; l < levels; l++) { const y = .13 + l * (h - .13) / levels, dp = l ? depth - .04 : depth; b(len, .022, dp, steel, 0, y, dp / 2, 1); b(len, .042, .012, I.mat(rail, .45, .1), 0, y - .02, dp); if (glow) { b(len - .06, .012, .02, I.mat(glow, 1, 0, 1.6), 0, y + (h - .13) / levels - .02, dp - .05); for (let k = 0, n = Math.ceil(len / 1.2); k < n; k++) { const [a, e] = at(((k + .5) / n - .5) * len, dp - .06); K.light(a, y + (h - .13) / levels - .05, e, glow, .1, .3); } } stock(K, want(l), len - .1, (h - .13) / levels - .03, dp, y + .022, at, ry, { tags }); }
  const [a, e] = at(0, depth / 2); K.solid(a, e, len, depth, ry);
}
// a row of glass-door fridges with light in the door frames
export function fridges(K, x, z, len, ry, { h = 2.15, depth = .72, want, frame = '#2b2f33', glow = '#eef6ff', sign, bg = '#1f4e79', full = .97 }) {
  const I = K.I, c = Math.cos(ry), s = Math.sin(ry), at = (u, out) => [x + u * c + out * s, z - u * s + out * c], b = (w, hh, d, m, u, y, out, r = 0) => { const [a, e] = at(u, out); I.box(w, hh, d, m, a, y, e, ry, r); }, F = I.mat(frame, .4, .3), n = Math.round(len / .78), W = len / n, G = I.mat(glow, 1, 0, 1.7);
  { const [a, e] = at(0, .03); K.box(len, h, .05, 'gloss:#e7edf0', a, 0, e, ry, 0); } b(len, .22, depth, F, 0, 0, depth / 2); b(len, .3, depth, F, 0, h, depth / 2); for (const u of [-len / 2, len / 2]) { const [a, e] = at(u, depth / 2); K.box(.05, h + .3, depth, 'gloss:' + frame, a, 0, e, ry, 0); }
  for (let l = 0; l < 5; l++) { const y = .25 + l * .37; b(len, .015, depth - .2, I.mat('#c4cbcf', .35, .6), 0, y, depth / 2 - .06); stock(K, want(l), len - .1, .36, depth - .14, y + .016, at, ry, { tags: false, full }); }
  for (let i = 0; i <= n; i++) { const u = -len / 2 + i * W; b(.05, h - .22, .05, F, u, .22, depth - .01); if (i < n) { b(.018, h - .4, .018, G, u + .05, .3, depth - .07); const [a, e] = at(u + W / 2, depth); I.glassAt(W - .06, h - .26, a, .22 + (h - .22) / 2, e, ry); b(.022, .55, .03, I.mat('#cfd4d7', .25, .85), u + W - .1, .9, depth + .04, .008); const [p, q] = at(u + .08, depth - .12); K.light(p, 1.75, q, glow, .16, 0); K.light(p, .9, q, glow, .16, 0); } }
  if (sign) { const [a, e] = at(0, depth + .006); board(K, Math.min(len - .2, 3.2), .24, sign, bg, '#fff', a, h + .15, e, ry, .6); }
  const [a, e] = at(0, depth / 2); K.solid(a, e, len, depth, ry);
}
// a printed board; glow lights it from behind
export function board(K, w, h, text, bg, fg, x, y, z, ry = 0, glow = 0, opt = {}) { const px = Math.min(1024, Math.round(w * 340)), py = Math.max(32, Math.round(px * h / w)), L = [].concat(text); return K.I.pic(w, h, canvasTex(px, py, (g, a, b) => { g.fillStyle = bg; g.fillRect(0, 0, a, b); L.forEach((t, i) => write(g, t, a / 2, b * (i + .5) / L.length + b * .02, b / L.length * (i ? .5 : .66), fg, { max: a * .92, ...opt })); }), x, y, z, ry, glow); }
// a sign hanging from the ceiling on two wires, read from both sides
export function hanging(K, w, h, text, bg, fg, x, y, z, ry = 0, top) { const I = K.I, s = Math.sin(ry), c = Math.cos(ry); I.box(w + .04, h + .04, .03, I.mat('#d5d8d9', .5, .2), x, y - h / 2 - .02, z, ry, .006); board(K, w, h, text, bg, fg, x + s * .02, y, z + c * .02, ry, .12); board(K, w, h, text, bg, fg, x - s * .02, y, z - c * .02, ry + Math.PI, .12); for (const u of [-w * .4, w * .4]) I.box(.008, top - y - h / 2, .008, I.mat('#8a8f92', .5, .5), x + u * c, y + h / 2, z - u * s, 0, 0); }
// loose fruit or vegetables in a sloping crate; the slope faces the shopper
export function crate(K, x, z, w, d, ry, y, tilt, [shape, cell, sz, tall = sz], { wood = 'wood:#a97c4e', layers = 2 } = {}) {
  const c = Math.cos(ry), s = Math.sin(ry), at = (u, v) => [x + u * c + v * s, z - u * s + v * c], T = Math.tan(tilt), r = K.r;
  for (const [a, b, u, v] of [[w, .02, 0, -d / 2], [w, .02, 0, d / 2], [.02, d, -w / 2, 0], [.02, d, w / 2, 0]]) { const [p, q] = at(u, v), hh = .15; K.put(new THREE.BoxGeometry(a, hh, b), wood, p, y - v * T + hh / 2, q, ry, b > .1 ? tilt : 0); }
  { const [p, q] = at(0, 0); K.put(new THREE.BoxGeometry(w, .015, d / Math.cos(tilt)), 'paint:#3b3a2c', p, y + .02, q, ry, tilt); K.grid.block(w, .16, d, p, y, q, ry); }
  const st = sz * (K.few ? 1.25 : .94); for (let l = 0; l < layers; l++) for (let v = -d / 2 + sz * .55 + l * sz * .45; v < d / 2 - sz * .4 - l * sz * .3; v += st) for (let u = -w / 2 + sz * .55 + l * sz * .45; u < w / 2 - sz * .4 - l * sz * .3; u += st) { const a = u + (r() - .5) * sz * .3, b = v + (r() - .5) * sz * .3, [p, q] = at(a, b); K.goods(shape, cell, p, y + .035 - b * T + l * sz * .72, q, sz * (.92 + r() * .16) * (K.few ? 1.2 : 1), tall * (.92 + r() * .16), sz, r() * 6.3, (r() - .5) * .9, (r() - .5) * .9); }
}
// a till: screen on a foot, card reader, the customer's little display
export function register(K, x, y, z, ry = 0, text = '$ 0.00') {
  const I = K.I, c = Math.cos(ry), s = Math.sin(ry), at = (u, v) => [x + u * c + v * s, z - u * s + v * c], N = I.mat('#1a1d20', .4, .3), b = (w, h, d, u, yy, v, r = .008) => { const [a, e] = at(u, v); I.box(w, h, d, N, a, y + yy, e, ry, r); };
  b(.32, .06, .28, 0, 0, -.1); b(.04, .2, .04, 0, .05, -.12, 0); b(.4, .27, .03, 0, .2, -.1, .012); b(.085, .035, .17, .36, 0, .16); const [a, e] = at(.08, -.082); I.pic(.15, .09, canvasTex(128, 80, g => { g.fillStyle = '#0f2b3d'; g.fillRect(0, 0, 128, 80); write(g, text, 64, 42, 28, '#8ff0c0', { font: 'sans' }); }), a, y + .29, e, ry, 1);
}
// clothes: cut once as a flat shape with folds in it, hung or worn. kind: tee, coat, dress, trousers
const CUT = {
  tee: [[.07, 0], [.2, -.03], [.3, -.2], [.23, -.25], [.19, -.19], [.2, -.66], [0, -.68]], coat: [[.08, 0], [.21, -.04], [.31, -.5], [.24, -.52], [.21, -.3], [.24, -.98], [0, -1]], dress: [[.06, 0], [.15, -.02], [.17, -.2], [.13, -.42], [.27, -1.05], [0, -1.08]], trousers: [[.17, 0], [.2, -.3], [.18, -.98], [.04, -.98], [.015, -.4], [0, -.38]],
};
const cloth = new Map();
export function garment(kind) {
  let g = cloth.get(kind); if (g) return g.clone(); const p = CUT[kind], s = new THREE.Shape(); s.moveTo(...p[0]); for (const q of p.slice(1)) s.lineTo(...q); for (const q of p.slice().reverse()) s.lineTo(-q[0], q[1]);
  g = new THREE.ExtrudeGeometry(s, { depth: .05, steps: 1, bevelEnabled: true, bevelThickness: .018, bevelSize: .012, bevelSegments: 1, curveSegments: 2 }); g.translate(0, 0, -.025); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i); a.setZ(i, a.getZ(i) * (.55 - y * .5) + Math.sin(x * 34 + y * 5) * .012 * -y); } g.computeVertexNormals(); cloth.set(kind, g); return g.clone();
}
export const CLOTHS = ['fabric:#22252b', 'fabric:#e9e4da', 'fabric:#3d5273', 'fabric:#9b2f35', 'fabric:#7d8a6c', 'fabric:#c9a66b', 'fabric:#6c5a72', 'fabric:#c9b7a8', 'fabric:#2f4a41', 'fabric:#d98b86'];
// a rail of clothes on hangers: along x when ry is 0
export function* rail(K, x, z, len, ry, { kinds = ['tee', 'coat'], cols = CLOTHS, h = 1.5, step = .075, metal = '#1e2022', wall } = {}) {
  const I = K.I, c = Math.cos(ry), s = Math.sin(ry), at = (u, v) => [x + u * c + v * s, z - u * s + v * c], N = I.mat(metal, .4, .7), r = K.r;
  { const [a, e] = at(0, 0); I.box(len, .03, .03, N, a, h, e, ry, 0); } if (!wall) for (const u of [-len / 2, len / 2]) { const [a, e] = at(u, 0); I.box(.03, h, .03, N, a, 0, e, ry, 0); I.box(.035, .03, .56, N, a, 0, e, ry, 0); }
  let kind = kinds[0], col = cols[0], left = 0, n = 0; const st = K.few ? step * 1.7 : step; for (let u = -len / 2 + .07; u < len / 2 - .05; u += st * (.8 + r() * .5)) { if (n++ % 7 === 6) yield; if (left-- <= 0) { kind = kinds[r() * kinds.length | 0]; col = cols[r() * cols.length | 0]; left = 3 + r() * 5 | 0; } const [a, e] = at(u, 0); K.put(garment(kind), col, a, h - .1, e, ry + Math.PI / 2 + (r() - .5) * .22, 0, (r() - .5) * .05); I.put(new THREE.BoxGeometry(.004, .1, .02), N, a, h - .045, e, ry); }
  { const [a, e] = at(0, 0); K.grid.block(len, .95, .42, a, h - 1.05, e, ry); wall ? K.shadow(a, e, Math.abs(c) > .5 ? len : .5, Math.abs(c) > .5 ? .5 : len) : K.solid(a, e, len, .5, ry); }
}
// a folded pile
export function pile(K, x, y, z, n, ry, cols = CLOTHS) { const r = K.r, one = r() < .5, c0 = cols[r() * cols.length | 0]; for (let i = 0; i < n; i++) K.box(.28 + r() * .015, .032, .34 + r() * .015, one ? c0 : cols[r() * cols.length | 0], x + (r() - .5) * .012, y + i * .031, z + (r() - .5) * .012, ry + (r() - .5) * .05, .014); }
// a dressmaker's figure without a head: turned body, limbs, and the clothes it wears
export function figure(K, x, z, ry, [top, bottom] = ['fabric:#3d5273', 'fabric:#22252b'], long) {
  const I = K.I, S = I.mat('#ece7df', .35), c = Math.cos(ry), s = Math.sin(ry), at = (u, v) => [x + u * c + v * s, z - u * s + v * c], body = (pts, squash) => new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), 18).scale(1, 1, squash);
  I.cyl(.2, .015, I.mat('#c9ced0', .2, .9), x, 0, z, .2, 26); I.put(body([[.052, 1.42], [.05, 1.52], [.045, 1.53], [0, 1.535]], .9), S, x, 0, z, ry);
  K.put(body([[.17, .9], [.165, .98], [.14, 1.1], [.17, 1.25], [.185, 1.34], [.13, 1.42], [.06, 1.445]], .62), top, x, 0, z, ry); if (long) K.put(body([[.33, .42], [.27, .6], [.2, .85], [.14, 1.08]], .75), top, x, 0, z, ry);
  for (const q of [-1, 1]) { const [a, e] = at(q * .215, .01); K.put(new THREE.CapsuleGeometry(.047, .3, 4, 10), top, a, 1.2, e, ry, 0, q * .12); const [p, t] = at(q * .25, .05); I.put(new THREE.CapsuleGeometry(.034, .26, 4, 8), S, p, .92, t, ry, -.2, q * .06); const [m, n] = at(q * .085, 0); if (!long) K.put(new THREE.CylinderGeometry(.088, .062, .82, 12), bottom, m, .5, n, ry); I.put(new THREE.CylinderGeometry(.045, .035, .4, 10), S, m, .24, n, ry); const [f, l] = at(q * .085, .05); I.box(.08, .05, .22, I.mat('#2a2420', .5), f, .015, l, ry, .02); }
  K.grid.block(.36, 1.4, .3, x, .1, z, ry); K.solid(x, z, .5, .4);
}
// chairs, each a different make: 'bent' steam-bent wood, 'spindle' farmhouse, 'steel' pressed metal, 'pad' upholstered
export function seat(K, x, z, ry, kind = 'bent', col = 'wood:#8a5a36') {
  const I = K.I, s = Math.sin(ry), c = Math.cos(ry), at = (u, v) => [x + u * c + v * s, z - u * s + v * c], leg = (u, v, h, r, m, kit) => { const [a, e] = at(u, v), g = new THREE.CylinderGeometry(r, r * .75, h, 7); kit ? K.put(g, m, a, h / 2, e, ry, -v * .3, u * .3) : I.put(g, m, a, h / 2, e, ry, -v * .3, u * .3); }, N = I.mat('#1c1d1f', .45, .5);
  if (kind === 'pad') { for (const a of [-1, 1]) for (const e of [-1, 1]) leg(a * .18, e * .18, .44, .017, N); { const [a, e] = at(0, 0); K.box(.46, .09, .46, col, a, .42, e, ry, .035); } const [a, e] = at(0, -.22); K.put(new RoundedBox(.44, .44, .06, 2, .025), col, a, .74, e, ry, -.12); }
  else if (kind === 'steel') { for (const a of [-1, 1]) for (const e of [-1, 1]) leg(a * .18, e * .18, .45, .02, col, 1); { const [a, e] = at(0, 0); K.box(.38, .025, .38, col, a, .45, e, ry, .012); } for (const u of [-.16, 0, .16]) { const [a, e] = at(u, -.19); K.put(new THREE.BoxGeometry(u ? .03 : .11, .38, .012), col, a, .65, e, ry, -.12); } const [a, e] = at(0, -.215); K.put(new THREE.BoxGeometry(.38, .05, .02), col, a, .84, e, ry, -.12); }
  else { for (const a of [-1, 1]) for (const e of [-1, 1]) leg(a * .16, e * .16, .45, .018, col, 1); { const [a, e] = at(0, 0); K.put(new THREE.CylinderGeometry(.21, .2, .04, 20), col, a, .46, e); } const n = kind === 'spindle' ? 6 : 2; for (let k = 0; k < n; k++) { const u = (k / (n - 1) - .5) * .34, [a, e] = at(u, -.18); K.put(new THREE.CylinderGeometry(.011, .011, .44, 6), col, a, .69, e, ry, -.12); } const [a, e] = at(0, -.2); K.put(new THREE.BoxGeometry(.42, .07, .025, 6, 1, 1), col, a, .92, e, ry, -.12); if (kind === 'bent') { const [p, q] = at(0, -.19); K.put(new THREE.BoxGeometry(.36, .1, .018), col, p, .74, q, ry, -.12); } }
  K.shadow(x, z, .42, .42);
}
// a table on a cast foot
export function table(K, x, z, w, d, top = 'wood:#8a5a36', { h = .74, round, foot = '#1c1d1f' } = {}) { const I = K.I, N = I.mat(foot, .45, .5); round ? K.put(new THREE.CylinderGeometry(w / 2, w / 2, .035, 30), top, x, h - .018, z) : K.box(w, .04, d, top, x, h - .04, z, 0, .012); K.grid.block(w, .05, d, x, h - .05, z); I.cyl(.035, h - .05, N, x, 0, z); I.cyl(.24, .025, N, x, 0, z, .2, 22); K.solid(x, z, w, d); }
// a place laid at a table: plate, fork, knife, glass, napkin
export function laid(K, x, y, z, ry, food) { const I = K.I, s = Math.sin(ry), c = Math.cos(ry), at = (u, v) => [x + u * c + v * s, z - u * s + v * c], W = I.mat('#f3f1ec', .18), M = I.mat('#cfd3d6', .18, .95); I.put(new THREE.LatheGeometry([[0, 0], [.07, 0], [.08, .006], [.125, .016], [.128, .02], [.08, .011], [0, .008]].map(p => new THREE.Vector2(...p)), 24), W, x, y, z); for (const [u, w] of [[-.17, .02], [.17, .014]]) { const [a, e] = at(u, 0); I.box(w, .003, .19, M, a, y, e, ry, 0); } { const [a, e] = at(.17, -.18); I.put(new THREE.CylinderGeometry(.034, .028, .11, 14, 1, true), I.mat('#dfeef2', .05, .3), a, y + .055, e); } { const [a, e] = at(-.24, 0); I.box(.09, .012, .17, I.mat('#7b1f2b', .95), a, y, e, ry, .004); } if (food) for (let k = 0; k < 5; k++) K.goods(['spud', 'leaf', 'ball', 'loaf', 'spud'][k], ['crust', 'leaf', 'tomato', 'maple', 'potato'][k], x + Math.cos(k * 1.3) * .038, y + .012, z + Math.sin(k * 1.3) * .038, .05, .03, .05, k); }
// a hanging lamp: cone, globe or bare bulb
export function pendant(K, x, y, z, top, { kind = 'cone', col = '#1c1d1f', r = .2, light = '#ffc988', i = .7 } = {}) { const I = K.I, C = I.mat(col, .4, .35); I.cyl(.005, top - y - .1, I.mat('#111', .6), x, y + .1, z); if (kind === 'cone') { I.put(new THREE.CylinderGeometry(r * .22, r, r * .85, 22, 1, true), C, x, y + r * .4, z); I.put(new THREE.CylinderGeometry(r * .2, r * .92, r * .8, 22, 1, true).scale(-1, 1, 1), I.mat('#f6e6c8', .6, 0, .9), x, y + r * .4, z); } if (kind === 'globe') I.put(new THREE.SphereGeometry(r, 18, 12), I.mat(light, 1, 0, 1.5), x, y, z); else I.put(new THREE.SphereGeometry(.045, 10, 8), I.mat(light, 1, 0, 2.6), x, y + .02, z); K.light(x, y - .06, z, light, i, kind === 'cone' ? .9 : 0); }
export function greenery(K, x, z, h = 1.4, pot = 'gloss:#d9d5cb') { const I = K.I, r = K.r; K.put(new THREE.CylinderGeometry(.21, .16, .38, 20), pot, x, .19, z); I.cyl(.19, .01, I.mat('#33261a', 1), x, .37, z); for (let i = 0; i < 22; i++) { const a = r() * 6.3, up = .3 + r() * (h - .5), t = .5 + r() * .8, g = new THREE.PlaneGeometry(.11, .42, 2, 5), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const v = p.getY(k) / .42 + .5, w = Math.sin(Math.PI * Math.min(1, v * .92 + .06)); p.setX(k, p.getX(k) * w); p.setZ(k, -v * v * .16 + Math.abs(p.getX(k)) * .3); p.setY(k, v * .42); } g.computeVertexNormals(); const back = g.clone(); back.index.array.reverse(); back.computeVertexNormals(); for (const q of [g, back]) I.put(q, I.mat(i % 3 ? '#3f6d3a' : '#5c8a45', .5), x + Math.sin(a) * .05, .36 + up * .7, z + Math.cos(a) * .05, a, t); I.put(new THREE.CylinderGeometry(.006, .008, up * .7, 5), I.mat('#54703a', .8), x + Math.sin(a) * .03, .36 + up * .35, z + Math.cos(a) * .03); } K.solid(x, z, .44, .44); }
