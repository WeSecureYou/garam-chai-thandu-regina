// The last step for every car model: round tyres with real grooves, curved edges where the source has short straight
// pieces, straight wheels, and the factory exhaust pipes kept apart so a fitted tip can take their place.
// node cars-finish.mjs <in dir> <out dir> name[,name...]     (NODE_PATH / node_modules: gltf-transform, meshoptimizer)
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, dedup, prune, meshopt, copyToDocument } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import fs from 'node:fs';
await Promise.all([MeshoptSimplifier.ready, MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const [IN, OUT, LIST] = process.argv.slice(2);

// ri: where the tyre meets the rim, as a share of the wheel's radius (front, rear). w: tyre width in metres when the source has none to go by
// rim: most triangles one rim may have. cut: boxes [x0, x1, y0, y1, z0, z1] (one side, mirrored): loose pieces in there go (the source's
// pipes). pipes: [x, y, z of the end, radius, how wide] new ones. tag: boxes whose loose pieces are the pipes and stay as they are
export const CARS = JSON.parse(fs.readFileSync(new URL('./cars-finish.json', import.meta.url)));

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]);
const nrm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

// ---- a mesh as loose corners: { mat, p: [[x,y,z]*3], n: [...], u?: [...], c?: [...] } per triangle
function read(node) {
  const M = node.getWorldMatrix(), out = [];
  const det = M[0] * (M[5] * M[10] - M[6] * M[9]) - M[4] * (M[1] * M[10] - M[2] * M[9]) + M[8] * (M[1] * M[6] - M[2] * M[5]);
  for (const pr of node.getMesh().listPrimitives()) {
    const P = pr.getAttribute('POSITION'), N = pr.getAttribute('NORMAL'), U = pr.getAttribute('TEXCOORD_0'), C = pr.getAttribute('COLOR_0'), I = pr.getIndices(), n = P.getCount(), v = [], p = [], nn = [], u = [], c = [];
    for (let i = 0; i < n; i++) {
      P.getElement(i, v); p.push([0, 1, 2].map(k => M[k] * v[0] + M[4 + k] * v[1] + M[8 + k] * v[2] + M[12 + k]));
      if (N) { N.getElement(i, v); nn.push(nrm([0, 1, 2].map(k => M[k] * v[0] + M[4 + k] * v[1] + M[8 + k] * v[2]))); } else nn.push([0, 1, 0]);
      if (U) u.push(U.getElement(i, [])); if (C) c.push(C.getElement(i, []).slice(0, 3));
    }
    const m = I ? I.getCount() : n;
    for (let i = 0; i < m; i += 3) { let t = [0, 1, 2].map(j => I ? I.getScalar(i + j) : i + j); if (det < 0) t = [t[0], t[2], t[1]]; out.push({ mat: pr.getMaterial(), p: t.map(j => p[j]), n: t.map(j => nn[j]), u: U && t.map(j => u[j]), c: C && t.map(j => c[j]) }); }
  }
  return out;
}

// ---- rounding: an edge that is part of a curve gets its middle point put on that curve. Both sides of an edge look only at the
// edge itself, so no gaps open. Flat panels next to a rounded edge stay flat: the smaller of the two bends counts.
function round(T, { min = .0008, passes = 3, turn = 32 } = {}) {
  const Q = 5000, key = p => Math.round(p[0] * Q) + ',' + Math.round(p[1] * Q) + ',' + Math.round(p[2] * Q), cosT = Math.cos(turn * Math.PI / 180); let grown = 0;
  for (let pass = 0; pass < passes; pass++) {
    const id = new Map(), at = [], E = new Map(); const vid = p => { const k = key(p); let i = id.get(k); if (i === undefined) { id.set(k, i = at.length); at.push(p); } return i; };
    for (const t of T) { t.v = t.p.map(vid); for (let j = 0; j < 3; j++) { const a = t.v[j], b = t.v[(j + 1) % 3]; if (a === b) continue; const lo = Math.min(a, b), hi = Math.max(a, b), k = lo * 4194304 + hi, na = a === lo ? t.n[j] : t.n[(j + 1) % 3], nb = a === lo ? t.n[(j + 1) % 3] : t.n[j]; let e = E.get(k); if (!e) E.set(k, e = { a: lo, b: hi, n: 0, na: [0, 0, 0], nb: [0, 0, 0], N: [] }); e.n++; e.na = add(e.na, na); e.nb = add(e.nb, nb); e.N.push([na, nb]); } }
    const hard = new Map(); // vertex -> its sharp or open edges
    for (const e of E.values()) { e.na = nrm(e.na); e.nb = nrm(e.nb); e.soft = e.n > 1 && e.N.every(([x, y]) => dot(x, e.na) > .93 && dot(y, e.nb) > .93); if (!e.soft) for (const [v, o] of [[e.a, e.b], [e.b, e.a]]) { let l = hard.get(v); if (!l) hard.set(v, l = new Set()); l.add(o); } }
    // which way the line runs on past v, coming from o: the straightest continuation
    const past = (v, o) => { const d = nrm(sub(at[v], at[o])); let best = null, bd = cosT; for (const q of hard.get(v) || []) if (q !== o) { const s = sub(at[q], at[v]), l = len(s); if (l < 1e-5) continue; const c = dot(d, s) / l; if (c > bd) { bd = c; best = { d: s.map(x => x / l), l }; } } return best; };
    let cuts = 0;
    for (const e of E.values()) {
      const A = at[e.a], B = at[e.b], d = sub(B, A), L = len(d); if (L < .012 || L > .5) continue; const u = d.map(x => x / L); let off = null;
      if (e.soft) { const w0 = -dot(e.na, u), w1 = dot(e.nb, u); if (w0 * w1 > 0) { const w = Math.min(Math.abs(w0), Math.abs(w1)); if (w < .55) { const n = nrm(add(e.na, e.nb)); off = n.map(x => x * w * L / 4 * -Math.sign(w0)); } } }
      else {
        const p1 = past(e.b, e.a), p0 = past(e.a, e.b); if (p0 && p1) { // tangents of the circle through three points at either end
          const t1 = nrm(add(u.map(x => x * p1.l), p1.d, L)), t0 = nrm(add(u.map(x => x * p0.l), p0.d, -L)); const b0 = add(t0, u, -dot(t0, u)), b1 = add(t1, u, -dot(t1, u)).map(x => -x), l0 = len(b0), l1 = len(b1);
          if (l0 > 1e-4 && l1 > 1e-4 && dot(b0, b1) / l0 / l1 > .5) off = nrm(add(b0.map(x => x / l0), b1.map(x => x / l1))).map(x => x * Math.min(l0, l1) * Math.min(L, 2.2 * p0.l, 2.2 * p1.l) / 4);
        }
      }
      if (off && len(off) > min && len(off) < .02) { e.m = add(A.map((x, i) => (x + B[i]) / 2), off); cuts++; }
    }
    if (!cuts) break; const next = [];
    for (const t of T) {
      const m = [0, 1, 2].map(j => { const a = t.v[j], b = t.v[(j + 1) % 3]; return a === b ? null : E.get(Math.min(a, b) * 4194304 + Math.max(a, b)).m; }), k = m.filter(Boolean).length; if (!k) { next.push(t); continue; }
      const C = [0, 1, 2].map(j => ({ p: t.p[j], n: t.n[j], u: t.u?.[j], c: t.c?.[j] })), H = m.map((p, j) => { if (!p) return null; const a = C[j], b = C[(j + 1) % 3]; return { p, n: nrm(add(a.n, b.n)), u: a.u && a.u.map((x, i) => (x + b.u[i]) / 2), c: a.c && a.c.map((x, i) => (x + b.c[i]) / 2) }; });
      const put = (...q) => next.push({ mat: t.mat, p: q.map(x => x.p), n: q.map(x => x.n), u: t.u && q.map(x => x.u), c: t.c && q.map(x => x.c) });
      if (k === 3) { put(C[0], H[0], H[2]); put(H[0], C[1], H[1]); put(H[2], H[1], C[2]); put(H[0], H[1], H[2]); }
      else if (k === 1) { const j = m.findIndex(Boolean); put(C[j], H[j], C[(j + 2) % 3]); put(H[j], C[(j + 1) % 3], C[(j + 2) % 3]); }
      else { const j = m.findIndex(x => !x), a = C[j], b = C[(j + 1) % 3], c = C[(j + 2) % 3], x = H[(j + 1) % 3], y = H[(j + 2) % 3]; put(x, c, y); if (len(sub(a.p, x.p)) < len(sub(b.p, y.p))) { put(a, b, x); put(a, x, y); } else { put(a, b, y); put(b, x, y); } }
      grown += k;
    }
    T = next;
  }
  return T;
}

// normals from the faces themselves, smooth up to an angle: for sources that came with one normal per face
function shade(T, deg) {
  const Q = 5000, key = p => Math.round(p[0] * Q) + ',' + Math.round(p[1] * Q) + ',' + Math.round(p[2] * Q), M = new Map(), c = Math.cos(deg * Math.PI / 180);
  for (const t of T) { const x = cross(sub(t.p[1], t.p[0]), sub(t.p[2], t.p[0])); t.a = x; t.f = nrm(x); for (const p of t.p) { const k = key(p); (M.get(k) || M.set(k, []).get(k)).push(t); } }
  for (const t of T) t.n = t.p.map(p => { let s = [0, 0, 0]; for (const o of M.get(key(p))) if (dot(o.f, t.f) > c) s = add(s, o.a); return nrm(s); });
}

// ---- a tyre, turned round the x axis; outwards is +x
function tyre(R, ri, hw, seg, lite, mat) {
  const r0 = ri * R, H = R - r0, P = []; // [x, r, shade]
  const side = s => [[s * hw * .74, r0 - .012], [s * hw * .84, r0 + .001], [s * hw * .9, r0 + .007], [s * hw * .915, r0 + H * .13], [s * hw * .975, r0 + H * .36], [s * hw, r0 + H * .56], [s * hw * .985, r0 + H * .74], [s * hw * .945, r0 + H * .88], [s * hw * .885, r0 + H * .955], [s * hw * .8, R - .0025]];
  const S = lite ? side(1).filter((_, i) => ![1, 3, 7].includes(i)) : side(1); P.push(...S);
  const g = .0045, dp = .0075; const crown = x => R - .0025 * (x / hw / .8) ** 2;
  if (lite) for (const x of [.42, 0, -.42]) P.push([x * hw, crown(x * hw)]);
  else for (const x of [.52, .175, -.175, -.52]) { const c = x * hw; P.push([c + g + .0015, crown(c)], [c + g, crown(c) - .0015], [c + g * .7, R - dp], [c - g * .7, R - dp], [c - g, crown(c) - .0015], [c - g - .0015, crown(c)]); }
  P.push(...(lite ? side(-1).filter((_, i) => ![1, 3, 7].includes(i)) : side(-1)).reverse());
  // normals along the profile, kept hard only inside the grooves
  const dirs = P.slice(1).map((q, i) => { const dx = q[0] - P[i][0], dr = q[1] - P[i][1], l = Math.hypot(dx, dr) || 1; return [dr / l, -dx / l]; }), T = [];
  const nor = P.map((_, i) => { const a = dirs[Math.max(0, i - 1)], b = dirs[Math.min(dirs.length - 1, i)], x = a[0] + b[0], r = a[1] + b[1], l = Math.hypot(x, r) || 1; return [x / l, r / l]; });
  const col = i => P[i][1] < R - dp + .001 && Math.abs(P[i][0]) < hw * .7 ? [.002, .002, .002] : Math.abs(P[i][0]) > hw * .82 ? [.0125, .0125, .013] : [.0085, .0085, .009];
  const at = (i, a) => { const c = Math.cos(a), s = Math.sin(a), [x, r] = P[i], n = nor[i]; return { p: [x, r * c, r * s], n: [n[0], n[1] * c, n[1] * s], c: col(i) }; };
  for (let k = 0; k < seg; k++) { const a = k / seg * Math.PI * 2, b = (k + 1) / seg * Math.PI * 2; for (let i = 0; i < P.length - 1; i++) { const A = at(i, a), B = at(i + 1, a), C = at(i, b), D = at(i + 1, b); for (const q of [[A, B, C], [B, D, C]]) { const f = cross(sub(q[1].p, q[0].p), sub(q[2].p, q[0].p)); if (dot(f, q[0].n) < 0) q.reverse(); T.push({ mat, p: q.map(x => x.p), n: q.map(x => x.n), c: q.map(x => x.c) }); } } }
  return T;
}

// ---- an exhaust pipe pointing back: a rolled lip, a wall, and a dark bore. z is where it ends
function pipe(x, y, z, r, wide, seg, mat) {
  const P = [[.17, .95, 0], [.03, .985, 0], [.012, 1, 0], [.004, .995, 0], [0, .97, 0], [.001, .935, 0], [.007, .91, 0], [.02, .9, 1], [.13, .88, 2], [.131, 0, 2]], C = [[.66, .67, .7], [.09, .085, .08], [.004, .004, .004]], T = [];
  const dir = P.slice(1).map((q, i) => { const dz = q[0] - P[i][0], dr = (q[1] - P[i][1]) * r, l = Math.hypot(dz, dr) || 1; return [dr / l, -dz / l]; }), nor = P.map((_, i) => { const a = dir[Math.max(0, i - 1)], b = dir[Math.min(dir.length - 1, i)], l = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1; return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; });
  const at = (i, a) => { const c = Math.cos(a), s = Math.sin(a); return { p: [x + c * P[i][1] * r * wide, y + s * P[i][1] * r, z + P[i][0]], n: nrm([c * nor[i][1] / wide, s * nor[i][1], nor[i][0]]), c: C[P[i][2]] }; };
  for (let k = 0; k < seg; k++) { const a = k / seg * Math.PI * 2, b = (k + 1) / seg * Math.PI * 2; for (let i = 0; i < P.length - 1; i++) { const q = [at(i, a), at(i + 1, a), at(i, b), at(i + 1, b)]; for (const t of [[q[0], q[1], q[2]], [q[1], q[3], q[2]]]) { const f = cross(sub(t[1].p, t[0].p), sub(t[2].p, t[0].p)); if (len(f) < 1e-10) continue; if (dot(f, add(add(t[0].n, t[1].n), t[2].n)) < 0) { t.reverse(); } T.push({ mat, p: t.map(v => v.p), n: t.map(v => v.n), c: t.map(v => v.c) }); } } }
  return T;
}

// ---- fewer triangles, keeping the shape and the shading
function thin(T, want, err) {
  if (T.length <= want) return T; const out = [], by = new Map(); for (const t of T) { const k = t.mat; (by.get(k) || by.set(k, []).get(k)).push(t); }
  for (const [mat, L] of by) {
    const n = Math.max(24, Math.round(want * L.length / T.length)); if (L.length <= n) { for (const t of L) out.push(t); continue; }
    const ids = new Map(), V = [], ix = []; for (const t of L) for (let j = 0; j < 3; j++) { const k = [...t.p[j].map(x => x.toFixed(4)), ...t.n[j].map(x => x.toFixed(1)), ...(t.u ? t.u[j].map(x => x.toFixed(3)) : []), ...(t.c ? t.c[j].map(x => x.toFixed(2)) : [])].join(); let i = ids.get(k); if (i === undefined) { ids.set(k, i = V.length); V.push({ p: t.p[j], n: t.n[j], u: t.u?.[j], c: t.c?.[j] }); } ix.push(i); }
    const pos = Float32Array.from(V.flatMap(v => v.p)), at = new Float32Array(V.flatMap(v => v.n)); let I = new Uint32Array(ix);
    for (let e = err, k = 0; k < 5 && I.length / 3 > n * 1.1; k++, e *= 1.7) [I] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(ix), pos, 3, at, 3, [.25, .25, .25], null, n * 3, e, ['ErrorAbsolute', 'Permissive']);
    for (let i = 0; i < I.length; i += 3) { const q = [V[I[i]], V[I[i + 1]], V[I[i + 2]]]; out.push({ mat, p: q.map(x => x.p), n: q.map(x => x.n), u: L[0].u && q.map(x => x.u), c: L[0].c && q.map(x => x.c) }); }
  }
  return out;
}

// which way the axle points: the direction in which the tyre is flat
function axle(T, c) {
  const m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (const t of T) for (const p of t.p) { const d = sub(p, c), l = len(d); if (l < .2) continue; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) m[i][j] += d[i] * d[j]; }
  const S = m[0][0] + m[1][1] + m[2][2]; let v = [1, 0, 0]; for (let k = 0; k < 200; k++) v = nrm([0, 1, 2].map(i => S * v[i] - (m[i][0] * v[0] + m[i][1] * v[1] + m[i][2] * v[2]))); return v[0] < 0 ? v.map(x => -x) : v;
}

async function car(name, lite) {
  const K = CARS[name] || {}, base = lite && K.own !== 1 && fs.existsSync(`${process.env.MID || IN}/${name}_m.glb`) ? `${process.env.MID || IN}/${name}_m.glb` : `${IN}/${name}.glb`;
  const d = await io.read(base), W = {}, log = []; let body = [];
  const top = n => { let q = n, w = null; while (q && q.propertyType === 'Node') { if (/^(body|wheel_)/.test(q.getName())) w = q; q = q.getParentNode?.(); } return w; };
  for (const n of d.getRoot().listNodes()) { if (!n.getMesh()) continue; const w = top(n)?.getName() || 'body', T = read(n); if (/^wheel_/.test(w)) W[w] = (W[w] || []).concat(T); else body = body.concat(T); }
  // the wheels come from the detailed file in both cases
  if (lite) { const f = await io.read(`${IN}/${name}.glb`), map = new Map(); for (const k in W) W[k] = []; for (const n of f.getRoot().listNodes()) { if (!n.getMesh()) continue; const w = top(n)?.getName(); if (w && W[w]) for (const t of read(n)) { const mn = t.mat.getName(); if (!map.has(mn)) map.set(mn, d.getRoot().listMaterials().find(m => m.getName() === mn) || null); W[w].push({ ...t, mat: map.get(mn), mn }); } } }
  const mats = {}, matOf = (n, like) => mats[n] ||= d.getRoot().listMaterials().find(m => m.getName() === n) || (like ? like.clone() : d.createMaterial()).setName(n);
  const trim = matOf('trim'); const wheels = {};
  for (const [k, T0] of Object.entries(W)) {
    let T = T0.map(t => t.mat ? t : { ...t, mat: matOf('trim') }); const R0 = K.R, front = k[6] === 'f', side = Math.sign(T.reduce((s, t) => s + t.p[0][0], 0));
    // a first guess of the hub, then again without anything that does not belong to the wheel
    let hub, R; const fit = L => { const y = L.flatMap(t => t.p.map(p => p[1])).sort((a, b) => a - b), z = L.flatMap(t => t.p.map(p => p[2])).sort((a, b) => a - b), x = L.flatMap(t => t.p.map(p => p[0])).sort((a, b) => a - b); return { c: [(x[0] + x.at(-1)) / 2, (y[0] + y.at(-1)) / 2, (z[0] + z.at(-1)) / 2], R: (y.at(-1) - y[0]) / 2 }; };
    const h0 = K.hub?.[k.slice(6)]; if (h0) { hub = [side * h0[0], h0[1], h0[2]]; R = K.R; } else { const f = fit(T); hub = f.c; R = f.R; }
    const far = t => Math.max(...t.p.map(p => Math.hypot(p[1] - hub[1], p[2] - hub[2]))) > R * (K.tyreInBody ? K.ri + .05 : 1.045); const off = T.filter(far); if (off.length) { T = T.filter(t => !far(t)); for (const t of off) body.push(t); log.push(`${k}: ${off.length} to body`); }
    if (K.squash) T = T.map(t => ({ ...t, p: t.p.map(p => [p[0], p[1], hub[2] + (p[2] - hub[2]) * K.squash]) }));
    if (K.rimMat) for (const t of T) if (t.mat.getName() === 'paint') { t.mat = matOf('chrome'); t.c = [K.rimMat, K.rimMat, K.rimMat]; }
    if (K.still) { const re = K.still, mine = t => t.c && re.some(q => q.every((x, i) => Math.abs(x - t.c[0][i]) < .02)); for (const t of T) if (mine(t)) body.push(t); T = T.filter(t => !mine(t)); }
    const ax = K.tyreInBody ? [1, 0, 0] : axle(T.filter(t => t.p.some(p => Math.hypot(...sub(p, hub)) > R * .8)), hub), tilt = Math.acos(Math.min(1, ax[0])) * 180 / Math.PI;
    // turn it straight, hub at the origin, outside towards +x
    const e1 = ax, e2 = nrm(cross([0, 0, 1], e1)), e3 = cross(e1, e2), go = p => { const q = tilt > .6 ? [dot(p, e1), dot(p, e2), dot(p, e3)] : p; return side < 0 ? [-q[0], q[1], -q[2]] : q; };
    T = T.map(t => ({ ...t, p: t.p.map(p => go(sub(p, hub))), n: t.n.map(go) })); if (tilt > .6) log.push(`${k}: straightened ${tilt.toFixed(1)}deg`);
    const rr = T.flatMap(t => t.p.map(p => Math.hypot(p[1], p[2]))).sort((a, b) => a - b); R = K.R || rr[Math.floor(rr.length * .995)];
    const ri = Array.isArray(K.ri) ? K.ri[front ? 0 : 1] : K.ri || .78, xs = T.filter(t => t.p.every(p => Math.hypot(p[1], p[2]) > R * (ri + .05))).flatMap(t => t.p.map(p => p[0])).sort((a, b) => a - b), x0 = xs[Math.floor(xs.length * .01)], x1 = xs[Math.floor(xs.length * .99)];
    const tm = K.tyreMat && new RegExp(K.tyreMat), hw = (K.w ? K.w[front ? 0 : 1] : x1 - x0) / 2, cx = K.tyreInBody ? 0 : K.w ? x1 - hw : (x0 + x1) / 2, RI = R * ri;
    const dark = t => t.c ? Math.max(...t.c[0]) < .1 && !/chrome/.test(t.mat.getName()) : false; const n0 = T.length;
    const rim = T.filter(t => { const r = t.p.map(p => Math.hypot(p[1], p[2])), a = Math.min(...r), b = Math.max(...r); return !(tm?.test(t.mat.getName()) || a > RI - .004 && b > RI + .004 || dark(t) && b > RI + .006 && a > RI * .87); });
    let G = round(rim, { min: lite ? .0012 : .0005, passes: lite ? 1 : 2, turn: 36 }); if (G.length > (lite ? 1500 : K.rim || 9000)) G = thin(G, lite ? 1500 : K.rim || 9000, lite ? .002 : .0006);
    const Y = tyre(R, ri, hw, lite ? 36 : 72, lite, trim).map(t => ({ ...t, p: t.p.map(p => [p[0] + cx, p[1], p[2]]) }));
    wheels[k] = { T: [...G, ...Y], hub, side, R, cx, hw }; log.push(`${k}: R ${R.toFixed(3)} ri ${RI.toFixed(3)} w ${(hw * 2).toFixed(3)} rim ${n0}>${rim.length}>${G.length} tyre ${Y.length} hub ${hub.map(x => x.toFixed(3))}`);
  }
  // rear wheels that came with pieces of the arch stuck to them: the front wheel's shape, put where the rear rim is
  if (K.rearAsFront) for (const s of ['l', 'r']) { const f = wheels['wheel_f' + s], r = wheels['wheel_r' + s], at = k => { const L = W[k].filter(t => (t.mat || matOf('chrome')).getName() === 'chrome'), o = [9, 9, 9, -9, -9, -9]; for (const t of L) for (const p of t.p) for (let a = 0; a < 3; a++) { o[a] = Math.min(o[a], p[a]); o[a + 3] = Math.max(o[a + 3], p[a]); } return [Math.max(Math.abs(o[0]), Math.abs(o[3])), (o[2] + o[5]) / 2]; }; const a = at('wheel_f' + s), b = at('wheel_r' + s); r.T = f.T; r.R = f.R; r.hub = [f.hub[0] + r.side * Math.min(.012, Math.max(0, b[0] - a[0])), f.hub[1], f.hub[2] + b[1] - a[1]]; log.push(`rear ${s} hub ${r.hub.map(x => x.toFixed(3))}`); }
  // left and right the same, axle by axle; one shape for both sides, turned half round
  for (const a of ['f', 'm', 'r']) { const l = wheels[`wheel_${a}l`], r = wheels[`wheel_${a}r`]; if (!l || !r) continue; const z = (l.hub[2] + r.hub[2]) / 2, x = (Math.abs(l.hub[0]) + Math.abs(r.hub[0])) / 2; r.T = l.T; r.R = l.R; for (const q of [l, r]) q.hub = [q.side * x, l.R, z]; }
  // the factory pipes
  const mirror = b => [b, [-b[1], -b[0], b[2], b[3], b[4], b[5]]], inb = (q, b) => q[0] >= b[0] && q[3] <= b[1] && q[1] >= b[2] && q[4] <= b[3] && q[2] >= b[4] && q[5] <= b[5];
  const loose = L => { const id = new Map(), up = [], f = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, v = p => { const k = p.map(x => Math.round(x * 3000)).join(); let i = id.get(k); if (i === undefined) { id.set(k, i = up.length); up.push(i); } return i; }; const G = new Map(), V = L.map(t => t.p.map(v)); for (const [a, b, c] of V) { up[f(a)] = f(b); up[f(b)] = f(c); } L.forEach((t, i) => { const k = f(V[i][0]); let g = G.get(k); if (!g) G.set(k, g = { T: [], b: [9, 9, 9, -9, -9, -9] }); g.T.push(t); for (const p of t.p) for (let a = 0; a < 3; a++) { g.b[a] = Math.min(g.b[a], p[a]); g.b[a + 3] = Math.max(g.b[a + 3], p[a]); } }); return [...G.values()]; };
  const cut = (K.cut || []).flatMap(mirror), tag = (K.tag || []).flatMap(mirror); let gone = 0, kept = 0; const chrome = matOf('chrome'), tips = () => matOf('tips', chrome), kill = new Set();
  if (cut.length || tag.length || K.tyreInBody) for (const g of loose(body)) {
    const mn = g.T[0].mat.getName(); if (K.tyreInBody) { const y = g.b[4] - g.b[1], z = g.b[5] - g.b[2]; if (y > .6 && y < .85 && Math.abs(y / z - 1) < .12 && g.b[3] - g.b[0] < .45) { for (const t of g.T) kill.add(t); continue; } }
    if (g.T.some(t => /paint|glass|head|tail/.test(t.mat.getName()))) continue; if (cut.some(b => inb(g.b, b))) { for (const t of g.T) kill.add(t); gone++; } else if (tag.some(b => inb(g.b, b))) { for (const t of g.T) { t.mat = tips(); t.u = null; t.c ||= [[.6, .6, .62], [.6, .6, .62], [.6, .6, .62]]; } kept++; }
  }
  if (kill.size) body = body.filter(t => !kill.has(t));
  if (K.shade) shade(body, K.shade); const b0 = body.length;
  if (!lite) body = round(body, { min: K.min || .0011, passes: 2, turn: K.turn || 30 });
  for (const q of K.pipes || []) for (const s of [1, -1]) body.push(...pipe(s * q[0], q[1], q[2], q[3], q[4] || 1, lite ? 14 : 32, tips()));
  const pipes = `${gone} out, ${kept} kept, ${(K.pipes || []).length * 2} new`;
  log.push(`body ${b0} > ${body.length}, pipes ${pipes}`);

  // ---- write
  const o = new Document(), buf = o.createBuffer(), sc = o.createScene('scene'); const M = new Map(), srcMats = [...new Set([...body, ...Object.values(wheels).flatMap(w => w.T)].map(t => t.mat))];
  const cp = copyToDocument(o, d, srcMats); for (const m of srcMats) M.set(m, cp.get(m));
  const mesh = (nm, T) => { const me = o.createMesh(nm), by = new Map(); for (const t of T) (by.get(t.mat) || by.set(t.mat, []).get(t.mat)).push(t);
    for (const [m, L] of by) { const A = (f, n) => { const a = new Float32Array(L.length * 3 * n); let i = 0; for (const t of L) for (let j = 0; j < 3; j++) { const v = f(t, j); for (let k = 0; k < n; k++) a[i++] = v[k]; } return o.createAccessor().setArray(a).setType(n === 2 ? 'VEC2' : 'VEC3').setBuffer(buf); };
      const nmM = m.getName(), p = o.createPrimitive().setMaterial(M.get(m)).setAttribute('POSITION', A((t, j) => t.p[j], 3)).setAttribute('NORMAL', A((t, j) => t.n[j], 3)); if (/^(trim|chrome|tips)$/.test(nmM)) p.setAttribute('COLOR_0', A((t, j) => t.c?.[j] || [.02, .02, .02], 3)); else if (L[0].u) p.setAttribute('TEXCOORD_0', A((t, j) => t.u?.[j] || [0, 0], 2));
      p.setIndices(o.createAccessor().setArray(Uint32Array.from({ length: L.length * 3 }, (_, i) => i)).setType('SCALAR').setBuffer(buf)); me.addPrimitive(p); } return me; };
  sc.addChild(o.createNode('body').setMesh(mesh('body', body))); const shared = new Map();
  for (const [k, w] of Object.entries(wheels)) { let me = shared.get(w.T); if (!me) shared.set(w.T, me = mesh('rim_' + k[6], w.T)); sc.addChild(o.createNode(k).setMesh(me).setTranslation(w.hub).setRotation(w.side < 0 ? [0, 1, 0, 0] : [0, 0, 0, 1])); }
  await o.transform(weld(), prune(), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 10 }));
  const f = `${OUT}/${name}${lite ? '_m' : ''}.glb`; await io.write(f, o); const tris = body.length + Object.values(wheels).reduce((s, w) => s + w.T.length, 0);
  console.log(`== ${name}${lite ? '_m' : ''} ${(fs.statSync(f).size / 1024) | 0} KB ${tris} tris`); for (const l of log) if (!lite || /body/.test(l)) console.log('   ' + l);
}
fs.mkdirSync(OUT, { recursive: true });
for (const n of LIST.split(',')) { await car(n, false); if (!process.env.FULL) await car(n, true); }
