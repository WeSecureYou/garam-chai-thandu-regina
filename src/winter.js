// Winter clothes over the Rocketbox bodies: quilted parka with a fur-trimmed hood, knit toque, gloves, boots, scarf and
// bags. Everything is built once per body from its own skin (so it follows the same bones), as one extra skinned mesh per
// person. The body loses the triangles the clothes cover, so a walker costs about what they did before.
import * as THREE from 'three';
import { SZ } from './season.js';

const { PI, sin, cos, atan2, abs, max, min, sqrt, round } = Math;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// what each vertex is made of
const PARKA = 0, RIB = 1, TOQUE = 2, FUR = 3, GLOVE = 4, BOOT = 5, SOLE = 6, SCARF = 7, BAG = 8, PARTS = 9;
export const BAFFLE = .092;

/* ------------------------------------------------------------ reading a body */
const CACHE = new Map();
function read(mesh) {
  const g = mesh.geometry, sk = mesh.skeleton, B = sk.bones, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, n = P.count;
  const at = {}, idx = {}; const m4 = new THREE.Matrix4();
  B.forEach((b, i) => { const k = b.name.replace('Bip01_', ''); idx[k] = i; at[k] = new THREE.Vector3().setFromMatrixPosition(m4.copy(sk.boneInverses[i]).invert()); });
  const need = ['Pelvis', 'Head', 'Neck', 'Spine2', 'L_UpperArm', 'R_UpperArm', 'L_Forearm', 'R_Forearm', 'L_Hand', 'R_Hand', 'L_Foot', 'R_Foot', 'L_Clavicle', 'R_Clavicle'];
  if (need.some(k => !at[k])) return null;
  const feet = at.L_Foot.clone().add(at.R_Foot).multiplyScalar(.5), up = at.Head.clone().sub(feet), m = up.length() / 1.54; up.normalize();
  const left = at.L_UpperArm.clone().sub(at.R_UpperArm); left.addScaledVector(up, -left.dot(up)).normalize();
  const fwd = left.clone().cross(up), o = at.Pelvis;
  // body frame in metres: x to the wearer's left, y up from the hips, z forward
  const loc = v => { const d = v.clone().sub(o); return new THREE.Vector3(d.dot(left) / m, d.dot(up) / m, d.dot(fwd) / m); };
  const world = (x, y, z) => new THREE.Vector3().copy(o).addScaledVector(left, x * m).addScaledVector(up, y * m).addScaledVector(fwd, z * m);
  const J = {}; for (const k in at) J[k] = loc(at[k]);
  const cls = B.map(b => {
    for (let p = b; p && p.isBone; p = p.parent) {
      const s = p.name.replace('Bip01_', '');
      if (/^[LR]_Hand$/.test(s)) return 'hand'; if (s === 'Head') return 'head'; if (/^[LR]_Foot$/.test(s)) return 'foot';
      if (s === 'Neck') return 'neck'; if (/^[LR]_(UpperArm|Forearm)/.test(s)) return 'arm'; if (/^[LR]_(Thigh|Calf)/.test(s)) return 'leg';
      if (/Clavicle|Spine|Pelvis/.test(s)) return 'torso';
    }
    return 'torso';
  });
  const V = [], C = [], W = [], v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    V.push(loc(v.fromBufferAttribute(P, i).applyMatrix4(mesh.bindMatrix)));
    let best = -1, bk = 0; const w = [];
    for (let j = 0; j < 4; j++) { const x = SW.getComponent(i, j), k = SI.getComponent(i, j); if (x > 0) w.push([k, x]); if (x > best) { best = x; bk = k; } }
    C.push(cls[bk]); W.push(w);
  }
  const I = g.index ? Array.from(g.index.array) : [...Array(n).keys()];
  return { V, C, W, I, J, idx, world, loc, m, n };
}

/* ------------------------------------------------------------ building */
class Shell {
  constructor(R) { this.R = R; this.p = []; this.rest = []; this.part = []; this.qa = []; this.si = []; this.sw = []; this.i = []; }
  get count() { return this.part.length; }
  vert(x, y, z, part, qa, w) {
    const q = this.R.world(x, y, z); this.p.push(q.x, q.y, q.z); this.rest.push(x, y, z); this.part.push(part); this.qa.push(qa);
    const top = w.slice().sort((a, b) => b[1] - a[1]).slice(0, 4), s = top.reduce((a, b) => a + b[1], 0) || 1;
    for (let j = 0; j < 4; j++) { this.si.push(top[j]?.[0] ?? 0); this.sw.push((top[j]?.[1] ?? 0) / s); }
    return this.count - 1;
  }
  // a surface of rings x around, closed round unless open
  grid(rows, cols, f, closed = true) {
    const base = this.count; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) f(r, c);
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < (closed ? cols : cols - 1); c++) {
      const a = base + r * cols + c, b = base + r * cols + (c + 1) % cols; this.i.push(a, b, a + cols, b, b + cols, a + cols);
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', F(this.p, 3)); g.setAttribute('rest', F(this.rest, 3)); g.setAttribute('part', F(this.part, 1)); g.setAttribute('qa', F(this.qa, 1));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(this.si), 4)); g.setAttribute('skinWeight', F(this.sw, 4)); g.setIndex(this.i); g.computeVertexNormals();
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.9);
    return g;
  }
}

// biggest reach in each cell of a rows x cols table, gaps filled from neighbours, then smoothed without shrinking much
function reach(rows, cols, put, dflt, closed = true) {
  const T = new Float32Array(rows * cols); put((r, c, v) => { if (r >= 0 && r < rows) { const k = r * cols + ((c % cols) + cols) % cols; if (v > T[k]) T[k] = v; } });
  const wrap = c => (closed ? (c + cols) % cols : clamp(c, 0, cols - 1));
  for (let pass = 0; pass < 12; pass++) { let gap = 0; const S = T.slice(); for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!S[r * cols + c]) { let s = 0, n = 0; for (const [a, b] of [[r - 1, c], [r + 1, c], [r, wrap(c - 1)], [r, wrap(c + 1)]]) if (a >= 0 && a < rows && S[a * cols + b]) { s += S[a * cols + b]; n++; } if (n) T[r * cols + c] = s / n; else gap++; } if (!gap) break; }
  for (let k = 0; k < T.length; k++) if (!T[k]) T[k] = dflt;
  for (let pass = 0; pass < 3; pass++) { const S = T.slice(); for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { let s = 0, n = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const rr = clamp(r + a, 0, rows - 1); s += S[rr * cols + wrap(c + b)]; n++; } T[r * cols + c] = max(s / n, S[r * cols + c] * (pass ? .96 : 1)); } }
  return T;
}
const bulge = q => sqrt(abs(sin(PI * q / BAFFLE)));

function build(R, o) {
  const { V, C, W, I, J, idx, n } = R, S = new Shell(R), fine = o.detail, low = o.detail === 0, q = (a, b, c) => (fine === 2 ? a : fine === 1 ? b : c);
  // points spread over the skin, so that sparse triangles still give a full silhouette
  const pts = []; for (let t = 0; t < I.length; t += 3) { const a = V[I[t]], b = V[I[t + 1]], c = V[I[t + 2]], cl = C[I[t]];
    for (const [u, v] of [[1, 0], [0, 1], [0, 0], [.5, .5], [.5, 0], [0, .5], [.33, .33]]) pts.push([a.x * u + b.x * v + c.x * (1 - u - v), a.y * u + b.y * v + c.y * (1 - u - v), a.z * u + b.z * v + c.z * (1 - u - v), cl, C[I[t]] === 'arm' ? (a.x > 0 ? 1 : -1) : 0]); }
  const neck = J.Neck.y, hem = -.15, ankle = min(J.L_Foot.y, J.R_Foot.y), knownW = i => [[idx[i], 1]];
  // nearest skin decides which bones carry a new point
  const pool = []; for (let i = 0; i < n; i++) if ((C[i] === 'torso' || C[i] === 'leg' || C[i] === 'neck') && V[i].y > hem - .15) pool.push(i);
  const near = (x, y, z) => { const best = []; for (const i of pool) { const v = V[i], d = (v.x - x) ** 2 + (v.y - y) ** 2 + (v.z - z) ** 2; if (best.length < 6 || d < best[5][0]) { let k = best.length < 6 ? best.length : 5; while (k > 0 && best[k - 1][0] > d) k--; best.splice(k, 0, [d, i]); best.length = min(best.length, 6); } }
    const w = new Map(); for (const [d, i] of best) for (const [b, s] of W[i]) w.set(b, (w.get(b) || 0) + s / (d + .002)); return [...w]; };

  /* torso: rings up the body */
  const NY = q(50, 24, 11), NA = q(60, 26, 14), top = neck + .005, cy = [], step = (top - hem) / (NY - 1);
  for (let r = 0; r < NY; r++) { const y = hem + step * r; let a = 9, b = -9; for (const p of pts) if (p[3] !== 'arm' && abs(p[1] - y) < .05) { a = min(a, p[2]); b = max(b, p[2]); } cy.push(a < 9 ? (a + b) / 2 : 0); }
  for (let k = 0; k < 4; k++) for (let r = 1; r < NY - 1; r++) cy[r] = (cy[r - 1] + cy[r] * 2 + cy[r + 1]) / 4;
  const ang = c => c / NA * PI * 2, shoulder = abs(J.L_UpperArm.x);
  const TR = reach(NY, NA, put => { for (const p of pts) { if (p[3] === 'arm' || p[3] === 'head' || p[3] === 'hand' || abs(p[0]) > shoulder) continue; const r0 = (p[1] - hem) / step; for (let r = Math.ceil(r0 - .04 / step); r <= r0 + .04 / step; r++) { if (r < 0 || r >= NY) continue; const z = p[2] - cy[r]; put(r, round(atan2(p[0], z) / (PI * 2) * NA), Math.hypot(p[0], z)); } } }, .14);
  let nr = 0; for (const p of pts) if (p[3] === 'neck' && p[1] > neck + .02 && p[1] < neck + .06) nr = max(nr, Math.hypot(p[0], p[2] - J.Neck.z - .005));
  const collar = clamp(nr, .058, .078) + .016;
  const radius = (r, c) => { const y = hem + step * r, a = ang(c), t = smooth(neck - .075, top, y), e = 1 / Math.hypot(sin(a) / (shoulder + .02), cos(a) / .14);
    return (min(TR[r * NA + c], e) + .026 + .009 * (bulge(y - hem) - .5) - (r === 0 ? .016 : 0)) * (1 - t) + collar * t; };
  S.grid(NY, NA, (r, c) => { const y = hem + step * r, a = ang(c), rad = radius(r, c), x = sin(a) * rad, z = cy[r] + cos(a) * rad; S.vert(x, y, z, r < 2 ? RIB : PARKA, r < 2 ? a * .16 : y - hem, near(x, y, z)); });
  // stand-up collar, lower under the chin
  S.grid(4, NA, (r, c) => { const a = ang(c), t = r / 3, h = (.075 - .03 * max(0, cos(a))) * (r === 3 ? .9 : 1), rad = r === 3 ? collar - .014 : collar + .006 * sin(t * PI), x = sin(a) * rad, z = J.Neck.z + .005 + cos(a) * rad, y = top + h * min(t * 1.5, 1); S.vert(x, y, z, r ? RIB : PARKA, a * .09, near(x, y, z)); });
  const back = y => { const r = clamp(round((y - hem) / step), 0, NY - 1); return cy[r] - radius(r, NA >> 1); };
  const front = y => { const r = clamp(round((y - hem) / step), 0, NY - 1); return cy[r] + radius(r, 0); };

  /* sleeves */
  const N = q(34, 18, 9), M = q(32, 14, 9);
  for (const [side, sg] of [['L', 1], ['R', -1]]) {
    const A = J[side + '_UpperArm'], E = J[side + '_Forearm'], H = J[side + '_Hand'], u = E.clone().sub(A), f = H.clone().sub(E), a = u.length(), b = f.length(); u.normalize(); f.normalize();
    const len = a + b - .012, s0 = -.015, at = s => { const k = smooth(a - .07, a + .07, s), d = u.clone().lerp(f, k).normalize(), c = s < a ? A.clone().addScaledVector(u, s) : E.clone().addScaledVector(f, s - a); const round_ = max(0, 1 - abs(s - a) / .07); c.lerp(E.clone().addScaledVector(u.clone().multiplyScalar(-1).add(f).normalize(), .012), round_ * .5); return { c, d }; };
    const frame = d => { const e1 = new THREE.Vector3(0, 0, 1).addScaledVector(d, -d.z).normalize(); return [e1, d.clone().cross(e1)]; };
    const AR = reach(N, M, put => { const t = new THREE.Vector3(); for (const p of pts) { if (p[4] !== sg) continue; t.set(p[0], p[1], p[2]); let s = t.clone().sub(A).dot(u), c = A.clone().addScaledVector(u, clamp(s, 0, a)), d = u; if (s > a - .02) { const s2 = t.clone().sub(E).dot(f); if (s2 > -.02) { s = a + s2; c = E.clone().addScaledVector(f, clamp(s2, 0, b)); d = f; } } const [e1, e2] = frame(d), v = t.sub(c), r0 = (s - s0) / (len - s0) * (N - 1); for (let r = Math.floor(r0 - 1); r <= r0 + 1.99; r++) put(r, round(atan2(v.dot(e2), v.dot(e1)) / (PI * 2) * M), Math.hypot(v.dot(e1), v.dot(e2))); } }, .045);
    const weights = s => { const k = smooth(a - .065, a + .065, s), sh = smooth(.1, -.02, s); return [[idx[side + '_UpperArm'], (1 - k) * (1 - sh * .55)], [idx[side + '_Forearm'], k], [idx[side + '_Clavicle'], sh * .4], [idx.Spine2, sh * .15]].filter(x => x[1] > .001); };
    const cuff = len - .05, ring = (s, rad, c, part, qa) => { const { c: o0, d } = at(s), [e1, e2] = frame(d), an = c / M * PI * 2; o0.addScaledVector(e1, cos(an) * rad).addScaledVector(e2, sin(an) * rad); S.vert(o0.x, o0.y, o0.z, part, qa, weights(s)); };
    const rAt = (s, c) => AR[clamp(round((s - s0) / (len - s0) * (N - 1)), 0, N - 1) * M + c];
    const dome = 4; // rounded shoulder, so no gap shows where the sleeve meets the body
    S.grid(N + dome, M, (r, c) => {
      if (r < dome) { const t = r / dome, k = sin(t * PI / 2), rad = (min(rAt(s0, c), .075) + .02) * k; return ring(s0 - .05 * cos(t * PI / 2), max(.004, rad), c, PARKA, BAFFLE * .5); }
      const s = s0 + (len - s0) * (r - dome) / (N - 1), rib = s > cuff, fat = .022 * (1 - .3 * smooth(a, len, s));
      const rad = rib ? min(rAt(s, c), .05) + .007 : min(rAt(s, c), .075) + fat * smooth(cuff, cuff - .05, s) + .008 + .009 * (bulge(s) - .5);
      ring(s, rad, c, rib ? RIB : PARKA, rib ? c / M * .24 : s);
    });
  }

  /* hood lying down the back, with a fur ruff round it */
  if (o.hood) {
    const HY = neck - .075, bz = back(HY), NU = q(24, 12, 8), NV = q(14, 8, 6), spine = knownW('Spine2');
    S.grid(NV, NU, (r, c) => { const v = r / (NV - 1) * PI, a = c / NU * PI * 2; // a flattened, sagging pouch
      const x = sin(v) * sin(a) * .165, y = HY + cos(v) * .132 - .015 * sin(v), d = cos(a) > 0 ? .012 : .068 * (1 - .25 * cos(v));
      S.vert(x, y, bz + .014 + sin(v) * cos(a) * d, PARKA, BAFFLE * .5 + (r / NV) * .012, spine); });
    const curve = new THREE.CatmullRomCurve3([[.045, neck + .005, J.Neck.z + collar - .005], [.1, neck + .03, J.Neck.z + .02], [.135, neck - .005, bz + .06], [.085, neck - .055, bz - .045], [0, neck - .075, bz - .062], [-.085, neck - .055, bz - .045], [-.135, neck - .005, bz + .06], [-.1, neck + .03, J.Neck.z + .02], [-.045, neck + .005, J.Neck.z + collar - .005]].map(p => new THREE.Vector3(...p)));
    const L = q(46, 20, 10), K = q(14, 8, 6), layers = q(7, 3, 1), fr = curve.computeFrenetFrames(L - 1, false), len = curve.getLength();
    for (let l = 0; l < layers; l++) { const lf = layers > 1 ? l / (layers - 1) : 0;
      S.grid(L, K, (r, c) => { const u = r / (L - 1), p = curve.getPointAt(u), a = c / K * PI * 2, end = smooth(0, .14, u) * smooth(1, .86, u), rad = (.017 + .024 * lf) * (.55 + .45 * end) * (1 + .12 * sin(u * len * 140 + c * 2.1) * lf);
        p.addScaledVector(fr.normals[r], cos(a) * rad).addScaledVector(fr.binormals[r], sin(a) * rad);
        S.vert(p.x, p.y, p.z, FUR, lf, p.z > J.Neck.z ? near(p.x, p.y, p.z) : spine); }); }
  }

  /* toque: a knit dome fitted to the head, with a turned-up cuff */
  let cut = () => 9;
  if (o.toque && J.LEye) {
    const eye = J.LEye, c0 = new THREE.Vector3(0, eye.y + .022, eye.z - .085);
    cut = z => eye.y + .052 + (z - eye.z - .015) * .42;
    const head = []; for (const p of pts) if (p[3] === 'head') { const d = new THREE.Vector3(p[0] - c0.x, p[1] - c0.y, p[2] - c0.z); if (d.length() < .14) head.push(d); }
    const NA2 = q(40, 22, 12), NE = q(16, 9, 5), dir = new THREE.Vector3();
    const base = []; for (let c = 0; c < NA2; c++) { const a = c / NA2 * PI * 2; let e = .2; for (let k = 0; k < 8; k++) { const z = c0.z + cos(e) * cos(a) * .11, yy = cut(z); e = Math.asin(clamp((yy - c0.y) / .112, -.7, .8)); } base.push(e); }
    const rows = []; for (let r = 0; r < NE; r++) { const t = r / (NE - 1); rows.push(t); }
    const rad = reach(NE, NA2, put => { for (let r = 0; r < NE; r++) for (let c = 0; c < NA2; c++) { const a = c / NA2 * PI * 2, e = base[c] + (PI / 2 - base[c]) * rows[r]; dir.set(cos(e) * sin(a), sin(e), cos(e) * cos(a)); let m = 0; for (const d of head) { const k = d.dot(dir); if (k > m && k > d.length() * .93) m = k; } put(r, c, min(m, .128)); } }, .1);
    const w = knownW('Head');
    S.grid(NE + 1, NA2, (r, c) => { const a = c / NA2 * PI * 2, t = r ? rows[r - 1] : 0, e = base[c] + (PI / 2 - base[c]) * t, R0 = rad[(r ? r - 1 : 0) * NA2 + c];
      const band = r && t < .3, rr = R0 + (r === 0 ? -.002 : band ? .0135 : .0085);
      const x = cos(e) * sin(a) * rr, y = c0.y + sin(e) * rr + .026 * smooth(.45, 1, t) - (r === 0 ? .004 : 0), z = c0.z + cos(e) * cos(a) * rr - .03 * smooth(.4, 1, t);
      S.vert(x, y, z, TOQUE, band || r === 0 ? a * .1 : a * .075, w); });
  }

  /* scarf wound round the neck, one end down the front */
  if (o.scarf) {
    const NT = q(36, 20, 10), K = q(10, 7, 5), zc = J.Neck.z + .008;
    S.grid(K, NT, (r, c) => { const a = c / NT * PI * 2, b = r / (K - 1) * PI * 2, R1 = collar + .012 + cos(b) * .022 + .004 * sin(a * 7 + b), x = sin(a) * R1 * 1.05, z = zc + cos(a) * R1, y = neck + .022 - .03 * max(0, cos(a)) + sin(b) * .028; S.vert(x, y, z, SCARF, a * .12, near(x, y, z)); });
    const L = q(16, 9, 6);
    S.grid(L, 7, (r, c) => { const t = r / (L - 1), y = neck - .012 - t * .23 - (r === L - 1 && c % 2 ? .028 : 0), x = .062 - t * .012 + (c / 6 - .5) * (.108 + .012 * t), z = front(y) + .014 + .006 * sin(c * 2.1 + t * 5); S.vert(x, y, z, SCARF, x, near(x, y, z)); }, false);
  }

  /* bags: a backpack, or a shoulder bag at the hip */
  const box = (cx, cy0, cz, rx, ry, rz, w) => { const NU = q(20, 14, 8), NV = q(12, 9, 5), p = (v, k) => Math.sign(v) * abs(v) ** k; S.grid(NV, NU, (r, c) => { const v = r / (NV - 1) * PI - PI / 2, a = c / NU * PI * 2; const x = cx + rx * p(cos(v), .5) * p(sin(a), .5), y = cy0 + ry * p(sin(v), .45), z = cz + rz * p(cos(v), .5) * p(cos(a), .5); S.vert(x, y, z, BAG, x + y, w || near(x, y, z)); }); };
  const strap = (list, w) => { const curve = new THREE.CatmullRomCurve3(list.map(p => new THREE.Vector3(...p))), L = q(20, 14, 8); S.grid(L, 4, (r, c) => { const p = curve.getPointAt(r / (L - 1)), a = c / 4 * PI * 2; p.x += cos(a) * .019; p.z += sin(a) * .007; p.y += sin(a) * .004; S.vert(p.x, p.y, p.z, BAG, r * .01, w || near(p.x, p.y, p.z)); }); };
  if (o.bag === 1) {
    const y = neck - .22, z = back(y) - .058; box(0, y, z, .135, .17, .07, knownW('Spine2')); box(0, y - .07, z - .062, .1, .075, .028, knownW('Spine2'));
    for (const s of [1, -1]) strap([[s * .09, y + .1, back(y + .1) - .012], [s * .11, neck - .002, back(neck - .06) + .03], [s * .12, neck - .02, front(neck - .08) - .02], [s * .125, neck - .16, front(neck - .16) + .008], [s * .13, y - .12, front(y - .12) - .03]]);
  } else if (o.bag === 2) {
    const x = .235, y = -.04; box(x, y, -.02, .055, .11, .13);
    strap([[x, y + .09, -.02], [.205, neck - .3, -.03], [.15, neck - .03, -.015], [.17, neck - .2, front(neck - .2) - .04], [x - .01, y + .09, .05]]);
  }

  /* gloves and boots: the skin itself, pushed out; the covered skin goes */
  const key = i => `${round(V[i].x * 2000)},${round(V[i].y * 2000)},${round(V[i].z * 2000)}`, NR = new Map();
  for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [V[I[t]], V[I[t + 1]], V[I[t + 2]]], f = b.clone().sub(a).cross(c.clone().sub(a)); for (let k = 0; k < 3; k++) { const h = key(I[t + k]); (NR.get(h) || NR.set(h, new THREE.Vector3()).get(h)).add(f); } }
  const lid = ankle + .15, gone = new Uint8Array(I.length / 3), made = new Map();
  const skin = (i, part, push) => { const h = i + ':' + part; let k = made.get(h); if (k !== undefined) return k; const v = V[i], nn = NR.get(key(i)).clone().normalize(); let x = v.x + nn.x * push, y = v.y + nn.y * push, z = v.z + nn.z * push, p = part;
    if (part === BOOT) { y = max(v.y + nn.y * push * .5, ankle - .088); if (v.y < ankle - .052) { p = SOLE; x += nn.x * .007; z += nn.z * .007; } else if (v.y > lid - .04) { p = GLOVE; x += nn.x * .006; z += nn.z * .006; } }
    k = S.vert(x, y, z, p, x + z, W[i]); made.set(h, k); return k; };
  for (let t = 0, j = 0; t < I.length; t += 3, j++) {
    const a = I[t], b = I[t + 1], c = I[t + 2], all = f => f(a) && f(b) && f(c);
    let part = -1;
    if (all(i => C[i] === 'hand')) part = GLOVE;
    else if (all(i => (C[i] === 'foot' || C[i] === 'leg') && V[i].y < lid)) part = BOOT;
    if (part >= 0) { gone[j] = 1; const push = part === GLOVE ? .0042 : .012; S.i.push(skin(a, part, push), skin(b, part, push), skin(c, part, push)); continue; }
    if (all(i => C[i] === 'arm' || (C[i] === 'torso' && V[i].y > hem + .03) || (C[i] === 'leg' && V[i].y > hem + .05))) gone[j] = 1;
    else if (o.toque && all(i => C[i] === 'head' && V[i].y > cut(V[i].z) + .008)) gone[j] = 1;
  }
  const keep = []; for (let j = 0; j < gone.length; j++) if (!gone[j]) keep.push(I[j * 3], I[j * 3 + 1], I[j * 3 + 2]);
  return { shell: S.geometry(), keep };
}

/* ------------------------------------------------------------ the cloth */
function cloth(colors) {
  const m = new THREE.MeshStandardMaterial({ roughness: .7, metalness: 0, envMapIntensity: .55, side: THREE.DoubleSide });
  const U = { uCol: { value: colors }, uSno: SZ.sno, uFoot: { value: -.89 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'attribute float part; attribute float qa; attribute vec3 rest; flat varying float vPart; varying float vQa; varying vec3 vRest;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPart = part; vQa = qa; vRest = rest;');
    s.fragmentShader = `uniform vec3 uCol[${PARTS}]; uniform float uSno; uniform float uFoot; flat varying float vPart; varying float vQa; varying vec3 vRest; float wRough; float wH;
float wHash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float wN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(wHash(i),wHash(i+vec3(1,0,0)),f.x),mix(wHash(i+vec3(0,1,0)),wHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(wHash(i+vec3(0,0,1)),wHash(i+vec3(1,0,1)),f.x),mix(wHash(i+vec3(0,1,1)),wHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
` + s.fragmentShader
      .replace('#include <map_fragment>', `
{ int k = int(vPart + .5); vec3 c = uCol[k]; vec3 r = vRest; float fine = 1. - smoothstep(.0016, .006, length(fwidth(r)));
  wH = 0.; wRough = .62;
  if (k == 0) { float u = vQa / ${BAFFLE.toFixed(3)}, b = sqrt(abs(sin(3.14159 * u))), seam = 1. - smoothstep(.02, .09, abs(fract(u + .5) - .5));
    wH = .0075 * b + .0045 * (wN(r * vec3(17., 38., 17.)) - .5) * (1.2 - b) + .0022 * (wN(r * vec3(60., 95., 60.)) - .5) + .0004 * wN(r * 520.) * fine;
    c *= (.8 + .2 * b) * (.9 + .2 * wN(r * 7.)) * (.95 + .1 * wN(r * 420.) * fine); wRough = .6 + .16 * wN(r * 25.);
    c *= 1. - .45 * seam * step(.45, fract(r.x * 190. + r.z * 170.)) * fine - .22 * seam;
    float ax = abs(r.x);
    if (r.z > .02 && ax < .016 && r.y > -.12) { float teeth = step(ax, .0055); c = mix(c * .55, vec3(.09, .09, .095) + .12 * step(.5, fract(r.y * 190.)), teeth); wH = .004 + .0015 * teeth * step(.5, fract(r.y * 190.)); wRough = mix(.6, .32, teeth); }
    float pk = abs(r.y - (.07 + (ax - .08) * 1.3)); if (r.z > .02 && ax > .075 && ax < .13 && pk < .006) { c = vec3(.04); wH = .002; wRough = .4; }
  } else if (k == 1 || k == 2 || k == 7) { float rib = abs(sin(3.14159 * vQa / .0115)), st = abs(sin(3.14159 * (r.y + abs(fract(vQa / .0115) - .5) * .006) / .0075));
    wH = .0026 * rib * (k == 1 ? 1. : .8) + .0011 * st * fine + .002 * wN(r * 45.); c *= (.68 + .32 * rib) * (.86 + .14 * st) * (.85 + .3 * wN(r * 130.)); wRough = .95;
  } else if (k == 3) { float strand = wN(r * vec3(520., 260., 520.)); if (vQa > .01 && strand < .22 + vQa * .6) discard; c *= (.45 + .85 * vQa) * (.7 + .6 * wN(r * 55.)); wRough = 1.; }
  else if (k == 4) { wH = .0009 * wN(r * 230.) + .002 * wN(r * 55.); c *= .85 + .3 * wN(r * 40.); wRough = .45; }
  else if (k == 5) { wH = .001 * wN(r * 250.) + .0025 * wN(r * 40.); c *= .75 + .5 * wN(r * 28.); wRough = .68; }
  else if (k == 6) { wH = .003 * step(.5, fract(r.z * 70.)); c *= .8 + .4 * wN(r * 90.); wRough = .85; }
  else { wH = .0008 * wN(r * 320.) + .003 * wN(r * 22.); c *= .85 + .3 * wN(r * 60.); wRough = .8; }
  vec3 wn = inverseTransformDirection(normalize(vNormal) * (gl_FrontFacing ? 1. : -1.), viewMatrix);
  float up = wn.y + (wN(r * 38.) - .5) * .9, snow = smoothstep(.55, 1.0, up) * (k == 2 ? .16 : .8);
  snow = max(snow, step(.82, wN(r * 150.)) * smoothstep(.0, .5, up) * fine);
  if (k == 5 || k == 6) snow = max(snow * .6, smoothstep(.5, .8, wN(r * 70.) * .6 + wN(r * 19.) * .4) * smoothstep(uFoot + .06, uFoot - .03, r.y) * .8);
  snow *= uSno; c = mix(c, vec3(.78, .81, .86), snow); wRough = mix(wRough, .85, snow);
  diffuseColor.rgb = c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = wRough;')
      .replace('#include <normal_fragment_maps>', `{ vec3 p = -vViewPosition, dx = dFdx(p), dy = dFdy(p), r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1);
  vec3 grad = sign(det) * (dFdx(wH) * r1 + dFdy(wH) * r2); normal = normalize(abs(det) * normal - grad); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{ float nv = saturate(dot(geometryNormal, geometryViewDir)); reflectedLight.indirectDiffuse += diffuseColor.rgb * pow(1. - nv, 3.) * .35; }`);
  };
  m.customProgramCacheKey = () => 'winter1';
  return m;
}

/* ------------------------------------------------------------ outfits */
const COATS = ['#1f2c45', '#2b2d31', '#454a33', '#561f27', '#7c3b22', '#17484c', '#80611f', '#191a1d', '#6f5a42', '#24382c', '#465163', '#6e1f1f', '#3b2f45', '#9a937f'];
const HATS = ['#8f3626', '#b08a34', '#2c565a', '#62676f', '#1d2028', '#70293f', '#bdb4a2', '#34452f'];
const SCARVES = ['#7d1f2c', '#b98a2c', '#2e4a6b', '#8c8577', '#54262f', '#2f5548', '#a34a24'];
const FURS = ['#8d7660', '#5a4636', '#a99a86', '#3b332d'];
const MATS = new Map();
const soft = (hex, dim = 1) => { const c = new THREE.Color(hex), h = {}; c.getHSL(h, THREE.SRGBColorSpace); return '#' + c.setHSL(h.h, min(h.s, .55), clamp(h.l, .09, .42) * dim, THREE.SRGBColorSpace).getHexString(); };

// what one person puts on this winter; the same person always picks the same things
export function wardrobe(look, meta, seed) {
  let h = (seed * 2654435761 + (look.preset || look.id || '').length * 977) >>> 0; const r = n => { h = (Math.imul(h ^ (h >>> 15), 2246822519) + 0x9e3779b9) >>> 0; return (h >>> 8) % n; };
  const hero = !look.preset && !!look.id, turban = look.hat?.type === 'turban' || look.id === 'uncle_a';
  const coat = meta.police ? '#16203a' : hero ? soft(look.dye?.[0] || look.top?.color || '#17484c', .84) : COATS[r(COATS.length)];
  const hat = hero && look.hat?.color ? soft(look.hat.color, 1.1) : HATS[r(HATS.length)];
  const scarf = !meta.police && (hero ? !!(look.muffler || look.shawlScarf) : r(5) < 3);
  return {
    hero, toque: !turban && !meta.police, scarf, hood: !meta.police, bag: hero || meta.police ? 0 : [0, 0, 0, 1, 2, 0, 1, 0][r(8)],
    col: [coat, soft(coat, .62), hat, FURS[r(FURS.length)], ['#1b1815', '#3a2a1e', '#22262c'][r(3)], hero ? soft(look.boots || '#5a3a24') : ['#3f2b1d', '#1c1a19', '#6a4a2c'][r(3)], '#151311',
      hero ? soft(look.muffler?.color || look.shawlScarf || '#7d1f2c') : SCARVES[r(SCARVES.length)], ['#22252b', '#4a3a28', '#2f3a30', '#5c2a25'][r(4)]],
  };
}

// lays the clothes over one person's meshes; returns a switch that puts them on or takes them off
export function dress(meshes, lodOf, meta, style, lite) {
  const key = style.col.join(); let mat = MATS.get(key); if (!mat) MATS.set(key, mat = cloth(style.col.map(c => new THREE.Color(c))));
  const worn = [];
  for (const mesh of meshes) {
    const detail = lodOf(mesh) ? 0 : style.hero && !lite ? 2 : 1;
    const ck = [meta.id, mesh.name, detail, +style.toque, +style.scarf, +style.hood, style.bag].join('|');
    let c = CACHE.get(ck);
    if (c === undefined) {
      const R = read(mesh); c = null;
      if (R) { const B = build(R, { detail, toque: style.toque, scarf: style.scarf, hood: style.hood, bag: style.bag });
        const trim = new THREE.BufferGeometry(); for (const k in mesh.geometry.attributes) trim.setAttribute(k, mesh.geometry.attributes[k]); trim.setIndex(B.keep); trim.boundingSphere = mesh.geometry.boundingSphere;
        c = { trim, shell: B.shell }; }
      CACHE.set(ck, c);
    }
    if (!c) continue;
    for (const k in mesh.geometry.attributes) if (!c.trim.attributes[k]) c.trim.setAttribute(k, mesh.geometry.attributes[k]); // dye zones arrive with the first dyed wearer
    const coat = new THREE.SkinnedMesh(c.shell, mat); coat.name = 'winter' + (lodOf(mesh) ? '_lod1' : '');
    coat.boundingSphere = mesh.boundingSphere.clone(); coat.receiveShadow = coat.castShadow = true;
    mesh.parent.add(coat); coat.bind(mesh.skeleton, new THREE.Matrix4());
    worn.push({ mesh, coat, bare: mesh.geometry, trim: c.trim });
  }
  return worn;
}
