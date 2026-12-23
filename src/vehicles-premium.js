// Performance cars. The skin is one smooth lofted surface with a flush glasshouse, and every light, grille,
// vent and shut line is projected onto it, so nothing floats and nothing looks bolted on.
import * as THREE from 'three';
import {
  PAINT, TRIM, PLASTIC, CHROME, REFLECTOR, BRUSHED, UNDERBODY, GLOSS, RUBBER,
  BLACK, DARK, CHARCOAL, CHR, STEELC, HEAD, TAIL, INDL, INDR, MARK,
} from './vehicles-mats.js';
import { lerp, clamp, smoothstep, computeCreaseNormals, plateArt } from './vehicles-geom.js';

const TINT = [0.09, 0.0, 0.25], TINTC = 0x0a0d11, CARBON = [0.34, 0.25, 0.8];

// monotone cubic through [[x, y], ...]: flowing lines without overshoot
function curve(p) {
  if (typeof p === 'number') return () => p;
  const n = p.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return x => {
    if (x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1];
    let i = 0; while (x > p[i + 1][0]) i++;
    const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * p[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}

class Skin {
  constructor(b, o) {
    this.b = b; this.o = o; this.tris = []; this.bins = {};
    this.h = o.W / 2; this.zf = o.L / 2; this.zb = -o.L / 2;
    this.top = curve(o.top); this.half = curve(o.half); this.sh = curve(o.shoulder); this.bot = curve(o.bot); this.roof = curve(o.roof);
    b.setWear({ saltBase: o.clear - 0.05, saltHeight: 0.3, saltAmount: 0.22, rustLevel: 0, snowLevel: 0.1, arches: [], rearZ: -99 });
    this.body(); this.cabin(); this.under();
  }
  // plan-view sweep: the corners of the nose and tail fall back from the centre line
  bend(x, z) { const o = this.o, k = Math.min(1, Math.abs(x) / this.h), f = smoothstep(o.fz + .05, this.zf, z), r = smoothstep(o.rz - .05, this.zb, z); return z - f * (o.sweepF ?? .3) * k ** 2.3 + r * (o.sweepR ?? .2) * k ** 2.6; }
  body() {
    const o = this.o, zs = new Set(), A = o.wr + (o.archGap ?? .045), n = 34;
    for (let i = 0; i <= n; i++) zs.add(lerp(this.zb, this.zf, i / n));
    for (const e of [.012, .035, .075, .13]) { zs.add(this.zb + e); zs.add(this.zf - e); }
    for (const z of [o.fz, o.rz]) for (let i = 0; i <= 14; i++) zs.add(z - Math.cos(i / 14 * Math.PI) * A);
    const list = [...zs].map(z => +z.toFixed(4)).sort((a, b) => a - b).filter((z, i, a) => !i || z - a[i - 1] > .004), rings = [];
    for (const z of list) {
      const d = Math.min(z - this.zb, this.zf - z), e = .15, k = d < e ? 1 - Math.sqrt(Math.max(0, 1 - (1 - d / e) ** 2)) : 0;
      let w = this.half(z) - k * .075, yt = this.top(z) - k * (z > 0 ? o.noseDrop ?? .10 : o.tailDrop ?? .05), yb = this.bot(z) + k * .03, ys = Math.min(this.sh(z), yt - .035);
      let near = 0; for (const c of [o.fz, o.rz]) { const q = A * A - (z - c) ** 2; if (q > 0) yb = Math.max(yb, o.wr + Math.sqrt(q)); near = Math.max(near, 1 - smoothstep(A * .8, A * 1.75, Math.abs(z - c))); }
      w += near * (o.flare ?? .022); ys = Math.max(ys, Math.min(yb + .05, yt - .02)); yb = Math.min(yb, ys - .02);
      const t = o.deck ?? .80, cr = o.crown ?? .05, l = (a, c, q) => lerp(a, c, q), H = ys - yb, bul = (o.bulge ?? .018) * smoothstep(0, .35, d);
      const p = [[0, yb], [w * .6, yb], [w * .93, yb + .004], [w * .975, yb + Math.min(.04, H * .2)], [w * (.988 - (o.scoop ?? .02) * (1 - near)), yb + H * .36], [w * (.992 - (o.scoop ?? .02) * .5 * (1 - near)), yb + H * .68], [w, ys],
        [w * l(1, t, .16), l(ys, yt, .42)], [w * l(1, t, .5), l(ys, yt, .78)], [w * t, yt - .004], [w * t * .74, yt + bul + cr * .30], [w * t * .42, yt + bul * .8 + cr * .72], [0, yt + cr]];
      const R = []; for (const [x, y] of p) R.push([x, y, this.bend(x, z)]); for (let i = p.length - 2; i > 0; i--) R.push([-p[i][0], p[i][1], this.bend(p[i][0], z)]); rings.push(R);
    }
    const lowY = o.clear + .055; this.emit(rings, true, (x, y, z) => y < lowY ? [o.sill ?? BLACK, TRIM] : [o.color, o.fin ?? PAINT]);
  }
  cabin() {
    const o = this.o, C = o.cab, zs = new Set(), n = 26; for (let i = 0; i <= n; i++) zs.add(lerp(C.z0, C.z1, i / n)); for (const z of [C.r0, C.r1, C.g0, C.g1, C.b, C.b - .045, C.b2, C.b2 && C.b2 - .04]) if (z) zs.add(z);
    const list = [...zs].map(z => +z.toFixed(4)).sort((a, b) => a - b), rings = [], hb = curve(C.hb), hr = curve(C.hr);
    for (const z of list) {
      const base = this.top(z) - .03, y = Math.max(base + .004, this.roof(z)), H = y - base, b = hb(z), k = smoothstep(0, .34, H), r = lerp(b * .985, hr(z), k), cr = (C.crown ?? .035) * k;
      const p = [[b, base], [lerp(b, r, .5) + .012 * k, base + H * .46], [r + .022 * k, y - .062 * k], [r - .012 * k, y - .018 * k], [r - .055 * k, y], [r * .5, y + cr * .72], [0, y + cr]];
      const R = []; for (const [x, yy] of p) R.push([x, yy, z - (o.screenBow ?? .16) * smoothstep(C.r1, C.z1, z) * (Math.abs(x) / b) ** 2 + (o.rearBow ?? .06) * smoothstep(C.r0, C.z0, z) * (Math.abs(x) / b) ** 2]); for (let i = p.length - 2; i >= 0; i--) R.push([-p[i][0], p[i][1], R[i][2]]); rings.push(R);
    }
    const G = [TINTC, TINT], body = [o.color, o.fin ?? PAINT], roofC = o.roofColor != null ? [o.roofColor, o.roofFin ?? CARBON] : body, B = [BLACK, GLOSS], m = rings[0].length;
    this.emit(rings, false, null, (j, i) => { // column 0,1 is side glass, 2 and 3 the roof rail, the rest screen or roof
      const c = i < m / 2 - .5 ? i : m - 2 - i, z = (list[j] + list[j + 1]) / 2;
      if (c <= 1) { if (z < C.g0 || z > C.g1) return body; if (C.b && z < C.b && z > C.b - .045 || C.b2 && z < C.b2 && z > C.b2 - .04) return B; return G; }
      if (c <= 3) return z > C.r0 && z < C.r1 ? roofC : C.blackA && z > C.r1 ? B : body;
      return z > C.r1 || z < C.r0 ? G : roofC;
    });
  }
  emit(rings, closed, byPos, byCell) {
    const m = rings[0].length, P = [], tag = [], q = closed ? m : m - 1, tri = (a, b, c, t) => { P.push(...a, ...b, ...c); tag.push(t); };
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < q; i++) {
      const a = rings[j][i], b = rings[j][(i + 1) % m], c = rings[j + 1][i], d = rings[j + 1][(i + 1) % m], t = byCell ? byCell(j, i) : byPos((a[0] + d[0]) / 2, (a[1] + d[1]) / 2, (a[2] + d[2]) / 2);
      tri(a, b, c, t); tri(b, d, c, t);
    }
    if (closed) for (const [R, f] of [[rings[0], 1], [rings.at(-1), 0]]) { // cap: strips between left and right so the fascia keeps its curve
      const h = m / 2; for (let i = 0; i < h; i++) { const a = R[i], b = R[i + 1], c = R[(m - i) % m], d = R[(m - i - 1) % m], t = byPos(0, (a[1] + b[1]) / 2, a[2]); const x = (p, q, r) => (f ? tri(p, r, q, t) : tri(p, q, r, t)); x(a, b, c); x(b, d, c); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); computeCreaseNormals(g, 40);
    const N = g.attributes.normal.array, groups = new Map(); tag.forEach((t, i) => { const k = t[0] + '|' + t[1].join(); let e = groups.get(k); if (!e) groups.set(k, e = { t, p: [], n: [] }); for (let v = i * 9; v < i * 9 + 9; v++) { e.p.push(P[v]); e.n.push(N[v]); } });
    for (const { t, p, n } of groups.values()) { const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); s.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); this.b.add(s, t[0], t[1], t[1] === TINT || t[1] === GLOSS ? { noWear: true } : {}); }
    for (let i = 0; i < P.length; i += 9) this.tris.push(P.slice(i, i + 9));
  }
  under() {
    const { b, o, h } = this; b.box(o.W * .74, .05, o.L - .9, 0, o.clear + .03, 0, BLACK, UNDERBODY, { r: 0, seg: 0, noWear: true, ao: .4 });
    for (const s of [-1, 1]) for (const z of [o.fz, o.rz]) b.wheelArch(s, z, o.wr, Math.min(h, this.half(z)) - .03, 0, .34, 0, BLACK, TRIM, o.wr + .05);
  }
  // nearest skin point along an axis. dir: 'f' front, 'r' rear, 'l' +x side, 'R' -x side, 't' top
  cast(dir, u, v) {
    const ax = dir === 'f' || dir === 'r' ? [0, 1, 2] : dir === 't' ? [0, 2, 1] : [2, 1, 0], sg = dir === 'r' || dir === 'R' ? -1 : 1, S = .12; let B = this.bins[dir];
    if (!B) { B = this.bins[dir] = new Map(); this.tris.forEach((t, i) => { const a = [t[ax[0]], t[3 + ax[0]], t[6 + ax[0]]], c = [t[ax[1]], t[4 + ax[1] - 1], t[6 + ax[1]]]; for (let x = Math.floor(Math.min(...a) / S); x <= Math.floor(Math.max(...a) / S); x++) for (let y = Math.floor(Math.min(...c) / S); y <= Math.floor(Math.max(...c) / S); y++) { const k = x + ',' + y; let l = B.get(k); if (!l) B.set(k, l = []); l.push(i); } }); }
    let best = null; for (const i of B.get(Math.floor(u / S) + ',' + Math.floor(v / S)) || []) {
      const t = this.tris[i], x0 = t[ax[0]], y0 = t[ax[1]], x1 = t[3 + ax[0]], y1 = t[3 + ax[1]], x2 = t[6 + ax[0]], y2 = t[6 + ax[1]], D = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2); if (Math.abs(D) < 1e-9) continue;
      const a = ((y1 - y2) * (u - x2) + (x2 - x1) * (v - y2)) / D, b = ((y2 - y0) * (u - x2) + (x0 - x2) * (v - y2)) / D, c = 1 - a - b; if (a < -1e-3 || b < -1e-3 || c < -1e-3) continue;
      const w = a * t[ax[2]] + b * t[3 + ax[2]] + c * t[6 + ax[2]]; if (best === null || w * sg > best * sg) best = w;
    } return best;
  }
  // wrap a patch over the skin. map(u, v) with u, v in 0..1 gives a point in the view plane
  patch(dir, map, nu, nv, off, put) {
    const sg = dir === 'r' || dir === 'R' ? -1 : 1, G = []; let last = null;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [a, b] = map(i / nu, j / nv); let w = this.cast(dir, a, b); for (let q = 1; w === null && q < 9; q++) w = this.cast(dir, a * (1 - q * .012), dir === 't' ? b * (1 - q * .01) : b + q * .014); if (w === null) w = last ?? 0; last = w; w += sg * off; G.push(dir === 'f' || dir === 'r' ? [a, b, w] : dir === 't' ? [a, w, b] : [w, b, a]); }
    const P = [], U = []; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i; for (const q of [k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1]) { P.push(...G[q]); U.push((q % (nu + 1)) / nu, Math.floor(q / (nu + 1)) / nv); } }
    const ax = dir === 't' ? 1 : dir === 'f' || dir === 'r' ? 2 : 0, e = i => [P[i + 3] - P[i], P[i + 4] - P[i + 1], P[i + 5] - P[i + 2]], f = i => [P[i + 6] - P[i], P[i + 7] - P[i + 1], P[i + 8] - P[i + 2]]; let s = 0; for (let i = 0; i < P.length; i += 9) { const a = e(i), b = f(i), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; s += n[ax]; }
    if (s * sg < 0) for (let i = 0, v = 0; i < P.length; i += 9, v += 6) { for (let c = 0; c < 3; c++) [P[i + 3 + c], P[i + 6 + c]] = [P[i + 6 + c], P[i + 3 + c]]; for (let c = 0; c < 2; c++) [U[v + 2 + c], U[v + 4 + c]] = [U[v + 4 + c], U[v + 2 + c]]; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); put(g);
  }
  paint(dir, map, color, fin, o = {}) { this.patch(dir, map, Math.max(o.nu ?? 8, 10), o.nv === 1 ? 1 : Math.max(o.nv ?? 3, 7), (o.off ?? .005) + .003, g => { g.deleteAttribute('uv'); this.b.add(g, color, fin, { noWear: true }); }); }
  light(dir, map, ch, color, o = {}) { this.patch(dir, map, o.nu ?? 8, o.nv ?? 2, (o.off ?? .011) + .004, g => { const n = g.attributes.position.count, c = new THREE.Color(color), col = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3); g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('lamp', new THREE.BufferAttribute(new Float32Array(n).fill(ch), 1)); this.b.b.lamp.push(g); }); }
  art(dir, key, map, w, h, draw, o = {}) { const r = this.b.atlas.region(key, w, h, o.ppm ?? 500, draw); this.patch(dir, map, 6, 2, o.off ?? .012, g => { const uv = g.attributes.uv, m = dir === 'r' || dir === 'l'; for (let i = 0; i < uv.count; i++) uv.setXY(i, lerp(r.u0, r.u1, m ? 1 - uv.getX(i) : uv.getX(i)), lerp(r.v0, r.v1, uv.getY(i))); this.b.b.art.push(g); }); }
  both(f) { for (const s of [-1, 1]) f(s, s > 0 ? 'l' : 'R', s > 0 ? INDL : INDR); }
  line(dir, pts, w, color = BLACK, fin = TRIM, o = {}) { const L = curve2(pts); this.paint(dir, (u, v) => { const [p, n] = L(u); return [p[0] + n[0] * (v - .5) * w, p[1] + n[1] * (v - .5) * w]; }, color, fin, { nu: o.nu ?? 10, nv: 1, off: o.off ?? .004 }); }
  glow(dir, pts, w, ch, color, o = {}) { const L = curve2(pts); this.light(dir, (u, v) => { const [p, n] = L(u), q = o.taper ? lerp(1, o.taper, u) : 1; return [p[0] + n[0] * (v - .5) * w * q, p[1] + n[1] * (v - .5) * w * q]; }, ch, color, { nu: o.nu ?? 10, nv: 1, off: o.off ?? .013 }); }
}
// point and normal along a polyline
function curve2(p) { const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const T = L.at(-1); return u => { let s = u * T, i = 1; while (i < p.length - 1 && s > L[i]) i++; const a = p[i - 1], b = p[i], t = (s - L[i - 1]) / (L[i] - L[i - 1] || 1), dx = b[0] - a[0], dy = b[1] - a[1], q = Math.hypot(dx, dy) || 1; return [[lerp(a[0], b[0], t), lerp(a[1], b[1], t)], [-dy / q, dx / q]]; }; }
// four corners, bottom-left first
const quad = (a, b, c, d) => (u, v) => [lerp(lerp(a[0], b[0], u), lerp(d[0], c[0], u), v), lerp(lerp(a[1], b[1], u), lerp(d[1], c[1], u), v)];
// superellipse: r = 1 is an ellipse, towards 0 a rectangle
const blob = (cx, cy, w, h, r = 1, skew = 0) => (u, v) => { const x = u * 2 - 1, y = v * 2 - 1, X = x * Math.sqrt(1 - r * y * y / 2), Y = y * Math.sqrt(1 - r * x * x / 2); return [cx + X * w / 2 + Y * skew, cy + Y * h / 2]; };
const mir = (s, f) => (u, v) => { const [a, b] = f(u, v); return [a * s, b]; };
const pts = (s, p) => p.map(([a, b]) => [a * s, b]);

// shut lines, handles, mirrors, badges, tips: shared by all of them
function dress(k, o) {
  const { b } = k, C = o.cab;
  k.both((s, side) => {
    for (const d of o.doors) k.line(side, d, .008);
    k.line(side, [[o.rz + o.wr + .1, o.clear + .135], [o.fz - o.wr - .1, o.clear + .115]], .035, o.skirt ?? BLACK, GLOSS, { nu: 8, off: .010 });
    for (const [z, y] of o.handles) { const x = k.cast(side, z, y) ?? s * k.h; b.box(.022, .024, .15, x + s * .006, y, z, o.handleC ?? o.color, PAINT, { r: .009, seg: 1, noWear: true }); }
    const mz = o.mirror[0], my = o.mirror[1], mx = k.top(mz) < my ? curve(C.hb)(mz) : k.half(mz) * .88;
    b.strutQuad([[s * (mx - .05), my - .03, mz + .05], [s * (mx - .05), my - .03, mz - .03], [s * (mx + .10), my + .005, mz - .02], [s * (mx + .10), my + .005, mz + .04]], [[s * (mx - .05), my - .01, mz + .05], [s * (mx - .05), my - .01, mz - .03], [s * (mx + .10), my + .02, mz - .02], [s * (mx + .10), my + .02, mz + .04]], BLACK, GLOSS, { noWear: true });
    b.sphere(.1, s * (mx + .175), my + .055, mz + .012, o.mirrorC ?? o.color, o.mirrorC != null ? GLOSS : PAINT, { s: [1.02, .66, .62], seg: 14, h: 9, noWear: true });
    b.box(.165, .095, .012, s * (mx + .172), my + .055, mz - .045, 0x9fb0bd, REFLECTOR, { r: .02, seg: 1, noWear: true });
  });
  for (const [x, y, r] of o.tips) for (const s of [-1, 1]) { const z = (k.cast('r', s * x, y) ?? k.zb) - .012; b.cyl(r, r * .96, .16, s * x, y, z + .05, o.tipC ?? 0x9ca2a8, BRUSHED, { axis: 'z', seg: 18, noWear: true }); b.cyl(r * .84, r * .84, .012, s * x, y, z - .029, 0x050506, UNDERBODY, { axis: 'z', seg: 16, noWear: true }); }
  const cz = lerp(C.r0, C.r1, .1); b.slab([[cz, k.roof(cz) + .02], [cz + .17, k.roof(cz + .17) + .02], [cz + .02, k.roof(cz) + .085]], .03, o.roofColor ?? o.color, GLOSS, { bevel: .008, noWear: true });
  b.wiper(.05, k.top(C.z1 - .05) + .03, C.z1 - .07, .46, 1.6); b.wiper(-.5, k.top(C.z1 - .05) + .03, C.z1 - .07, .46, 1.6);
}
function plates(k, seed, fy, ry, w = .4) {
  const h = w * .42, d = plateArt(seed);
  for (const [dir, y] of [['f', fy], ['r', ry]]) { if (y == null) continue; const zz = [-w / 2, 0, w / 2].map(x => k.cast(dir, x, y) ?? 0), sg = dir === 'f' ? 1 : -1, z = (sg > 0 ? Math.max(...zz) : Math.min(...zz)) + sg * .022; k.b.box(w + .02, h + .02, .02, 0, y, z - sg * .008, BLACK, TRIM, { r: .004, seg: 1, noWear: true }); k.b.art('plate', w, h, d, 0, y, z + sg * .004, { ry: sg > 0 ? 0 : Math.PI, ppm: 500 }); }
}
function badge(k, dir, key, x, y, w, h, str, col = '#dfe4e8') { k.art(dir, key, quad([x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]), w, h, (g, W, H) => { g.font = `italic 800 ${H * .9}px "Helvetica Neue", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const m = g.measureText(str).width; g.translate(W / 2, H / 2 + H * .04); if (m > W * .96) g.scale(W * .96 / m, 1); g.fillStyle = col; g.fillText(str, 0, 0); }, { ppm: 900 }); }
function slats(k, dir, x0, x1, y0, y1, n, w, color, fin, vertical = true, o = {}) { for (let i = 0; i < n; i++) { const t = (i + .5) / n; vertical ? k.line(dir, [[lerp(x0, x1, t), y0(t)], [lerp(x0, x1, t), y1(t)]], w, color, fin, { nu: 5, off: o.off ?? .014 }) : k.line(dir, [[x0, lerp(y0(0), y1(0), t)], [x1, lerp(y0(1), y1(1), t)]], w, color, fin, { nu: 10, off: o.off ?? .012 }); } }
const wing = (b, y, z, w, chord, color, fin, posts, hy) => { b.slab([[z - chord / 2, y + .03], [z + chord / 2, y - .008], [z + chord / 2, y + .008], [z - chord / 2, y + .052]], w, color, fin, { bevel: .008, noWear: true }); for (const s of [-1, 1]) if (posts) b.strutQuad([[s * posts - .011, hy, z + chord * .1], [s * posts + .011, hy, z + chord * .1], [s * posts + .011, hy, z + chord * .5], [s * posts - .011, hy, z + chord * .5]], [[s * posts - .011, y + .02, z - chord * .25], [s * posts + .011, y + .02, z - chord * .25], [s * posts + .011, y + .01, z + chord * .1], [s * posts - .011, y + .01, z + chord * .1]], BLACK, GLOSS, { noWear: true }); };

// ---------------------------------------------------------------- BMW M5
export function m5(b, c, seed) {
  const o = {
    L: 4.98, W: 1.90, wr: .35, fz: 1.50, rz: -1.48, clear: .13, color: c, sweepF: .30, sweepR: .22, crown: .045, bulge: .022, noseDrop: .055, tailDrop: .035, flare: .03,
    top: [[-2.49, .97], [-2.30, 1.03], [-1.75, 1.02], [-1.0, .985], [.9, .955], [1.3, .93], [2.1, .87], [2.40, .82], [2.49, .80]],
    half: [[-2.49, .82], [-2.1, .90], [-1.48, .925], [0, .925], [1.5, .925], [2.15, .89], [2.49, .81]],
    shoulder: [[-2.49, .80], [-1.5, .83], [0, .79], [1.5, .755], [2.49, .66]], bot: [[-2.49, .175], [-2.0, .15], [1.95, .13], [2.49, .16]],
    roof: [[-2.0, 1.0], [-1.55, 1.19], [-1.0, 1.385], [-.35, 1.455], [.1, 1.45], [.42, 1.38], [.8, 1.19], [1.22, .93]], roofColor: 0x15171a,
    cab: { z0: -1.98, z1: 1.2, r0: -1.0, r1: .38, g0: -1.30, g1: .92, b: -.12, hb: [[-1.98, .60], [-1.4, .74], [-.5, .80], [.5, .79], [1.2, .66]], hr: [[-2, .50], [-1, .575], [.1, .60], [1.2, .56]] },
    doors: [[[1.02, .30], [.96, .75], [.90, .93]], [[-.14, .24], [-.14, .97]], [[-1.02, .52], [-1.10, .75], [-1.22, .98]]], handles: [[.10, .845], [-.95, .865]], mirror: [.72, .99], mirrorC: 0x101214,
    tips: [[.56, .235, .049], [.68, .235, .049]], tipC: 0x55595e,
  };
  const k = new Skin(b, o);
  // kidneys
  for (const s of [-1, 1]) { k.paint('f', blob(s * .175, .555, .315, .235, .42), 0x0c0d0f, GLOSS, { nu: 8, nv: 8, off: .008 }); k.paint('f', blob(s * .175, .553, .275, .196, .42), 0x040405, PLASTIC, { nu: 8, nv: 8, off: .011 }); slats(k, 'f', s * .175 - .11, s * .175 + .11, () => .475, () => .632, 6, .009, 0x23262a, GLOSS); }
  // bumper: three intakes with a centre duct
  k.paint('f', quad([-.40, .20], [.40, .20], [.46, .385], [-.46, .385]), 0x060607, PLASTIC, { nu: 12, nv: 4, off: .006 });
  k.both(s => { k.paint('f', mir(s, quad([.52, .20], [.80, .24], [.76, .43], [.56, .40])), 0x060607, PLASTIC, { nu: 6, nv: 4 }); k.line('f', pts(s, [[.50, .19], [.545, .41], [.77, .445]]), .018, o.color, PAINT, { off: .012 }); });
  k.line('f', [[-.78, .165], [0, .15], [.78, .165]], .035, 0x0d0e10, CARBON, { nu: 16, off: .02 });
  k.both((s, side, ind) => { // twin L-shaped running lights
    k.paint('f', mir(s, quad([.40, .565], [.835, .585], [.80, .675], [.415, .665])), 0x0b0d10, GLOSS, { nu: 10, nv: 4, off: .007 });
    for (const x of [.475, .655]) { k.light('f', mir(s, blob(x + .035, .623, .075, .052, .7)), HEAD, 0xf4f7ff, { nu: 5, nv: 4, off: .012 }); k.glow('f', pts(s, [[x + .10, .592], [x - .035, .588], [x - .035, .655]]), .012, MARK, 0xf2f6ff, { off: .015 }); }
    k.glow('f', pts(s, [[.79, .60], [.775, .66]]), .016, ind, 0xff9510, { nu: 3 });
    // tail lamps: slim L shapes
    k.paint('r', mir(s, quad([.36, .775], [.83, .765], [.80, .905], [.40, .895])), 0x23070a, GLOSS, { nu: 10, nv: 4, off: .007 });
    k.glow('r', pts(s, [[.40, .872], [.76, .882], [.81, .80], [.52, .79]]), .026, TAIL, 0xe01218, { nu: 16 }); k.glow('r', pts(s, [[.44, .832], [.72, .838]]), .014, ind, 0xff8c0a);
    k.paint(side, quad([1.10, .60], [1.02, .60], [1.04, .72], [1.16, .72]), BLACK, GLOSS, { nu: 3, nv: 3 }); badge(k, side, 'M5', 1.09, .665, .1, .035, 'M5');
    k.line(side, [[1.02, .70], [0, .745], [-1.05, .775]], .006, 0x000000, TRIM, { nu: 14, off: .002 });
  });
  k.line('t', [[-.34, 2.2], [-.42, 1.25]], .012, o.color, PAINT, { off: .008 }); k.line('t', [[.34, 2.2], [.42, 1.25]], .012, o.color, PAINT, { off: .008 });
  // diffuser and lip
  k.paint('r', quad([.66, .20], [-.66, .20], [-.72, .33], [.72, .33]), 0x0b0c0e, CARBON, { nu: 14, nv: 4, off: .006 }); for (const x of [-.3, -.1, .1, .3]) b.box(.012, .11, .14, x, .215, k.zb + .06, BLACK, GLOSS, { r: 0, seg: 0, noWear: true });
  b.slab([[-2.40, 1.02], [-2.24, 1.055], [-2.25, 1.070], [-2.42, 1.062]], 1.10, 0x111316, CARBON, { bevel: .006, noWear: true });
  badge(k, 'r', 'M5', .60, .72, .13, .045, 'M5'); roundel(k, 0, .735, .038);
  dress(k, o); plates(k, seed, .335, .56);
  return { wheels: [o.fz, o.rz, o.wr, .275, 'sport', .80] };
}
function roundel(k, x, y, r) { for (const [d, yy] of [['f', y], ['r', y + .10]]) { k.paint(d, blob(x, yy, r * 2.2, r * 2.2), 0x101215, GLOSS, { nu: 6, nv: 6, off: .012 }); k.art(d, 'rnd', blob(x, yy, r * 1.9, r * 1.9), .08, .08, (g, w, h) => { const q = w / 2; g.fillStyle = '#d8dde2'; g.beginPath(); g.arc(q, q, q, 0, 7); g.fill(); for (const a of [0, Math.PI]) { g.fillStyle = '#2f7fc4'; g.beginPath(); g.moveTo(q, q); g.arc(q, q, q * .92, a, a + Math.PI / 2); g.fill(); } }, { off: .015, ppm: 900 }); } }
function star(k, dir, x, y, r) { b3(k, dir, x, y, r); for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * 2.0944; k.line(dir, [[x, y], [x + Math.cos(a) * r, y + Math.sin(a) * r]], r * .16, CHR, CHROME, { nu: 3, off: .024 }); } }
function b3(k, dir, x, y, r) { const p = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI * 2; p.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } k.line(dir, p, r * .16, CHR, CHROME, { nu: 20, off: .024 }); }

// ---------------------------------------------------------------- Mercedes-AMG GT 63 S, four-door fastback
export function gt63(b, c, seed) {
  const o = {
    L: 5.05, W: 1.95, wr: .355, fz: 1.56, rz: -1.42, clear: .125, color: c, sweepF: .36, sweepR: .26, crown: .06, bulge: .012, noseDrop: .12, tailDrop: .09, flare: .035, deck: .76,
    top: [[-2.525, .90], [-2.3, .985], [-1.8, 1.01], [-1.0, .98], [.85, .95], [1.4, .905], [2.15, .80], [2.525, .67]],
    half: [[-2.525, .80], [-2.1, .915], [-1.42, .95], [0, .925], [1.56, .945], [2.2, .90], [2.525, .80]],
    shoulder: [[-2.525, .72], [-1.45, .80], [0, .745], [1.55, .72], [2.525, .54]], bot: [[-2.525, .175], [-2.0, .15], [1.95, .125], [2.525, .15]],
    roof: [[-2.3, .99], [-1.75, 1.13], [-1.0, 1.32], [-.3, 1.415], [.15, 1.40], [.5, 1.315], [.95, 1.11], [1.32, .90]],
    cab: { z0: -2.28, z1: 1.30, r0: -.92, r1: .42, g0: -1.42, g1: 1.0, b: -.08, hb: [[-2.28, .50], [-1.5, .73], [-.5, .80], [.5, .79], [1.3, .65]], hr: [[-2.3, .38], [-1, .54], [.1, .59], [1.3, .54]] },
    doors: [[[1.08, .30], [1.02, .72], [.96, .91]], [[-.10, .24], [-.10, .94]], [[-.98, .52], [-1.04, .72], [-1.18, .96]]], handles: [[.14, .80], [-.86, .82]], mirror: [.78, .965],
    tips: [[.50, .245, .045], [.62, .245, .045]], tipC: 0x3a3d41,
  };
  const k = new Skin(b, o);
  // Panamericana grille: a wide A with fifteen vertical blades
  const W0 = .54, W1 = .42; k.paint('f', quad([-W0, .315], [W0, .315], [W1, .595], [-W1, .595]), 0x050506, PLASTIC, { nu: 14, nv: 6, off: .007 });
  for (let i = 0; i < 15; i++) { const t = (i + .5) / 15 * 2 - 1; k.line('f', [[t * W0 * .97, .325], [t * W1 * .97, .585]], .012, 0xc9ced3, CHROME, { nu: 5, off: .016 }); }
  k.line('f', [[-W0, .315], [-W1, .597], [W1, .597], [W0, .315]], .012, 0x1a1c1f, GLOSS, { nu: 26, off: .014 }); star(k, 'f', 0, .455, .082);
  k.both((s, side, ind) => {
    k.paint('f', mir(s, quad([.61, .20], [.85, .25], [.80, .43], [.64, .41])), 0x060607, PLASTIC, { nu: 6, nv: 4 }); for (const y of [.28, .345]) k.line('f', pts(s, [[.62, y], [.83, y + .03]]), .016, o.color, PAINT, { off: .014 });
    k.paint('f', mir(s, quad([.50, .555], [.86, .60], [.80, .69], [.52, .655])), 0x0b0d10, GLOSS, { nu: 10, nv: 5, off: .007 });
    for (const x of [.575, .66, .735]) k.light('f', mir(s, blob(x, .612 + (x - .575) * .14, .058, .046, .5)), HEAD, 0xf4f7ff, { nu: 4, nv: 4 });
    k.glow('f', pts(s, [[.52, .645], [.70, .672], [.80, .682]]), .013, MARK, 0xf2f6ff, { off: .015 }); k.glow('f', pts(s, [[.83, .61], [.805, .675]]), .014, ind, 0xff9510, { nu: 3 });
    // tail: very slim wrap-around
    k.paint('r', mir(s, quad([.30, .835], [.86, .775], [.84, .845], [.32, .895])), 0x2a070a, GLOSS, { nu: 12, nv: 3, off: .007 }); k.glow('r', pts(s, [[.33, .872], [.60, .85], [.835, .817]]), .026, TAIL, 0xe01218, { nu: 14 }); k.glow('r', pts(s, [[.36, .848], [.62, .825]]), .010, ind, 0xff8c0a);
    k.paint(side, quad([1.10, .55], [.98, .56], [1.0, .66], [1.17, .68]), BLACK, GLOSS, { nu: 4, nv: 3 }); k.line(side, [[1.14, .625], [.94, .615]], .012, CHR, CHROME, { nu: 4, off: .012 }); badge(k, side, 'V8B', .90, .60, .19, .03, 'V8 BITURBO 4MATIC+');
    k.line(side, [[1.05, .66], [0, .715], [-1.0, .755]], .006, 0x000000, TRIM, { nu: 14, off: .002 });
    for (const x of [.16, .30]) k.line('t', pts(s, [[x, 2.3], [x + .10, 1.35]]), .014, o.color, PAINT, { off: .010 });
  });
  k.line('f', [[-.82, .165], [0, .145], [.82, .165]], .04, 0x0d0e10, CARBON, { nu: 16, off: .024 });
  k.paint('r', quad([.66, .20], [-.66, .20], [-.72, .345], [.72, .345]), 0x0b0c0e, CARBON, { nu: 14, nv: 4, off: .006 }); for (const x of [-.32, -.16, 0, .16, .32]) b.box(.012, .12, .15, x, .215, k.zb + .07, BLACK, GLOSS, { r: 0, seg: 0, noWear: true });
  wing(b, .995, -2.30, 1.10, .20, 0x111316, CARBON, 0, 1); badge(k, 'r', 'GT63', -.62, .715, .19, .042, 'GT 63 S'); badge(k, 'r', 'AMG', .62, .715, .16, .042, 'AMG'); star(k, 'r', 0, .79, .05);
  dress(k, o); plates(k, seed, .235, .54);
  return { wheels: [o.fz, o.rz, o.wr, .285, 'sport', .82] };
}

// ---------------------------------------------------------------- Audi RS 6 Avant
export function rs6(b, c, seed) {
  const o = {
    L: 4.995, W: 1.95, wr: .36, fz: 1.48, rz: -1.45, clear: .13, color: c, sweepF: .28, sweepR: .16, crown: .04, bulge: .010, noseDrop: .10, tailDrop: .05, flare: .05,
    top: [[-2.4975, .93], [-2.2, .985], [-1.0, .975], [.95, .95], [1.4, .92], [2.15, .83], [2.4975, .72]],
    half: [[-2.4975, .87], [-2.1, .915], [-1.45, .925], [0, .915], [1.48, .925], [2.15, .89], [2.4975, .82]],
    shoulder: [[-2.4975, .79], [-1.45, .82], [0, .775], [1.48, .745], [2.4975, .60]], bot: [[-2.4975, .175], [-2.0, .15], [1.95, .13], [2.4975, .16]],
    roof: [[-2.47, .99], [-2.2, 1.25], [-1.95, 1.39], [-1.0, 1.45], [-.3, 1.462], [.15, 1.445], [.48, 1.37], [.9, 1.16], [1.28, .92]],
    cab: { z0: -2.45, z1: 1.26, r0: -2.02, r1: .44, g0: -2.0, g1: .97, b: -.12, b2: -1.18, hb: [[-2.45, .70], [-1.8, .79], [-.5, .81], [.5, .80], [1.26, .67]], hr: [[-2.45, .56], [-1.6, .60], [.1, .62], [1.26, .57]] },
    doors: [[[1.05, .30], [.98, .75], [.93, .92]], [[-.14, .24], [-.14, .95]], [[-1.0, .54], [-1.06, .75], [-1.16, .95]]], handles: [[.10, .83], [-.92, .85]], mirror: [.74, .975], mirrorC: 0x101214,
    tips: [[.60, .245, .062]], tipC: 0x2c2f33,
  };
  const k = new Skin(b, o);
  const S = [[-.50, .30], [-.55, .42], [-.44, .635], [.44, .635], [.55, .42], [.50, .30]];
  k.paint('f', (u, v) => { const y = lerp(.30, .635, v), w = y < .42 ? lerp(.50, .55, (y - .30) / .12) : lerp(.55, .44, (y - .42) / .215); return [lerp(-w, w, u), y]; }, 0x060607, GLOSS, { nu: 14, nv: 8, off: .007 });
  for (let i = 0; i < 16; i++) k.line('f', [[-.50 + i * .0667, .305], [-.50 + i * .0667, .63]], .005, 0x1b1d20, GLOSS, { nu: 5, off: .012 }); for (let i = 0; i < 8; i++) k.line('f', [[-.48, .325 + i * .042], [.48, .325 + i * .042]], .005, 0x1b1d20, GLOSS, { nu: 14, off: .012 });
  k.line('f', [...S, S[0]], .010, 0x0c0d0e, GLOSS, { nu: 34, off: .014 }); for (const x of [-.12, -.04, .04, .12]) b3(k, 'f', x, .565, .045); badge(k, 'f', 'RS6', .34, .585, .10, .036, 'RS6');
  k.both((s, side, ind) => {
    k.paint('f', mir(s, quad([.60, .20], [.86, .23], [.85, .47], [.62, .43])), 0x060607, PLASTIC, { nu: 6, nv: 5 }); for (const y of [.28, .36]) k.line('f', pts(s, [[.60, y], [.86, y + .02]]), .012, 0x1c1e21, GLOSS, { off: .013 });
    k.paint('f', mir(s, quad([.46, .59], [.85, .595], [.82, .69], [.48, .68])), 0x0b0d10, GLOSS, { nu: 10, nv: 4, off: .007 }); for (let i = 0; i < 5; i++) k.light('f', mir(s, quad([.50 + i * .058, .60], [.535 + i * .058, .60], [.535 + i * .058, .642], [.50 + i * .058, .642])), HEAD, 0xf4f7ff, { nu: 2, nv: 2 }); for (let i = 0; i < 9; i++) k.glow('f', pts(s, [[.50 + i * .034, .655], [.50 + i * .034, .678]]), .016, MARK, 0xf2f6ff, { nu: 2, off: .014 }); k.glow('f', pts(s, [[.82, .605], [.81, .68]]), .014, ind, 0xff9510, { nu: 3 });
    k.paint('r', mir(s, quad([.38, .75], [.90, .74], [.88, .865], [.42, .86])), 0x2a070a, GLOSS, { nu: 10, nv: 4, off: .007 }); for (let i = 0; i < 12; i++) k.glow('r', pts(s, [[.44 + i * .036, .775], [.45 + i * .036, .842]]), .016, TAIL, 0xe01218, { nu: 2 }); k.glow('r', pts(s, [[.46, .764], [.84, .760]]), .012, ind, 0xff8c0a);
    k.line(side, [[1.05, .715], [0, .755], [-1.0, .785]], .006, 0x000000, TRIM, { nu: 14, off: .002 }); b.bar([s * .60, 1.475, -1.7], [s * .605, 1.48, .1], .014, 0x15171a, GLOSS, { seg: 6, noWear: true });
  });
  k.glow('r', [[-.36, .835], [.36, .835]], .012, TAIL, 0xe01218, { nu: 10 }); for (const x of [-.12, -.04, .04, .12]) b3(k, 'r', x, .775, .042); badge(k, 'r', 'RS6', -.62, .69, .13, .042, 'RS 6');
  k.line('f', [[-.82, .165], [0, .15], [.82, .165]], .035, 0x0d0e10, CARBON, { nu: 16, off: .02 });
  k.paint('r', quad([.66, .20], [-.66, .20], [-.72, .335], [.72, .335]), 0x0b0c0e, CARBON, { nu: 14, nv: 4, off: .006 });
  b.slab([[-2.44, 1.40], [-2.05, 1.445], [-2.05, 1.465], [-2.46, 1.425]], 1.14, 0x101214, CARBON, { bevel: .008, noWear: true });
  dress(k, o); plates(k, seed, .36, .57);
  return { wheels: [o.fz, o.rz, o.wr, .285, 'sport', .82] };
}

// ---------------------------------------------------------------- Lamborghini Huracán
export function huracan(b, c, seed) {
  const o = {
    L: 4.46, W: 1.93, wr: .345, fz: 1.36, rz: -1.26, clear: .105, archGap: .03, color: c, sweepF: .40, sweepR: .14, crown: .03, bulge: .0, noseDrop: .05, tailDrop: .03, flare: .03, deck: .72, scoop: .035,
    top: [[-2.23, .86], [-1.9, .905], [-1.3, .90], [-.6, .84], [.6, .80], [1.36, .785], [1.8, .645], [2.23, .46]],
    half: [[-2.23, .89], [-1.8, .935], [-1.26, .94], [-.3, .885], [.5, .88], [1.36, .915], [1.9, .87], [2.23, .74]],
    shoulder: [[-2.23, .72], [-1.3, .765], [-.4, .70], [.6, .63], [1.36, .615], [2.23, .34]], bot: [[-2.23, .19], [-1.8, .13], [1.8, .105], [2.23, .12]],
    roof: [[-1.95, .90], [-1.4, .985], [-.8, 1.10], [-.25, 1.155], [.08, 1.15], [.45, 1.05], [.95, .865], [1.28, .70]],
    cab: { z0: -1.9, z1: 1.25, r0: -.52, r1: .10, g0: -.82, g1: 1.0, hb: [[-1.9, .52], [-1.0, .66], [-.3, .74], [.5, .73], [1.25, .60]], hr: [[-1.9, .34], [-.6, .48], [0, .50], [1.25, .46]], blackA: true },
    doors: [[[.98, .26], [.95, .62], [.86, .77]], [[-.42, .22], [-.50, .60], [-.40, .80]]], handles: [[-.32, .69]], mirror: [.72, .85],
    tips: [[.30, .37, .046], [.415, .37, .046]], tipC: 0x26282b, screenBow: .24, skirt: 0x0d0e10,
  };
  const k = new Skin(b, o);
  k.paint('f', quad([-.33, .135], [.33, .135], [.22, .20], [-.22, .20]), 0x060607, PLASTIC, { nu: 8, nv: 2 });
  k.both((s, side, ind) => {
    k.paint('f', mir(s, (u, v) => { const x = lerp(.30, .80, u); return [x, lerp(.135 + .03 * u, lerp(.215, .37, Math.min(1, u * 1.35)) - Math.max(0, u - .74) * .25, v)]; }), 0x060607, PLASTIC, { nu: 10, nv: 5, off: .006 });
    k.line('f', pts(s, [[.42, .135], [.585, .36]]), .022, o.color, PAINT, { off: .016 }); k.line('f', pts(s, [[.34, .185], [.80, .245]]), .012, 0x111214, GLOSS, { off: .014 });
    k.paint('t', mir(s, quad([.47, 2.0], [.75, 1.80], [.72, 1.56], [.49, 1.72])), 0x0b0d10, GLOSS, { nu: 6, nv: 8, off: .007 });
    k.light('t', mir(s, blob(.62, 1.74, .11, .12, .6, .02)), HEAD, 0xf4f7ff, { nu: 5, nv: 5 }); k.glow('t', pts(s, [[.51, 1.93], [.60, 1.84], [.72, 1.78]]), .016, MARK, 0xf2f6ff, { off: .015 }); k.glow('t', pts(s, [[.60, 1.84], [.55, 1.72]]), .014, MARK, 0xf2f6ff, { off: .015 }); k.glow('t', pts(s, [[.70, 1.66], [.69, 1.58]]), .02, ind, 0xff9510, { nu: 3 });
    // Y tail lamps in a black band
    k.paint('r', mir(s, quad([.42, .655], [.90, .665], [.88, .775], [.46, .775])), 0x0a0a0b, GLOSS, { nu: 8, nv: 3, off: .006 }); k.glow('r', pts(s, [[.50, .757], [.66, .717], [.86, .717]]), .018, TAIL, 0xf01218); k.glow('r', pts(s, [[.50, .677], [.66, .717]]), .018, TAIL, 0xf01218, { nu: 5 }); k.glow('r', pts(s, [[.72, .742], [.86, .742]]), .012, ind, 0xff8c0a, { nu: 4 });
    k.paint(side, quad([-.88, .30], [-.52, .38], [-.60, .66], [-.80, .70]), 0x060607, PLASTIC, { nu: 6, nv: 6, off: .005 }); k.paint(side, quad([-1.02, .80], [-.60, .80], [-.72, .885], [-.95, .885]), 0x060607, PLASTIC, { nu: 5, nv: 3, off: .005 });
    k.line(side, [[.95, .50], [0, .47], [-.55, .56]], .008, 0x000000, TRIM, { nu: 12, off: .002 });
  });
  for (let i = 0; i < 4; i++) { const z = -.85 - i * .24; k.line('t', [[-.36 + i * .02, z], [0, z - .05], [.36 - i * .02, z]], .10, 0x0c0d0f, GLOSS, { nu: 10, off: .018 }); }
  k.paint('r', quad([.44, .43], [-.44, .43], [-.42, .63], [.42, .63]), 0x060607, PLASTIC, { nu: 10, nv: 4, off: .005 }); slats(k, 'r', -.40, .40, () => .44, () => .62, 11, .008, 0x1c1e21, GLOSS);
  k.paint('r', quad([.66, .20], [-.66, .20], [-.72, .33], [.72, .33]), 0x0b0c0e, CARBON, { nu: 14, nv: 4, off: .006 }); for (const x of [-.45, -.27, -.09, .09, .27, .45]) b.box(.012, .15, .22, x, .22, k.zb + .12, BLACK, GLOSS, { r: 0, seg: 0, noWear: true });
  wing(b, 1.04, -2.02, 1.56, .28, 0x101214, CARBON, .50, .86); badge(k, 'r', 'LAM', 0, .80, .52, .034, 'Lamborghini');
  dress(k, o); plates(k, seed, null, .52, .34);
  return { wheels: [o.fz, o.rz, o.wr, .30, 'sport', .81] };
}

// ---------------------------------------------------------------- Porsche 911 Turbo S
export function p911(b, c, seed) {
  const o = {
    L: 4.535, W: 1.90, wr: .345, fz: 1.27, rz: -1.18, clear: .12, color: c, sweepF: .42, sweepR: .30, crown: .035, bulge: -.030, noseDrop: .10, tailDrop: .10, flare: .035, deck: .80,
    top: [[-2.2675, .74], [-2.05, .88], [-1.6, .945], [-.9, .93], [.7, .90], [1.15, .875], [1.7, .80], [2.05, .69], [2.2675, .56]],
    half: [[-2.2675, .74], [-1.9, .885], [-1.18, .925], [-.3, .865], [.5, .85], [1.27, .885], [1.8, .83], [2.2675, .68]],
    shoulder: [[-2.2675, .60], [-1.18, .76], [-.3, .69], [.6, .69], [1.27, .72], [2.2675, .46]], bot: [[-2.2675, .18], [-1.8, .15], [1.8, .12], [2.2675, .15]],
    roof: [[-2.05, .89], [-1.5, 1.05], [-.9, 1.215], [-.3, 1.30], [.05, 1.297], [.35, 1.23], [.72, 1.05], [1.04, .865]],
    cab: { z0: -2.0, z1: 1.02, r0: -.72, r1: .22, g0: -1.02, g1: .76, b: -.36, hb: [[-2.0, .46], [-1.2, .63], [-.4, .72], [.4, .71], [1.02, .59]], hr: [[-2.0, .34], [-.9, .48], [0, .53], [1.02, .49]] },
    doors: [[[.80, .28], [.80, .68], [.72, .88]], [[-.44, .24], [-.50, .62], [-.42, .89]]], handles: [[-.30, .765]], mirror: [.50, .925],
    tips: [[.50, .27, .047], [.61, .27, .047]], tipC: 0x2b2d30,
  };
  const k = new Skin(b, o);
  k.both((s, side, ind) => {
    // round lamps, four points each
    k.paint('t', mir(s, blob(.655, 1.70, .27, .40, 1)), 0x101317, GLOSS, { nu: 9, nv: 9, off: .008 }); k.line('t', Array.from({ length: 21 }, (_, i) => { const a = i / 20 * 6.2832; return [s * (.655 + Math.cos(a) * .135), 1.70 + Math.sin(a) * .20]; }), .012, o.color, PAINT, { nu: 20, off: .014 });
    for (const [x, z] of [[-.045, .065], [.045, .065], [-.045, -.05], [.045, -.05]]) k.light('t', mir(s, blob(.655 + x, 1.70 + z, .062, .085, 1)), HEAD, 0xf4f7ff, { nu: 4, nv: 4, off: .013 });
    k.paint('f', mir(s, quad([.36, .18], [.74, .22], [.76, .40], [.40, .37])), 0x060607, PLASTIC, { nu: 8, nv: 4 }); k.glow('f', pts(s, [[.42, .365], [.74, .392]]), .018, MARK, 0xf2f6ff); k.line('f', pts(s, [[.38, .27], [.75, .30]]), .012, 0x16181a, GLOSS, { off: .013 }); k.glow('f', pts(s, [[.62, .352], [.74, .362]]), .012, ind, 0xff9510, { nu: 4 });
    k.paint(side, quad([-1.62, .55], [-1.50, .55], [-1.50, .70], [-1.62, .68]), 0x060607, PLASTIC, { nu: 2, nv: 3 }); k.paint(side, quad([-.78, .50], [-.64, .54], [-.66, .74], [-.76, .74]), 0x060607, PLASTIC, { nu: 3, nv: 5, off: .005 });
    k.glow('r', pts(s, [[0, .705], [.45, .70], [.78, .665]]), .024, TAIL, 0xe01218, { nu: 14 }); k.glow('r', pts(s, [[.55, .672], [.78, .642]]), .012, ind, 0xff8c0a, { nu: 5 });
  });
  k.paint('f', quad([-.34, .17], [.34, .17], [.36, .29], [-.36, .29]), 0x060607, PLASTIC, { nu: 8, nv: 3 }); k.line('f', [[-.76, .155], [0, .135], [.76, .155]], .03, 0x0d0e10, GLOSS, { nu: 16, off: .018 });
  for (let i = 0; i < 7; i++) k.line('t', [[-.34, -1.52 - i * .05], [.34, -1.52 - i * .05]], .022, 0x0c0d0f, GLOSS, { nu: 6, off: .008 });
  k.paint('r', quad([.66, .20], [-.66, .20], [-.72, .36], [.72, .36]), 0x0b0c0e, GLOSS, { nu: 14, nv: 4, off: .006 }); badge(k, 'r', 'POR', 0, .655, .50, .036, 'P O R S C H E'); badge(k, 'r', 'TS', 0, .60, .22, .032, 'turbo S');
  wing(b, 1.0, -1.98, 1.34, .26, c, PAINT, .50, .84);
  dress(k, o); plates(k, seed, null, .47, .36);
  return { wheels: [o.fz, o.rz, o.wr, .295, 'sport', .80] };
}

// ---------------------------------------------------------------- Mercedes-AMG G 63: flat glass, flat panels
export function g63(b, c, seed) {
  const L = 4.87, W = 1.93, h = W / 2, wr = .40, fz = 1.44, rz = -1.45, clear = .27, F = { r: .03, seg: 2 };
  b.setWear({ saltBase: .2, saltHeight: .3, saltAmount: .2, rustLevel: 0, snowLevel: .1, arches: [], rearZ: -99 });
  const zF = 2.33, zB = -2.32, belt = 1.15, roof = 1.93, body = { fin: PAINT };
  // tub with cut arches, bonnet, roof
  b.loft({ z0: zB, z1: zF, step: .3, top: [[zB, belt], [.98, belt], [1.02, 1.13], [zF, 1.09]], bot: .42, half: .86, rt: .035, rb: .03, crown: .015, ends: .04, tumble: 0, arches: [[fz, wr + .1, wr], [rz, wr + .1, wr]], color: c, fin: PAINT, crease: 30 });
  b.box(1.40, .055, 1.16, 0, 1.115, 1.62, c, PAINT, F); b.box(.22, .02, 1.0, 0, 1.146, 1.62, c, PAINT, { r: .008, seg: 1 });
  b.box(1.64, .10, 2.92, 0, roof - .05, -.86, c, PAINT, { r: .045, seg: 3 });
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) b.box(.02, .012, 2.6, s * (.12 + i * .1), roof + .004, -.86, c, PAINT, { r: 0, seg: 0 });
  // cabin glass block and pillars
  const y0 = belt - .02, y1 = roof - .07, xb = .845, xr = .80, zw = .92, zr = .52, P = (x0, z0, x1, z1, w, col = c, fin = PAINT) => b.strutQuad([[x0 - .03, y0, z0 - w / 2], [x0 + .03, y0, z0 - w / 2], [x0 + .03, y0, z0 + w / 2], [x0 - .03, y0, z0 + w / 2]], [[x1 - .03, y1, z1 - w / 2], [x1 + .03, y1, z1 - w / 2], [x1 + .03, y1, z1 + w / 2], [x1 - .03, y1, z1 + w / 2]], col, fin);
  b.strutQuad([[-xb + .01, y0, zB + .02], [xb - .01, y0, zB + .02], [xb - .01, y0, zw], [-xb + .01, y0, zw]], [[-xr + .01, y1, zB + .05], [xr - .01, y1, zB + .05], [xr - .01, y1, zr], [-xr + .01, y1, zr]], TINTC, TINT, { noWear: true });
  for (const s of [-1, 1]) {
    P(s * xb, zw - .03, s * xr, zr - .02, .085); P(s * xb, -.17, s * xr, -.17, .10); P(s * xb, -1.17, s * xr, -1.17, .10); P(s * xb, zB + .07, s * xr, zB + .10, .15);
    b.box(.05, .055, 3.25, s * (xb + .025), belt - .035, -.70, BLACK, TRIM, { r: .012, seg: 1 }); // signature side strip
    b.box(.045, .07, 4.0, s * .885, .845, -.02, BLACK, TRIM, { r: .015, seg: 1 }); b.box(.012, .035, 3.96, s * .907, .845, -.02, STEELC, BRUSHED, { r: 0, seg: 0, noWear: true });
    for (const z of [fz, rz]) { // square flares
      const R = wr + .10, H = []; for (let i = 0; i <= 12; i++) { const a = Math.PI * (i / 12), sq = Math.min(1.13, 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)))); H.push([z + Math.cos(a) * R * sq, wr + Math.sin(a) * R * sq * .98]); }
      for (let i = 0; i < 12; i++) { const [a, q] = [H[i], H[i + 1]]; b.strutQuad([[s * .84, a[1], a[0]], [s * h, a[1] - .01, a[0]], [s * h, a[1] + .06, a[0]], [s * .84, a[1] + .085, a[0]]], [[s * .84, q[1], q[0]], [s * h, q[1] - .01, q[0]], [s * h, q[1] + .06, q[0]], [s * .84, q[1] + .085, q[0]]], c, PAINT); }
      b.wheelArch(s, z, wr, .86, 0, .36, 0, BLACK, TRIM, wr + .1);
    }
    b.box(.16, .055, 1.80, s * .90, .395, 0, 0x14161a, BRUSHED, { r: .02, seg: 1, noWear: true }); // running board
    for (const z of [-.42, -.55]) b.cyl(.042, .042, .10, s * .93, .335, z, 0x8f959b, BRUSHED, { axis: 'x', seg: 14, noWear: true }), b.cyl(.034, .034, .012, s * .982, .335, z, 0x050506, UNDERBODY, { axis: 'x', seg: 12, noWear: true });
    for (const z of [zw - .02, -.17, -1.15]) b.box(.006, .62, .010, s * .862, .78, z, BLACK, TRIM, { r: 0, seg: 0, noWear: true });
    for (const z of [.02, -.95]) { b.box(.03, .045, .17, s * .875, 1.03, z, c, PAINT, { r: .01, seg: 1 }); b.cyl(.022, .022, .03, s * .885, 1.03, z - .10, CHR, CHROME, { axis: 'x', seg: 10, noWear: true }); }
    for (const z of [zw - .05, zw - .05]) for (const y of [.70, 1.02]) b.cyl(.018, .018, .08, s * .875, y, z + .035, c, PAINT, { seg: 8 });
    b.bar([s * .85, 1.20, .78], [s * 1.0, 1.24, .76], .02, BLACK, TRIM, { seg: 6 }); b.box(.20, .15, .10, s * 1.045, 1.27, .755, c, PAINT, { r: .04, seg: 2 }); b.box(.165, .115, .01, s * 1.045, 1.27, .70, 0x9fb0bd, REFLECTOR, { r: .02, seg: 1, noWear: true });
    // round lamps with a ring of light, and the indicator on top of the wing
    b.cyl(.145, .145, .05, s * .655, .93, zF + .01, 0x0c0d0f, GLOSS, { axis: 'z', seg: 24, noWear: true }); b.lamp(HEAD, 0xf4f7ff, s * .655, .93, zF + .035, { r: .085, seg: 18, h: 5, flat: .25 });
    for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283; if (s * Math.cos(a) > .82) continue; b.lamp(MARK, 0xf2f6ff, s * .655 + Math.cos(a) * .118, .93 + Math.sin(a) * .118, zF + .037, { box: [.030, .030, .012], seg: 0 }); }
    b.box(.115, .05, .20, s * .775, 1.13, 2.02, 0x0c0d0f, GLOSS, { r: .02, seg: 1, noWear: true }); b.lamp(s > 0 ? INDL : INDR, 0xff9510, s * .775, 1.135, 2.10, { box: [.10, .035, .07], seg: 0 });
    b.box(.30, .13, .03, s * .665, .50, zB - .05, 0x23070a, GLOSS, { r: .01, seg: 1, noWear: true }); b.lamp(TAIL, 0xe01218, s * .69, .50, zB - .068, { box: [.18, .085, .012], seg: 0 }); b.lamp(s > 0 ? INDL : INDR, 0xff8c0a, s * .56, .50, zB - .068, { box: [.06, .085, .012], seg: 0 });
    b.box(.34, .13, .04, s * .60, .49, zF + .115, 0x050506, PLASTIC, { r: .01, seg: 1, noWear: true });
  }
  // grille, bumpers, spare
  b.box(1.02, .36, .05, 0, .925, zF, 0x0a0b0c, GLOSS, { r: .03, seg: 1, noWear: true }); for (let i = 0; i < 15; i++) b.box(.017, .30, .022, -.44 + i * .063, .925, zF + .034, 0xc9ced3, CHROME, { r: .006, seg: 1, noWear: true });
  b.torus(.092, .012, 0, .925, zF + .055, CHR, CHROME, { seg: 26, rseg: 6, noWear: true }); for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * 2.0944; b.bar([0, .925, zF + .055], [Math.cos(a) * .09, .925 + Math.sin(a) * .09, zF + .055], .011, CHR, CHROME, { seg: 5, r2: .004, noWear: true }); }
  b.box(1.82, .26, .26, 0, .53, zF + .01, c, PAINT, { r: .05, seg: 2 }); b.box(.62, .15, .03, 0, .475, zF + .135, 0x050506, PLASTIC, { r: .01, seg: 1, noWear: true }); b.box(1.5, .04, .16, 0, .385, zF + .02, STEELC, BRUSHED, { r: .012, seg: 1, noWear: true });
  b.box(1.80, .22, .16, 0, .50, zB - .02, c, PAINT, { r: .04, seg: 2 }); b.cyl(.385, .385, .23, 0, .985, zB - .115, 0x0e0f11, GLOSS, { axis: 'z', seg: 32, noWear: true }); b.cyl(.345, .345, .02, 0, .985, zB - .236, c, PAINT, { axis: 'z', seg: 32 }); b.torus(.365, .018, 0, .985, zB - .232, CHR, CHROME, { seg: 34, rseg: 6, noWear: true });
  b.lamp(TAIL, 0xe01218, 0, roof - .04, zB - .005, { box: [.36, .022, .02], seg: 0 }); b.box(1.5, .035, .12, 0, roof - .018, zB + .02, BLACK, GLOSS, { r: .012, seg: 1, noWear: true });
  b.box(1.60, .05, 4.2, 0, .40, 0, BLACK, UNDERBODY, { r: 0, seg: 0, noWear: true, ao: .4 });
  const d = plateArt(seed); b.art('plate', .40, .168, d, 0, .56, zF + .147, { ppm: 500 }); b.art('plate', .34, .143, d, .46, .72, zB - .012, { ry: Math.PI, ppm: 500 });
  const txt = (str) => (g, w, H) => { g.font = `italic 800 ${H * .9}px "Helvetica Neue", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#dfe4e8'; g.fillText(str, w / 2, H * .54); };
  b.art('G63', .17, .048, txt('G 63'), -.62, .72, zB - .012, { ry: Math.PI, ppm: 900 }); b.sides('V8B', .17, .036, txt('V8 BITURBO'), .868, .93, 1.12, { ppm: 900 });
  b.wiper(.05, belt + .02, zw + .02, .4, .5); b.wiper(-.5, belt + .02, zw + .02, .4, .5);
  return { wheels: [fz, rz, wr, .30, 'sport', .80] };
}
