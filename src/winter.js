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
export const BAFFLE = .115;

/* ------------------------------------------------------------ reading a body */
const CACHE = new Map();
// some bodies come in two or three meshes (body, head, hair): they are read as one person
function* read(meshes) { // (a generator, so that a big body is read over several frames)
  const sk = meshes[0].skeleton, B = sk.bones;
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
  const V = [], C = [], W = [], I = [], from = [], v = new THREE.Vector3();
  for (const mesh of meshes) {
    const g = mesh.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, base = V.length, mine = mesh.skeleton.bones.map(b => idx[b.name.replace('Bip01_', '')] ?? 0);
    from.push(base);
    for (let i = 0; i < P.count; i++) {
      if (i % 600 === 599) yield;
      V.push(loc(v.fromBufferAttribute(P, i).applyMatrix4(mesh.bindMatrix)));
      let best = -1, bk = 0; const w = [];
      for (let j = 0; j < 4; j++) { const x = SW.getComponent(i, j), k = mine[SI.getComponent(i, j)]; if (x > 0) w.push([k, x]); if (x > best) { best = x; bk = k; } }
      C.push(cls[bk]); W.push(w);
    }
    for (const k of g.index ? g.index.array : Array(P.count).keys()) I.push(k + base);
  }
  from.push(V.length);
  return { V, C, W, I, J, idx, world, loc, m, n: V.length, from };
}

/* ------------------------------------------------------------ building */
class Shell {
  constructor(R) { this.R = R; this.p = []; this.rest = []; this.part = []; this.qa = []; this.si = []; this.sw = []; this.i = []; }
  get count() { return this.part.length; }
  vert(x, y, z, part, qa, w) {
    const q = this.R.world(x, y, z); this.p.push(q.x, q.y, q.z); this.rest.push(x, y, z); this.part.push(part); this.qa.push(qa);
    const top = (w.length ? w.slice().sort((a, b) => b[1] - a[1]).slice(0, 4) : [[this.R.idx.Spine2, 1]]), s = top.reduce((a, b) => a + b[1], 0) || 1;
    for (let j = 0; j < 4; j++) { this.si.push(top[j]?.[0] ?? 0); this.sw.push((top[j]?.[1] ?? 0) / s); }
    return this.count - 1;
  }
  // a surface of rings x around, closed round unless open
  // (a generator, like everything that builds clothes: it can be put down after any ring of points and taken up in the next frame)
  *grid(rows, cols, f, closed = true) {
    const base = this.count; for (let r = 0; r < rows; r++) { for (let c = 0; c < cols; c++) f(r, c); yield; }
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
  const N = rows * cols, T = new Float32Array(N); put((r, c, v) => { if (r >= 0 && r < rows) { const k = r * cols + ((c % cols) + cols) % cols; if (v > T[k]) T[k] = v; } });
  const wrap = c => (closed ? (c + cols) % cols : clamp(c, 0, cols - 1)), S = new Float32Array(N);
  for (let pass = 0; pass < 12; pass++) { let gap = 0; S.set(T); for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const k = r * cols + c; if (S[k]) continue; let s = 0, n = 0, v; if (r > 0 && (v = S[k - cols])) { s += v; n++; } if (r < rows - 1 && (v = S[k + cols])) { s += v; n++; } if ((v = S[r * cols + wrap(c - 1)])) { s += v; n++; } if ((v = S[r * cols + wrap(c + 1)])) { s += v; n++; } if (n) T[k] = s / n; else gap++; } if (!gap) break; }
  for (let k = 0; k < N; k++) if (!T[k]) T[k] = dflt;
  const W = new Int32Array(cols * 3); for (let c = 0; c < cols; c++) for (let b = -1; b <= 1; b++) W[c * 3 + b + 1] = wrap(c + b);
  for (let pass = 0; pass < 3; pass++) { S.set(T); const k = pass ? .96 : 1; for (let r = 0; r < rows; r++) { const up = max(r - 1, 0) * cols, at = r * cols, down = min(r + 1, rows - 1) * cols; for (let c = 0; c < cols; c++) { const a = W[c * 3], b = W[c * 3 + 1], d = W[c * 3 + 2], s = S[up + a] + S[up + b] + S[up + d] + S[at + a] + S[at + b] + S[at + d] + S[down + a] + S[down + b] + S[down + d]; T[at + c] = max(s / 9, S[at + c] * k); } } }
  return T;
}
// the K skin points nearest a place (nearest first, then lowest number), as the bones they move with. The points are kept
// sorted by height, so only a thin band round the place is looked at, not the whole body
function skinNear(V, W, list, K, soft) {
  const n = list.length, order = Int32Array.from(list).sort((a, b) => V[a].y - V[b].y), Y = Float64Array.from(order, i => V[i].y), D = new Float64Array(K), B = new Int32Array(K);
  return (x, y, z) => {
    let up = 0, end = n; while (up < end) { const m = (up + end) >> 1; if (Y[m] < y) up = m + 1; else end = m; }
    let down = up - 1, len = 0;
    for (;;) {
      const a = down >= 0 ? y - Y[down] : Infinity, b = up < n ? Y[up] - y : Infinity, dy = min(a, b); if (dy === Infinity || len === K && dy * dy > D[K - 1]) break;
      const i = order[a <= b ? down-- : up++], v = V[i], d = (v.x - x) ** 2 + (v.y - y) ** 2 + (v.z - z) ** 2;
      if (len === K && !(d < D[K - 1] || d === D[K - 1] && i < B[K - 1])) continue;
      let k = len < K ? len++ : K - 1; while (k > 0 && (D[k - 1] > d || D[k - 1] === d && B[k - 1] > i)) { D[k] = D[k - 1]; B[k] = B[k - 1]; k--; } D[k] = d; B[k] = i;
    }
    const w = new Map(); for (let k = 0; k < len; k++) for (const [b, s] of W[B[k]]) w.set(b, (w.get(b) || 0) + s / (D[k] + soft)); return [...w];
  };
}
const bulge = q => sqrt(abs(sin(PI * q / BAFFLE)));

function* build(R, o) {
  const { V, C, W, I, J, idx, n } = R, S = new Shell(R), fine = o.detail, low = o.detail === 0, q = (a, b, c) => (fine === 2 ? a : fine === 1 ? b : c);
  // points spread over the skin, so that sparse triangles still give a full silhouette
  // (corners and edges are shared by neighbours: each is taken once for every body part it counts for, as only the farthest points matter)
  const pts = [], had = new Set(), PART = { torso: 0, leg: 1, neck: 2, arm: 3, head: 4, hand: 5, foot: 6 };
  for (let t = 0; t < I.length; t += 3) { if (t % 1200 === 0) yield; const i = I[t], j = I[t + 1], k = I[t + 2], a = V[i], b = V[j], c = V[k], cl = C[i], part = PART[cl];
    const add = (l, m, u, v) => { if (l >= 0) { const key = ((l < m ? l * n + m : m * n + l) * 7 + part) * 2 + (cl === 'arm' && a.x > 0 ? 1 : 0); if (had.has(key)) return; had.add(key); }
      pts.push([a.x * u + b.x * v + c.x * (1 - u - v), a.y * u + b.y * v + c.y * (1 - u - v), a.z * u + b.z * v + c.z * (1 - u - v), cl, cl === 'arm' ? (a.x > 0 ? 1 : -1) : 0]); };
    add(i, i, 1, 0); add(j, j, 0, 1); add(k, k, 0, 0); add(i, j, .5, .5); add(i, k, .5, 0); add(j, k, 0, .5); add(-1, -1, .33, .33); }
  const neck = J.Neck.y, hem = -.15, ankle = min(J.L_Foot.y, J.R_Foot.y), knownW = i => [[idx[i], 1]];
  yield;
  // nearest skin decides which bones carry a new point
  const pool = []; for (let i = 0; i < n; i++) if ((C[i] === 'torso' || C[i] === 'leg' || C[i] === 'neck') && V[i].y > hem - .15) pool.push(i);
  const near = skinNear(V, W, pool, 6, .002);

  yield;
  /* torso: rings up the body */
  const NY = q(50, 24, 11), NA = q(60, 26, 14), top = neck + .005, cy = [], step = (top - hem) / (NY - 1);
  const lo = new Float64Array(NY).fill(9), hi = new Float64Array(NY).fill(-9); for (const p of pts) { if (p[3] === 'arm') continue; const r0 = (p[1] - hem) / step, w = .05 / step + 1; for (let r = max(0, Math.ceil(r0 - w)), e = min(NY - 1, r0 + w); r <= e; r++) if (abs(p[1] - (hem + step * r)) < .05) { if (p[2] < lo[r]) lo[r] = p[2]; if (p[2] > hi[r]) hi[r] = p[2]; } }
  yield; for (let r = 0; r < NY; r++) cy.push(lo[r] < 9 ? (lo[r] + hi[r]) / 2 : 0);
  for (let k = 0; k < 4; k++) for (let r = 1; r < NY - 1; r++) cy[r] = (cy[r - 1] + cy[r] * 2 + cy[r + 1]) / 4;
  const ang = c => c / NA * PI * 2, shoulder = abs(J.L_UpperArm.x);
  yield;
  const TR = reach(NY, NA, put => { for (const p of pts) { if (p[3] === 'arm' || p[3] === 'head' || p[3] === 'hand' || abs(p[0]) > shoulder) continue; const r0 = (p[1] - hem) / step; for (let r = Math.ceil(r0 - .04 / step); r <= r0 + .04 / step; r++) { if (r < 0 || r >= NY) continue; const z = p[2] - cy[r]; put(r, round(atan2(p[0], z) / (PI * 2) * NA), Math.hypot(p[0], z)); } } }, .14);
  let nr = 0; for (const p of pts) if (p[3] === 'neck' && p[1] > neck + .02 && p[1] < neck + .06) nr = max(nr, Math.hypot(p[0], p[2] - J.Neck.z - .005));
  const collar = clamp(nr, .058, .078) + .016;
  const radius = (r, c) => { const y = hem + step * r, a = ang(c), k = clamp((y - (neck - .15)) / (top - (neck - .15)), 0, 1);
    // the widest a coat can be at this height: a straight slope from the collar down to the point of the shoulder
    const wide = shoulder + .024 + (collar - shoulder - .024) * k ** 1.8, deep = .14 + (collar - .14) * k ** 2.2, e = 1 / Math.hypot(sin(a) / wide, cos(a) / deep);
    const waist = smooth(-.08, .02, y) * smooth(.2, .08, y);
    return min(min(TR[r * NA + c], e) + .017 * (1 - k) + .004 * (bulge(y - hem) - .5) * (1 - k) + .0055 * sin(y * 105 + 2.6 * sin(a * 2) + a) * waist, e + .006) - (r === 0 ? .012 : 0); };
  yield* S.grid(NY, NA, (r, c) => { const y = hem + step * r, a = ang(c), rad = radius(r, c), x = sin(a) * rad, z = cy[r] + cos(a) * rad; S.vert(x, y, z, r < 2 ? RIB : PARKA, r < 2 ? a * .16 : y - hem, near(x, y, z)); });
  // stand-up collar, lower under the chin
  yield* S.grid(4, NA, (r, c) => { const a = ang(c), t = r / 3, h = (.075 - .03 * max(0, cos(a))) * (r === 3 ? .9 : 1), rad = r === 3 ? collar - .014 : collar + .006 * sin(t * PI), x = sin(a) * rad, z = J.Neck.z + .005 + cos(a) * rad, y = top + h * min(t * 1.5, 1); S.vert(x, y, z, r ? RIB : PARKA, a * .09, near(x, y, z)); });
  const back = y => { const r = clamp(round((y - hem) / step), 0, NY - 1); return cy[r] - radius(r, NA >> 1); };
  const front = y => { const r = clamp(round((y - hem) / step), 0, NY - 1); return cy[r] + radius(r, 0); };

  yield;
  /* sleeves */
  const N = q(34, 18, 9), M = q(32, 14, 9);
  for (const [side, sg] of [['L', 1], ['R', -1]]) {
    const A = J[side + '_UpperArm'], E = J[side + '_Forearm'], H = J[side + '_Hand'], u = E.clone().sub(A), f = H.clone().sub(E), a = u.length(), b = f.length(); u.normalize(); f.normalize();
    const len = a + b - .012, s0 = -.012, at = s => { const k = smooth(a - .07, a + .07, s), d = u.clone().lerp(f, k).normalize(), c = s < a ? A.clone().addScaledVector(u, s) : E.clone().addScaledVector(f, s - a); c.y -= .022 * smooth(.14, 0, s); const round_ = max(0, 1 - abs(s - a) / .07); c.lerp(E.clone().addScaledVector(u.clone().multiplyScalar(-1).add(f).normalize(), .012), round_ * .5); return { c, d }; };
    const frame = d => { const e1 = new THREE.Vector3(0, 0, 1).addScaledVector(d, -d.z).normalize(); return [e1, d.clone().cross(e1)]; };
    yield;
    yield;
    const AR = reach(N, M, put => { const t = new THREE.Vector3(); for (const p of pts) { if (p[4] !== sg) continue; t.set(p[0], p[1], p[2]); let s = t.clone().sub(A).dot(u), c = A.clone().addScaledVector(u, clamp(s, 0, a)), d = u; if (s > a - .02) { const s2 = t.clone().sub(E).dot(f); if (s2 > -.02) { s = a + s2; c = E.clone().addScaledVector(f, clamp(s2, 0, b)); d = f; } } const [e1, e2] = frame(d), v = t.sub(c), r0 = (s - s0) / (len - s0) * (N - 1); for (let r = Math.floor(r0 - 1); r <= r0 + 1.99; r++) put(r, round(atan2(v.dot(e2), v.dot(e1)) / (PI * 2) * M), Math.hypot(v.dot(e1), v.dot(e2))); } }, .045);
    const weights = s => { const k = smooth(a - .065, a + .065, s), sh = smooth(.1, -.02, s); return [[idx[side + '_UpperArm'], (1 - k) * (1 - sh * .55)], [idx[side + '_Forearm'], k], [idx[side + '_Clavicle'], sh * .4], [idx.Spine2, sh * .15]].filter(x => x[1] > .001); };
    const cuff = len - .05, ring = (s, rad, c, part, qa) => { const { c: o0, d } = at(s), [e1, e2] = frame(d), an = c / M * PI * 2; o0.addScaledVector(e1, cos(an) * rad).addScaledVector(e2, sin(an) * rad); S.vert(o0.x, o0.y, o0.z, part, qa, weights(s)); };
    const rAt = (s, c) => AR[clamp(round((s - s0) / (len - s0) * (N - 1)), 0, N - 1) * M + c];
    const dome = 3;
    yield* S.grid(N + dome, M, (r, c) => {
      if (r < dome) { const t = r / dome; return ring(s0 - .028 * cos(t * PI / 2), max(.003, min(rAt(s0, c), .056) * .66 * sin(t * PI / 2)), c, PARKA, BAFFLE * .5); }
      const s = s0 + (len - s0) * (r - dome) / (N - 1), rib = s > cuff, grow = smooth(s0, .11, s), fat = (.017 - .009 * smooth(.1, len, s)) * grow;
      const fold = .0065 * sin((s - a) * 120 + 2.2 * sin(c / M * PI * 4)) * smooth(.11, .02, abs(s - a));
      const rad = rib ? min(rAt(s, c), .046) + .005 : min(rAt(s, c), .062 - .012 * smooth(a, len, s)) * (.66 + .34 * grow) + fat * smooth(cuff, cuff - .06, s) + .006 + .004 * (bulge(s) - .5) + fold;
      ring(s, rad, c, rib ? RIB : PARKA, rib ? c / M * .24 : s);
    });
  }

  /* hood lying down the back, with a fur ruff round it */
  if (o.hood) {
    const HY = neck - .075, bz = back(HY), NU = q(24, 12, 8), NV = q(14, 8, 6), spine = knownW('Spine2');
    yield* S.grid(NV, NU, (r, c) => { const v = r / (NV - 1) * PI, a = c / NU * PI * 2; // a flattened, sagging pouch
      const x = sin(v) * sin(a) * .165, y = HY + cos(v) * .132 - .015 * sin(v), d = cos(a) > 0 ? .012 : .068 * (1 - .25 * cos(v));
      S.vert(x, y, bz + .014 + sin(v) * cos(a) * d, PARKA, BAFFLE * .5 + (r / NV) * .012, spine); });
    const curve = new THREE.CatmullRomCurve3([[.045, neck + .005, J.Neck.z + collar - .005], [.1, neck + .03, J.Neck.z + .02], [.135, neck - .005, bz + .06], [.085, neck - .055, bz - .045], [0, neck - .075, bz - .062], [-.085, neck - .055, bz - .045], [-.135, neck - .005, bz + .06], [-.1, neck + .03, J.Neck.z + .02], [-.045, neck + .005, J.Neck.z + collar - .005]].map(p => new THREE.Vector3(...p)));
    const L = q(46, 20, 12), K = q(16, 10, 6), layers = q(5, 3, 2), fr = curve.computeFrenetFrames(L - 1, false), len = curve.getLength();
    for (let l = 0; l < layers; l++) { const lf = layers > 1 ? l / (layers - 1) : 0;
      yield* S.grid(L, K, (r, c) => { const u = r / (L - 1), p = curve.getPointAt(u), a = c / K * PI * 2, end = smooth(0, .14, u) * smooth(1, .86, u);
        const tuft = .5 + .5 * sin(u * len * 195. + a * 4.0) * (.55 + .45 * sin(u * len * 72. - a * 2.0));
        const rad = (.015 + .019 * lf) * (.56 + .44 * end) * (1 + (.16 * tuft - .05) * (.3 + .7 * lf));
        p.addScaledVector(fr.normals[r], cos(a) * rad).addScaledVector(fr.binormals[r], sin(a) * rad);
        S.vert(p.x, p.y, p.z, FUR, lf, p.z > J.Neck.z ? near(p.x, p.y, p.z) : spine); }); }
  }

  /* toque: a knit dome fitted to the head, with a turned-up cuff */
  let cut = () => 9, toqueC = null;
  if (o.toque && J.LEye) {
    const eye = J.LEye, c0 = toqueC = new THREE.Vector3(0, eye.y + .022, eye.z - .085);
    cut = z => eye.y + .052 + (z - eye.z - .015) * .42;
    yield;
    const head = []; for (const p of pts) if (p[3] === 'head') { const d = new THREE.Vector3(p[0] - c0.x, p[1] - c0.y, p[2] - c0.z); if (d.length() < .14) head.push(d); }
    const NA2 = q(40, 22, 12), NE = q(16, 9, 5), dir = new THREE.Vector3();
    const base = []; for (let c = 0; c < NA2; c++) { const a = c / NA2 * PI * 2; let e = .2; for (let k = 0; k < 8; k++) { const z = c0.z + cos(e) * cos(a) * .11, yy = cut(z); e = Math.asin(clamp((yy - c0.y) / .112, -.7, .8)); } base.push(e); }
    const rows = []; for (let r = 0; r < NE; r++) { const t = r / (NE - 1); rows.push(t); }
    const HX = Float64Array.from(head, d => d.x), HY = Float64Array.from(head, d => d.y), HZ = Float64Array.from(head, d => d.z), HL = Float64Array.from(head, d => d.length() * .93);
    const far = []; for (let r = 0; r < NE; r++) { for (let c = 0; c < NA2; c++) { const a = c / NA2 * PI * 2, e = base[c] + (PI / 2 - base[c]) * rows[r]; dir.set(cos(e) * sin(a), sin(e), cos(e) * cos(a)); const { x, y, z } = dir; let m = 0; for (let i = 0; i < HX.length; i++) { const k = HX[i] * x + HY[i] * y + HZ[i] * z; if (k > m && k > HL[i]) m = k; } far.push(min(m, .117)); } yield; }
    yield;
    const rad = reach(NE, NA2, put => { for (let k = 0; k < far.length; k++) put(k / NA2 | 0, k % NA2, far[k]); }, .1);
    const w = knownW('Head');
    const nRib = Math.round(PI * 2 * .1 / .0115);
    yield* S.grid(NE + 1, NA2 + 1, (r, c) => { const ci = c % NA2, a = c / NA2 * PI * 2, t = r ? rows[r - 1] : 0, e = base[ci] + (PI / 2 - base[ci]) * t, R0 = rad[(r ? r - 1 : 0) * NA2 + ci];
      const band = r && t < .3, rr = R0 + (r === 0 ? -.002 : band ? .0105 : .0075);
      const x = cos(e) * sin(a) * rr, y = c0.y + sin(e) * rr + .026 * smooth(.45, 1, t) - (r === 0 ? .004 : 0), z = c0.z + cos(e) * cos(a) * rr - .03 * smooth(.4, 1, t);
      S.vert(x, y, z, TOQUE, (c / NA2) * nRib * .0115, w); }, false);
  }

  /* scarf wound round the neck, one end down the front */
  if (o.scarf) {
    const NT = q(36, 20, 10), K = q(10, 7, 5), zc = J.Neck.z + .008;
    yield* S.grid(K, NT, (r, c) => { const a = c / NT * PI * 2, b = r / (K - 1) * PI * 2, R1 = collar + .006 + cos(b) * .018 + .004 * sin(a * 7 + b), x = sin(a) * R1 * 1.05, z = zc + cos(a) * R1, y = neck + .022 - .03 * max(0, cos(a)) + sin(b) * .022; S.vert(x, y, z, SCARF, a * .12, near(x, y, z)); });
    const L = q(16, 9, 6);
    yield* S.grid(L, 7, (r, c) => { const t = r / (L - 1), y = neck - .012 - t * .085, x = .025 + (c / 6 - .5) * (.085 - .02 * t), z = front(y) + .006 + .006 * sin(c * 2.1 + t * 5); S.vert(x, y, z, SCARF, x, near(x, y, z)); }, false);
  }

  /* bags: a backpack, or a shoulder bag at the hip */
  const box = function* (cx, cy0, cz, rx, ry, rz, w) { const NU = q(20, 14, 8), NV = q(12, 9, 5), p = (v, k) => Math.sign(v) * abs(v) ** k; yield* S.grid(NV, NU, (r, c) => { const v = r / (NV - 1) * PI - PI / 2, a = c / NU * PI * 2; const x = cx + rx * p(cos(v), .5) * p(sin(a), .5), y = cy0 + ry * p(sin(v), .45), z = cz + rz * p(cos(v), .5) * p(cos(a), .5); S.vert(x, y, z, BAG, x + y, w || near(x, y, z)); }); };
  const strap = function* (list, w) { const curve = new THREE.CatmullRomCurve3(list.map(p => new THREE.Vector3(...p))), L = q(20, 14, 8); yield* S.grid(L, 4, (r, c) => { const p = curve.getPointAt(r / (L - 1)), a = c / 4 * PI * 2; p.x += cos(a) * .019; p.z += sin(a) * .007; p.y += sin(a) * .004; S.vert(p.x, p.y, p.z, BAG, r * .01, w || near(p.x, p.y, p.z)); }); };
  if (o.bag === 1) {
    const y = neck - .22, z = back(y) - .058; yield* box(0, y, z, .135, .17, .07, knownW('Spine2')); yield* box(0, y - .07, z - .062, .1, .075, .028, knownW('Spine2'));
    for (const s of [1, -1]) yield* strap([[s * .09, y + .1, back(y + .1) - .012], [s * .11, neck - .002, back(neck - .06) + .03], [s * .12, neck - .02, front(neck - .08) - .02], [s * .125, neck - .16, front(neck - .16) + .008], [s * .13, y - .12, front(y - .12) - .03]]);
  } else if (o.bag === 2) {
    const x = .235, y = -.04; yield* box(x, y, -.02, .055, .11, .13);
    yield* strap([[x, y + .09, -.02], [.205, neck - .3, -.03], [.15, neck - .03, -.015], [.17, neck - .2, front(neck - .2) - .04], [x - .01, y + .09, .05]]);
  }

  yield;
  /* boots: an upper shaped round the foot and ankle, on its own sole, laced */
  const shaft = {};
  for (const [side, sg] of [['L', 1], ['R', -1]]) {
    const mine = pts.filter(p => (p[3] === 'foot' || p[3] === 'leg') && p[0] * sg > 0 && p[1] < ankle + .2), feet = mine.filter(p => p[1] < ankle + .03);
    let z0 = 9, z1 = -9, low0 = 9, cx = 0; for (const p of feet) { z0 = min(z0, p[2]); z1 = max(z1, p[2]); low0 = min(low0, p[1]); cx += p[0]; } cx /= feet.length || 1;
    const shins = []; for (let i = 0; i < n; i++) if ((C[i] === 'foot' || C[i] === 'leg') && V[i].y < ankle + .25) shins.push(i);
    yield;
    const near2 = skinNear(V, W, shins, 4, .0004);
    yield;
    const put = (x, y, z, part, qa = 0) => S.vert(x, y, z, part, qa, near2(x, y, z));
    const NZ = q(18, 11, 7), NR2 = q(20, 12, 8), top1 = low0 + .01;
    const sec = []; for (let r = 0; r < NZ; r++) { const z = z0 + (z1 - z0) * r / (NZ - 1); let w = .02, h = low0 + .045, x0 = 9, x1 = -9; for (const p of feet) if (abs(p[2] - z) < (z1 - z0) / NZ + .006) { x0 = min(x0, p[0]); x1 = max(x1, p[0]); h = max(h, p[1]); } if (x0 < 9) { w = (x1 - x0) / 2; } sec.push([z, x0 < 9 ? (x0 + x1) / 2 : cx, w, min(h, ankle + .025)]); }
    for (let k = 0; k < 2; k++) for (let r = 1; r < NZ - 1; r++) for (let j = 1; j < 4; j++) sec[r][j] = (sec[r - 1][j] + sec[r][j] * 2 + sec[r + 1][j]) / 4;
    const end = r => (r === 0 || r === NZ - 1 ? .45 : r === 1 || r === NZ - 2 ? .86 : 1), zz = r => sec[r][0] + (r === 0 ? -.01 : r === NZ - 1 ? .012 : 0);
    yield* S.grid(NZ, NR2, (r, c) => { const [, x, w, h] = sec[r], a = c / NR2 * PI * 2, sa = sin(a), ca = cos(a), up = max(0, ca), e = end(r);
      put(x + Math.sign(sa) * abs(sa) ** .7 * (w + .008) * e, top1 + up ** .8 * (h + .012 - top1) * (.45 + .55 * e) - (ca < 0 ? .002 : 0), zz(r), BOOT); });
    for (const [r, flip] of [[0, -1], [NZ - 1, 1]]) yield* S.grid(2, NR2, (k, c) => { const [, x, w, h] = sec[r], a = c / NR2 * PI * 2, e = end(r) * (k ? .05 : 1), ca = cos(a); put(x + sin(a) * (w + .008) * e, (top1 + h) / 2 + (top1 + max(0, ca) ** .8 * (h + .012 - top1) * (.45 + .55 * end(r)) - (top1 + h) / 2) * (k ? .05 : 1), zz(r) + flip * k * .006, BOOT); });
    // the sole: one even band, a little proud of the upper
    const outline = []; for (let r = 0; r < NZ; r++) outline.push([1, r]); for (let r = NZ - 1; r >= 0; r--) outline.push([-1, r]);
    yield* S.grid(4, outline.length, (k, c) => { const [s, r] = outline[c], [, x, w] = sec[r], half = (w + .013) * end(r) * (k === 0 || k === 3 ? .93 : 1); put(x + s * half, k < 2 ? low0 - .014 + k * .004 : top1 + .006 - (3 - k) * .004, zz(r) + (r === 0 ? -.004 : r === NZ - 1 ? .004 : 0), SOLE); });
    yield* S.grid(2, outline.length, (k, c) => { const [s, r] = outline[c], [, x, w] = sec[r]; put(x + s * (w + .012) * end(r) * (k ? .02 : 1), low0 - .014, zz(r), SOLE); });
    // shaft up the ankle
    const NH = q(7, 5, 3), top2 = ankle + .11, hs = []; const mid = r => low0 + .03 + (top2 - low0 - .03) * r / (NH - 1);
    for (let r = 0; r < NH; r++) { const y = mid(r); let a = 9, b = -9, d = 9, e = -9; for (const p of mine) if (abs(p[1] - max(y, ankle - .01)) < .035 && (y > ankle + .02 || p[2] < J[side + '_Foot'].z + .055)) { a = min(a, p[0]); b = max(b, p[0]); d = min(d, p[2]); e = max(e, p[2]); } hs.push(a < 9 ? [(a + b) / 2, (d + e) / 2, (b - a) / 2, (e - d) / 2] : [cx, J[side + '_Foot'].z, .045, .055]); }
    shaft[side] = hs[NH - 1];
    yield* S.grid(NH, NR2, (r, c) => { const [x, z, rx, rz] = hs[r], a = c / NR2 * PI * 2, lip = r === NH - 1 ? .004 : 0; put(x + sin(a) * (rx + .006 + lip), mid(r), z + cos(a) * (rz + .007 + lip), BOOT); });
    // laces across the instep
    if (!low) for (let k = 0; k < 4; k++) for (const d of [1, -1]) { const r = round(NZ * (.42 + k * .085)); yield* S.grid(2, 3, (j, c) => { const [, x, w, h] = sec[min(r + (d * (c - 1) > 0 ? 1 : 0), NZ - 1)], across = (c - 1) * min(w * .55, .026); put(x + across, h + .0145 - abs(c - 1) * .004, zz(r) + (c - 1) * d * .009 + j * .0045, SOLE); }, false); }
  }

  yield;
  /* gloves: the hand itself, pushed out; the covered skin goes */
  const key = i => `${round(V[i].x * 2000)},${round(V[i].y * 2000)},${round(V[i].z * 2000)}`, NR = new Map();
  let near0 = Infinity; for (let i = 0; i < n; i++) if (C[i] === 'hand') near0 = min(near0, abs(V[i].x)); near0 -= .001; // nothing nearer to the middle of the body touches a hand
  for (let t = 0; t < I.length; t += 3) { if (t % 900 === 0) yield; const a = V[I[t]], b = V[I[t + 1]], c = V[I[t + 2]]; if (abs(a.x) < near0 && abs(b.x) < near0 && abs(c.x) < near0) continue; const f = b.clone().sub(a).cross(c.clone().sub(a)); for (let k = 0; k < 3; k++) { if (abs(V[I[t + k]].x) < near0) continue; const h = key(I[t + k]); (NR.get(h) || NR.set(h, new THREE.Vector3()).get(h)).add(f); } }
  const gone = new Uint8Array(I.length / 3), made = new Map();
  const skin = i => { let k = made.get(i); if (k !== undefined) return k; const v = V[i], nn = NR.get(key(i)).clone().normalize(); k = S.vert(v.x + nn.x * .0042, v.y + nn.y * .0042, v.z + nn.z * .0042, GLOVE, 0, W[i]); made.set(i, k); return k; };
  for (let t = 0, j = 0; t < I.length; t += 3, j++) {
    if (j % 500 === 499) yield;
    const a = I[t], b = I[t + 1], c = I[t + 2], all = f => f(a) && f(b) && f(c);
    if (all(i => C[i] === 'hand')) { gone[j] = 1; S.i.push(skin(a), skin(b), skin(c)); continue; }
    if (all(i => (C[i] === 'foot' || C[i] === 'leg') && V[i].y < ankle + .035)) gone[j] = 1; // inside the boot
    else if (all(i => C[i] === 'arm' || (C[i] === 'torso' && V[i].y > hem + .03) || (C[i] === 'leg' && V[i].y > hem + .05))) gone[j] = 1;
    else if (o.toque && all(i => C[i] === 'head' && V[i].y > cut(V[i].z) + .008)) gone[j] = 1;
  }
  yield;
  // the trouser leg hangs loose over the top of the boot, and tucks in below it
  const drape = [];
  for (let i = 0; i < n; i++) { if (i % 1000 === 999) yield; const v = V[i]; if ((C[i] !== 'leg' && C[i] !== 'foot') || v.y > ankle + .3 || v.y < ankle + .02) continue;
    const side = v.x > 0 ? 'L' : 'R', K = J[side + '_Calf'], F = J[side + '_Foot'], k = clamp((v.y - F.y) / (K.y - F.y), 0, 1), dx = v.x - (F.x + (K.x - F.x) * k), dz = v.z - (F.z + (K.z - F.z) * k), l = Math.hypot(dx, dz) || 1;
    const y = max(v.y, ankle + .085), r = min(max(l, .052), .075), ux = dx / l, uz = dz / l, [bx, bz, rx, rz] = shaft[side], out = (bx - F.x) * ux + (bz - F.z) * uz + 1 / Math.hypot(ux / (rx + .006), uz / (rz + .007)), push = (.018 + .004 * sin(y * 130 + dx * 60)) * smooth(ankle + .3, ankle + .15, y), to = v.y < ankle + .16 ? max(out + .011, y > v.y ? r + push : l + push) : l + push;
    drape.push([i, F.x + (K.x - F.x) * k + dx / l * to, y, F.z + (K.z - F.z) * k + dz / l * to]);
  }
  // Tuck any hair/temple triangle protruding above the toque cuff line smoothly inside the knit cuff
  if (toqueC) {
    for (let i = 0; i < n; i++) {
      const v = V[i];
      if (C[i] !== 'head' || v.y <= cut(v.z)) continue;
      const dx = v.x - toqueC.x, dy = v.y - toqueC.y, dz = v.z - toqueC.z;
      const d = Math.hypot(dx, dy, dz), maxR = .106;
      if (d > maxR) {
        const k = maxR / d;
        drape.push([i, toqueC.x + dx * k, toqueC.y + dy * k, toqueC.z + dz * k]);
      }
    }
  }
  const keep = []; for (let j = 0; j < gone.length; j++) if (!gone[j]) keep.push(I[j * 3], I[j * 3 + 1], I[j * 3 + 2]);
  yield;
  return { shell: S.geometry(), keep, drape };
}

/* ------------------------------------------------------------ the cloth */
function cloth(colors) {
  const m = new THREE.MeshStandardMaterial({ roughness: .7, metalness: 0, envMapIntensity: .4, side: THREE.DoubleSide });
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
  if (k == 0) { float u = (vQa + .03 * (wN(r * vec3(8., 5., 8.)) - .5)) / ${BAFFLE.toFixed(3)}, b = sqrt(abs(sin(3.14159 * u))), seam = 1. - smoothstep(.01, .06, abs(fract(u + .5) - .5));
    float crease = wN(r * vec3(26., 70., 26.) + wN(r * 11.) * 2.5);
    wH = .0038 * b + .0034 * (wN(r * vec3(15., 34., 15.)) - .5) + .0016 * (crease - .5) + .00028 * (wN(r * 620.) + sin(r.y * 2400.) * sin((r.x + r.z) * 2400.) * .4) * fine;
    c *= (.9 + .1 * b) * (.92 + .16 * wN(r * 7.)) * (.9 + .2 * wN(r * 480.) * fine) * (1. - .14 * seam); wRough = .74 + .14 * wN(r * 25.);
    float ax = abs(r.x);
    if (r.z > .02 && ax < .016 && r.y > -.12) { float teeth = step(ax, .0055); c = mix(c * .55, vec3(.05, .05, .055) + .055 * step(.5, fract(r.y * 190.)), teeth); wH = .004 + .0015 * teeth * step(.5, fract(r.y * 190.)); wRough = mix(.6, .5, teeth); }
    float pk = abs(r.y - (.07 + (ax - .08) * 1.3)); if (r.z > .02 && ax > .075 && ax < .13 && pk < .006) { c = vec3(.04); wH = .002; wRough = .4; }
  } else if (k == 1 || k == 2 || k == 7) { float rib = abs(sin(3.14159 * vQa / .0115)), st = abs(sin(3.14159 * (r.y + abs(fract(vQa / .0115) - .5) * .006) / .0075));
    wH = .0026 * rib * (k == 1 ? 1. : .8) + .0011 * st * fine + .002 * wN(r * 45.); c *= (.68 + .32 * rib) * (.86 + .14 * st) * (.85 + .3 * wN(r * 130.)); wRough = .95;
  } else if (k == 3) {
    vec2 fOff = r.xz + vec2(0., .04); float fLen = length(fOff); vec2 rd = fOff / max(fLen, .001);
    float comb = r.y * 16. - fLen * 9.;
    float lock = wN(vec3(rd.x * 16., comb, rd.y * 16.));
    float strand = wN(vec3(rd.x * 48. + lock * 1.4, comb * .85 + r.y * 10., rd.y * 48. - lock * 1.1));
    float hair = lock * .54 + strand * .46;
    if (vQa > .06 && hair < .16 + vQa * .68) discard;
    float combShade = mix(hair, lock * .6 + .4, 1. - fine);
    c *= mix(.60, 1.12, clamp(vQa * .52 + combShade * .48, 0., 1.)) * (.78 + .34 * lock);
    wH = (lock * .0036 + strand * .0024 * fine) * (.55 + .45 * vQa);
    wRough = .88 - .18 * combShade;
  }
  else if (k == 4) { wH = .0009 * wN(r * 230.) + .002 * wN(r * 55.); c *= .85 + .3 * wN(r * 40.); wRough = .45; }
  else if (k == 5) { wH = .0007 * wN(r * 260.) + .0012 * wN(r * 45.); c *= .85 + .3 * wN(r * 30.); wRough = .6; }
  else if (k == 6) { wH = .003 * step(.5, fract(r.z * 70.)); c *= .8 + .4 * wN(r * 90.); wRough = .85; }
  else { wH = .0008 * wN(r * 320.) + .003 * wN(r * 22.); c *= .85 + .3 * wN(r * 60.); wRough = .8; }
  vec3 wn = inverseTransformDirection(normalize(vNormal) * (gl_FrontFacing ? 1. : -1.), viewMatrix);
  float up = wn.y + (wN(r * 38.) - .5) * .5, snow = .1 * smoothstep(.75, 1., up);
  snow = max(snow, step(.84, wN(r * 190.)) * smoothstep(.5, .95, up) * .42 * fine);
  if (k == 5 || k == 6) snow = max(snow * .5, smoothstep(.55, .85, wN(r * 60.)) * smoothstep(uFoot + .012, uFoot - .03, r.y) * .22);
  if (k == 3 || k == 4) snow *= .35;
  snow *= uSno; c = mix(c, vec3(.78, .81, .86), snow); wRough = mix(wRough, .85, snow);
  diffuseColor.rgb = c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = wRough;')
      .replace('#include <normal_fragment_maps>', `{ vec3 p = -vViewPosition, dx = dFdx(p), dy = dFdy(p), r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1);
  vec3 grad = sign(det) * (dFdx(wH) * r1 + dFdy(wH) * r2); normal = normalize(abs(det) * normal - grad); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{ float nv = saturate(dot(geometryNormal, geometryViewDir)); reflectedLight.indirectDiffuse += diffuseColor.rgb * pow(1. - nv, 3.) * .16; }`);
  };
  m.customProgramCacheKey = () => 'winter2';
  return m;
}

/* ------------------------------------------------------------ outfits */
const COATS = ['#141518', '#19202f', '#3a3d42', '#383b2b', '#6c5a40', '#3f2026', '#24262a'], BRIGHT = ['#7d2b22', '#1d4658', '#8a681e'];
const HATS = ['#1c1d21', '#1c1d21', '#3c3f45', '#222a3a', '#4a2830', '#77706a', '#3a3b2c'];
const SCARVES = ['#46232a', '#2b3648', '#5d574e', '#33342f', '#6a5636'];
const FURS = ['#4f4236', '#463830', '#857868', '#2e2925'];
const MATS = new Map();
// a named person keeps a hint of their own colour in a dark winter shell
const deep = hex => { const c = new THREE.Color(hex), h = {}; c.getHSL(h, THREE.SRGBColorSpace); return '#' + c.setHSL(h.h, min(h.s, .34), .13, THREE.SRGBColorSpace).getHexString(); };
const shade = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();

// what one person puts on this winter; the same person always picks the same things
export function wardrobe(look, meta, seed) {
  let h = (seed * 2654435761 + (look.preset || look.id || '').length * 977) >>> 0; const r = n => { h = (Math.imul(h ^ (h >>> 15), 2246822519) + 0x9e3779b9) >>> 0; return (h >>> 8) % n; };
  const hero = !look.preset && !!look.id, turban = look.hat?.type === 'turban' || look.id === 'uncle_a';
  const coat = meta.police ? '#16203a' : hero ? (look.id === 'jigo' ? '#1a2131' : deep(look.dye?.[0] || look.top?.color || '#1a2131')) : r(9) ? COATS[r(COATS.length)] : BRIGHT[r(BRIGHT.length)];
  const hat = hero ? '#27292e' : HATS[r(HATS.length)];
  const scarf = !meta.police && (hero ? !!(look.muffler || look.shawlScarf) : r(5) < 3);
  return {
    hero, toque: !turban && !meta.police && meta.id !== 'm_hoodie', scarf, hood: !meta.police, bag: hero || meta.police ? 0 : [0, 0, 0, 1, 2, 0, 1, 0][r(8)],
    col: [coat, shade(coat, .65), hat, FURS[hero ? 0 : r(FURS.length)], ['#161412', '#2b2018', '#1b1e22'][r(3)], hero ? '#241b15' : ['#2a1e16', '#151413', '#4a3724'][r(3)], '#100f0e',
      hero ? '#4a242a' : SCARVES[r(SCARVES.length)], ['#1b1d21', '#3a2e22', '#262c26', '#3e211e'][r(4)]],
  };
}

// how one body's clothes for one outfit are filed
const keyOf = (meta, style, low, lite) => { const detail = low ? 0 : style.hero && !lite ? 2 : 1; return { detail, ck: [meta.id, detail, +style.toque, +style.scarf, +style.hood, style.bag].join('|') }; };
// cuts them out of its skin: 30 to 100 ms of sums, in steps
export function* make(group, style, detail) {
  const R = yield* read(group); if (!R) return null; yield;
  const B = yield* build(R, { detail, toque: style.toque, scarf: style.scarf, hood: style.hood, bag: style.bag });
  const trims = []; for (const [n, mesh] of group.entries()) { yield;
    const a = R.from[n], b = R.from[n + 1], trim = new THREE.BufferGeometry(); for (const k in mesh.geometry.attributes) trim.setAttribute(k, mesh.geometry.attributes[k]);
    trim.setIndex(B.keep.filter(i => i >= a && i < b).map(i => i - a));
    const mine = B.drape.filter(d => d[0] >= a && d[0] < b);
    if (mine.length) { const P = mesh.geometry.attributes.position, moved = new Float32Array(P.count * 3), back = mesh.bindMatrix.clone().invert(), v = new THREE.Vector3();
      for (let i = 0; i < P.count; i++) v.fromBufferAttribute(P, i).toArray(moved, i * 3);
      for (const [i, x, y, z] of mine) R.world(x, y, z).applyMatrix4(back).toArray(moved, (i - a) * 3);
      trim.setAttribute('position', new THREE.BufferAttribute(moved, 3)); }
    trims.push(trim); }
  return { trims, shell: B.shell };
}

// During play a worker prepares each new outfit. Phones and browsers without
// workers keep the time-sliced path. Startup can still dress a body immediately.
export const clothes = { ahead: false };
const JOBS = [];
function sew() {
  const end = performance.now() + 5;
  do { const j = JOBS[0]; if (!CACHE.has(j.ck)) { const r = j.it.next(); if (!r.done) continue; CACHE.set(j.ck, r.value); } JOBS.shift(); j.done(); } while (JOBS.length && performance.now() < end);
  if (JOBS.length) requestAnimationFrame(sew);
}
// Only copy skin data. The original arrays stay with the loaded avatar, and
// the worker returns just the new shell and the changed parts of the body.
function skin({ geometry, skeleton, bindMatrix }) {
  const attributes = ['position', 'skinIndex', 'skinWeight'].map(key => {
    const a = geometry.attributes[key];
    if (a.isInterleavedBufferAttribute) throw new Error('Interleaved skin');
    return [key, a.array, a.itemSize, a.normalized];
  });
  const bones = skeleton.bones;
  return { attributes, index: geometry.index?.array, bind: bindMatrix.elements,
    names: bones.map(b => b.name), parents: bones.map(b => bones.indexOf(b.parent)),
    inverses: skeleton.boneInverses.map(m => m.elements) };
}
function unpack(group, result) {
  if (!result) return null;
  const shell = new THREE.BufferGeometry();
  for (const [key, array, size] of result.attributes) shell.setAttribute(key, new THREE.BufferAttribute(array, size));
  shell.setIndex(new THREE.BufferAttribute(result.index, 1));
  shell.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.9);
  const trims = result.body.map(({ index, position }, i) => {
    const g = new THREE.BufferGeometry();
    Object.assign(g.attributes, group[i].geometry.attributes);
    if (position) g.setAttribute('position', new THREE.BufferAttribute(position, 3));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    return g;
  });
  return { shell, trims };
}
let worker, failed = false;
function fallback(event) {
  event?.preventDefault?.();
  if (failed) return;
  worker?.terminate(); worker = null; failed = true;
  if (JOBS.length) requestAnimationFrame(sew);
}
function nextJob() {
  // The same outfit can have been requested twice while the first was being cut.
  while (JOBS.length && CACHE.has(JOBS[0].ck)) JOBS.shift().done();
  const j = JOBS[0];
  if (!j) return;
  if (!j.start || failed) return requestAnimationFrame(sew);
  try {
    if (!worker) {
      worker = j.start();
      worker.onerror = worker.onmessageerror = fallback;
      worker.onmessage = ({ data }) => {
        const job = JOBS[0];
        try { CACHE.set(job.ck, unpack(job.group, data)); }
        catch { return fallback(); }
        JOBS.shift(); job.done(); nextJob();
      };
    }
    worker.postMessage({ meshes: j.group.map(skin), style: j.style, detail: j.detail });
  } catch { fallback(); }
}
export function prepare(meshes, lodOf, meta, style, lite, start) {
  const all = [];
  if (clothes.ahead) for (const low of [false, true]) {
    const group = meshes.filter(m => !!lodOf(m) === low); if (!group.length) continue; const { detail, ck } = keyOf(meta, style, low, lite); if (CACHE.has(ck)) continue;
    all.push(new Promise((ok, no) => {
      const steps = make(group, style, detail);
      const it = { next: () => { try { return steps.next(); } catch (e) { no(e); return { done: true, value: null }; } } };
      if (JOBS.push({ ck, it, done: ok, group, style, detail, start }) === 1) nextJob();
    }));
  }
  return all.length ? Promise.all(all) : null;
}

// lays the clothes over one person's meshes; returns a switch that puts them on or takes them off
export function dress(meshes, lodOf, meta, style, lite) {
  const key = style.col.join(); let mat = MATS.get(key); if (!mat) MATS.set(key, mat = cloth(style.col.map(c => new THREE.Color(c))));
  const worn = [];
  for (const low of [false, true]) {
    const group = meshes.filter(m => !!lodOf(m) === low); if (!group.length) continue;
    const k = keyOf(meta, style, low, lite);
    let c = CACHE.get(k.ck);
    if (c === undefined) { const it = make(group, style, k.detail); let r; do r = it.next(); while (!r.done); CACHE.set(k.ck, c = r.value); }
    if (!c) continue;
    const first = group[0], coat = new THREE.SkinnedMesh(c.shell, mat); coat.name = 'winter' + (low ? '_lod1' : '');
    coat.boundingSphere = first.boundingSphere.clone(); coat.receiveShadow = coat.castShadow = true;
    first.parent.add(coat); coat.bind(first.skeleton, new THREE.Matrix4());
    group.forEach((mesh, n) => {
      const trim = c.trims[n];
      trim.boundingSphere = mesh.geometry.boundingSphere;
      for (const k in mesh.geometry.attributes) if (!trim.attributes[k]) trim.setAttribute(k, mesh.geometry.attributes[k]); // dye zones arrive with the first dyed wearer
      worn.push({ mesh, coat: n ? null : coat, bare: mesh.geometry, trim });
    });
  }
  return worn;
}
