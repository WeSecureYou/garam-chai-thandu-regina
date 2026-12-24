// Regina from OpenStreetMap: ground, roads, buildings, storefront signs, snow, streamed in tiles.
import { saskTel } from './sasktel.js';
import { LEAN, leanGeo, leanTex } from './lean.js';
import { SZ, SNOW_GLSL } from './season.js';
import { buildLandmark } from './landmarks.js';
import * as THREE from 'three';
import { LAMP_GLSL } from './lights.js';
import { L, facadeMaterial } from './citytex.js';
import { SCAN_GLSL, scanUniforms } from './scans.js';
import { addIcicleRow, addWindowRelief, addFireEscape, addDownpipe, addRoofClutter, addHouseDetails } from './facade.js';
export const TILE = 250;
export const hash = (x, z, k = 0) => { const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
const undelta = a => { const n = a.length / 2, o = new Float32Array(a.length); let x = 0, z = 0; for (let i = 0; i < n; i++) { x += a[i * 2]; z += a[i * 2 + 1]; o[i * 2] = x / 10; o[i * 2 + 1] = z / 10; } return o; };
const mkBld = (b, i, names) => { const p = undelta(b[4]); let x = 0, z = 0, r = 0; const n = p.length / 2; for (let k = 0; k < n; k++) { x += p[k * 2] / n; z += p[k * 2 + 1] / n; } for (let k = 0; k < n; k++) r = Math.max(r, Math.hypot(p[k * 2] - x, p[k * 2 + 1] - z)); return { i, k: b[0], h: b[1] / 10, f: b[2], n: b[3], name: b[3] >= 0 ? names[b[3]] : '', p, x, z, r }; };
const pieces = (p, max = 520) => { const o = []; let a = 0, l = 0; for (let i = 1; i < p.length / 2; i++) { l += Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]); if (l > max || i === p.length / 2 - 1) { o.push(p.slice(a * 2, i * 2 + 2)); a = i; l = 0; } } return o; };
export const boxOf = o => o.bb ||= (() => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; const p = o.p; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); } return [a, b, c, d]; })();
// m: the core file. outer: buildings and signs away from the middle, by tile; City unpacks a tile when you get near it.
export function parseMap(m, outer = { b: {}, s: {} }) {
  const M = { names: m.names, bounds: m.bounds, places: m.places, landmarks: m.landmarks, nodes: undelta(m.nodes), signs: m.signs, rails: m.rails.map(undelta), signals: new Set(m.signals), sigc: new Map(m.signals.map((n, i) => [n, m.sigc ? m.sigc[i] : i])), outer, xing: (m.xing || []).map(q => [q[0] / 10, q[1] / 10]) };
  if (m.aero) { const t = v => v.map(q => q / 10); M.aero = { runways: m.aero.runways.map(t), taxi: m.aero.taxi.map(a => Array.from(undelta(a))), aprons: m.aero.aprons.map(a => Array.from(undelta(a))), terminal: m.aero.terminal && t(m.aero.terminal) }; }
  M.edges = m.edges.map((e, id) => { const p = undelta(e[8]), n = p.length / 2, cum = new Float32Array(n); for (let i = 1; i < n; i++) cum[i] = cum[i - 1] + Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]); return { id, a: e[0], b: e[1], c: e[2], w: e[3] / 10, one: e[4], lanes: e[5], n: e[6], main: e[7], p, cum, len: cum[n - 1] }; }).filter(e => e.len > .5);
  M.adj = Array.from({ length: M.nodes.length / 2 }, () => []); M.edges.forEach((e, i) => { e.id = i; if (e.a >= 0 && e.c < 4) { M.adj[e.a].push(e); M.adj[e.b].push(e); } });
  M.areas = m.areas.map(a => ({ k: a[0], n: a[1], p: undelta(a[2]) }));
  M.blds = m.buildings.map((b, i) => mkBld(b, i, M.names)); M.signs = m.signs.slice(); for (const l of Object.values(outer.s)) M.signs.push(...l);
  { const T = new Map(); M.areasIn = k => T.get(k) || []; for (const a of M.areas) { const b = boxOf(a); for (let i = Math.floor(b[0] / TILE); i <= Math.floor(b[2] / TILE); i++) for (let j = Math.floor(b[1] / TILE); j <= Math.floor(b[3] / TILE); j++) { const k = i + ',' + j; (T.get(k) || T.set(k, []).get(k)).push(a); } } }
  // node radius
  M.nr = new Float32Array(M.adj.length); M.adj.forEach((k, i) => { let r = 0; for (const e of k) r = Math.max(r, e.w / 2); M.nr[i] = k.length >= 3 ? r + .5 : 0; });
  return M;
}
export function sampleEdge(e, s, out = {}) { // position + tangent at distance s
  s = Math.max(0, Math.min(e.len, s)); let i = 1; while (i < e.cum.length - 1 && e.cum[i] < s) i++; const t = (s - e.cum[i - 1]) / (e.cum[i] - e.cum[i - 1] || 1), p = e.p, x0 = p[i * 2 - 2], z0 = p[i * 2 - 1], dx = p[i * 2] - x0, dz = p[i * 2 + 1] - z0, l = Math.hypot(dx, dz) || 1; out.x = x0 + dx * t; out.z = z0 + dz * t; out.dx = dx / l; out.dz = dz / l; return out;
}
// ---------- spatial hash of wall segments
export class Walls {
  constructor(M) { this.C = 16; this.g = new Map(); this.box = []; for (const b of M.blds) this.house(b); }
  house(b) { const n = b.p.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.add(b.p[i * 2], b.p[i * 2 + 1], b.p[j * 2], b.p[j * 2 + 1], b.h, b); } }
  key(i, j) { return (i + 4096) * 8192 + j + 4096; }
  add(x0, z0, x1, z1, h, b) { const C = this.C, s = [x0, z0, x1, z1, h, b], a = Math.floor(Math.min(x0, x1) / C), c = Math.floor(Math.max(x0, x1) / C), d = Math.floor(Math.min(z0, z1) / C), e = Math.floor(Math.max(z0, z1) / C); for (let i = a; i <= c; i++) for (let j = d; j <= e; j++) { const k = this.key(i, j); let q = this.g.get(k); if (!q) this.g.set(k, q = []); q.push(s); } return s; }
  remove(s) { const C = this.C; for (let i = Math.floor(Math.min(s[0], s[2]) / C); i <= Math.floor(Math.max(s[0], s[2]) / C); i++) for (let j = Math.floor(Math.min(s[1], s[3]) / C); j <= Math.floor(Math.max(s[1], s[3]) / C); j++) { const q = this.g.get(this.key(i, j)), k = q ? q.indexOf(s) : -1; if (k >= 0) q.splice(k, 1); } }
  // push a circle out of walls; returns summed normal or null
  push(p, r, y = 0) { const C = this.C; let hit = null; for (let i = Math.floor((p.x - r) / C); i <= Math.floor((p.x + r) / C); i++) for (let j = Math.floor((p.z - r) / C); j <= Math.floor((p.z + r) / C); j++) { const q = this.g.get(this.key(i, j)); if (!q) continue; for (const s of q) { if (y > s[4]) continue; const dx = s[2] - s[0], dz = s[3] - s[1], l = dx * dx + dz * dz || 1; let t = ((p.x - s[0]) * dx + (p.z - s[1]) * dz) / l; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = p.x - s[0] - dx * t, ez = p.z - s[1] - dz * t, d = Math.hypot(ex, ez); if (d < r && d > 1e-5) { p.x += ex / d * (r - d); p.z += ez / d * (r - d); hit = hit || { x: 0, z: 0 }; hit.x += ex / d; hit.z += ez / d; } } } if (hit) { const l = Math.hypot(hit.x, hit.z) || 1; hit.x /= l; hit.z /= l; } return hit; }
  ray(x, z, dx, dz, max) { const C = this.C; let best = max; const n = Math.ceil(max / C) * 2 + 2, seen = new Set(); for (let k = 0; k <= n; k++) { const t = max * k / n, key = this.key(Math.floor((x + dx * t) / C), Math.floor((z + dz * t) / C)); if (seen.has(key)) continue; seen.add(key); const q = this.g.get(key); if (!q) continue; for (const s of q) { if (s[4] < 2) continue; const sx = s[2] - s[0], sz = s[3] - s[1], d = dx * sz - dz * sx; if (Math.abs(d) < 1e-9) continue; const a = ((s[0] - x) * sz - (s[1] - z) * sx) / d, b = ((s[0] - x) * dz - (s[1] - z) * dx) / d; if (a > 0 && a < best && b >= 0 && b <= 1) best = a; } } return best; }
  inside(M, x, z) { const q = this.g.get(this.key(Math.floor(x / this.C), Math.floor(z / this.C))); const seen = new Set(); if (q) for (const s of q) if (s[5]) seen.add(s[5]); for (const b of seen) if (pip(x, z, b.p)) return b; return null; }
}
export const pip = (x, z, p) => { let c = false; const n = p.length / 2; for (let i = 0, j = n - 1; i < n; j = i++) { const zi = p[i * 2 + 1], zj = p[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (p[j * 2] - p[i * 2]) * (z - zi) / (zj - zi) + p[i * 2]) c = !c; } return c; };
// ---------- road lookup
export class RoadGrid {
  constructor(M) { this.C = 60; this.g = new Map(); for (const e of M.edges) for (let i = 1; i < e.cum.length; i++) { const x0 = e.p[i * 2 - 2], z0 = e.p[i * 2 - 1], x1 = e.p[i * 2], z1 = e.p[i * 2 + 1], n = Math.ceil((e.cum[i] - e.cum[i - 1]) / this.C) + 1; const seen = new Set(); for (let k = 0; k <= n; k++) { const q = Math.floor((x0 + (x1 - x0) * k / n) / this.C) + ',' + Math.floor((z0 + (z1 - z0) * k / n) / this.C); if (seen.has(q)) continue; seen.add(q); let a = this.g.get(q); if (!a) this.g.set(q, a = []); a.push([e, i]); } } }
  // is this spot clear of every road, pavement, path and crossing? (the nearest one alone is not enough: a footpath beside a wide road)
  open(M, x, z) {
    const cx = Math.floor(x / this.C), cz = Math.floor(z / this.C);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [e, k] of this.g.get((cx + i) + ',' + (cz + j)) || []) {
      const x0 = e.p[k * 2 - 2], z0 = e.p[k * 2 - 1], dx = e.p[k * 2] - x0, dz = e.p[k * 2 + 1] - z0; let t = ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = x - x0 - dx * t, ez = z - z0 - dz * t, r = e.w / 2 + (e.c <= 3 ? 2.8 : .4); if (ex * ex + ez * ez < r * r) return false;
      for (const n of [e.a, e.b]) if (n >= 0 && M.nr[n]) { const r2 = M.nr[n] + 2.8; if ((M.nodes[n * 2] - x) ** 2 + (M.nodes[n * 2 + 1] - z) ** 2 < r2 * r2) return false; }
    }
    return true;
  }
  near(x, z, f, R = 1) { let bd = 1e9, b = null; const cx = Math.floor(x / this.C), cz = Math.floor(z / this.C); for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) for (const [e, k] of this.g.get((cx + i) + ',' + (cz + j)) || []) { if (f && !f(e)) continue; const x0 = e.p[k * 2 - 2], z0 = e.p[k * 2 - 1], dx = e.p[k * 2] - x0, dz = e.p[k * 2 + 1] - z0, l = dx * dx + dz * dz || 1; let t = ((x - x0) * dx + (z - z0) * dz) / l; t = t < 0 ? 0 : t > 1 ? 1 : t; const d = Math.hypot(x - x0 - dx * t, z - z0 - dz * t); if (d < bd) { bd = d; b = { e, d, s: e.cum[k - 1] + Math.sqrt(l) * t, x: x0 + dx * t, z: z0 + dz * t }; } } return b; }
}
// ---------- ground
const GL = { park: 0, pitch: 1, parking: 2, ice: 3, rail: 4, walk: 5, service: 6, minor: 7, major: 8, joint: 9, ped: 10 };
// Roads, walks, parks and rails of one 750 m square, as four layers drawn in order so squares never paint over each other's roads.
const GC = 750;
function groundPart(M, c, mat) {
  let pos, a1, a2, idx; const fresh = () => { pos = []; a1 = []; a2 = []; idx = []; }, G = new THREE.Group(); fresh();
  const v = (x, z, l, u, s, w, ln, one, r0, r1, len) => { pos.push(x, 0, z); a1.push(l, u, s, w); a2.push(ln + (one ? 100 : 0), r0, r1, len); return pos.length / 3 - 1; };
  const ribbon = (p, cum, hw, l, w, ln, one, r0, r1, len) => { const n = p.length / 2; let pl = -1, pr = -1; for (let i = 0; i < n; i++) { let ax = 0, az = 0, bx = 0, bz = 0; if (i > 0) { ax = p[i * 2] - p[i * 2 - 2]; az = p[i * 2 + 1] - p[i * 2 - 1]; const q = Math.hypot(ax, az) || 1; ax /= q; az /= q; } if (i < n - 1) { bx = p[i * 2 + 2] - p[i * 2]; bz = p[i * 2 + 3] - p[i * 2 + 1]; const q = Math.hypot(bx, bz) || 1; bx /= q; bz /= q; } let tx = ax + bx, tz = az + bz; const q = Math.hypot(tx, tz) || 1; tx /= q; tz /= q; const c = i > 0 && i < n - 1 ? Math.max(.6, tx * bx + tz * bz) : 1, h = hw / c, nx = -tz * h, nz = tx * h; const a = v(p[i * 2] + nx, p[i * 2 + 1] + nz, l, hw, cum[i], w, ln, one, r0, r1, len), b = v(p[i * 2] - nx, p[i * 2 + 1] - nz, l, -hw, cum[i], w, ln, one, r0, r1, len); if (i) idx.push(pl, a, pr, a, b, pr); pl = a; pr = b; } };
  const poly = (p, l) => { const c = []; for (let i = 0; i < p.length; i += 2) c.push(new THREE.Vector2(p[i], p[i + 1])); let t; try { t = THREE.ShapeUtils.triangulateShape(c, []); } catch { return; } const o = pos.length / 3; c.forEach(q => v(q.x, q.y, l, q.x, q.y, 0, 0, 0, 0, 0, 0)); const cw = THREE.ShapeUtils.area(c) > 0; t.forEach(f => cw ? idx.push(o + f[0], o + f[2], o + f[1]) : idx.push(o + f[0], o + f[1], o + f[2])); };
  const disc = (x, z, r, l) => { const o = v(x, z, l, x, z, 0, 0, 0, 0, 0, 0); for (let i = 0; i <= 18; i++) { const a = i / 18 * 6.2832; v(x + Math.cos(a) * r, z + Math.sin(a) * r, l, x, z, 0, 0, 0, 0, 0, 0); if (i) idx.push(o, o + i + 1, o + i); } };
  const layer = o => { if (!idx.length) return fresh(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const N = new Int8Array(pos.length); for (let i = 1; i < N.length; i += 3) N[i] = 127; g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('a1', new THREE.Float32BufferAttribute(a1, 4)); g.setAttribute('a2', new THREE.Float32BufferAttribute(a2, 4)); g.setIndex(idx); g.computeBoundingSphere(); g.boundingSphere.radius += 5; leanGeo(g); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = 5 + o * .1; m.matrixAutoUpdate = false; m.matrix.makeTranslation(0, -.02, 0); G.add(m); fresh(); };
  const ord = { p: 0, f: 1, k: 2, w: 3 }; c.areas.sort((a, b) => ord[a.k] - ord[b.k]).forEach(a => poly(a.p, [GL.park, GL.pitch, GL.parking, GL.ice][ord[a.k]]));
  for (const r of c.rails) { const n = r.length / 2, q = new Float32Array(n); for (let i = 1; i < n; i++) q[i] = q[i - 1] + Math.hypot(r[i * 2] - r[i * 2 - 2], r[i * 2 + 1] - r[i * 2 - 1]); ribbon(r, q, 1.9, GL.rail, 3.8, 0, 0, 0, 0, q[n - 1]); } layer(0);
  for (const e of c.edges) if (e.c <= 3) ribbon(e.p, e.cum, e.w / 2 + 2.6, GL.walk, e.w + 5.2, 0, 0, 0, 0, e.len);
  for (const i of c.nodes) disc(M.nodes[i * 2], M.nodes[i * 2 + 1], M.nr[i] + 2.6, GL.walk); layer(1);
  const f = i => i < 0 ? 0 : M.nr[i] * (M.signals.has(i) ? 1 : -1); for (const k of [5, 4, 3, 2, 1, 0]) for (const e of c.edges) if (e.c === k) ribbon(e.p, e.cum, e.w / 2, k === 5 ? GL.ped : k === 4 ? GL.service : k === 3 ? GL.minor : GL.major, e.w, e.lanes, e.one, f(e.a), f(e.b), e.len); layer(2);
  for (const i of c.nodes) disc(M.nodes[i * 2], M.nodes[i * 2 + 1], M.nr[i] - .3, GL.joint); layer(3); return G;
}
class Ground {
  constructor(M, U, opt, gU) { this.M = M; const { base, sheet, mat } = groundMats(U, opt, gU, M); this.mat = mat; this.group = new THREE.Group(); this.group.add(base, sheet); const C = this.C = new Map(), at = (x, z, b) => { const k = Math.floor(x / GC) + ',' + Math.floor(z / GC); let c = C.get(k); if (!c) C.set(k, c = { areas: [], rails: [], edges: [], nodes: [], bb: [1e9, 1e9, -1e9, -1e9], g: null }); if (b) { c.bb[0] = Math.min(c.bb[0], b[0]); c.bb[1] = Math.min(c.bb[1], b[1]); c.bb[2] = Math.max(c.bb[2], b[2]); c.bb[3] = Math.max(c.bb[3], b[3]); } return c; }, mid = b => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
    for (const a of M.areas) { const b = boxOf(a); at(...mid(b), b).areas.push(a); } for (const l of M.rails) for (const r of pieces(l)) { const b = boxOf({ p: r }); at(...mid(b), b).rails.push(r); } for (const e of M.edges) { const b = boxOf(e); at(...mid(b), b).edges.push(e); } M.nr.forEach((r, i) => { if (r) { const x = M.nodes[i * 2], z = M.nodes[i * 2 + 1]; at(x, z, [x - 9, z - 9, x + 9, z + 9]).nodes.push(i); } }); this.list = [...C.values()]; }
  update(x, z, R) { // one new square per call, nearest first; everything within 500 m is there at once
    let best = null, bd = R; for (const c of this.list) { const b = c.bb, d = Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3])); if (c.g) { if (d > R + 500) { this.group.remove(c.g); for (const m of c.g.children) m.geometry.dispose(); c.g = null; } } else if (d < 500) this.put(c); else if (d < bd) { bd = d; best = c; } } if (best) this.put(best); return !!best; }
  put(c) { c.g = groundPart(this.M, c, this.mat); this.group.add(c.g); }
}
// Where the ground is paved right up to the walls: a small picture of the city, light near shops and towers.
let TOWN = null;
export const paved = (x, z) => { if (!TOWN) return false; const { d, w, h, C, x0, z0 } = TOWN, i = Math.floor((x - x0) / C), j = Math.floor((z - z0) / C); return i >= 0 && j >= 0 && i < w && j < h && d[j * w + i] > 118; };
function townMap(M) {
  const C = LEAN ? 12 : 6, R = 15, P = M.places.cornwall || { x: 0, z: 0 }, L0 = []; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  const take = (k, bb, name) => { const mx = (bb[0] + bb[2]) / 2, mz = (bb[1] + bb[3]) / 2, core = Math.abs(mx - P.x) < 720 && Math.abs(mz - P.z) < 620; if (!(k === 2 || k === 4 || core && k > 1) || /Legislat|Rosary|Museum/.test(name || '')) return; L0.push([bb, core ? R + 8 : R]); x0 = Math.min(x0, bb[0]); z0 = Math.min(z0, bb[1]); x1 = Math.max(x1, bb[2]); z1 = Math.max(z1, bb[3]); };
  for (const b of M.blds) take(b.k, boxOf(b), b.name); for (const k in M.outer.b) for (const raw of M.outer.b[k]) if (raw[0] === 2 || raw[0] === 4) take(raw[0], boxOf({ p: undelta(raw[4]) }));
  x0 -= 60; z0 -= 60; const w = Math.min(4096, Math.ceil((x1 + 60 - x0) / C)), h = Math.min(4096, Math.ceil((z1 + 60 - z0) / C)), d = new Uint8Array(w * h);
  for (const [b, r] of L0) for (let j = Math.max(0, Math.floor((b[1] - r - z0) / C)); j <= Math.min(h - 1, (b[3] + r - z0) / C); j++) for (let i = Math.max(0, Math.floor((b[0] - r - x0) / C)); i <= Math.min(w - 1, (b[2] + r - x0) / C); i++) { const x = x0 + (i + .5) * C, z = z0 + (j + .5) * C, q = Math.max(b[0] - x, x - b[2], b[1] - z, z - b[3], 0), v = 255 * Math.max(0, Math.min(1, 1 - (q - r + 7) / 8)); if (v > d[j * w + i]) d[j * w + i] = v; }
  TOWN = { d, w, h, C, x0, z0 }; const t = new THREE.DataTexture(d, w, h, THREE.RedFormat); t.unpackAlignment = 1; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return { t, box: new THREE.Vector4(x0, z0, 1 / (w * C), 1 / (h * C)) };
}
function groundMats(U, opt, gU, M) {
  const town = townMap(M);
  const noise = noiseTex(); noise.anisotropy = opt?.view > 600 ? Math.min(8, opt?.aniso || 4) : 2;
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: .92, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 });
  const inject = base => sh => {
    scanUniforms(sh);
    Object.assign(sh.uniforms, {
      tN: { value: noise },
      uSnow: U.snow, uSno: SZ.sno, uGA: SZ.gA, uGB: SZ.gB, uLit: SZ.lit,
      uWet: U.wet, uPool: U.pool, tTown: { value: town.t }, uTown: { value: town.box },
      uTime: U.time || { value: 0 },
      uSun: U.sunDir || { value: new THREE.Vector3(0, 1, 0) },
      uNight: U.night,
      uQual: gU.qual,
      uCarP: U.carP || { value: Array.from({ length: 8 }, () => new THREE.Vector4()) },
      uLP: U.lampP, uLC: U.lampC, uLN: U.lampN, uCarW: U.carW, uRain: U.rain,
      uCarC: U.carC || { value: Array.from({ length: 8 }, () => new THREE.Vector4()) },
    });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${base ? '' : 'attribute vec4 a1,a2; varying vec4 v1,v2;'} varying vec2 vW;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${base ? '' : 'v1=a1;v2=a2;'} vW=(modelMatrix*vec4(position,1.)).xz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
${base ? 'vec4 v1=vec4(-1.);vec4 v2=vec4(0.);' : 'varying vec4 v1,v2;'}
varying vec2 vW;
uniform sampler2D tN;
#define SOAK(x) mix(x,1.,uSoak)
float uSoak,gWl,gTw,gTP,gTF,gTR; uniform float uPool; uniform sampler2D tTown; uniform vec4 uTown;
uniform float uSnow,uWet,uTime,uNight,uQual,uSno,uLit;
uniform vec3 uGA,uGB;
${SNOW_GLSL}
uniform vec3 uSun;
uniform vec4 uCarP[8],uCarC[8];
${LAMP_GLSL}
${SCAN_GLSL}
float hl0(float l,bool hd){ return hd?l*.97:-l*.98; }
float gR,gSnow,gWet,gPud,gIce,gPaint,gMetal,gFar,gDCam;
vec2 gN;
vec3 gWN,gUpV;
const mat2 ROT1 = mat2(0.80, 0.60, -0.60, 0.80);
const mat2 ROT1T = mat2(0.80, -0.60, 0.60, 0.80);
vec2 sN(vec2 p,int k){vec2 n=scN(p,k);return vec2(n.x,-n.y);}
float pixelFootprint;
float bnd(float x,float c,float w){
  float f=pixelFootprint;
  float lo=max(0.,w-f*.4);
  float cov=1.-smoothstep(lo,w+f,abs(x-c));
  return cov*clamp(w/max(w,f*.55),0.,1.);
}
float h21g(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
// rings that rain drops leave on standing water: one drop per cell, a new spot every time
vec2 ring(vec2 p,float t){
  vec2 c=floor(p), f=fract(p)-.5; float h=h21g(c+3.1), k=t+h*7., n=floor(k), a=k-n;
  vec2 o=(vec2(h21g(c+n*1.7),h21g(c+n*2.3+9.))-.5)*.56, d=f-o; float l=length(d)+1e-4, w=(l-a*.40)*34.;
  return d/l*sin(w)*exp(-w*w*.09)*(1.-a)*(1.-a);
}
vec2 pudRip(vec2 p,float t,float hi){
  vec2 q=vec2(sin(p.x*2.1+p.y*.9+t*1.3),cos(p.y*2.4-p.x*.7+t*1.1))*.004;
  if(uRain>.02 && gDCam<34.){
    vec2 g=ring(p*2.3,t*1.5)+ring(p*3.7+17.3,t*1.9)*.8; if(hi>.25) g+=ring(p*5.9+5.1,t*2.3)*.6;
    q+=g*.13*min(1.,uRain*1.6)*(1.-smoothstep(12.,34.,gDCam));
  }
  return q;
}`)
      .replace('#include <map_fragment>', `
        vec4 n1=texture2D(tN,vW*.011);
        vec4 n2=texture2D(tN,vW*.087);
        vec4 n3=texture2D(tN,vW*.47);
        // Compute ribbon screen-space derivatives in uniform control flow for brick normals
        vec2 suX=dFdx(vec2(v1.z,v1.y)), suY=dFdy(vec2(v1.z,v1.y));
        vec2 wpX=dFdx(vW), wpY=dFdy(vW);
        // Evaluate derivatives before lane-dependent branches and their varying loop bounds.
        pixelFootprint=min(max(length(wpX), length(wpY)), .35)+.008;
        float l=floor(v1.x+.5), u=v1.y, s=v1.z, w=v1.w;
        float big=n1.r*.58+n2.g*.42;
        gDCam=distance(vW,cameraPosition.xz);
        gFar=smoothstep(38.,175.,gDCam);
        float blendFade=1.-smoothstep(.74,.92,gFar);
        float hi=uQual; uSoak=smoothstep(.62,.92,uWet)*.88;
        gWl=max(uWet,uPool*smoothstep(.525,.60,n1.g*.62+n1.b*.24+n2.r*.14));
        float tw=(l<-.5||l==5.)?smoothstep(.44,.56,texture2D(tTown,(vW-uTown.xy)*uTown.zw).r+(n2.g-.5)*.08)*(1.-smoothstep(0.,.35,uSno)):0.;
        vec2 warp=(n1.rg-.5)*.62;
        gSnow=1.; gWet=0.; gPud=0.; gIce=0.; gPaint=0.; gMetal=0.;
        // Macro prairie snow drift gradient (alias-free 0.35m finite difference, only 2 extra taps on snowy areas)
        vec2 driftN=vec2(0.);
        if(l<1.5||l==2.||l==5.||l==6.||l==7.||l==8.||l==9.){
          float e=.35;
          float dA=n2.r;
          float dX=texture2D(tN,(vW+vec2(e,0.))*.087).r;
          float dZ=texture2D(tN,(vW+vec2(0.,e))*.087).r;
          driftN=vec2(dA-dX,dA-dZ)*(1.-gFar*.75);
        }
        // Anti-tiled Poly Haven snow_02 (0) & wind-packed snow_floor crust (1)
        vec2 sUv1=vW/3.8+warp*.24;
        vec3 sd=vec3(1.); vec2 snN=vec2(0.);
        bool lying=uSno>.004;
        if(lying){ sd=scD(sUv1,0); snN=sN(sUv1,0); }
        float crustMask=smoothstep(.42,.74,n1.b*.58+n2.g*.42);
        vec3 crust=vec3(1.);
        float cl=1.;
        if(lying && hi>.25 && gFar<.92){
          float sMix=smoothstep(.24,.76,n1.g*.62+n2.r*.38)*blendFade;
          vec2 sUv2=ROT1*(vW/9.7)+vec2(.37,.71);
          sd=mix(sd,scD(sUv2,0),sMix);
          snN=mix(snN,ROT1T*sN(sUv2,0),sMix);
          vec2 cUv=ROT1*(vW/2.7)+warp*.16+vec2(.19,.43);
          crust=mix(vec3(1.),scD(cUv,1),blendFade);
          cl=dot(crust,vec3(.333));
          snN=mix(snN,ROT1T*sN(cUv,1)*.75,crustMask*.42*blendFade);
        } else if(lying && gFar<.85){
          float cf=1.-smoothstep(.65,.85,gFar);
          crust=mix(vec3(1.),scD(vW/3.1+vec2(.21,.53),1),cf);
          cl=dot(crust,vec3(.333));
        }
        snN*=(1.-gFar*.82)*.78;
        // Neutral-cool linear albedo so moving sun warms lit snow & sky hemi cools shadows naturally
        float driftShade=clamp(big+n3.g*.14-.06,0.,1.);
        float driftAO=.88+.14*clamp(big*1.1,0.,1.);
        vec3 snowCol=mix(vec3(.74,.78,.84),vec3(.91,.925,.95),driftShade)*driftAO;
        snowCol*=mix(clamp(sd,vec3(.62),vec3(1.18)),vec3(1.),gFar*.62);
        snowCol*=mix(1.,.90+.12*cl,crustMask*(1.-gFar*.65));
        float snowR=mix(.89,.58,crustMask*(.65+.35*n3.r));
        snowR=clamp(snowR+(n3.g-.5)*.08,.50,.96);
        // Whatever the season left on the ground: grass, straw or fallen leaves
        float sm=snowAt(clamp(big*.85+(n3.g-.5)*.35+.06,0.,1.),uSno), verge=0.;
        vec3 gc=vec3(.1); vec2 gcN=vec2(0.);
        gTw=0.; gTP=0.; gTF=0.; gTR=.8;
        if(uSno<.999&&(l<1.5||l==5.)){
          vec2 gU=vW/2.6+warp*.3;
          vec3 gd=scD(gU,10); gcN=sN(gU,10);
          if(hi>.25&&gFar<.92){
            float gq=smoothstep(.3,.7,n1.b*.6+n2.r*.4)*blendFade; vec2 gV=ROT1*(vW/6.1)+vec2(.31,.77);
            gd=mix(gd,scD(gV,10),gq); gcN=mix(gcN,ROT1T*sN(gV,10),gq);
          }
          float tone=clamp(n1.g*.55+n2.b*.55+(n3.r-.5)*.42-.05,0.,1.);
          if(l==1.) tone=mix(tone,step(.5,fract(vW.x/9.)),.42);
          gc=mix(uGA,uGB,tone)*(.78+.44*n1.b)*mix(clamp(gd,vec3(.32),vec3(1.75)),vec3(1.),gFar*.55);
          if(uLit>.01){
            vec3 ld=scD(vW/1.7+warp*.2,11);
            float lm=uLit*smoothstep(.44,.66,n2.g*.62+n3.b*.38+(n1.r-.5)*.5)*(l==1.?.35:1.);
            gc=mix(gc,vec3(.225,.118,.036)*clamp(ld,vec3(.12),vec3(3.2)),lm*mix(.92,.5,gFar));
            gcN=mix(gcN,sN(vW/1.7+warp*.2,11),lm*.8);
          }
          gcN*=1.-gFar*.82;
          if(tw>.001){ // shop streets are paved from the kerb to the wall: clay pavers on some blocks, big slabs on others
            vec2 bk=floor(vW/132.+.37); float st=step(.46,h21g(bk+7.)); vec3 pv; vec2 pN; float jl;
            if(st>.5){ vec2 pU=vW/1.45; vec3 pd=scD(pU,5); pN=sN(pU,5)*.7; pv=mix(vec3(.225,.112,.082),vec3(.30,.165,.118),n2.g*.7+n3.r*.3)*mix(pd,vec3(1.),.25+gFar*.5); jl=0.; }
            else { vec2 pU=vW/2.6+warp*.1; vec3 pd=scD(pU,4); pN=sN(pU,4)*.6; vec2 sl=abs(fract(vW/1.2)-.5); jl=max(bnd(.5-sl.x,0.,.010),bnd(.5-sl.y,0.,.010))*(1.-gFar*.5); pv=mix(vec3(.205,.19,.17),vec3(.315,.295,.262),n2.g)*(.90+.2*h21g(floor(vW/1.2)))*mix(pd,vec3(1.),gFar*.5)*(1.-jl*.45); }
            pv*=.84+.30*n1.r; // old stains and foot traffic
            float w2=gWl*SOAK(smoothstep(.38,.66,n2.r*.7+n1.b*.3)), p2=gWl*smoothstep(.60,.675,n1.r*.52+n2.g*.42+n3.g*.06);
            pv*=mix(1.,.55,max(w2*.6,p2*.9)); gc=mix(gc,pv,tw);
            gcN=mix(gcN,pN*(1.-gFar*.8)*mix(1.,.35,w2)*mix(1.,.06,p2)+pudRip(vW,uTime,hi)*p2*(1.-gFar),tw);
            gTw=tw; gTR=mix(mix(.80,.36,w2),.045,p2); gTP=p2*tw; gTF=w2*tw;
          }
        }
        vec3 c=snowCol; gR=snowR; gN=snN+driftN*1.65;
        if(l==0.){
          // Park: subtle dry prairie winter grass peeking through wind-scoured patches
          float gMask=smoothstep(.64,.76,n2.r*.68+n3.b*.32)*(1.-uSnow*.85);
          vec3 grass=mix(vec3(.38,.32,.20),vec3(.56,.47,.30),n3.g);
          c=mix(snowCol,grass,gMask*.38);
          gR=mix(snowR,.94,gMask*.38);
          gN=mix(gN,snN*.6+driftN*.9,gMask*.35);
        }
        else if(l==1.){
          // Sports field / pitch: slightly packed, brighter frost with subtle mowing/lane hint
          float stripe=.96+.04*smoothstep(.45,.55,fract(vW.x/12.));
          c=mix(snowCol,vec3(.88,.91,.94)*stripe,.42);
          gR=mix(snowR,.78,.35);
        }
        else if(l>=2.){
          float cover=0.; float rutBias=.5; float isRoad=0.;
          vec3 asp=vec3(.07); vec2 aN=vec2(0.); float aggH=.5; float baseR=.86;
          if(l==3.){
            // Wascana Lake ice: smooth glassy surface, stress cracks, deep teal-blue tint, NO asphalt normals
            float iceDepth=clamp(n1.g*.65+n2.b*.35,0.,1.);
            vec3 ice=mix(vec3(.19,.34,.45),vec3(.52,.69,.79),iceDepth);
            float c1=1.-smoothstep(0.,.024,abs(texture2D(tN,vW*.031).b-.5));
            float c2=(1.-smoothstep(0.,.018,abs(n2.b-.5)))*.65;
            float crack=clamp(c1*.72+c2*.42,0.,1.);
            asp=mix(ice,vec3(.88,.92,.96),crack*.78);
            cover=smoothstep(.40,.64,big+.04*(n3.r-.5))*.88;
            // Subtle smooth ice undulation + faint crack ridge normal
            vec2 iceN=driftN*.22+(n3.rg-.5)*.025;
            if(hi>.25 && gFar<.88) iceN+=sN(vW/5.5+.3,1)*.08*(1.-smoothstep(.68,.88,gFar));
            aN=iceN; baseR=mix(.055,.16,crack*.6+n3.g*.4);
            gIce=1.;
            float open=1.-smoothstep(.35,.62,uSno+(big-.5)*.3); // the ice breaks up in patches
            if(open>.001){
              vec3 water=mix(vec3(.018,.046,.050),vec3(.052,.082,.060),clamp(n1.g*.8+n2.r*.3,0.,1.));
              asp=mix(asp,water,open); cover*=1.-open; gIce*=1.-open; gPud=open;
              vec2 wv=(texture2D(tN,vW*.045+uTime*vec2(.006,.004)).rg-.5)*.16+(texture2D(tN,ROT1*vW*.13-uTime*vec2(.011,.007)).gb-.5)*.13+(texture2D(tN,vW*.41+uTime*vec2(-.021,.026)).br-.5)*.07;
              aN=mix(aN,wv*(1.-gFar*.7),open); baseR=mix(baseR,.07,open);
            }
          }
          else if(l==4.){
            // Railway ballast, wooden ties & metallic steel rails
            vec3 grav=mix(vec3(.16,.145,.135),vec3(.30,.275,.255),n3.r);
            float ft=fract(s/.62);
            float tie=step(abs(u),1.28)*smoothstep(0.,.03,ft)*(1.-smoothstep(.36,.40,ft));
            asp=mix(grav,vec3(.17,.11,.075),tie*.88);
            float rail=bnd(abs(u),.72,.048);
            asp=mix(asp,vec3(.48,.46,.44),rail);
            aN=(n3.rg-.5)*.22*(1.-rail);
            baseR=mix(.93,.28,rail);
            gMetal=rail*.82;
            cover=smoothstep(.46,.72,big)*.74*(1.-rail*.45)*sm;
          }
          else if(l==5.){
            // Concrete sidewalk (brushed_concrete scan 4, anti-tiled + AA expansion joints + curb AO)
            vec2 cUv1=vW/2.8+warp*.10;
            vec3 cd=scD(cUv1,4);
            vec2 cN=sN(cUv1,4);
            if(hi>.25 && gFar<.92){
              float cMix=smoothstep(.26,.74,n1.g*.55+n2.b*.45)*blendFade;
              vec2 cUv2=ROT1*(vW/6.7)+vec2(.52,.17);
              cd=mix(cd,scD(cUv2,4),cMix);
              cN=mix(cN,ROT1T*sN(cUv2,4),cMix);
            }
            float sj=abs(fract(s/1.6+.5)-.5);
            float joint=bnd(sj,0.,.016)*(1.-gFar*.5);
            float edgeAO=mix(.78,1.,smoothstep(0.,.45,w*.5-abs(u)));
            aggH=clamp((dot(cd,vec3(.333))-.75)*1.8,0.,1.);
            asp=mix(vec3(.24,.235,.225),vec3(.35,.34,.325),n2.g)*mix(cd,vec3(1.),gFar*.5)*edgeAO;
            asp*=(1.-joint*.34);
            aN=cN*.52*(1.-gFar*.8);
            baseR=mix(.84,.72,aggH);
            // Where walkways meet untouched snow, let the wind break up the straight tile boundary.
            float bank = w > 0. ? 1. - smoothstep(.025, .58, w*.5-abs(u) + (n3.r-.5)*.26) : 0.;
            bank=mix(bank,1.-smoothstep(.28,.30+pixelFootprint,w*.5-abs(u)),w>0.?gTw:0.); cover=mix(smoothstep(.35,.62,big+.07)*.88, 1., bank)*sm; verge=bank;
            float p2=gWl*smoothstep(.61-uSoak*.12,.685-uSoak*.09,n1.r*.52+n2.g*.42+n3.g*.06)*(1.-smoothstep(.05,.30,cover));
            float w2=gWl*(1.-smoothstep(.15,.72,cover))*SOAK(smoothstep(.38,.68,n2.r*.7+n1.b*.3));
            gPud=p2; gWet=w2;
            float wetAgg=(1.-smoothstep(.18,.72,aggH))*w2;
            asp*=mix(1.,.56,max(w2*.55,p2*.88));
            baseR=mix(baseR,mix(.44,.16,wetAgg),w2);
            baseR=mix(baseR,.045,p2);
            aN=aN*mix(1.,.38,w2)*mix(1.,.06,p2)+pudRip(vW,uTime,hi)*p2*(1.-gFar);
          }
          else if(l==10.){
            // Pedestrian brick plaza (red_brick_03 scan 5, aligned to ribbon (s,u) tangent frame)
            vec2 bUv=vec2(s,u)/1.25;
            vec3 bd=scD(bUv,5);
            vec2 bN=sN(bUv,5)*.82*(1.-gFar*.8);
            float det=suX.x*suY.y-suX.y*suY.x;
            if(abs(det)>1e-5){
              vec2 tS=normalize((wpX*suY.y-wpY*suX.y)/det+vec2(1e-5,0.));
              vec2 bU=normalize((-wpX*suY.x+wpY*suX.x)/det+vec2(0.,1e-5));
              aN=tS*bN.x+bU*bN.y;
            }
            asp=vec3(.23,.14,.11)*mix(bd,vec3(1.),gFar*.5);
            baseR=mix(.86,.68,clamp(dot(bd,vec3(.333))-.5,0.,1.));
            cover=smoothstep(.50,.76,big)*.58*sm;
            float bw=gWl*(1.-smoothstep(.1,.65,cover))*SOAK(smoothstep(.38,.68,n2.g));
            gWet=bw;
            asp*=mix(1.,.58,bw*.65);
            baseR=mix(baseR,.22,bw*.72);
            aN*=mix(1.,.45,bw);
          }
          else {
            // Asphalt surfaces: parking (2), service (6), minor (7), major (8), joint (9)
            vec2 aUv1=vW/3.2+warp*.12;
            vec3 ad=scD(aUv1,2);
            aN=sN(aUv1,2);
            if(hi>.25 && gFar<.92){
              float aMix=smoothstep(.26,.74,n1.g*.5+n2.b*.5)*blendFade;
              vec2 aUv2=ROT1*(vW/7.9)+vec2(.61,.19);
              ad=mix(ad,scD(aUv2,2),aMix);
              aN=mix(aN,ROT1T*sN(aUv2,2),aMix);
            }
            aggH=clamp((dot(ad,vec3(.333))-.78)*1.85,0.,1.);
            asp=mix(vec3(.040,.040,.042),vec3(.088,.086,.085),n2.b*.65+n1.r*.35)*mix(ad,vec3(1.),.42+gFar*.35);
            aN*=.40*(1.-gFar*.82);
            baseR=mix(.88,.76,aggH);
            if(l==2.){
              // Parking lot: stall lines, oil/tire lane wear, puddles + ripples
              cover=smoothstep(.37,.63,big+n3.r*.14-.02)*sm;
              vec2 q=vec2(fract(vW.x/2.8)*2.8-1.4,mod(vW.y,17.));
              float pLine=bnd(q.x,0.,.055)*step(5.5,abs(q.y-8.5))*.62;
              gPaint=pLine;
              asp=mix(asp,vec3(.76,.75,.72),pLine);
              float p2=gWl*smoothstep(.60-uSoak*.12,.675-uSoak*.09,n1.r*.52+n2.g*.42+n3.g*.06)*(1.-smoothstep(.05,.30,cover));
              float w2=gWl*(1.-smoothstep(.15,.72,cover))*SOAK(smoothstep(.38,.66,n2.r*.7+n1.b*.3));
              gPud=p2; gWet=w2;
              float wetAgg=(1.-smoothstep(.22,.72,aggH))*w2;
              float darkAmt=max(w2*.56,p2*.95);
              asp*=mix(1.,mix(.46,.76,pLine),darkAmt);
              baseR=mix(baseR,mix(.44,.15,wetAgg),w2);
              baseR=mix(baseR,.60,pLine*(1.-w2*.6));
              baseR=mix(baseR,.045,p2);
              aN=aN*mix(1.,.42,w2)*mix(1.,.06,p2)+pudRip(vW,uTime,hi)*p2*(1.-gFar);
            }
            else if(l==6.){
              // Service lane / alley: wheel ruts + heavier packed snow
              float tr=bnd(abs(u),.85,.35);
              cover=.34+.48*smoothstep(.4,.62,big);
              cover*=(1.-tr*.58)*sm;
              asp*=mix(1.,.74,tr*.5);
              baseR=mix(baseR,.64,tr*.4);
              gWet=gWl*(1.-smoothstep(.1,.65,cover))*SOAK(smoothstep(.34,.66,n2.r*.7+n1.b*.3+tr*.12));
              gPud=gWl*smoothstep(.595-uSoak*.12,.67-uSoak*.09,n1.r*.52+n2.g*.42+n3.g*.06+tr*.08)*(1.-smoothstep(.05,.30,cover));
              asp*=mix(1.,.42,max(gWet*.68,gPud)); baseR=mix(baseR,mix(.42,.14,(1.-smoothstep(.16,.76,aggH))*gWet),gWet); baseR=mix(baseR,.045,gPud);
              aN=aN*mix(1.,.38,gWet)*mix(1.,.05,gPud)+pudRip(vW,uTime,hi)*max(gPud,gWet*.35)*(1.-gFar);
            }
            else {
              // Minor (7), major (8), intersection joint (9)
              isRoad=1.;
              bool jt=l==9.;
              float ln=max(1.,mod(v2.x,100.)), one=step(100.,v2.x);
              float d0=jt?0.:s-abs(v2.y), d1=jt?0.:v2.w-s-abs(v2.z);
              float inn=min(d0,d1);
              float lw=jt?1.:w/max(ln,2.);
              float lx=l==7.?u:(fract((u+w*.5)/lw)-.5)*lw;
              // Stagger tire tracks and soften their edges in packed snow.
              float offset=(n2.b-.5)*.46+(n3.r-.5)*.12;
              float tr=jt?.42:1.-smoothstep(.075,.44,abs(abs(lx+offset)-.78));
              tr*=.62+.38*smoothstep(.25,.7,n2.g);
              rutBias=tr;
              // Subtle wheel-rut darkening/polish & gutter contact AO
              float curbAO=jt?1.:mix(.68,1.,smoothstep(0.,.65,w*.5-abs(u)));
              asp*=mix(1.,.74,tr*.55)*curbAO;
              baseR=mix(baseR,.62,tr*.48);
              cover=(l==7.?.60:.28)*(1.-tr*.64)+(big-.5)*1.08+(n3.g-.5)*.24;
              if(!jt) cover+=smoothstep(w*.5-1.15,w*.5,abs(u))*.76;
              cover=smoothstep(.22,.72,cover)*sm;
              // Markings (anti-aliased, energy-conserving, stop-line side bug fixed)
              float paint=0.;
              vec3 pCol=vec3(.88);
              if(!jt&&inn>0.){
                float worn=.48+.52*n2.g;
                vec3 yel=vec3(.90,.63,.12);
                if(l==8.){
                  float fs=fract(s/9.);
                  float dash=smoothstep(0.,.014,fs)*(1.-smoothstep(.35,.38,fs));
                  if(one<.5){
                    float yy=bnd(abs(u),.16,.055)*worn;
                    paint=max(paint,yy); pCol=mix(pCol,yel,clamp(yy*1.5,0.,1.));
                  }
                  for(float i=1.;i<8.;i++){
                    if(i>=ln)break;
                    float o=-w*.5+i*w/ln;
                    if(one<.5&&abs(o)<.4)continue;
                    float ll=bnd(u,o,.058)*dash*worn;
                    paint=max(paint,ll);
                  }
                  // Subtle outer curb edge line
                  float edgeL=bnd(abs(u),w*.5-.36,.045)*worn*.45;
                  paint=max(paint,edgeL);
                }
                bool sg=d0<d1?v2.y>0.:v2.z>0.;
                if(sg&&w>5.){
                  float cw=smoothstep(.95,1.05,inn)*(1.-smoothstep(3.55,3.65,inn));
                  float fu=fract(u/1.1);
                  float st=cw*smoothstep(0.,.03,fu)*(1.-smoothstep(.48,.52,fu))*worn;
                  float sideOk=one>.5?1.:step(0.,d0<d1?-u:u);
                  float sl=bnd(inn,4.9,.20)*sideOk*worn;
                  paint=max(paint,max(st,sl));
                }
              }
              gPaint=paint;
              // Paint sits slightly proud and resists thin snow cover
              asp=mix(asp,pCol,paint);
              cover*=1.-paint*.40;
              aN*=mix(1.,.55,paint);
              // Wet film (aggregate valleys hold water first) + deep puddles in wheel ruts
              float wetField=SOAK(smoothstep(.32,.66,n2.r*.68+n1.b*.32+tr*.10));
              gWet=gWl*(1.-smoothstep(.08,.62,cover))*wetField;
              gPud=gWl*smoothstep(.595-uSoak*.12,.67-uSoak*.09,n1.r*.47+n2.g*.47+n3.g*.06+rutBias*.16)*(1.-smoothstep(.05,.30,cover));
              float wetAgg=(1.-smoothstep(.16,.76,aggH))*gWet;
              float darkAmt=max(gWet*.68,gPud);
              // Porous asphalt darkens deeply when wet; thermoplastic road paint stays readable
              asp*=mix(1.,mix(.34,.70,paint),darkAmt);
              baseR=mix(baseR,mix(.42,.12,wetAgg),gWet);
              baseR=mix(baseR,mix(.56,.18,gWet),paint*(1.-gPud));
              baseR=mix(baseR,.045,gPud);
              aN=aN*mix(1.,.38,gWet)*mix(1.,.05,gPud)+pudRip(vW,uTime,hi)*max(gPud,gWet*.35)*(1.-gFar);
            }
          }
          // Snow accumulation & winter slush/salt transition
          cover=clamp(cover+uSnow*sm*(l==3.?.28:.74)*(.6+n2.r*.58),0.,1.);
          float brk=clamp((cl-.95)*1.05+(1.-aggH)*.28,-.42,.42);
          float cv=smoothstep(.20,.79,cover+brk*(1.-abs(cover*2.-1.))*.74)*smoothstep(0.,.3,sm);
          // Road salt/sand haze concentrated between wheel tracks and edges of plowed snow
          float saltMask=isRoad*smoothstep(.02,.38,cover)*(1.-smoothstep(.70,.95,cover))*(.5+.5*rutBias)*uSno;
          vec3 saltCol=asp;
          if(saltMask>.01){
            vec3 saltScan=scD(vW/2.1+warp*.1,3);
            saltCol=asp+vec3(.075,.072,.068)*saltScan*(1.-gPud*.75);
          }
          float snowFraction = isRoad>.5 ? min(1.,.30+.56*smoothstep(.52,.94,cover)+uSnow*.38) : .88+.12*smoothstep(.85,1.,cover);
          vec3 slushBase=mix(vec3(.26,.25,.24)*mix(crust,vec3(1.),.42),snowCol,snowFraction);
          c=mix(mix(asp,saltCol,.62*saltMask),slushBase,cv);
          float saltR=.72;
          gR=mix(mix(baseR,saltR,saltMask*.45),mix(snowR,.76,isRoad*(1.-smoothstep(.5,.9,cover))),cv);
          vec2 roadSlushN=snN*.86+(isRoad>.5&&hi>.25?sN(vW/1.8,1)*.38*(1.-gFar)*blendFade:vec2(0.));
          gN=mix(aN,roadSlushN+driftN*1.35,cv);
          gSnow=cv;
          gWet*=1.-cv;
          gPud*=1.-cv;
          gIce*=1.-cv;
          gPaint*=1.-cv*.88;
          gMetal*=1.-cv;
          if(verge>0.&&uSno<.999){
            // a cut lawn edge, uneven by a few blades, with bare soil along the slab
            float ve=verge+(n3.g-.5)*.03+(gcN.x+gcN.y)*.035, vw=.05+pixelFootprint*.5, vs=smoothstep(.5-vw,.5+vw,ve), vg=vs*(1.-sm);
            if(gTw>.5){ ve=verge>.5?1.:0.; vs=ve; vg=ve*(1.-sm); }
            c*=1.-mix(.42,.0,gTw)*(1.-smoothstep(0.,.10+vw,abs(ve-.5)))*(1.-sm);
            c=mix(c,gc,vg); gN=mix(gN,gcN,vg); gR=mix(gR,mix(.95,gTR,gTw),vg); gWet=mix(gWet,gTF,vg); gPud=mix(gPud,gTP,vg);
          }
          if((l==7.||l==8.)&&uSno<.999){ // the concrete kerb along the road, with the dark joint of the gutter
            float k=w*.5-abs(u), kf=pixelFootprint*.6+.012, kb=(1.-smoothstep(.17-kf,.17+kf,k))*(1.-sm), gj=(1.-smoothstep(.02,.05+kf,abs(k-.20)))*(1.-sm)*min(1.,.05/kf);
            float ky=l==8.&&min(s-abs(v2.y),v2.w-s-abs(v2.z))<15.?smoothstep(.30,.42,n3.g*.5+n2.r*.5):0.; // no stopping near a corner: worn yellow paint
            c=mix(c,mix(vec3(.34,.33,.31),vec3(.60,.40,.055),ky*.88)*(.82+.36*n3.g)*mix(1.,.6,gWet),kb); c*=1.-.5*gj; gPaint*=1.-kb; gPud*=1.-kb;
          }
          if(uLit>.01&&(l==5.||l==7.||l==10.)){ // leaves blown along the kerb
            vec3 ld=scD(vW/1.5+warp*.3,11);
            float edge=l==7.?smoothstep(w*.5-1.5,w*.5-.1,abs(u)):.55;
            float lm=uLit*(1.-sm)*edge*smoothstep(.50,.63,n2.r*.6+n3.g*.4)*smoothstep(.55,1.15,ld.r);
            c=mix(c,vec3(.225,.118,.036)*clamp(ld,vec3(.2),vec3(3.2)),lm*(1.-gFar*.6)); gR=mix(gR,.9,lm);
          }
        }
        if(l<1.5&&uSno<.999){ c=mix(gc,c,sm); gR=mix(mix(.96,gTR,gTw),gR,sm); gN=mix(gcN*.9,gN,sm); gSnow=sm; gPud=gTP*(1.-sm); gWet=gTF*(1.-sm); }
        diffuseColor.rgb=c;`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        gl_FragColor.a = 1. - clamp(max(gWet * mix(.24, .5, smoothstep(.1, .5, uWet)), gPud) * (1. - gPaint * .3) + gIce * .90, 0., 1.);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMetal;')
      .replace('#include <normal_fragment_maps>', `{
        gWN=normalize(vec3(gN.x,1.,gN.y));
        gUpV=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
        normal=normalize((viewMatrix*vec4(gWN,0.)).xyz);
      }`)
      .replace('#include <emissivemap_fragment>', `
        // Real-time projected car headlights, brake lights, police beacons & retroreflective paint
        if(uNight>.04){
          vec2 toCam=cameraPosition.xz-vW;
          float camD=length(toCam);
          vec2 vdir=toCam/max(camD,1e-4);
          vec3 viewDirE=normalize(vViewPosition);
          float specBase=mix(.10,1.55,max(gWet*.68,max(gPud,gIce*.9)));
          float grOm=1.-clamp(dot(normal,viewDirE),0.,1.);
          float graz=grOm*grOm*grOm;
          float wetSpec=specBase*(.55+graz*1.25)*(1.-gSnow*.85);
          vec3 Pw=vec3(vW.x,0.,vW.y), Vw=normalize(cameraPosition-Pw), Nw=normalize(vec3(gWN.x*.55,1.,gWN.z*.55));
          float film=max(max(gWet*.85,gPud),gIce)*(1.-gSnow), sheen=(.07+film)*(1.-gSnow*.9), gl=mix(.34,mix(.135,.045,max(gPud,gIce)),film);
          vec3 mir=vec3(0.);
          for(int i=0;i<uLN;i++){
            vec4 lp=uLP[i], lc=uLC[i]; vec3 dl=lp.xyz-Pw; float k=lp.w;
            if(lc.w<8.){ vec3 dn=normalize(dl); k*=smoothstep(.05,.6,-dot(dn.xz,vec2(sin(lc.w),cos(lc.w)))); } // a signal only shines the way it faces
            if(k>.001) mir+=lc.rgb*k*wspec(dl,Vw,Nw,gl);
          }
          totalEmissiveRadiance+=mir*sheen*uNight*330.;
          for(int i=0;i<8;i++){
            vec4 cp=uCarP[i], cc=uCarC[i];
            if(cc.x+cc.y+cc.z<.01) continue;
            vec2 d=vW-cp.xy;
            float face=dot(vdir,cp.zw); vec2 cw=uCarW[i], sd2=vec2(cp.w,-cp.z)*cw.y;
            if(dot(d,d)<8100. && cc.x+cc.y>.01){ // two lamps mirrored under each end of the car
              bool hd=face>0.; vec2 e=cp.xy+cp.zw*hl0(cc.w,hd); float y=hd?cw.x:cw.x+.12;
              float s2=wspec(vec3(e.x+sd2.x-vW.x,y,e.y+sd2.y-vW.y),Vw,Nw,gl)+(cw.y>.01?wspec(vec3(e.x-sd2.x-vW.x,y,e.y-sd2.y-vW.y),Vw,Nw,gl):0.);
              vec2 out2=normalize(vW-e); float dirK=smoothstep(-.1,.75,dot(out2,hd?cp.zw:-cp.zw));
              totalEmissiveRadiance+=(hd?vec3(1.,.90,.72)*cc.x*13.:vec3(1.,.035,.02)*cc.y*8.)*s2*dirK*sheen*uNight;
            }
            if(dot(d,d)>1156.) continue;
            float fwd=dot(d,cp.zw);
            float sLat=d.x*cp.w-d.y*cp.z;
            float lat=abs(sLat), hl=cc.w;
            if(cc.x>.01 && fwd>hl-.5 && fwd<34.){
              float coneW=.65+fwd*.27;
              float beam=(1.-smoothstep(coneW*.20,coneW,lat))*smoothstep(hl-.5,hl+1.3,fwd)*exp(-max(fwd-hl,0.)*.082);
              float twin=max(1.-smoothstep(.14,.82,abs(sLat-.58)),1.-smoothstep(.14,.82,abs(sLat+.58)))*(1.-smoothstep(1.4,11.,fwd));
                            vec3 hDiff=diffuseColor.rgb*(1.5+gPaint*2.2)+vec3(.018);
              vec3 hCol=vec3(1.,.90,.70)*cc.x*hDiff*beam*(.72+twin*.62)*(1.-film*.45)*uNight;
              totalEmissiveRadiance+=hCol;
            }
            if(cc.y>.01 && fwd<-hl+.4 && fwd>-12.){
              float tail=(1.-smoothstep(.22,1.35+abs(fwd)*.22,lat))*(1.-smoothstep(-hl-.6,-hl+.4,fwd))*exp(-max(-fwd-hl,0.)*.30);
              totalEmissiveRadiance+=vec3(1.,.09,.045)*cc.y*(diffuseColor.rgb*tail*.85+tail*.012)*uNight;
            }
            if(cc.z>.01){
              float d2=dot(d,d);
              if(d2<324.){
                float pol=exp(-sqrt(d2)*.22)*(1.+wetSpec*.72);
                vec3 pcol=cc.z>1.5?vec3(1.,.12,.09):vec3(.11,.44,1.);
                totalEmissiveRadiance+=pcol*pol*.52*uNight*(.45+diffuseColor.rgb*1.4);
              }
            }
          }
        }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        {
          // Thin dielectric water-film / ice clearcoat IBL reflection (IOR 1.33, F0 = 0.022)
          float film=clamp(max(gPud,gWet*.58)+gIce*.88,0.,1.)*(1.-gSnow*.94);
          #ifdef USE_ENVMAP
          if(film>.02){
            float flatAmt=max(gPud,gIce*.85);
            vec3 filmN=normalize(mix(geometryNormal,gUpV,flatAmt*.92));
            float ndv=clamp(dot(filmN,geometryViewDir),0.,1.);
            float om=1.-ndv; float om2=om*om;
            float fres=.022+(1.-.022)*(om2*om2*om);
            float fRough=mix(.24,.045,flatAmt);
            vec3 coatEnv=getIBLRadiance(geometryViewDir,filmN,fRough);
            // Attenuate underlying diffuse gently at grazing angles for energy balance
            reflectedLight.directDiffuse*=1.-fres*film*.22;
            reflectedLight.indirectDiffuse*=1.-fres*film*.28;
            reflectedLight.indirectSpecular+=coatEnv*fres*film*mix(.5,1.,flatAmt);
          }
          #endif
          // Direct sunlight luminance (naturally includes cloud cover & building shadows)
          float directLum=clamp(dot(reflectedLight.directDiffuse,vec3(.30,.59,.11)),0.,1.5);
          // Subtle warm forward-scatter glow on sunlit prairie snow during golden hour / low sun
          if(gSnow>.28 && uSun.y>.01 && uSun.y<.48){
            vec3 sunV=normalize((viewMatrix*vec4(uSun,0.)).xyz);
            float bl=clamp(dot(geometryViewDir,-sunV),0.,1.); float bl2=bl*bl;
            float lowS=(1.-smoothstep(.10,.48,uSun.y))*smoothstep(0.,.06,uSun.y);
            reflectedLight.directDiffuse+=vec3(1.,.78,.54)*(bl2*bl2)*lowS*gSnow*directLum*.16*(1.-uNight);
          }
          // Shadow-aware sunlit snow micro-crystal sparkle (disabled on Low for performance)
          if(hi>.25 && gSnow>.35 && uSun.y>.03 && uNight<.7 && directLum>.08 && gDCam<34.){
            vec2 spUv=vW*56.;
            vec2 cell=floor(spUv), cf=fract(spUv)-.5;
            float r1=h21g(cell), r2=h21g(cell+41.7);
            float dotMask=1.-smoothstep(0.,.24,length(cf-(vec2(r1,r2)-.5)*.34));
            if(r1>.79 && dotMask>.01){
              vec3 cN=normalize(vec3((r1-.895)*4.2,1.,(r2-.5)*3.4));
              vec3 vd=normalize(cameraPosition-vec3(vW.x,0.,vW.y));
              vec3 hv=normalize(vd+normalize(uSun));
              float sp=pow(max(dot(cN,hv),0.),115.)*dotMask*(1.-smoothstep(5.,34.,gDCam))*gSnow*(1.-uNight);
              reflectedLight.directSpecular+=mix(vec3(1.08,1.12,1.20),vec3(1.22,.98,.74),1.-smoothstep(.05,.22,uSun.y))*sp*directLum*1.15;
            }
          }
        }`);
  };
  m.onBeforeCompile = inject(false); m.customProgramCacheKey = () => 'gr1s_v7';
  const bm = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: .92, depthWrite: false }); bm.onBeforeCompile = inject(true); bm.customProgramCacheKey = () => 'gr0s_v7';
  const base = new THREE.Mesh(new THREE.PlaneGeometry(36000, 36000).rotateX(-Math.PI / 2), bm); base.position.y = -.03; base.receiveShadow = true; base.renderOrder = 4.9;
  // The land is painted after everything that stands on it, so no work goes into ground hidden behind buildings, cars and
  // trees. Its layers are stacked in order without writing depth; this last invisible sheet gives them all one depth.
  const sheet = new THREE.Mesh(base.geometry, new THREE.MeshBasicMaterial({ colorWrite: false })); sheet.position.y = -.03; sheet.renderOrder = 6;
  return { base, sheet, mat: m };
}
function noiseTex() { const N = 256, d = new Uint8Array(N * N * 4); const oct = (f, seed) => { const g = new Float32Array(f * f).map((_, i) => hash(i % f, Math.floor(i / f), seed)); return (x, y) => { const u = x / N * f, v = y / N * f, i = Math.floor(u), j = Math.floor(v); let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const q = (m, n) => g[((n + f) % f) * f + (m + f) % f]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; };
  for (let c = 0; c < 4; c++) { const o = [8, 16, 32, 64].map((f, i) => oct(f, c * 9 + i)); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0, a = .5; for (const q of o) { v += q(x, y) * a; a *= .5; } d[(y * N + x) * 4 + c] = Math.min(255, v / .9375 * 255); } }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }
// ---------- mesh builder for facades
class GB {
  constructor() { this.p = []; this.n = []; this.c = []; this.t = []; this.i = []; }
  v(x, y, z, nx, ny, nz, col, u, v, l) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(col[0], col[1], col[2]); this.t.push(u, v, l); return this.p.length / 3 - 1; }
  wall(x0, z0, x1, z1, y0, y1, col, l, cw, fh, ou = 0, ov = 0, vf) { const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz); if (L < .02) return; const nx = dz / L, nz = -dx / L, nu = Math.max(1, Math.round(L / cw)), v1 = vf ?? Math.max(1, Math.round((y1 - y0) / fh)); const a = this.v(x1, y0, z1, nx, 0, nz, col, ou, ov, l), b = this.v(x0, y0, z0, nx, 0, nz, col, ou + nu, ov, l), c = this.v(x0, y1, z0, nx, 0, nz, col, ou + nu, ov + v1, l), d = this.v(x1, y1, z1, nx, 0, nz, col, ou, ov + v1, l); this.i.push(a, b, c, a, c, d); }
  quad(pts, col, l, sc = 4) { const [a, b, c] = pts, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const q = Math.hypot(nx, ny, nz) || 1; nx /= q; ny /= q; nz /= q; const ul = Math.hypot(ux, uy, uz) || 1; const id = pts.map(p => { const wx = p[0] - a[0], wy = p[1] - a[1], wz = p[2] - a[2], u = (wx * ux + wy * uy + wz * uz) / ul, d2 = Math.sqrt(Math.max(0, wx * wx + wy * wy + wz * wz - u * u)); return this.v(p[0], p[1], p[2], nx, ny, nz, col, u / sc, d2 / sc, l); }); for (let k = 2; k < id.length; k++) this.i.push(id[0], id[k - 1], id[k]); }
  box(cx, cz, w, d, y0, y1, ry, col, l = L.plain, top = col, tl = l) { const c = Math.cos(ry), s = Math.sin(ry), P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [cx + a * w / 2 * c + b * d / 2 * s, cz - a * w / 2 * s + b * d / 2 * c]); for (let i = 0; i < 4; i++) { const q = P[(i + 1) % 4]; this.wall(P[i][0], P[i][1], q[0], q[1], y0, y1, col, l, 3, 3); } this.quad([P[3], P[2], P[1], P[0]].map(q => [q[0], y1, q[1]]), top, tl); }
  flat(p, y, col, l) { const c = []; for (let i = 0; i < p.length; i += 2) c.push(new THREE.Vector2(p[i], p[i + 1])); let t; try { t = THREE.ShapeUtils.triangulateShape(c, []); } catch { return; } const o = this.p.length / 3; c.forEach(q => this.v(q.x, y, q.y, 0, 1, 0, col, q.x / 4, q.y / 4, l)); t.forEach(f => { const [a, b, d] = f, A = c[a], B = c[b], D = c[d]; ((B.x - A.x) * (D.y - A.y) - (B.y - A.y) * (D.x - A.x)) > 0 ? this.i.push(o + a, o + d, o + b) : this.i.push(o + a, o + b, o + d); }); }
  cyl(cx, cz, r0, r1, y0, y1, col, l, n = 20, uv = 1) { for (let i = 0; i < n; i++) { const a = i / n * 6.28319, b = (i + 1) / n * 6.28319; const f = (t, r, y) => [cx + Math.cos(t) * r, y, cz + Math.sin(t) * r]; const A = f(a, r0, y0), B = f(b, r0, y0), C = f(b, r1, y1), D = f(a, r1, y1); const sl = (r0 - r1) / (y1 - y0 || 1), q = Math.hypot(1, sl); const id = [[A, a, 0], [B, b, 0], [C, b, 1], [D, a, 1]].map(([p, t, v]) => this.v(p[0], p[1], p[2], Math.cos(t) / q, sl / q, Math.sin(t) / q, col, t * uv, v * uv, l)); this.i.push(id[0], id[2], id[1], id[0], id[3], id[2]); } }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(this.t, 3)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}
const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const HC = ['#e8e2d4', '#c9d3d6', '#b8c4b1', '#d9c9a8', '#a9b7c4', '#f1efe8', '#c7a78a', '#9fb09b', '#d8d8d4', '#b98f77', '#e6d9b8', '#8fa3b0', '#cfa99a', '#7d8a7a'].map(lin), BC = ['#a5583f', '#8d4a38', '#b97a5a', '#9c6a50', '#c2a184', '#7c4638', '#d2c0a4'].map(lin), WHITE = lin('#ffffff'), SNOW = lin('#f7faff'), SLUSH_SNOW = lin('#aeb5be'), TRIM = lin('#f3f1ec'), DARK = lin('#4d5156'), STONE = lin('#f3e9d2');
const CONC = lin('#8f8d88');
const DOOR = ['#8b2f2a', '#2f5d50', '#2c4a6e', '#6a4a2f', '#e0a526', '#5b2f55'].map(lin);
function obb(p) { const n = p.length / 2; let best = null; for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = p[j * 2] - p[i * 2], dz = p[j * 2 + 1] - p[i * 2 + 1], l = Math.hypot(dx, dz); if (l < 1) continue; const ux = dx / l, uz = dz / l; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (let k = 0; k < n; k++) { const a = p[k * 2] * ux + p[k * 2 + 1] * uz, b = -p[k * 2] * uz + p[k * 2 + 1] * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); } const A = (a1 - a0) * (b1 - b0); if (!best || A < best.A) best = { A, ux, uz, a0, a1, b0, b1 }; } return best; }
// One real window: a pane set back in the wall, a casing that stands proud of it, bars and a sill
function pane3(g, x, z, tx, tz, nx, nz, y0, w, h, trim, id, { bars = 1, rail = 1, lite = 0 } = {}) {
  const at = (s, y, d) => [x + tx * s + nx * d, y, z + tz * s + nz * d], hw = w / 2, y1 = y0 + h, F = .085, O = .055, q = (a, b, c, d, col = trim) => g.quad([a, b, c, d], col, L.plain, 3);
  const v = (s, y, u, t) => g.v(...at(s, y, .012), nx, 0, nz, WHITE, id + u, (id * 7 % 13) + t, L.pane), a = v(hw, y0, .02, .02), b = v(-hw, y0, .98, .02), c = v(-hw, y1, .98, .98), e = v(hw, y1, .02, .98); g.i.push(a, b, c, a, c, e);
  if (lite) { q(at(hw + F, y0 - F, O), at(-hw - F, y0 - F, O), at(-hw - F, y0, O), at(hw + F, y0, O)); q(at(hw + F, y1, O), at(-hw - F, y1, O), at(-hw - F, y1 + F, O), at(hw + F, y1 + F, O)); for (const s of [-1, 1]) { const i = s * hw, o = s * (hw + F), A = Math.max(i, o), B = Math.min(i, o); q(at(A, y0, O), at(B, y0, O), at(B, y1, O), at(A, y1, O)); } return; }
  const box = (s0, s1, a0, a1, d) => { q(at(s1, a0, d), at(s0, a0, d), at(s0, a1, d), at(s1, a1, d)); q(at(s0, a0, d), at(s0, a0, 0), at(s0, a1, 0), at(s0, a1, d)); q(at(s1, a0, 0), at(s1, a0, d), at(s1, a1, d), at(s1, a1, 0)); q(at(s1, a1, d), at(s0, a1, d), at(s0, a1, 0), at(s1, a1, 0)); q(at(s1, a0, 0), at(s0, a0, 0), at(s0, a0, d), at(s1, a0, d)); };
  box(-hw - F, -hw, y0 - F, y1 + F, O); box(hw, hw + F, y0 - F, y1 + F, O); box(-hw - F - .03, hw + F + .03, y1, y1 + F + .04, O + .025); box(-hw - F - .05, hw + F + .05, y0 - F, y0, O + .06);
  for (let i = 1; i <= bars; i++) { const s = -hw + w * i / (bars + 1); box(s - .022, s + .022, y0, y1, .034); } if (rail) box(-hw, hw, y0 + h * .5 - .022, y0 + h * .5 + .022, .036);
}
function house(g, b, r, r2, meta) {
  const p = b.p, n = p.length / 2, st = Math.max(1, Math.round(b.h / 2.9)), y = b.h, col = HC[Math.floor(r * HC.length)], h3 = hash(b.x, b.z, 21), h4 = hash(b.z, b.x, 33), fine = !!meta;
  // what the walls are clad in: lapped boards, stucco, boards and battens, or brick below and boards above
  const l = r2 < .3 ? L.render : h3 < .62 ? L.lap : h3 < .76 ? L.batten : L.lap, base = h3 > .76 && r2 >= .3 ? (st > 1 ? .45 + 2.75 : 1.25) : 0, bcol = BC[Math.floor(h4 * BC.length)], trim = h4 < .72 ? TRIM : h4 < .86 ? lin('#2b2d31') : lin('#5a4536'), sh = h4 > .3 && h4 < .62 ? DOOR[Math.floor(h3 * 97) % DOOR.length].map(v => v * .55) : null;
  const fl = b.f, fj = (fl + 1) % n, fle = Math.hypot(p[fj * 2] - p[fl * 2], p[fj * 2 + 1] - p[fl * 2 + 1]), fdt = (.3 + r2 * .4) * fle, pk = hash(r * 91, r2 * 47), ffar = fdt > fle / 2 ? fdt / 2 - .4 : fdt + (fle - fdt) / 2 + .4, taken = fle >= 7 && pk < .72;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = p[i * 2], az = p[i * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1], le = Math.hypot(bx - ax, bz - az); if (le < .05) continue; const tx = (bx - ax) / le, tz = (bz - az) / le, nx = tz, nz = -tx, front = i === fl;
    g.wall(ax, az, bx, bz, 0, .45, CONC, L.slab, 3, 3); if (base) { g.wall(ax, az, bx, bz, .45, base, bcol, L.bare, 3.3, 2.9); g.wall(ax, az, bx, bz, base, y, col, l, 3.3, 2.9); } else g.wall(ax, az, bx, bz, .45, y, col, l, 3.3, 2.9);
    if (base && fine && le > 1.5) g.box((ax + bx) / 2 + nx * .03, (az + bz) / 2 + nz * .03, le, .1, base - .05, base + .06, Math.atan2(nx, nz), trim);
    if (fine) { g.box(ax, az, .17, .17, .45, y, Math.atan2(nx, nz), trim); if (le > 3) g.box((ax + bx) / 2 + nx * .02, (az + bz) / 2 + nz * .02, le, .07, y - .3, y - .06, Math.atan2(nx, nz), trim); }
    if (le < 2.2) continue; const nb = Math.max(1, Math.round(le / (front ? 2.9 : 3.7))), bw = le / nb;
    for (let f = 0; f < st; f++) for (let k = 0; k < nb; k++) {
      const s = (k + .5) * bw, q = hash(b.x + i * 7.3 + k * 1.9, b.z + f * 3.1, 5), y0 = .45 + f * (y - .45) / st + .95, h = Math.min(1.3, (y - .45) / st - 1.35); if (h < .6 || y0 + h > y - .32) continue;
      if (front && f === 0 && (Math.abs(s - fdt) < 1.35 || taken && Math.abs(s - ffar) < 2.1)) continue; if (!front && q < .34) continue;
      const w = Math.min(bw - .7, front && f === 0 ? 1.9 : q > .8 ? 1.5 : 1.05); if (w < .5) continue; const X = ax + tx * s, Z = az + tz * s, id = Math.floor(hash(X, Z, 11) * 97);
      pane3(g, X, Z, tx, tz, nx, nz, y0, w, h, trim, id, { bars: w > 1.6 ? 2 : w > 1.2 ? 1 : 0, rail: w <= 1.2 ? 1 : 0, lite: !fine });
      if (sh && front && fine && w < 1.6) for (const e of [-1, 1]) { const o = e * (w / 2 + .31); g.box(X + tx * o + nx * .03, Z + tz * o + nz * .03, .36, .06, y0 - .06, y0 + h + .06, Math.atan2(nx, nz), sh, L.batten); }
    }
  }
  const o = obb(p); if (!o) return; let { ux, uz, a0, a1, b0, b1 } = o; if (a1 - a0 < b1 - b0) { [a0, a1, b0, b1] = [b0, b1, -a1, -a0]; [ux, uz] = [-uz, ux]; }
  const e = .45, P = (a, h, q) => [a * ux - q * uz, h, a * uz + q * ux], bm = (b0 + b1) / 2, H = Math.min(3.4, (b1 - b0) * (.24 + r2 * .14)), hip = r < .35 ? (b1 - b0) * .35 : 0, y1 = y + H, k = L.shingle, rc = r > .45 ? [SNOW[0], SNOW[1], 1 - .1 * hash(b.x, b.z, 9)] : [.62, .66, .7 - .1 * hash(b.x, b.z, 9)], th = .16;
  const A = P(a0 - e, y - .1, b0 - e), B = P(a1 + e, y - .1, b0 - e), C = P(a1 + e, y - .1, b1 + e), D = P(a0 - e, y - .1, b1 + e), R0 = P(a0 - e + hip, y1, bm), R1 = P(a1 + e - hip, y1, bm), up = q => [q[0], q[1] + th, q[2]];
  g.quad([up(D), up(C), up(R1), up(R0)], rc, r2 > .35 ? L.snow : k); g.quad([up(B), up(A), up(R0), up(R1)], rc, r2 > .55 ? L.snow : k);
  if (hip) { g.quad([up(A), up(D), up(R0)], rc, L.snow); g.quad([up(C), up(B), up(R1)], rc, L.snow); } else { const E0 = P(a0, y, b0), E1 = P(a0, y, b1), E2 = P(a0, y1 - .05, bm), F0 = P(a1, y, b0), F1 = P(a1, y, b1), F2 = P(a1, y1 - .05, bm); const gl = l === L.lap ? L.batten : l; g.quad([E0, E1, E2], col, gl); g.quad([F1, F0, F2], col, gl);
    if (fine && H > 1.5) for (const [a, s] of [[a0, -1], [a1, 1]]) { const c = P(a, 0, bm), nx = ux * s, nz = uz * s; if (H > 2.1) pane3(g, c[0], c[2], -nz, nx, nx, nz, y + .25, .7, .8, trim, Math.floor(h3 * 70), { bars: 0 }); else { g.box(c[0] + nx * .03, c[2] + nz * .03, .5, .06, y + H * .4, y + H * .4 + .55, Math.atan2(nx, nz), trim); for (let i = 0; i < 5; i++) g.box(c[0] + nx * .06, c[2] + nz * .06, .4, .05, y + H * .4 + .06 + i * .095, y + H * .4 + .1 + i * .095, Math.atan2(nx, nz), DARK); } } }
  // undersides, so nobody sees the sky through the overhang
  g.quad([A, B, C, D], TRIM, L.plain); if (!hip) { g.quad([R0, R1, C, D], TRIM, L.plain); g.quad([R1, R0, A, B], TRIM, L.plain); }
  for (const [q, w] of [[A, B], [B, C], [C, D], [D, A]]) { g.quad([[w[0], w[1] - .12, w[2]], [q[0], q[1] - .12, q[2]], up(q), up(w)], TRIM, L.plain); }
  if (!hip) for (const [q, w] of [[D, R0], [R0, A], [B, R1], [R1, C]]) g.quad([w, q, up(q), up(w)].map(v => [v[0], v[1], v[2]]), TRIM, L.plain);
  if (fine) roofTrim(g, b, { P, a0, a1, b0, b1, bm, e, y, y1, H, hip, rc, k, trim, col, l, ux, uz, fl, fj, p, fdt, fle, h3 });
  if (r > .28) { const c = P(a0 + (a1 - a0) * (.3 + r2 * .4), 0, bm + (b1 - b0) * .12); g.box(c[0], c[2], .78, .64, y, y1 + .75, 0, lin('#8a5240'), L.brick, SNOW, L.snow); g.box(c[0], c[2], .9, .76, y1 + .65, y1 + .8, 0, lin('#4c5055'), L.plain, SNOW, L.snow); }
  const f = b.f, j = (f + 1) % n, x0 = p[f * 2], z0 = p[f * 2 + 1], dx = p[j * 2] - x0, dz = p[j * 2 + 1] - z0, le = Math.hypot(dx, dz) || 1, nx = dz / le, nz = -dx / le, t = .3 + r2 * .4, dx0 = x0 + dx * t, dz0 = z0 + dz * t, ry = Math.atan2(nx, nz);
  porch(g, { x0, z0, dx: dx / le, dz: dz / le, le, nx, nz, ry, r, r2, y, dt: t * le, col });
  if (le > 3) { g.box(dx0 + nx * .04, dz0 + nz * .04, 1.25, .16, .45, 2.75, ry, TRIM); const dc = DOOR[Math.floor(r * 97) % DOOR.length]; g.box(dx0 + nx * .1, dz0 + nz * .1, .95, .14, .5, 2.6, ry, dc); if (fine) { const tx = dx / le, tz = dz / le; for (const s of [-1, 1]) for (const [a, c] of [[.62, 1.15], [1.25, 1.75]]) g.box(dx0 + nx * .175 + tx * s * .22, dz0 + nz * .175 + tz * s * .22, .3, .02, a, c, ry, dc.map(v => v * .72)); pane3(g, dx0 + nx * .175, dz0 + nz * .175, tx, tz, nx, nz, 1.95, .56, .42, dc, Math.floor(r * 90), { bars: 1, rail: 0 }); g.box(dx0 + nx * .2 + tx * .37, dz0 + nz * .2 + tz * .37, .05, .09, 1.42, 1.5, ry, lin('#c9b27a')); } g.box(dx0 + nx * .7, dz0 + nz * .7, 1.8, 1.3, 0, .42, ry, lin('#9a968e'), L.plain, SNOW, L.snow); g.box(dx0 + nx * 1.6, dz0 + nz * 1.6, 1.4, .5, 0, .2, ry, lin('#9a968e'), L.plain, SNOW, L.snow); if (r2 > .4) { g.box(dx0 + nx * .75, dz0 + nz * .75, 2.2, 1.5, 2.9, 3.05, ry, TRIM, L.plain, SNOW, L.snow); for (const s of [-1, 1]) g.box(dx0 + nx * 1.35 + nz * s * .95, dz0 + nz * 1.35 - nx * s * .95, .11, .11, .4, 2.9, ry, TRIM); } }
  if (meta) addHouseDetails(g, { x0, z0, dx: dx / le, dz: dz / le, le, nx, nz, ry, y, r, r2, dt: t * le, col, y1, bm, o: { a0, a1, b0, b1, ux, uz }, bulbs: meta.bulbs, plumes: meta.plumes });
}
// Gutters, a ridge cap, vents, and on some houses a small gable over the front that breaks up the long roof
function roofTrim(g, b, { P, a0, a1, b0, b1, bm, e, y, y1, H, hip, rc, k, trim, col, l, ux, uz, fl, fj, p, fdt, fle, h3 }) {
  const ry = Math.atan2(-uz, ux), mid = (a0 + a1) / 2, len = a1 - a0 + e * 2; for (const q of [b0 - e - .05, b1 + e + .05]) { const c = P(mid, 0, q); g.box(c[0], c[2], len, .12, y - .11, y + .02, ry, trim); }
  const rl = len - hip * 2; if (rl > 1) { const c = P(mid, 0, bm); g.box(c[0], c[2], rl, .26, y1 + .12, y1 + .2, ry, rc.map(v => v * .8), k); }
  for (const u of [.24, .7]) { const c = P(a0 + (a1 - a0) * (u + h3 * .1), 0, bm + (b1 - b0) * .2), yy = y1 - H * .4; g.box(c[0], c[2], .09, .09, yy, yy + .55, ry, DARK); }
  const x0 = p[fl * 2], z0 = p[fl * 2 + 1], tx = (p[fj * 2] - x0) / fle, tz = (p[fj * 2 + 1] - z0) / fle, nx = tz, nz = -tx, slope = H / ((b1 - b0) / 2 + e); if (fle < 7.5 || Math.abs(nx * ux + nz * uz) > .2 || h3 > .58) return;
  const side = nx * -uz + nz * ux, wallB = x0 * -uz + z0 * ux, edge = side > 0 ? b1 : -b0; if (Math.abs((side > 0 ? wallB : -wallB) - edge) > .4) return; const w = Math.min(2.3, H / slope * .8), up = w * slope, s = Math.min(fle - w - .3, Math.max(w + .3, fdt)), at = (q, d, yy) => [x0 + tx * (s + q) + nx * d, yy, z0 + tz * (s + q) + nz * d];
  const o = .28, yb = y + .06, W = w + o, u2 = W * slope, back = -(u2 / slope) + e, T = at(0, e + .12, yb + u2), BK = at(0, back, yb + u2);
  g.quad([at(w, .02, y - .05), at(-w, .02, y - .05), at(0, .02, y + up)], col, l === L.lap ? L.batten : l, 3); pane3(g, x0 + tx * s, z0 + tz * s, tx, tz, nx, nz, y + .12, .62, Math.min(.55, up * .42), trim, Math.floor(h3 * 90), { bars: 0, rail: 0 });
  const E0 = at(W, e + .12, yb), E1 = at(-W, e + .12, yb), V0 = at(W, e, yb), V1 = at(-W, e, yb), sn = rc[0] > .9 ? L.snow : k; g.quad([E0, V0, BK, T], rc, sn); g.quad([V1, E1, T, BK], rc, sn); // both slopes
  const dn = q => [q[0], q[1] - .16, q[2]]; g.quad([dn(E0), dn(T), T, E0].reverse(), trim, L.plain); g.quad([dn(T), dn(E1), E1, T].reverse(), trim, L.plain); g.quad([dn(E0), dn(V0), dn(BK), dn(T)].reverse(), trim, L.plain); g.quad([dn(V1), dn(E1), dn(T), dn(BK)].reverse(), trim, L.plain);
}
function porch(g, { x0, z0, dx, dz, le, nx, nz, ry, r, r2, y, dt, col }) {
  if (le < 7) return; const at = (s, d) => [x0 + dx * s + nx * d, z0 + dz * s + nz * d], far = dt > le / 2 ? dt / 2 - .4 : dt + (le - dt) / 2 + .4, room = Math.abs(dt > le / 2 ? dt : le - dt) - 1.4, k = hash(r * 91, r2 * 47);
  if (k < .3 && room > 4) { const q = at(far, .05); g.box(q[0], q[1], 3.3, .16, 0, 2.5, ry, TRIM); const d = at(far, .1); const gc = k < .15 ? lin('#dfe3e4') : lin('#6d7a80'); g.box(d[0], d[1], 2.9, .14, .02, 2.3, ry, gc); for (let a = 0; a < 4; a++) for (let c = 0; c < 4; c++) { const e = at(far + (c - 1.5) * .7, .17); if (a === 3) pane3(g, at(far + (c - 1.5) * .7, .175)[0], at(far + (c - 1.5) * .7, .175)[1], dx, dz, nx, nz, 1.86, .5, .26, gc, 90 + c, { lite: 1 }); else g.box(e[0], e[1], .56, .03, .12 + a * .57, .52 + a * .57, ry, gc.map(v => v * .88)); } }
  else if (k < .72 && room > 3.2) { const q = at(far, .35); g.box(q[0], q[1], 2.6, .8, .9, 2.55, ry, TRIM, L.plain, SNOW, L.snow); const w = at(far, .77), h = 1.05; for (const s of [-1, 0, 1]) pane3(g, w[0] + dx * s * .72 - nx * .01, w[1] + dz * s * .72 - nz * .01, dx, dz, nx, nz, 1.15, .6, 1.2, TRIM, Math.floor(r * 90), { bars: 0, rail: 0 }); g.box(q[0], q[1], 2.3, .7, .45, .9, ry, col); }
  if (k > .5) { for (const s of [-1, 1]) { const q = at(dt + s * 1.05, 1.1); g.box(q[0], q[1], .08, 1.5, .95, 1.05, ry, TRIM); for (let i = 0; i < 4; i++) { const e = at(dt + s * 1.05, .45 + i * .43); g.box(e[0], e[1], .06, .06, .42, .95, ry, TRIM); } } }
}
function block(g, b, r, r2, name, meta) {
  const p = b.p, n = p.length / 2, k = b.k; const mc = /McCallum Hill Centre - Tower/.test(name), ley = k === 2 ? (r2 > .72 ? L.arch : L.brick) : k === 3 ? (r < .5 ? L.apt : r < .62 ? L.ribbon : L.brick) : k === 4 ? (mc || r < .2 ? L.bluglass : r < .45 ? L.curtain : r < .62 ? L.glass : r < .85 ? L.ribbon : L.apt) : k === 5 ? L.metal : L.stone, col = k === 2 ? BC[Math.floor(r * BC.length)] : k === 3 ? (ley === L.apt ? HC[Math.floor(r2 * HC.length)] : BC[Math.floor(r2 * BC.length)]) : k === 5 ? lin(['#c8d0d4', '#9fb3c4', '#d8cdb8', '#a8b8a6'][Math.floor(r * 4)]) : k === 6 ? STONE : mc ? lin('#9fc4d4') : WHITE;
  const fh = k === 4 ? 3.5 : k === 6 ? 4.2 : k === 5 ? 4 : 3.4, cw = k === 4 ? 3.2 : k === 6 ? 3.8 : k === 5 ? 6 : 3.6, sh = k === 2 || (k === 4 && b.h > 14) ? Math.min(3.6, b.h - .7) : 0, ov = Math.floor(r2 * 13), H = b.h, par = Math.min(.6, H * .08);
  let fireDone = false;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = [p[i * 2], p[i * 2 + 1], p[j * 2], p[j * 2 + 1]]; const le = Math.hypot(a[2] - a[0], a[3] - a[1]), front = i === b.f || k === 4;
    const nx = le > 0.01 ? (a[3] - a[1]) / le : 0, nz = le > 0.01 ? -(a[2] - a[0]) / le : 0;
    if (sh && front && le > 3) { g.wall(...a, 0, sh, WHITE, L.shop, 3.6, 3.6, i, ov, 1); if (H - sh > 2.4) g.wall(...a, sh, H, col, ley, cw, fh, i * 3, ov); else g.wall(...a, sh, H, col, L.plain, cw, fh); g.box((a[0] + a[2]) / 2 + nx * .12, (a[1] + a[3]) / 2 + nz * .12, le, .3, sh, sh + .25, Math.atan2(nx, nz), DARK, L.plain, SNOW, L.snow); }
    else if (k === 2 && H < 6 && front && le > 5) { g.wall(...a, 0, H, col, L.brick, cw, 40, 0, 0, .05); g.wall(a[0] + (a[2] - a[0]) * .06 + nx * .06, a[1] + (a[3] - a[1]) * .06 + nz * .06, a[2] - (a[2] - a[0]) * .06 + nx * .06, a[3] - (a[3] - a[1]) * .06 + nz * .06, 0, Math.min(3.1, H - .9), WHITE, L.shop, 3.4, 3.3, i, ov, 1); }
    else if (k === 2 && H < 6) { g.wall(...a, 0, H, col, r2 < .5 ? L.plain : L.metal, cw, fh); if (meta && le > 6) { const ry = Math.atan2(nx, nz), tx = (a[2] - a[0]) / le, tz = (a[3] - a[1]) / le, at = (s, d) => [a[0] + tx * s + nx * d, a[1] + tz * s + nz * d], bn = Math.min(6, Math.max(1, Math.floor(le / 8))); for (let q = 0; q <= bn; q++) { const p2 = at(.35 + (le - .7) * q / bn, .09); g.box(p2[0], p2[1], .34, .2, 0, H - .1, ry, col.map(v => v * .76), L.plain); } const pm = at(le * .5, .05); g.box(pm[0], pm[1], le, .12, 0, Math.min(.55, H * .18), ry, lin('#4c5258'), L.plain); if (le > 8 && H > 3.2) { const ds = le * (.25 + r2 * .45), pd = at(ds, .06); g.box(pd[0], pd[1], 1.25, .12, 0, 2.28, ry, DARK, L.plain); g.box(pd[0], pd[1], .96, .15, .02, 2.15, ry, lin('#3d4349'), L.plain); const pc = at(ds, .46); g.box(pc[0], pc[1], 1.65, .92, 2.38, 2.52, ry, DARK, L.plain, SNOW, L.snow); const pe = at(ds + 1.35, .12); g.box(pe[0], pe[1], .54, .22, 1.15, 1.85, ry, lin('#8c949c'), L.plain, SNOW, L.snow); const pv = at(le * .78, .08); g.box(pv[0], pv[1], 1.3, .16, H - 1.9, H - 1.2, ry, lin('#363c42'), L.metal, SNOW, L.snow); } } }
    else g.wall(...a, 0, H, col, ley, cw, fh, i * 3, ov);
    if (le > 1) { g.box((a[0] + a[2]) / 2, (a[1] + a[3]) / 2, le + .22, .36, H - .05, H + .18, Math.atan2(nx, nz), k === 6 ? STONE : DARK, L.plain, SNOW, L.snow);
      if (le > 5) {
        trims(g, a, le, nx, nz, { k, H, sh, front: i === b.f, col, r, r2, ley, i });
        if (meta && k !== 5 && !(k === 2 && H < 6) && ley !== L.bluglass && ley !== L.curtain && (front || (k === 2 && r > .45) || k === 6)) {
          addWindowRelief(g, a, le, nx, nz, { y0: sh && front ? sh + .25 : 0, y1: H - .6, cw, fh, k, col, r });
        }
        if (meta && i === b.f && H < 14 && r > .45) {
          addIcicleRow(g, a[0] + nx * .18, a[1] + nz * .18, a[2] + nx * .18, a[3] + nz * .18, H - .12, nx, nz, b.x + i * 7.3, .45, 2.2);
        }
        if (meta && (k === 2 || k === 3) && i % 2 === 0 && H < 28) addDownpipe(g, a[0], a[1], nx, nz, 0, H - .2);
        if (meta && !fireDone && k === 2 && i !== b.f && H >= 7 && H < 24 && le > 6 && r < .45) {
          fireDone = true;
          addFireEscape(g, a, le, nx, nz, H, le * (.35 + r2 * .3));
        }
      }
    }
  }
  g.flat(p, H - par, SNOW, L.snow);
  const o = obb(p);
  if (meta && o) addRoofClutter(g, b, o, par, r, r2, hash, pip, meta.plumes);
}
// what makes a wall read as a building: cornices, piers, awnings, canopies, balconies
const AWN = ['#a3262c', '#1f5c46', '#1d3f6e', '#c98414', '#3a3d42', '#6b2447'].map(lin), RAIL = lin('#3a4046');
function trims(g, a, le, nx, nz, { k, H, sh, front, col, r, r2, ley, i }) {
  const ry = Math.atan2(nx, nz), tx = (a[2] - a[0]) / le, tz = (a[3] - a[1]) / le, at = (s, d) => [a[0] + tx * s + nx * d, a[1] + tz * s + nz * d], mid = at(le / 2, .14), dim = col.map(v => v * .8);
  if ((k === 2 || k === 6 || (k === 3 && ley === L.brick)) && H > 5) { const c = k === 6 ? STONE : r2 < .5 ? TRIM : dim; g.box(mid[0], mid[1], le + .3, .55, H - .55, H - .2, ry, c, L.plain, SNOW, L.snow); g.box(mid[0], mid[1], le + .1, .3, H - .95, H - .55, ry, dim); if (front && le < 45) for (let s = .5; s < le; s += 1.5) { const q = at(s, .3); g.box(q[0], q[1], .22, .3, H - .85, H - .55, ry, c); } }
  if ((k === 2 || k === 3) && H > 6 && le > 9) { const n = Math.min(9, Math.round(le / 7)); for (let q = 0; q <= n; q++) { const w = at(.35 + (le - .7) * q / n, .1); g.box(w[0], w[1], .6, .24, sh && front ? sh + .25 : 0, H - .95, ry, dim, ley === L.brick || ley === L.arch ? L.plain : L.plain); } }
  if (k === 2 && front) { const c = AWN[Math.floor(r * 53) % AWN.length], n = Math.max(1, Math.round(le / 7.2)), y = Math.min(3, H - 1), w = le / n; for (let q = 0; q < n; q++) { if (hash(q, r * 99) < .25) continue; const A = at(w * q + .5, .12), B = at(w * (q + 1) - .5, .12), C = at(w * (q + 1) - .5, 1.35), D = at(w * q + .5, 1.35), y1 = y - .15, y0 = y - .85; g.quad([[D[0], y0, D[1]], [A[0], y1, A[1]], [B[0], y1, B[1]], [C[0], y0, C[1]]].reverse(), c, L.plain); g.quad([[D[0], y0, D[1]], [A[0], y1, A[1]], [B[0], y1, B[1]], [C[0], y0, C[1]]], c.map(v => v * .5), L.plain); g.quad([[D[0], y0 - .25, D[1]], [D[0], y0, D[1]], [C[0], y0, C[1]], [C[0], y0 - .25, C[1]]].reverse(), c.map(v => v * .85), L.plain); g.quad([[D[0], y0 - .25, D[1]], [D[0], y0, D[1]], [C[0], y0, C[1]], [C[0], y0 - .25, C[1]]], c.map(v => v * .6), L.plain); } }
  if (k === 3 && H > 6 && H < 45 && le > 12 && ley === L.apt) { const n = Math.min(4, Math.floor(le / 9)), fl = Math.floor(H / 3.4); for (let q = 0; q < n; q++) for (let f = 1; f < fl; f++) { const w = at(le * (q + .5) / n, .75), y = f * H / fl, o = at(le * (q + .5) / n, 1.42); g.box(w[0], w[1], 3.4, 1.5, y - .1, y + .08, ry, TRIM, L.plain, SNOW, L.snow); g.box(o[0], o[1], 3.4, .06, y + .2, y + 1.05, ry, r2 < .5 ? lin('#9fb6c0') : RAIL, r2 < .5 ? L.plain : L.metal); } }
  if ((k === 3 || k === 4 || k === 6) && front) { const w = at(le / 2, 1.3), W = Math.min(6, le * .5); g.box(w[0], w[1], W, 2.6, 3, 3.3, ry, k === 6 ? STONE : DARK, L.plain, SNOW, L.snow); for (const s of [-1, 1]) { const q = at(le / 2 + s * (W / 2 - .3), 2.3); g.box(q[0], q[1], .2, .2, 0, 3, ry, k === 6 ? STONE : DARK); } const d = at(le / 2, .06); g.wall(d[0] - tx * 1.5, d[1] - tz * 1.5, d[0] + tx * 1.5, d[1] + tz * 1.5, 0, 2.9, WHITE, L.shop, 3, 2.9, 2, 0, 1); }
  if (k === 5) { const n = Math.min(5, Math.floor(le / 12)); for (let q = 0; q < n; q++) { const w = at(le * (q + .5) / n, .08); g.box(w[0], w[1], 3.8, .2, 0, Math.min(3.8, H - .7), ry, q % 2 ? lin('#e6e8ea') : lin('#8fa0ab'), L.siding); g.box(w[0] + nx * .4, w[1] + nz * .4, 4.2, .9, Math.min(3.8, H - .7), Math.min(4, H - .5), ry, DARK, L.plain, SNOW, L.snow); } }
}
function dome(g, x, z, r, y, h, col, l, n = 10) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI / 2, b = (i + 1) / n * Math.PI / 2; g.cyl(x, z, r * Math.cos(a), Math.max(.01, r * Math.cos(b)), y + h * Math.sin(a), y + h * Math.sin(b), col, l, 28, 1); } }
function landmark(g, b, name) { const o = obb(b.p); if (!o) return; const am = (o.a0 + o.a1) / 2, bm = (o.b0 + o.b1) / 2, cx = am * o.ux - bm * o.uz, cz = am * o.uz + bm * o.ux, stone = STONE, cop = lin('#8a7f6c');
  if (/Legislative/.test(name)) { g.box(cx, cz, 19, 19, b.h - 1, b.h + 7, 0, stone, L.stone, SNOW, L.snow); g.cyl(cx, cz, 8.6, 8.6, b.h + 7, b.h + 15, stone, L.stone, 28, 1.3); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; g.cyl(cx + Math.cos(a) * 9.4, cz + Math.sin(a) * 9.4, .5, .45, b.h + 7, b.h + 14.4, stone, L.plain, 8); } g.cyl(cx, cz, 10.2, 10, b.h + 14.4, b.h + 15.6, stone, L.plain, 28); dome(g, cx, cz, 8.9, b.h + 15.6, 11, cop, L.plain); g.cyl(cx, cz, 1.7, 1.7, b.h + 26, b.h + 30, stone, L.plain, 12); dome(g, cx, cz, 1.9, b.h + 30, 2.4, cop, L.plain, 5); g.cyl(cx, cz, .12, .05, b.h + 32, b.h + 38, DARK, L.plain, 6);
    let zf = -1e9, zz = 1e9; for (let i = 0; i < b.p.length; i += 2) if (Math.abs(b.p[i] - cx) < 14) { zz = Math.min(zz, b.p[i + 1]); } const dk = lin('#a89f8a'); g.box(cx, zz - .1, 28, .3, 3.5, b.h - 1, 0, dk, L.stone); for (let i = -4; i <= 4; i++) g.cyl(cx + i * 3.2, zz - 3.9, .72, .6, 3.5, b.h - 1, stone, L.plain, 16); g.box(cx, zz - 2.2, 29, 5, b.h - 1, b.h + 1.6, 0, dk, L.plain, SNOW, L.snow); for (let i = 0; i < 8; i++) g.box(cx, zz - 2.6 - i * .45, 29.5 + i * .5, 5 + i * .9, 0, 3.6 - i * .45, 0, stone, L.plain, i ? stone : SNOW, L.snow); g.quad([[cx + 14.5, b.h + 1.6, zz - 4.75], [cx - 14.5, b.h + 1.6, zz - 4.75], [cx, b.h + 5.6, zz - 4.75]], dk, L.stone, 9); g.quad([[cx + 14.5, b.h + 1.6, zz - 4.75], [cx, b.h + 5.6, zz - 4.75], [cx, b.h + 5.6, zz + 1], [cx + 14.5, b.h + 1.6, zz + 1]], SNOW, L.snow); g.quad([[cx, b.h + 5.6, zz - 4.75], [cx - 14.5, b.h + 1.6, zz - 4.75], [cx - 14.5, b.h + 1.6, zz + 1], [cx, b.h + 5.6, zz + 1]], SNOW, L.snow); }
  else if (/Brandt/.test(name)) { const N = 14, w = o.b1 - o.b0; for (let i = 0; i < N; i++) { const t = i / N, u = (i + 1) / N, f = s => b.h - .6 + Math.sin(s * Math.PI) * 6, P = (a, y, c) => [a * o.ux - c * o.uz, y, a * o.uz + c * o.ux]; g.quad([P(o.a0, f(t), o.b0 + w * t), P(o.a0, f(u), o.b0 + w * u), P(o.a1, f(u), o.b0 + w * u), P(o.a1, f(t), o.b0 + w * t)], SNOW, L.snow); } }
  else if (/Rosary/.test(name)) { for (const s of [-1, 1]) { const l = (o.a1 - o.a0) > (o.b1 - o.b0), a = l ? o.a0 + 4 : am + s * (o.a1 - o.a0) * .33, c = l ? bm + s * (o.b1 - o.b0) * .33 : o.b0 + 4, x = a * o.ux - c * o.uz, z = a * o.uz + c * o.ux; g.box(x, z, 6.5, 6.5, 0, 27, Math.atan2(-o.uz, o.ux), lin('#b98a68'), L.brick, SNOW, L.snow); g.cyl(x, z, 4.2, .1, 27, 40, lin('#5f7f78'), L.plain, 8); } }
}
// ---------- signs
const PAL = [['#b3202a', '#fff'], ['#14532d', '#fff8e1'], ['#0f3d73', '#fff'], ['#f3c614', '#1c1a12'], ['#fbf7ee', '#a3221f'], ['#22252b', '#ffd76a'], ['#7a1f4b', '#ffe9c9'], ['#0d6e6e', '#fff'], ['#e4571e', '#fff'], ['#f6f3ea', '#173a5e']];
const CTX = { L, lin, SNOW, WHITE, DARK, STONE, dome, pip, hash }, named = (g, b) => { const o = obb(b.p); if (!o) return false; const n = [g.p.length, g.n.length, g.c.length, g.t.length, g.i.length]; try { return buildLandmark(g, b, o, CTX); } catch (e) { console.warn('landmark', b.name, e); g.p.length = n[0]; g.n.length = n[1]; g.c.length = n[2]; g.t.length = n[3]; g.i.length = n[4]; return false; } };
// A ploughed curb is dirtier on the road side. Each slice is keyed to its
// distance along the street, so banks meet even across streamed tile edges.
const BANK_OFFSETS = [-.6, -.22, .12, .69], BANK_HEIGHTS = [0, .78, 1, 0];
const BANK_COLORS = [lin('#b1a99f'), lin('#dbd9d5'), SNOW, lin('#e4e8ec')];
// At a tight bend the inside edge can double back. Taper both ends of the gap.
function curbFolds(a, b, width) {
  const x = b.x - a.x, z = b.z - a.z;
  const advance = Math.min(x * a.dx + z * a.dz, x * b.dx + z * b.dz);
  const turn = Math.abs(a.dx * b.dz - a.dz * b.dx);
  return advance <= (width / 2 + 1.5) * turn;
}

function snowbank(g, e, s, side, A, B, zones) {
  const seed = e.id * 1.7 + side;
  const height = (q, t) => {
    if (q.clear) return 0;
    // Leave a shovelled path from the road to each stall and its customers.
    const curb = (e.w / 2 + .38) * side;
    for (const [x, z, radius] of zones) {
      if (Math.hypot(q.x - q.dz * curb - x, q.z + q.dx * curb - z) < radius + 2.8) return 0;
    }
    const drift = hash(seed, t / 4);
    return drift < .22 ? 0 : .085 + .2 * drift;
  };
  const h0 = height(A, s), h1 = height(B, s + 4);
  if (!h0 && !h1) return;

  const slice = (q, t, h) => {
    const nx = -q.dz * side, nz = q.dx * side;
    const width = (.84 + hash(seed, t / 4, 2) * .38) * (h ? 1 : .45); // banks taper off to a point
    const curb = e.w / 2 + .38 + (hash(seed, t / 4, 3) - .5) * .22;
    for (let i = 0; i < 4; i++) {
      const r = curb + BANK_OFFSETS[i] * width;
      const a = Math.max(0, i - 1), b = Math.min(3, i + 1);
      const slope = (BANK_HEIGHTS[a] - BANK_HEIGHTS[b]) * h / ((BANK_OFFSETS[b] - BANK_OFFSETS[a]) * width);
      const inv = 1 / Math.hypot(1, slope);
      g.v(q.x + nx * r, h ? h * BANK_HEIGHTS[i] - .05 : -.07, q.z + nz * r,
        nx * slope * inv, inv, nz * slope * inv, BANK_COLORS[i], r / 2, t / 2, L.snow);
    }
  };
  const first = g.p.length / 3;
  slice(A, s, h0);
  slice(B, s + 4, h1);
  for (let i = 0; i < 3; i++) {
    const a = first + i, b = a + 4;
    // The lateral axis flips across the road. Keep both strips facing up.
    if (side > 0) g.i.push(a, a + 1, b, b, a + 1, b + 1);
    else g.i.push(a, b, a + 1, b, b + 1, a + 1);
  }
}

export class City {
  constructor(M, U, opt) {
    this.M = M; this.U = U; this.group = new THREE.Group();
    this.zones = opt.zones || [];
    this.groundU = { qual: { value: (opt.view || 900) > 900 ? 1 : (opt.view || 900) > 600 ? .5 : 0 } };
    this.detail = (opt.view || 900) > 850 ? 2 : (opt.view || 900) > 600 ? 1 : 0;
    this.ground = new Ground(M, U, opt, this.groundU); this.group.add(this.ground.group); this.walls = opt.walls; this.mat = facadeMaterial(opt.aniso, U); this.mat.shadowSide = THREE.FrontSide;
    this.tiles = new Map(); this.queue = []; const T = new Map(), pend = new Map(), self = this; const tk = (x, z) => Math.floor(x / TILE) + ',' + Math.floor(z / TILE); const at = k => { let t = T.get(k); if (!t) T.set(k, t = { b: [], e: [], s: [] }); return t; }; this.T = { has: k => T.has(k) || pend.has(k) || !!M.outer.b[k] || !!M.outer.s[k], get: k => { self.grow(k); return T.get(k); } }; this.at = at; this.pend = pend; const far = new GB();
    for (const b of M.blds) { if (b.name === 'Sasktel') b.h = 50.7; if (b.h > 26 || /Legislative/.test(b.name)) { const r = hash(b.x, b.z), r2 = hash(b.z, b.x, 3); if (named(far, b)) continue; block(far, b, r, r2, b.name, null); if (/Legislative|Brandt|Rosary/.test(b.name)) { const big = M.blds.filter(q => q.n === b.n).every(q => q.r <= b.r); if (big) landmark(far, b, b.name); } } else at(tk(b.x, b.z)).b.push(b); }
    const fm = new THREE.Mesh(far.geo(), this.mat); fm.castShadow = fm.receiveShadow = true; leanGeo(fm.geometry); this.group.add(fm);
    for (const e of M.edges) if (e.c <= 3) { let l = ''; for (let s = 0; s <= e.len + 19; s += 20) { const q = sampleEdge(e, s), k = tk(q.x, q.z); if (k !== l) { l = k; let a = pend.get(k); if (!a) pend.set(k, a = []); if (a.at(-1) !== e) a.push(e); } } }
    for (const s of M.signs) at(tk(s[0] / 10, s[1] / 10)).s.push(s);
    this.signMat = []; this.view = opt.view || 900; this.gu = opt.gu || {}; this.jobs = []; this.tileMeta = new Map(); this.banks = new Set();
  }
  // Unpacks a tile the first time anything asks for it: road pieces, and outside the middle also buildings with their walls
  grow(k) {
    const M = this.M, E = this.pend.get(k), B = M.outer.b[k]; if (E) { this.pend.delete(k); const t = this.at(k), q = {}, [i, j] = k.split(',').map(Number); for (const e of E) for (let s = 0; s < e.len; s += 4) { sampleEdge(e, s + .01, q); if (Math.floor(q.x / TILE) === i && Math.floor(q.z / TILE) === j) t.e.push([e, s]); } }
    if (B) { delete M.outer.b[k]; const t = this.at(k); for (const raw of B) { const b = mkBld(raw, M.blds.length, M.names); M.blds.push(b); this.walls?.house(b); t.b.push(b); } }
  }
  bankY() { const s = SZ.sno.value; return s > .995 ? 1 : Math.max(0, (s - .7) / .3) * .9; }
  melt() { const y = this.bankY(); if (y === this.bankH) return; this.bankH = y; for (const m of this.banks) { m.scale.y = y; m.visible = y > .02; } }
  build(k) {
    const d = this.T.get(k), G = new THREE.Group(); if (!d) return G; const g = new GB(), meta = this.detail >= 2 ? { plumes: [], bulbs: [] } : null;
    for (const b of d.b) { const r = hash(b.x, b.z), r2 = hash(b.z, b.x, 3); if (b.k === 0) house(g, b, r, r2, this.detail >= 1 ? (meta || { plumes: [], bulbs: [] }) : null); else if (b.k === 1) { const p = b.p, n = p.length / 2, c = HC[Math.floor(r * HC.length)]; for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.wall(p[i * 2], p[i * 2 + 1], p[j * 2], p[j * 2 + 1], 0, b.h, c, L.plain, 3, 3); } const o = obb(p); if (o) { const P = (a, h, q) => [a * o.ux - q * o.uz, h, a * o.uz + q * o.ux], m = (o.b0 + o.b1) / 2, e = .25, H = b.h + .9; g.quad([P(o.a0 - e, b.h, o.b1 + e), P(o.a1 + e, b.h, o.b1 + e), P(o.a1 + e, H, m), P(o.a0 - e, H, m)], SNOW, L.snow); g.quad([P(o.a1 + e, b.h, o.b0 - e), P(o.a0 - e, b.h, o.b0 - e), P(o.a0 - e, H, m), P(o.a1 + e, H, m)], SNOW, L.snow); g.quad([P(o.a0, b.h, o.b0), P(o.a0, b.h, o.b1), P(o.a0, H, m)], c, L.plain); g.quad([P(o.a1, b.h, o.b1), P(o.a1, b.h, o.b0), P(o.a1, H, m)], c, L.plain); } } else if (!named(g, b)) { block(g, b, r, r2, b.name, this.detail >= 2 ? meta : null); landmark(g, b, b.name); } }
    const [tx, tz] = k.split(',').map(Number);
    const cx = (tx + .5) * TILE, cz = (tz + .5) * TILE;
    // Include adjacent curbs whose centreline belongs to this tile.
    const zones = this.zones.filter(([x, z, r]) => Math.max(Math.abs(x - cx), Math.abs(z - cz)) < TILE / 2 + r + 32);
    const A = {}, B = {}, neighbor = {}, bk = new GB();
    for (const [e, s] of d.e) {
      const start = (this.M.nr[e.a] || 0) + 6, end = e.len - (this.M.nr[e.b] || 0) - 6;
      if (s < start || s + 4 > end) continue;
      sampleEdge(e, s, A);
      sampleEdge(e, s + 4, B);
      if (curbFolds(A, B, e.w)) continue;
      A.clear = s - 4 < start || curbFolds(sampleEdge(e, s - 4, neighbor), A, e.w);
      B.clear = s + 8 > end || curbFolds(B, sampleEdge(e, s + 8, neighbor), e.w);
      for (const side of [-1, 1]) snowbank(bk, e, s, side, A, B, zones);
    }
    if (bk.i.length) { const m = new THREE.Mesh(bk.geo(), this.mat); m.receiveShadow = true; m.scale.y = this.bankY(); m.visible = m.scale.y > .02; m.userData.bank = 1; this.banks.add(m); G.add(m); }
    if (g.i.length) { const m = new THREE.Mesh(g.geo(), this.mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; leanGeo(m.geometry); G.add(m); }
    if (d.s.length) G.add(this.signs(d.s));
    this.tileMeta.set(k, meta);
    return G;
  }
  signs(list) { // one canvas atlas per tile
    const cols = list.length > 12 ? 2 : 1, rows = Math.ceil(list.length / cols), W = 512 * cols, rh = 80, H = rows * rh, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), p = [], n = [], uv = [], ix = [];
    list.forEach((s, i) => { const nm = this.M.names[s[5]], gu = this.gu[nm], w = s[3] / 10, h = gu ? .95 : .74, X = (i % cols) * 512, Y = Math.floor(i / cols) * rh, st = /^sasktel$/i.test(nm), q = Math.floor(hash(s[0], s[1]) * PAL.length), [bg, fg] = st ? ['#ffffff', '#c9d1d8'] : PAL[q]; const pw = Math.min(508, w / h * rh); x.fillStyle = bg; x.fillRect(X, Y, 512, rh); x.strokeStyle = fg; x.globalAlpha = .5; x.lineWidth = 2; x.strokeRect(X + 5, Y + 5, 502, rh - 10); x.globalAlpha = 1; x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; const sx = 508 / pw; const put = (t, y, sz, wt) => { x.save(); x.translate(X + 256, y); x.scale(sx, 1); x.font = `${wt} ${sz}px "Baloo Bhai 2",sans-serif`; const m = x.measureText(t).width; if (m > pw - 26) x.scale((pw - 26) / m, 1); x.fillText(t, 0, 0); x.restore(); }; if (st) { x.save(); x.translate(X + 256, Y + rh / 2); x.scale(sx, 1); saskTel(x, 0, 0, Math.min(pw - 30, 330)); x.restore(); } else if (gu) { put(gu, Y + 28, 40, 700); put(nm, Y + 61, 23, 600); } else put(nm, Y + 43, 42, 700);
      const a = s[2] / 1000, nx = Math.sin(a), nz = Math.cos(a), rx = nz, rz = -nx, cx = s[0] / 10 + nx * .32, cz = s[1] / 10 + nz * .32, y = s[4] / 10 + .15; const o = p.length / 3; for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(cx + rx * u * w / 2, y + v * h, cz + rz * u * w / 2); n.push(nx, 0, nz); uv.push((X + 256 + u * 256) / W, 1 - (Y + (1 - v) * rh) / H); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); });
    const t = leanTex(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, roughness: .5 }); m.emissiveIntensity = .08 + this.U.night.value * 1.1; this.signMat.push(m); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const M = new THREE.Mesh(g, m); M.userData.sign = m; return M; }
  update(x, z, budget = 1, vx = 0, vz = 0) { this.gN = (this.gN || 0) + 1; if (this.gN % 5 === 1 || budget > 1) this.ground.update(x, z, this.view > 1300 ? 3600 : this.view * 1.4 + 500); const cx = Math.floor(x / TILE), cz = Math.floor(z / TILE), R = Math.ceil(this.view / TILE); if (this.lx !== cx || this.lz !== cz || this.lv !== this.view) { this.lx = cx; this.lz = cz; this.lv = this.view; this.groundU.qual.value = this.view > 900 ? 1 : this.view > 600 ? .5 : 0; this.queue = []; for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) { const k = (cx + i) + ',' + (cz + j), d = Math.hypot(i, j); if (d < 2.3) this.grow(k); if (d <= R + .3 && !this.tiles.has(k) && this.T.has(k)) this.queue.push([d, k]); } this.queue.sort((a, b) => a[0] - b[0]);
      for (const [k, t] of this.tiles) { const [i, j] = k.split(',').map(Number); if (Math.hypot(i - cx, j - cz) > R + 1.6) { this.group.remove(t); t.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.userData.bank) this.banks.delete(o); if (o.userData.sign) { o.material.map.dispose(); o.material.dispose(); this.signMat.splice(this.signMat.indexOf(o.material), 1); } }); this.tiles.delete(k); this.tileMeta.delete(k); } } }
    // nearest tiles first, leaning towards where you are heading; anything close by is never left waiting
    if (this.queue.length > 1 && (this.qn = (this.qn || 0) + 1) % 8 === 0) { const px = (x + vx * 2.5) / TILE - .5, pz = (z + vz * 2.5) / TILE - .5; for (const q of this.queue) { const [i, j] = q[1].split(',').map(Number); q[0] = Math.hypot(i - px, j - pz); } this.queue.sort((a, b) => a[0] - b[0]); if (this.queue[0][0] < 1.6) budget++; }
    while (budget-- > 0 && this.queue.length) { const [, k] = this.queue.shift(); const t = this.build(k); this.tiles.set(k, t); this.group.add(t); } return this.queue.length; }
  night(v) { for (const m of this.signMat) m.emissiveIntensity = .08 + v * 1.1; }
}
