// Regina from OpenStreetMap: ground, roads, buildings, storefront signs, snow, streamed in tiles.
import { brandFor, drawCabinet } from './brands.js';
import { roadTextures } from './roadtex.js';
import { LEAN, leanGeo, leanTex } from './lean.js';
import { LITE } from './power.js';
import { SZ, SNOW_GLSL } from './season.js';
import { buildLandmark, HEIGHT } from './landmarks.js';
import * as THREE from 'three';
import { LAMP_GLSL } from './lights.js';
import { L, facadeMaterial } from './citytex.js';
import { Lod, cellFor } from './blocklod.js';
import { Feed } from './feed.js';
import helperUrl from './blockwork.js?worker&url';
import { SCAN_GLSL, scanUniforms } from './scans.js';
import { styled, grid } from './glazing.js';
import { entrance, wallWithDoor, footAndBelt } from './entrance.js';
import { frontPlan, porchKind, veranda, garageFrame } from './houses.js';
import { addIcicleRow, addWindowRelief, addFireEscape, addDownpipe, addRoofClutter, addHouseDetails, addWallDetails, addSkylinePlant, roofDeck, dressWall, capColour, addOfficeFrame, inKit } from './facade.js';
import { facadeKit, kitDrop, kitUpdate } from './facadekit.js';
import { FarCity } from './farcity.js';
import { huskRound } from './husk.js';
import { GroundPool } from './groundpool.js';
import { lookAt, heightOf, read, siding, brick, roofHue } from './looks.js';
export const TILE = 250;
export const hash = (x, z, k = 0) => { const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
const undelta = a => { const n = a.length / 2, o = new Float32Array(a.length); let x = 0, z = 0; for (let i = 0; i < n; i++) { x += a[i * 2]; z += a[i * 2 + 1]; o[i * 2] = x / 10; o[i * 2 + 1] = z / 10; } return o; };
const mkBld = (b, i, names) => { const p = undelta(b[4]); let x = 0, z = 0, r = 0; const n = p.length / 2; for (let k = 0; k < n; k++) { x += p[k * 2] / n; z += p[k * 2 + 1] / n; } for (let k = 0; k < n; k++) r = Math.max(r, Math.hypot(p[k * 2] - x, p[k * 2 + 1] - z)); return { i, k: b[0], h: heightOf(lookAt(i), b[1] / 10), f: b[2], n: b[3], name: b[3] >= 0 ? names[b[3]] : '', p, x, z, r, look: lookAt(i) }; };
const outerId = k => { const [i, j] = k.split(',').map(Number); return 1e5 + ((i + 64) * 128 + j + 64) * 1000; }; // the same number for a house whichever way you came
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
// is the kerb on side sd (1 right, -1 left, seen along the road) the inside of a sharp bend here? Nobody parks there: cars going round it would cut through
const BD = {};
export const insideBend = (e, s, q, sd) => { for (const r of [-9, -4.5, 4.5, 9]) { sampleEdge(e, s + r, BD); if ((BD.dz * q.dx - BD.dx * q.dz) * sd * Math.sign(r) > .39) return true; } return false; };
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
// Ploughed snow: the scanned wind crust for relief, road grit speckled into the dirty side
export function bankMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86 });
  m.onBeforeCompile = sh => {
    scanUniforms(sh);
    sh.vertexShader = 'varying vec3 vBw,vBn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBw=(modelMatrix*vec4(position,1.)).xyz; vBn=normal;');
    sh.fragmentShader = 'varying vec3 vBw,vBn;\n' + SCAN_GLSL + `
      float bh(vec3 a){a=fract(a*.1031);a+=dot(a,a.zyx+31.32);return fract((a.x+a.y)*a.z);}
      float bv(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(bh(i),bh(i+vec3(1,0,0)),f.x),mix(bh(i+vec3(0,1,0)),bh(i+vec3(1,1,0)),f.x),f.y),mix(mix(bh(i+vec3(0,0,1)),bh(i+vec3(1,0,1)),f.x),mix(bh(i+vec3(0,1,1)),bh(i+1.),f.x),f.y),f.z);}\n` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 bp=vBw.xz+vBw.y*vec2(.7,-.6); vec3 q=vBw; float bd=distance(vBw.xz,cameraPosition.xz), bnear=1.-smoothstep(18.,50.,bd);
        float dirt=clamp((.80-dot(vColor.rgb,vec3(.333)))*1.6,0.,1.);
        diffuseColor.rgb*=mix(vec3(1.),clamp(scD(bp/1.3,1),vec3(.6),vec3(1.3)),.8*bnear)*(.84+.32*bv(q*8.));
        float grit=smoothstep(.66,.82,bv(q*27.)*.6+bv(q*11.+4.)*.4);
        diffuseColor.rgb*=1.-grit*(.16+.50*dirt)*bnear;
        diffuseColor.rgb*=mix(1.,.78+.44*bv(q*2.3),dirt);
        // road spray soaks the lower flank brown, fading out before the ground-level skirt so tapered ends never leave hard dark wedges
        float skirt=smoothstep(-.01,.065,vBw.y+(bv(q*4.3)-.5)*.05);
        float foot=smoothstep(.05,.42,dirt)*(1.-smoothstep(.05,.20,vBw.y+(bv(q*3.1)-.5)*.20+(bv(q*13.)-.5)*.08))*skirt;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.175,.148)*(.62+.76*bv(q*19.+2.)),foot*.72);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.065,.060,.056),smoothstep(.70,.88,bv(q*31.+5.))*max(foot,dirt*.30)*bnear*.52);
        // white clods and crust caught higher up
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.71,.73),smoothstep(.56,.74,bv(q*6.5+9.)*.6+bv(q*17.)*.4)*.45*(1.-foot));`)
      .replace('#include <normal_fragment_maps>', `{
        vec2 cr=scN(bp/1.1,1)*.8+(vec2(bv(vBw*9.),bv(vBw*9.+9.))-.5)*.9;
        normal=normalize(normal+(viewMatrix*vec4(cr.x,0.,-cr.y,0.)).xyz*bnear);
      }`);
  };
  m.customProgramCacheKey = () => 'bank_v5';
  return m;
}
// Snow banks keep every clod near the player and only their outline further off. All the points stay on the graphics chip;
// only which of them are joined changes, so there are no extra draw calls and nothing is made while you move.
const BANK_LOD = [[35, 1, 1], [70, 2, 2], [150, 8, 2], [1e9, 8, 4]]; // [up to metres, row step, column step]
function bankDetail(m, x, z) {
  const geo = m.geometry, ix = geo.index, N = 9, R = LITE ? 5 : 8, vps = (R + 1) * N, per = R * (N - 1) * 6;
  let d = m.userData.cut;
  if (!d) {
    const n = ix.array.length / per, P = geo.attributes.position.array, at = new Float32Array(n * 2), side = new Uint8Array(n);
    for (let s = 0; s < n; s++) { const c = (s * vps + (R >> 1) * N + 4) * 3; at[s * 2] = P[c]; at[s * 2 + 1] = P[c + 2]; side[s] = ix.array[s * per + 1] === s * vps + 1; }
    d = m.userData.cut = { n, at, side, level: new Uint8Array(n).fill(255) }; ix.setUsage(THREE.DynamicDrawUsage);
  }
  let changed = false;
  for (let s = 0; s < d.n; s++) {
    const q = Math.hypot(d.at[s * 2] - x, d.at[s * 2 + 1] - z); let l = 0; while (q > BANK_LOD[l][0]) l++;
    if (l !== d.level[s]) { d.level[s] = l; changed = true; }
  }
  if (!changed) return;
  const A = ix.array; let o = 0;
  for (let s = 0; s < d.n; s++) {
    const [, rs, cs] = BANK_LOD[d.level[s]];
    for (let r = 0; r < R; r += rs) for (let i = 0; i < N - 1; i += cs) {
      const q = s * vps + r * N + i, w = q + Math.min(rs, R - r) * N;
      if (d.side[s]) { A[o++] = q; A[o++] = q + cs; A[o++] = w; A[o++] = w; A[o++] = q + cs; A[o++] = w + cs; }
      else { A[o++] = q; A[o++] = w; A[o++] = q + cs; A[o++] = w; A[o++] = w + cs; A[o++] = q + cs; }
    }
  }
  geo.setDrawRange(0, o); ix.clearUpdateRanges(); ix.addUpdateRange(0, o); ix.needsUpdate = true;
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
  const layer = o => { if (!idx.length) return fresh(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const N = new Int8Array(pos.length); for (let i = 1; i < N.length; i += 3) N[i] = 127; g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('a1', new THREE.Float32BufferAttribute(a1, 4)); g.setAttribute('a2', new THREE.Float32BufferAttribute(a2, 4)); const n = idx.length, both = []; for (let i = n - 3; i >= 0; i -= 3) both.push(idx[i], idx[i + 1], idx[i + 2]); for (let i = 0; i < n; i++) both.push(idx[i]); g.setIndex(both); g.setDrawRange(n, n); g.computeBoundingSphere(); g.boundingSphere.radius += 5; leanGeo(g); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = 5 + o * .1; m.userData.layer = o; m.userData.tris = n; m.matrixAutoUpdate = false; m.matrix.makeTranslation(0, -.02, 0); G.add(m); fresh(); };
  const lay = (k, l) => { for (const a of c.areas) if (a.k === k) poly(a.p, l); };
  // a park and the lake inside it often belong to different squares, so each kind has a place of its own in the pile
  lay('p', GL.park); layer(0); lay('f', GL.pitch); lay('k', GL.parking); layer(.3); lay('w', GL.ice);
  for (const r of c.rails) { const n = r.length / 2, q = new Float32Array(n); for (let i = 1; i < n; i++) q[i] = q[i - 1] + Math.hypot(r[i * 2] - r[i * 2 - 2], r[i * 2 + 1] - r[i * 2 - 1]); ribbon(r, q, 1.9, GL.rail, 3.8, 0, 0, 0, 0, q[n - 1]); } layer(.6);
  const f = i => i < 0 ? 0 : M.nr[i] * (M.signals.has(i) ? 1 : -1);
  for (const e of c.edges) if (e.c <= 3) ribbon(e.p, e.cum, e.w / 2 + 2.6, GL.walk, e.w + 5.2, e.rural ? 1000 : 0, 0, f(e.a), f(e.b), e.len);
  for (const i of c.nodes) disc(M.nodes[i * 2], M.nodes[i * 2 + 1], M.nr[i] + 2.6, GL.walk); layer(1);
  for (const k of [5, 4, 3, 2, 1, 0]) for (const e of c.edges) if (e.c === k) ribbon(e.p, e.cum, e.w / 2, k === 5 ? GL.ped : k === 4 ? GL.service : k === 3 ? GL.minor : GL.major, e.w, e.lanes + (e.rural ? 1000 : 0), e.one, f(e.a), f(e.b), e.len); layer(2);
  for (const i of c.nodes) disc(M.nodes[i * 2], M.nodes[i * 2 + 1], M.nr[i] - .3, GL.joint); layer(3); return G;
}
// Streets with no building near along most of their length get gravel shoulders in place of kerbs and pavements.
function outOfTown(M) {
  const C = 64, built = new Set(), add = (x, z) => built.add(Math.floor(x / C) + ',' + Math.floor(z / C));
  for (const b of M.blds) add(b.x ?? b.p[0], b.z ?? b.p[1]);
  for (const k in M.outer.b) for (const raw of M.outer.b[k]) { const p = undelta(raw[4]); add(p[0], p[1]); }
  const near = (x, z) => { const i = Math.floor(x / C), j = Math.floor(z / C); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (built.has((i + a) + ',' + (j + b))) return true; return false; };
  for (const e of M.edges) { const n = e.p.length / 2; let hit = 0, all = 0; for (let i = 1; i < n; i++) { const x = e.p[i * 2 - 2], z = e.p[i * 2 - 1], dx = e.p[i * 2] - x, dz = e.p[i * 2 + 1] - z, m = Math.ceil(Math.hypot(dx, dz) / 40) || 1; for (let k = 0; k <= m; k++) { all++; if (near(x + dx * k / m, z + dz * k / m)) hit++; } } e.rural = hit < all * .3; }
}
class Ground {
  constructor(M, U, opt, gU) { this.M = M; outOfTown(M); const { base, sheet, mat } = groundMats(U, opt, gU, M); this.mat = mat; this.group = new THREE.Group(); this.group.add(base, sheet); const C = this.C = new Map(), at = (x, z, b) => { const k = Math.floor(x / GC) + ',' + Math.floor(z / GC); let c = C.get(k); if (!c) C.set(k, c = { areas: [], rails: [], edges: [], nodes: [], bb: [1e9, 1e9, -1e9, -1e9], g: null }); if (b) { c.bb[0] = Math.min(c.bb[0], b[0]); c.bb[1] = Math.min(c.bb[1], b[1]); c.bb[2] = Math.max(c.bb[2], b[2]); c.bb[3] = Math.max(c.bb[3], b[3]); } return c; }, mid = b => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
    for (const a of M.areas) { const b = boxOf(a); at(...mid(b), b).areas.push(a); } for (const l of M.rails) for (const r of pieces(l)) { const b = boxOf({ p: r }); at(...mid(b), b).rails.push(r); } for (const e of M.edges) { const b = boxOf(e); at(...mid(b), b).edges.push(e); } M.nr.forEach((r, i) => { if (r) { const x = M.nodes[i * 2], z = M.nodes[i * 2 + 1]; at(x, z, [x - 9, z - 9, x + 9, z + 9]).nodes.push(i); } }); this.list = [...C.values()]; }
  update(x, z, R) { // one new square per call, nearest first; everything within 500 m is there at once
    let best = null, bd = R; for (const c of this.list) { const b = c.bb, d = Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3])); if (c.g) { if (d > R + 500) { if (c.g.isGroup) { this.group.remove(c.g); for (const m of c.g.children) m.geometry.dispose(); } else this.pool.drop(c.g); c.g = null; } } else if (d < 500) this.put(c); else if (d < bd) { bd = d; best = c; } } if (best) this.put(best); return !!best; }
  // The layers lie on top of each other, two or three deep under a road, and the graphics chip shades every one of them.
  // Where the picture has a stencil (the main view) they are drawn top first and each pixel is shaded once: a pixel that is
  // taken is skipped before its shader runs. Elsewhere (the mirror, phones) they are painted bottom up as before. Each
  // layer's triangles are listed both ways, so the same one wins either way.
  front(on) {
    const [base] = this.group.children; this.mat.stencilWrite = base.material.stencilWrite = on; base.renderOrder = on ? 5.4 : 4.9; if (this.pool) return this.pool.front(on);
    for (const g of this.group.children) if (!g.isMesh) for (const m of g.children) { const { layer, tris } = m.userData; m.renderOrder = on ? 5.3 - layer * .1 : 5 + layer * .1; m.geometry.drawRange.start = on ? 0 : tris; }
  }
  put(c) { c.g = groundPart(this.M, c, this.mat); if (this.pool) c.g = this.pool.put(c.g); else this.group.add(c.g); }
  // all squares in shared buffers, one draw a layer (groundpool.js)
  share(renderer) { if (LEAN || this.pool || !renderer.extensions.has('WEBGL_multi_draw')) return; this.pool = new GroundPool(this.group, this.mat); for (const c of this.list) if (c.g) { this.group.remove(c.g); const g = c.g; c.g = this.pool.put(g); for (const m of g.children) m.geometry.dispose(); } }
}
// Where the ground is paved right up to the walls: a small picture of the city, light near shops and towers.
let TOWN = null;
export const paved = (x, z) => { if (!TOWN) return false; const { d, w, h, C, x0, z0 } = TOWN, i = Math.floor((x - x0) / C), j = Math.floor((z - z0) / C); return i >= 0 && j >= 0 && i < w && j < h && d[j * w + i] > 118; };
function townMap(M) {
  const C = LEAN ? 12 : 6, R = 15, P = M.places.cornwall || { x: 0, z: 0 }, L0 = []; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  const take = (k, bb, name) => { const mx = (bb[0] + bb[2]) / 2, mz = (bb[1] + bb[3]) / 2, core = Math.abs(mx - P.x) < 720 && Math.abs(mz - P.z) < 620; if (!(k === 2 || k === 4 || core && k > 1) || /Legislat|Rosary|Museum|^Government House|College Building|Darke|Mackenzie|Archer|First Nations|Science Centre|IMAX|Arts Centre/i.test(name || '')) return; L0.push([bb, core ? R + 8 : R]); x0 = Math.min(x0, bb[0]); z0 = Math.min(z0, bb[1]); x1 = Math.max(x1, bb[2]); z1 = Math.max(z1, bb[3]); };
  for (const b of M.blds) take(b.k, boxOf(b), b.name); for (const k in M.outer.b) for (const raw of M.outer.b[k]) if (raw[0] === 2 || raw[0] === 4) take(raw[0], boxOf({ p: undelta(raw[4]) }));
  x0 -= 60; z0 -= 60; const w = Math.min(4096, Math.ceil((x1 + 60 - x0) / C)), h = Math.min(4096, Math.ceil((z1 + 60 - z0) / C)), d = new Uint8Array(w * h);
  for (const [b, r] of L0) for (let j = Math.max(0, Math.floor((b[1] - r - z0) / C)); j <= Math.min(h - 1, (b[3] + r - z0) / C); j++) for (let i = Math.max(0, Math.floor((b[0] - r - x0) / C)); i <= Math.min(w - 1, (b[2] + r - x0) / C); i++) { const x = x0 + (i + .5) * C, z = z0 + (j + .5) * C, q = Math.max(b[0] - x, x - b[2], b[1] - z, z - b[3], 0), v = 255 * Math.max(0, Math.min(1, 1 - (q - r + 7) / 8)); if (v > d[j * w + i]) d[j * w + i] = v; }
  TOWN = { d, w, h, C, x0, z0 }; const t = new THREE.DataTexture(d, w, h, THREE.RedFormat); t.unpackAlignment = 1; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return { t, box: new THREE.Vector4(x0, z0, 1 / (w * C), 1 / (h * C)) };
}
function groundMats(U, opt, gU, M) {
  const town = townMap(M);
  const road = roadTextures(opt.aniso);
  const noise = noiseTex(); noise.anisotropy = 2; // low frequency masks, not the scanned stone normals
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: .92, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 });
  const inject = base => sh => {
    scanUniforms(sh);
    Object.assign(sh.uniforms, {
      tN: { value: noise }, tGrit: { value: road.grit }, tWear: { value: road.wear },
      uWake: U.wake || { value: Array.from({ length: 4 }, () => new THREE.Vector4()) },
      uSnow: U.snow, uSno: SZ.sno, uGA: SZ.gA, uGB: SZ.gB, uLit: SZ.lit,
      uWet: U.wet, uPool: U.pool, tTown: { value: town.t }, uTown: { value: town.box },
      tTrack: (U.tTrack ||= { value: null }),
      uTrack: (U.uTrack ||= { value: new THREE.Vector4(0, 0, 1 / 64, 32) }),
      uTrackOn: (U.uTrackOn ||= { value: 0 }),
      uTime: U.time || { value: 0 },
      uSun: U.sunDir || { value: new THREE.Vector3(0, 1, 0) },
      uNight: U.night,
      uQual: gU.qual,
      uCarP: U.carP || { value: Array.from({ length: 8 }, () => new THREE.Vector4()) },
      uLP: U.lampP, uLC: U.lampC, uLN: U.lampN, uCarW: U.carW, uRain: U.rain,
      uCarC: U.carC || { value: Array.from({ length: 8 }, () => new THREE.Vector4()) },
      uGarba: (U.garba ||= { value: new THREE.Vector3(1e6, 1e6, 0) }),
      uTruck: (U.truck ||= { value: new THREE.Vector3(1e6, 1e6, 0) }),
    });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${base ? '' : 'attribute vec4 a1,a2; varying vec4 v1,v2;'} varying vec2 vW;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${base ? '' : 'v1=a1;v2=a2;'} vW=(modelMatrix*vec4(position,1.)).xz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
${base ? 'vec4 v1=vec4(-1.);vec4 v2=vec4(0.);' : 'varying vec4 v1,v2;'}
varying vec2 vW;
uniform sampler2D tN,tGrit,tWear;
float gSpec,gGrain;
#define SOAK(x) mix(x,1.,uSoak)
float uSoak,gWl,gTw,gTP,gTF,gTR; uniform float uPool; uniform sampler2D tTown; uniform vec4 uTown;
uniform sampler2D tTrack; uniform vec4 uTrack; uniform float uTrackOn;
uniform vec4 uWake[4];
uniform float uSnow,uWet,uTime,uNight,uQual,uSno,uLit;
uniform vec3 uGA,uGB;
${SNOW_GLSL}
uniform vec3 uSun;
uniform vec3 uGarba;
uniform vec3 uTruck;
uniform vec4 uCarP[8],uCarC[8];
${LAMP_GLSL}
${SCAN_GLSL}
float hl0(float l,bool hd){ return hd?l*.97:-l*.98; }
bool carriage;
float gR,gSnow,gWet,gPud,gIce,gLake,gLakeD,gPaint,gMetal,gFar,gDCam;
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
vec2 h22g(vec2 p){vec3 a=fract(p.xyx*vec3(123.34,234.34,345.65));a+=dot(a,a+34.45);return fract(vec2(a.x*a.y,a.y*a.z));}
float crackLine(float d,float hw){
  float f=pixelFootprint;
  return (1.-smoothstep(max(0.,hw-f*.35),hw+f*1.15,abs(d)))*clamp(hw/max(hw,f*.65),0.,1.);
}
float alligCrack(vec2 p){
  vec2 c=floor(p), f=fract(p); float d1=8., d2=8.;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 g=vec2(float(i),float(j)), o=.15+.70*h22g(c+g);
    vec2 r=g+o-f; float d=dot(r,r);
    if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;
  }
  return (sqrt(d2)-sqrt(d1))*.5;
}
// Stencil 7-segment glyph for worn-off parking stall numbers
float segDigit(vec2 p,int n){
  float b=1e5;
  bool s0=(n!=1&&n!=4), s1=(n!=1&&n!=2&&n!=3&&n!=7), s2=(n!=5&&n!=6), s3=(n!=0&&n!=1&&n!=7), s4=(n==0||n==2||n==6||n==8), s5=(n!=2), s6=(n!=1&&n!=4&&n!=7);
  if(s0) b=min(b,max(abs(p.x)-.24,abs(p.y-.42)-.055));
  if(s3) b=min(b,max(abs(p.x)-.24,abs(p.y)-.055));
  if(s6) b=min(b,max(abs(p.x)-.24,abs(p.y+.42)-.055));
  if(s1) b=min(b,max(abs(p.x+.24)-.055,abs(p.y-.21)-.21));
  if(s2) b=min(b,max(abs(p.x-.24)-.055,abs(p.y-.21)-.21));
  if(s4) b=min(b,max(abs(p.x+.24)-.055,abs(p.y+.21)-.21));
  if(s5) b=min(b,max(abs(p.x-.24)-.055,abs(p.y+.21)-.21));
  return 1.-smoothstep(0.,.035+pixelFootprint*1.2,b);
}
// Winter boots: one walker's old half-filled prints along a line. a = metres along, b = metres across. Returns print-space offset and distance (<1 inside).
vec3 bootTrail(float a,float b){
  float id=floor(a/.72), h=h21g(vec2(id,7.3)), h2=h21g(vec2(id,19.1)), h3=h21g(vec2(id,31.7));
  if(h3<.16) return vec3(0.,0.,9.); // occasional drifted-over or skipped print
  float sc=.88+h3*.26, sd=mod(id,2.)*2.-1.;
  vec2 q=vec2((fract(a/.72)-.5)*.72-(h-.5)*.22, b-sd*.115-(h2-.5)*.11);
  // slight alternating toe-out rotation
  float cs=.99, sn=sd*.13;
  q=vec2(q.x*cs-q.y*sn, q.x*sn+q.y*cs)/sc;
  return vec3(q, min(length((q-vec2(.05,0.))/vec2(.118,.078)), length((q+vec2(.105,0.))/vec2(.074,.064))));
}
// Scattered small autumn leaves
vec4 fallLeaves(vec2 p,float dens,float fade){
  vec3 col=vec3(0.); float m=0.;
  for(int k=0;k<2;k++){
    float sc=k==0?6.5:10.5;
    vec2 q=p*sc+float(k)*13.7, c=floor(q), f=fract(q)-.5;
    vec2 h=h22g(c+float(k)*31.1); float h3=h21g(c+7.3+float(k)*9.);
    if(h3<dens){
      vec2 d=f-(h-.5)*.48;
      float a=h.x*6.2831, cs=cos(a), sn=sin(a);
      vec2 r=vec2(d.x*cs+d.y*sn,(-d.x*sn+d.y*cs)*1.85);
      float l=1.-smoothstep(.17,.26+pixelFootprint*sc*.6,length(r));
      vec3 lc=h.y<.35?vec3(.34,.18,.03):h.y<.70?vec3(.27,.09,.025):vec3(.16,.09,.032);
      col=mix(col,lc,l); m=max(m,l);
    }
  }
  return vec4(col,m*fade);
}
// rings that rain drops leave on standing water: one drop per cell, a new spot every time
vec2 ring(vec2 p,float t){
  vec2 c=floor(p), f=fract(p)-.5; float h=h21g(c+3.1), k=t+h*7., n=floor(k), a=k-n;
  vec2 o=(vec2(h21g(c+n*1.7),h21g(c+n*2.3+9.))-.5)*.56, d=f-o; float l=length(d)+1e-4, w=(l-a*.40)*34.;
  return d/l*sin(w)*exp(-w*w*.09)*(1.-a)*(1.-a);
}
vec2 pudRip(vec2 p,float t,float pool){
  if(pool<.002 || gDCam>=38. || max(uPool,uRain)<.001) return vec2(0.);
  vec2 q=vec2(sin(p.x*2.1+p.y*.9+t*1.3),cos(p.y*2.4-p.x*.7+t*1.1))*.004;
  if(uRain>.02 && gDCam<34.){
    vec2 g=ring(p*1.95,t*1.85);
    q+=g*.19*min(1.,uRain*1.6)*(1.-smoothstep(12.,34.,gDCam));
  }
  return q*pool;
}`)
      .replace('#include <map_fragment>', `
        vec4 n1=texture2D(tN,vW*.011);
        vec4 n2=texture2D(tN,vW*.087);
        vec4 n3=texture2D(tN,vW*.47);
        // Compute ribbon screen-space derivatives in uniform control flow for brick normals & kerbs
        vec2 suX=dFdx(vec2(v1.z,v1.y)), suY=dFdy(vec2(v1.z,v1.y));
        vec2 wpX=dFdx(vW), wpY=dFdy(vW);
        // Evaluate derivatives before lane-dependent branches and their varying loop bounds.
        pixelFootprint=min(max(length(wpX), length(wpY)), .35)+.008;
        float detSU=suX.x*suY.y-suX.y*suY.x;
        vec2 tS=vec2(1.,0.), tU=vec2(0.,1.);
        if(abs(detSU)>1e-5){
          tS=normalize((wpX*suY.y-wpY*suX.y)/detSU+vec2(1e-5,0.));
          tU=normalize((-wpX*suY.x+wpY*suX.x)/detSU+vec2(0.,1e-5));
        }
        float l=floor(v1.x+.5), u=v1.y, s=v1.z, w=v1.w;
        float big=n1.r*.58+n2.g*.42;
        gDCam=distance(vW,cameraPosition.xz);
        gFar=smoothstep(38.,175.,gDCam);
        float blendFade=1.-smoothstep(.74,.92,gFar);
        float hi=uQual; uSoak=smoothstep(.62,.92,uWet)*.88;
        float dryWinter=smoothstep(.30,.70,uSno)*(1.-smoothstep(.02,.12,max(uRain,uPool)));
        float wetInput=mix(uWet,uWet*.22,dryWinter);
        float pudEnable=max(uRain,uPool)*(1.-dryWinter);
        gWl=max(wetInput,uPool*smoothstep(.525,.60,n1.g*.62+n1.b*.24+n2.r*.14));
        float tw=(l<-.5||l==5.)?smoothstep(.44,.56,texture2D(tTown,(vW-uTown.xy)*uTown.zw).r+(n2.g-.5)*.08)*(1.-smoothstep(0.,.35,uSno)):0.;
        vec2 warp=(n1.rg-.5)*.62;
        gSpec=1.; gGrain=0.; gSnow=1.; gWet=0.; gPud=0.; gIce=0.; gLake=0.; gLakeD=0.; gPaint=0.; gMetal=0.;
        float gKerb=0.; float gTrkSlush=0.;
        // Macro prairie snow drift gradient (alias-free 0.35m finite difference, only 2 extra taps on snowy areas)
        vec2 driftN=vec2(0.);
        carriage=l==7.||l==8.||l==9.;
        float rural=step(999.,v2.x), fromRoad=abs(u)-(w*.5-2.6); // out of town the walk ribbon is a gravel shoulder
        if(uSno>.004 && (l<1.5||l==2.||l==5.||l==6.)){
          float e=.35;
          float dA=n2.r;
          float dX=texture2D(tN,(vW+vec2(e,0.))*.087).r;
          float dZ=texture2D(tN,(vW+vec2(0.,e))*.087).r;
          driftN=vec2(dA-dX,dA-dZ)*(1.-gFar*.75);
        }
        // Anti-tiled Poly Haven snow_02 (0) & wind-packed snow_floor crust (1)
        vec2 sUv1=vW/3.8+warp*.24;
        vec3 sd=vec3(1.); vec2 snN=vec2(0.);
        bool lying=uSno>.004 && !carriage; // ploughed roads use their own salt and slush below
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
        vec3 snowCol=mix(vec3(.77,.775,.79),vec3(.90,.90,.905),driftShade)*driftAO;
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
          { // no lawn is one green: straw where it dried out, deep green where water stands, seen from any distance
            float dry=smoothstep(.45,.62,n1.r*.5+big*.3+n2.g*.2)*(l==1.?.3:1.), lush=smoothstep(.46,.62,n1.g*.6+n3.b*.4)*(1.-dry);
            gc=mix(gc,gc*vec3(1.75,1.28,1.25)+vec3(.018,.013,.004),dry*.75); gc*=mix(vec3(1.),vec3(.72,.88,.70),lush*.7);
          }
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
            pv*=.90+.18*n1.r; // subtle foot traffic
            float pF=n1.g*.60+n1.b*.25+n2.r*.15+(n2.g-.5)*.14;
            float pTh=.66-uSoak*.09, pEw=.014+pixelFootprint*.7;
            float p2=pudEnable*smoothstep(pTh-pEw,pTh+pEw,pF);
            float pRim=pudEnable*smoothstep(pTh-.06,pTh-.004,pF)*(1.-p2);
            float w2=gWl*SOAK(smoothstep(.38,.66,n2.r*.7+n1.b*.3));
            pv*=mix(1.,.44,max(w2*.65,p2*.88))*(1.-pRim*.38);
            gc=mix(gc,pv,tw);
            gcN=mix(gcN,pN*(1.-gFar*.8)*mix(1.,.35,w2)*mix(1.,.06,p2)+pudRip(vW,uTime,p2),tw);
            gTw=tw; gTR=mix(mix(.80,.30,w2),.04,p2); gTP=p2*tw; gTF=w2*tw;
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
          float cover=0.; float rutBias=.5, seal=0.; vec4 gA=vec4(.5), gB=vec4(.5); float stT=0., stM=0.;
          vec3 asp=vec3(.05); vec2 aN=vec2(0.); float aggH=.5; float baseR=.86;
          float kerbH=0., faceEnd=.14; vec2 kerbDir=vec2(0.);
          if(l==3.){
            float open=1.-smoothstep(.35,.62,uSno+(big-.5)*.3);
            if(open<1.){
              // Wascana Lake ice: smooth glassy surface, stress cracks, deep teal-blue tint, NO asphalt normals
              float iceDepth=clamp(n1.g*.65+n2.b*.35,0.,1.);
              vec3 ice=mix(vec3(.19,.34,.45),vec3(.52,.69,.79),iceDepth);
              float c1=1.-smoothstep(0.,.024,abs(texture2D(tN,vW*.031).b-.5));
              float c2=(1.-smoothstep(0.,.018,abs(n2.b-.5)))*.65;
              float crack=clamp(c1*.72+c2*.42,0.,1.);
              asp=mix(ice,vec3(.88,.92,.96),crack*.78);
              cover=smoothstep(.40,.64,big+.04*(n3.r-.5))*.88;
              vec2 iceN=driftN*.22+(n3.rg-.5)*.025;
              if(hi>.25 && gFar<.88) iceN+=sN(vW/5.5+.3,1)*.08*(1.-smoothstep(.68,.88,gFar));
              aN=iceN; baseR=mix(.055,.16,crack*.6+n3.g*.4);
              gIce=1.;
            }
            if(open>.001){
              // In summer/autumn the real lake meshes (src/lake.js) draw the water, waves, bed and wandering shore edge.
              // Keep this flat polygon matte and silt-tinted so its straight edge never punches through as a shiny grey curb.
              vec3 silt=mix(vec3(.052,.046,.033),vec3(.078,.069,.048),clamp(n1.g*.6+n2.r*.4,0.,1.));
              float farLid=smoothstep(1150.,1550.,gDCam);
              vec3 water=mix(silt,vec3(.012,.040,.046),farLid);
              asp=mix(asp,water,open); cover*=1.-open; gIce*=1.-open; gPud=0.; gLake=0.; gLakeD=0.;
              aN=mix(aN,vec2(0.),open); baseR=mix(baseR,.90,open);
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
          else if(l==5. && rural>.5){
            // Gravel shoulder: crushed stone close to the road, thinning into the grass or snow
            if(gDCam<90.) gA=textureGrad(tGrit,vW/.9,wpX/.9,wpY/.9);
            stT=(gA.r-.5)*2.*(1.-smoothstep(40.,90.,gDCam)); aggH=gA.a;
            asp=mix(vec3(.175,.146,.106),vec3(.108,.092,.072),n2.g)*max(.25,1.+stT*1.5+(n3.r-.5)*.7)*(.85+.3*n1.b);
            aN=(gA.gb-.5)*1.8*(1.-gFar*.8); baseR=.97; gSpec=.3;
            float edge=fromRoad+(n3.g-.5)*.7+(n2.r-.5)*.5;
            cover=smoothstep(.2,1.1,edge)*sm; verge=smoothstep(1.1,1.7,edge);
          }
          else if(l==5.){
            // Concrete sidewalk: per-slab tones & micro-tilt, worn edges, corner cracks, gum, bin stains, moss near walls, tactile plates
            vec2 cUv1=vW/2.6+warp*.08;
            vec3 cd=scD(cUv1,4);
            vec2 cN=sN(cUv1,4);
            // sand and aggregate in the concrete, from the road's stone map at a finer size
            if(gDCam<60.) gA=textureGrad(tGrit,ROT1*vW/1.55,ROT1*wpX/1.55,ROT1*wpY/1.55);
            stT=(gA.r-.5)*2.*(1.-smoothstep(32.,60.,gDCam));
            float slabId=floor(s/1.6), sPhase=fract(s/1.6);
            float sj=abs(sPhase-.5);
            float wallD0=w>0.?w*.5-abs(u):1.3;
            float jS=(.5-sj)*1.6, jU=w>0.?wallD0-1.3:9.; // metres to the nearest cross joint and to the one down the middle
            float joint=max(bnd(jS,0.,.014),bnd(jU,0.,.012))*(1.-gFar*.5);
            float hSlab=h21g(vec2(slabId,sign(u)+2.));
            float hSlab2=h21g(vec2(slabId+7.1,sign(u)+5.));
            float wallDist=w>0.?w*.5-abs(u):1.3;
            float edgeAO=w>0.?mix(.82,1.,smoothstep(0.,.45,wallDist)):1.;
            // corners and arrises worn pale
            float wornEdge=(1.-smoothstep(.02,.075,min(jS,abs(jU))))*(.35+.65*smoothstep(.35,.7,n3.r))*(1.-gFar*.7);
            aggH=gA.a;
            float slabAge=fract(hSlab*7.31+hSlab2*3.7+(jU>0.?.37:0.));
            vec3 slabCol=mix(vec3(.170,.167,.160),vec3(.345,.330,.305),smoothstep(0.,1.,slabAge*.7+n2.g*.3))*max(.45,1.+stT*.42);
            // one slab in ten was poured again, one in nine is patched with tar
            slabCol=mix(slabCol,vec3(.40,.385,.355)*(1.+stT*.25),step(.90,slabAge));
            slabCol=mix(slabCol,vec3(.045,.045,.048)*(1.+stT*.8),step(.89,hSlab2)*step(abs(wallD0-.6-hSlab),.34)*step(abs(sPhase-.45),.27));
            slabCol*=mix(clamp(cd,vec3(.55),vec3(1.45)),vec3(1.),gFar*.55)*edgeAO;
            slabCol=mix(slabCol,slabCol*1.22,wornEdge*.6);
            slabCol=mix(slabCol,vec3(.052,.044,.034),joint*.78);
            // hairline cracks across the walk, and dark spills soaked into it
            if(gDCam<40.){
              vec4 wr=textureGrad(tWear,vW/9.3+.31,wpX/9.3,wpY/9.3);
              float wk=max(crackLine(wr.r*.25,.005),crackLine(wr.g*.25-.004,.004)*.6)*(1.-smoothstep(24.,40.,gDCam));
              slabCol*=1.-wk*.66;
            }
            slabCol*=1.-.34*smoothstep(.60,.74,n3.g*.55+n2.r*.45)*(.6+.4*(1.-gFar));
            // Cracked slab corners (~22% of slabs)
            if(hi>.25 && gDCam<28. && w>0.){
              float cProb=step(.78,hSlab);
              float sCorner=sPhase<.5?sPhase*1.6:(1.-sPhase)*1.6;
              float uCorner=hSlab2>.5?wallDist:max(0.,2.6-wallDist);
              float cDiag=sCorner+uCorner-.36-(n3.g-.5)*.06;
              float cCrack=crackLine(cDiag,.009)*cProb*step(sCorner,.40)*step(uCorner,.40)*(1.-smoothstep(16.,28.,gDCam));
              slabCol*=1.-cCrack*.58;
              cN+=(tS+tU)*(cCrack*.45);
            }
            // Chewing gum spots + stains under bins/furniture
            if(hi>.25 && gDCam<18.){
              vec2 gc2=floor(vW*2.3), gf2=fract(vW*2.3)-.5;
              float gh=h21g(gc2+13.7);
              if(gh>.88){
                float gum=1.-smoothstep(.035,.065+pixelFootprint*2.,length(gf2-(h22g(gc2)-.5)*.45));
                vec3 gumCol=gh>.95?vec3(.11,.08,.085):vec3(.025,.025,.027);
                slabCol=mix(slabCol,gumCol,gum*(1.-smoothstep(10.,18.,gDCam))*.85);
              }
            }
            if(w>0.){
              float binCell=step(.72,h21g(vec2(floor(s/8.),sign(u)+9.)));
              float binSpot=binCell*(1.-smoothstep(.15,.55,abs(wallDist-1.95)))*smoothstep(.45,.72,n2.r*.6+n3.b*.4);
              slabCol*=1.-binSpot*.38;
              baseR=mix(.84,.72,aggH);
              baseR=mix(baseR,.54,binSpot);
            } else baseR=mix(.84,.72,aggH);
            // Moss in joints near buildings
            if(w>0. && uSno<.5){
              float nearWall=1.-smoothstep(.15,.95,wallDist);
              float mossMask=nearWall*smoothstep(.05,.65,joint+n3.r*.15)*smoothstep(.38,.66,n2.g*.6+n3.b*.4)*(1.-gFar*.7);
              slabCol=mix(slabCol,mix(vec3(.06,.11,.03),vec3(.11,.16,.045),n3.g),mossMask*.82);
              baseR=mix(baseR,.94,mossMask*.6);
            }
            // Tactile yellow warning plates at signalized crossings
            if(w>5.2 && (v2.y>0. || v2.z>0.)){
              float d0=s-abs(v2.y), d1=v2.w-s-abs(v2.z), inn=min(d0,d1);
              bool sg=d0<d1?v2.y>0.:v2.z>0.;
              float kW=2.6-wallDist; // 0 at kerb, 2.6 at wall
              if(sg && inn>2.55 && inn<3.68 && kW>.05 && kW<.64){
                float px=1.-smoothstep(.45,.47+pixelFootprint,abs(inn-3.12));
                float py=1.-smoothstep(.24,.26+pixelFootprint,abs(kW-.34));
                float plate=px*py;
                if(plate>.01){
                  vec3 tacCol=vec3(.84,.60,.045)*(.88+.22*n3.g);
                  if(hi>.25 && gDCam<16.){
                    vec2 domeF=fract(vec2(inn,kW)*16.67)-.5;
                    float domeD=length(domeF);
                    float dome=1.-smoothstep(.20,.30+pixelFootprint*16.,domeD);
                    float domeFade=1.-smoothstep(8.,16.,gDCam);
                    vec2 dN=-domeF*4.2*dome*domeFade;
                    cN=mix(cN,tS*dN.x+tU*dN.y,plate*.75);
                    tacCol*=1.-dome*.12*domeFade;
                  }
                  slabCol=mix(slabCol,tacCol,plate);
                  baseR=mix(baseR,.52,plate);
                }
              }
            }
            asp=slabCol;
            // a joint is a groove: one side of it faces the sun and one side does not
            vec2 groove=tS*(step(.5,sPhase)*2.-1.)*(1.-smoothstep(.0,.035,jS))+tU*sign(u)*sign(jU)*(1.-smoothstep(.0,.03,abs(jU)));
            aN=(cN*.40+(gA.gb-.5)*.55+tS*(hSlab-.5)*.05+groove*.55*step(.0,w))*(1.-gFar*.8);
            baseR=max(baseR,.82); gSpec=.42;
            // Where walkways meet untouched snow, let wind break up the boundary; thinner near walls!
            float wallThin=w>0.?smoothstep(.05,.95,wallDist):1.;
            float bank = w > 0. ? 1. - smoothstep(.025, .58, wallDist + (n3.r-.5)*.26) : 0.;
            bank=mix(bank,1.-smoothstep(.28,.30+pixelFootprint,wallDist),w>0.?gTw:0.);
            cover=mix(smoothstep(.35,.62,big+.07)*.88*mix(.22,1.,wallThin), 1., bank)*sm; verge=bank;
            // Crisp puddles on sidewalks (never soft pale blobs)
            float pf=n1.r*.56+n2.g*.44+(n3.r-.5)*.05;
            float pTh=.65-uSoak*.10, pEw=.012+pixelFootprint*.7;
            float p2=pudEnable*smoothstep(pTh-pEw,pTh+pEw,pf)*(1.-smoothstep(.05,.30,cover));
            float pRim=pudEnable*smoothstep(pTh-.055,pTh-.004,pf)*(1.-p2)*(1.-smoothstep(.05,.30,cover));
            float w2=max(gWl*SOAK(smoothstep(.38,.68,n2.r*.7+n1.b*.3)),min(1.,uRain*1.5)*(.78+.3*n2.g))*(1.-smoothstep(.15,.72,cover));
            gPud=p2; gWet=w2;
            float wetAgg=(1.-smoothstep(.18,.72,aggH))*w2;
            asp*=mix(1.,.38,max(w2*.92,p2))*(1.-pRim*.32);
            baseR=mix(baseR,mix(.20,.075,wetAgg),w2);
            baseR=mix(baseR,.04,p2);
            aN=aN*mix(1.,.38,w2)*mix(1.,.06,p2)+pudRip(vW,uTime,p2);
          }
          else if(l==10.){
            // Pedestrian brick plaza (red_brick_03 scan 5, aligned to ribbon (s,u) tangent frame)
            vec2 bUv=vec2(s,u)/1.25;
            vec3 bd=scD(bUv,5);
            vec2 bN=sN(bUv,5)*.82*(1.-gFar*.8);
            aN=tS*bN.x+tU*bN.y;
            asp=vec3(.23,.14,.11)*mix(bd,vec3(1.),gFar*.5);
            baseR=mix(.86,.68,clamp(dot(bd,vec3(.333))-.5,0.,1.));
            cover=smoothstep(.50,.76,big)*.58*sm;
            float bw=gWl*(1.-smoothstep(.1,.65,cover))*SOAK(smoothstep(.38,.68,n2.g));
            gWet=bw;
            asp*=mix(1.,.54,bw*.68);
            baseR=mix(baseR,.20,bw*.72);
            aN*=mix(1.,.45,bw);
          }
          else {
            // Asphalt: parking (2), service (6), minor (7), major (8), joint (9). One map of crushed stone, read close by and
            // again much larger (so nothing repeats), and one map of cracks, tar seams and repairs laid along the street.
            bool lane=l==7.||l==8.;
            // chips of 5 to 17 mm, seen as grain within a few paces only; the slow warp hides the small map's repeat
            float nf=1.-smoothstep(5.,10.,gDCam);
            if(nf>0.) gA=textureGrad(tGrit,(vW+(n2.rg-.5)*.3)/1.2,wpX/1.2,wpY/1.2);
            if(gDCam<80.) gB=textureGrad(tGrit,ROT1*vW/10.9+vec2(.17,.59),ROT1*wpX/10.9,ROT1*wpY/10.9);
            stT=(gA.r-.5)*2.*nf; stM=(gB.r-.5)*2.*(1.-smoothstep(50.,80.,gDCam));
            aggH=mix(.5,gA.a,nf); gGrain=stT;
            aN=(gA.gb-.5)*.75*nf;
            // the road was not all laid in one summer
            float lay=h21g(floor(vec2(lane?s/61.+n2.r*.12:vW.x/47.,lane?v2.w*.731:vW.y/53.)));
            asp=vec3(.138,.132,.124)*(.82+.36*lay)*(.84+.32*n1.b+(n2.g-.5)*.34)*max(.28,1.+stT*.8+stM*.22);
            baseR=.90-.20*mix(.25,smoothstep(.55,.95,gA.a),nf);
            vec4 wr=vec4(1.,1.,1.,.5); float wfade=1.-smoothstep(55.,85.,gDCam), patchOn=1.;
            if(gDCam<85.){
              vec2 wUv=vW/16., wX=wpX/16., wY=wpY/16.;
              if(lane){
                float tile=floor(s/16.), hk=h21g(vec2(tile,floor(v2.w*3.7+w))), hm=h21g(vec2(hk*91.,tile+5.));
                vec2 mir=vec2(hm>.5?1.:-1., fract(hm*7.)>.5?1.:-1.);
                wUv=vec2(u*mir.x/16.+hk, s*mir.y/16.); wX=vec2(suX.y*mir.x,suX.x*mir.y)/16.; wY=vec2(suY.y*mir.x,suY.x*mir.y)/16.;
                patchOn=step(.28,fract(hk*13.+hm*3.));
              }
              wr=textureGrad(tWear,wUv,wX,wY);
            }
            float crack=crackLine(wr.r*.25,.007+.007*n3.g)*(.60+.40*smoothstep(.36,.62,n1.g*.62+n2.b*.38))*wfade;
            float seam=crackLine(wr.g*.25,.030+.018*n2.r)*smoothstep(.22,.42,n1.r*.6+n2.g*.4)*wfade;
            float pd=(wr.b-.5)*.5, inP=(1.-smoothstep(-pixelFootprint,pixelFootprint,pd))*patchOn*wfade, pEdge=crackLine(pd,.015)*patchOn*wfade;
            float fresh2=step(wr.a,.4);
            asp*=mix(1.,fresh2>.5?.50-.16*stT:1.42,inP);
            baseR=mix(baseR,fresh2>.5?.72:.93,inP);
            // a crack has a broken lip that catches the light
            asp*=1.+.40*crackLine(wr.r*.25-.024,.012)*(1.-crack)*wfade;
            seal=max(crack,max(seam,pEdge*.85));
            asp=mix(asp,vec3(.0085,.0082,.0085),seal*.94);
            baseR=mix(baseR,.95,crack); baseR=mix(baseR,.42,max(seam,pEdge*.7)*(1.-crack));
            aN*=1.-.75*max(seam,crack);
            gSpec=.55;
            if(l==2.){
              // Parking lot: old asphalt with cracks, stall lines, worn-off numbers, oil, puddle marks, weeds only in cracks
              cover=smoothstep(.37,.63,big+n3.r*.14-.02)*sm;
              // Weeds ONLY in cracks
              if(uSno<.5 && crack>.25){
                float weed=smoothstep(.28,.65,crack)*smoothstep(.44,.64,n2.b*.6+n3.r*.4)*(1.-gFar*.75);
                asp=mix(asp,mix(uGA,uGB,n3.g)*.9,weed*.88);
                baseR=mix(baseR,.92,weed);
              }
              // Dried puddle mineral rings in subtle low bowls when dry
              float bowl=n1.g*.62+n1.b*.24+n2.r*.14+(n2.g-.5)*.14;
              float dryRing=smoothstep(.585,.615,bowl)*(1.-smoothstep(.625,.66,bowl))*(1.-smoothstep(.02,.1,pudEnable))*(1.-gFar*.75);
              asp*=1.-dryRing*.16;
              // Stall lines + worn-off stall numbers + oil drips in stall middles
              vec2 q=vec2(fract(vW.x/2.8)*2.8-1.4,mod(vW.y,17.));
              float wearP=.50+.50*smoothstep(.25,.75,n2.g*.6+n3.r*.4);
              float pLine=bnd(q.x,0.,.055)*step(5.5,abs(q.y-8.5))*wearP*(1.-crack*.7);
              // Worn-off 2-digit stall numbers at stall mouth
              float stCol=floor(vW.x/2.8+.5), stRow=floor(vW.y/17.);
              float inStallY=abs(q.y-8.5);
              if(hi>.25 && gDCam<28. && inStallY>5.6 && inStallY<6.6){
                vec2 np=vec2(fract(vW.x/2.8+.5)*2.8-1.4,q.y<8.5?q.y-2.4:14.6-q.y);
                int n10=int(mod(abs(stCol),10.)), n1s=int(mod(abs(stCol*3.+stRow),10.));
                float dG=max(segDigit((np-vec2(-.22,0.))*2.1,n10),segDigit((np-vec2(.22,0.))*2.1,n1s));
                float wornNum=dG*(.12+.24*n2.r)*smoothstep(.35,.75,n3.b)*(1.-smoothstep(14.,28.,gDCam));
                pLine=max(pLine,wornNum);
              }
              gPaint=pLine;
              asp=mix(asp,vec3(.68,.66,.60),pLine);
              // Oil drips in middle of parking stalls
              float stMid=1.-smoothstep(.08,.36,abs(fract(vW.x/2.8+.5)-.5));
              float hasOil=step(.44,h21g(vec2(stCol,stRow*2.+1.)));
              float oilP=stMid*step(5.9,inStallY)*hasOil*smoothstep(.38,.68,n2.r*.6+n3.b*.4);
              asp*=1.-oilP*.58;
              baseR=mix(baseR,.40,oilP*.7);
              // Crisp large puddles in low spots + dark wet rim
              float pTh=.66-uSoak*.10, pEw=.012+pixelFootprint*.7;
              float p2=pudEnable*smoothstep(pTh-pEw,pTh+pEw,bowl)*(1.-smoothstep(.05,.30,cover));
              float pRim=pudEnable*smoothstep(pTh-.055,pTh-.004,bowl)*(1.-p2)*(1.-smoothstep(.05,.30,cover));
              float w2=max(gWl*SOAK(smoothstep(.38,.66,n2.r*.7+n1.b*.3)),min(1.,uRain*1.5)*(.78+.3*n2.g))*(1.-smoothstep(.15,.72,cover));
              gPud=p2; gWet=w2;
              float wetAgg=(1.-smoothstep(.22,.72,aggH))*w2;
              asp*=mix(1.,mix(.34,.70,pLine),max(w2*.95,p2))*(1.-pRim*.35);
              baseR=mix(baseR,mix(.16,.07,wetAgg),w2);
              baseR=mix(baseR,.58,pLine*(1.-w2*.6));
              baseR=mix(baseR,.035,p2);
              aN=aN*mix(1.,.42,w2)*mix(1.,.06,p2)+pudRip(vW,uTime,p2);
            }
            else if(l==6.){
              // Service lane / alley: wheel ruts, cracks + heavier packed snow
              float tr=bnd(abs(u),.85,.35);
              cover=.34+.48*smoothstep(.4,.62,big);
              cover*=(1.-tr*.58)*sm;
              asp*=mix(1.,.74,tr*.5);
              baseR=mix(baseR,.62,tr*.4);
              float pf=n1.g*.60+n1.b*.25+n2.r*.15+(n2.g-.5)*.14+tr*.12;
              float pTh=.66-uSoak*.10, pEw=.012+pixelFootprint*.7;
              gWet=gWl*(1.-smoothstep(.1,.65,cover))*SOAK(smoothstep(.34,.66,n2.r*.7+n1.b*.3+tr*.12));
              gPud=pudEnable*smoothstep(pTh-pEw,pTh+pEw,pf)*(1.-smoothstep(.05,.30,cover));
              float pRim=pudEnable*smoothstep(pTh-.055,pTh-.004,pf)*(1.-gPud)*(1.-smoothstep(.05,.30,cover));
              asp*=mix(1.,.34,max(gWet*.95,gPud))*(1.-pRim*.35);
              baseR=mix(baseR,mix(.17,.07,(1.-smoothstep(.16,.76,aggH))*gWet),gWet);
              baseR=mix(baseR,.035,gPud);
              aN=aN*mix(1.,.38,gWet)*mix(1.,.05,gPud)+pudRip(vW,uTime,max(gPud,gWet*.25));
            }
            else {
              // Minor (7), major (8), intersection joint (9)
              bool jt=l==9.;
              float ln=max(1.,mod(v2.x,100.)), one=step(100.,mod(v2.x,1000.));
              float d0=jt?0.:s-abs(v2.y), d1=jt?0.:v2.w-s-abs(v2.z);
              float inn=min(d0,d1);
              bool sg=!jt&&(d0<d1?v2.y>0.:v2.z>0.);
              float sideOk=jt?0.:(one>.5?1.:step(0.,d0<d1?-u:u));
              float lw=jt?1.:w/max(ln,2.);
              float lx=(fract((u+w*.5)/lw)-.5)*lw;
              float offset=(n2.b-.5)*.16+(n3.r-.5)*.06;
              float tr=jt?.42:1.-smoothstep(.12,.49,abs(abs(lx+offset)-.78));
              rutBias=tr;
              // Kerb geometry setup (view-angle vertical face width + curb cuts at crosswalks)
              float k=jt?9.:w*.5-abs(u);
              float rampDrop=(!jt&&sg&&w>5.)?smoothstep(.75,1.15,inn)*(1.-smoothstep(3.45,3.85,inn)):0.;
              float intDrop=jt?0.:smoothstep(.0,.35,inn);
              kerbH=intDrop*(1.-rampDrop*.82)*(1.-rural);
              kerbDir=sign(u)*tU;
              vec3 V3=normalize(cameraPosition-vec3(vW.x,0.,vW.y));
              float viewFace=clamp(dot(V3.xz,-kerbDir),0.,1.);
              float faceW=mix(.018,.125,viewFace*(1.-smoothstep(.25,.85,V3.y)))*kerbH;
              faceEnd=mix(.14+faceW,-.05,rural);
              // Wheel path polish (smoother specular, exposed aggregate contrast) + gutter AO
              float curbAO=jt?1.:mix(mix(.68,1.,smoothstep(0.,.65,max(0.,k-faceEnd))),1.,rural);
              // Pale wheel tracks, where tyres have polished the stones proud of the tar
              float grain=clamp(stT*.55,-.55,.65);
              float dirt=1.-smoothstep(.10,.80,k-faceEnd+(n3.g-.5)*.46+stM*.22);
              asp*=curbAO*(.90+tr*(.62+stT*.22));
              baseR=mix(baseR,.64+.10*grain,tr*.8);
              // sand and pebbles swept up against the kerb
              asp=mix(asp,vec3(.112,.088,.060)*max(.25,1.+stT*1.45+stM*.5),dirt*.86);
              baseR=mix(baseR,.96,dirt); aN*=1.+dirt*.7;
              if(rural>.5 && !jt){
                float loose=1.-smoothstep(.16,.34,k+(n3.g-.5)*.5+(n2.r-.5)*.35+stM*.14);
                asp=mix(asp,vec3(.155,.128,.092)*max(.22,1.+stT*1.7+stM*.6),loose);
                baseR=mix(baseR,.97,loose); aN*=1.+loose;
              }
              // The dark line down the middle of each lane: years of drips, thickest where cars wait
              if(!jt){
                float wob=abs(lx+offset*.7)+stM*.20+(n3.g-.5)*.22;
                float laneCtr=1.-smoothstep(.10,.55,wob);
                float oil=laneCtr*(.34+.46*smoothstep(.36,.66,n2.r*.6+n1.b*.4))*(inn<18.?1.25:.9);
                float drip=0.;
                if(hi>.25 && gDCam<26. && laneCtr>.05){
                  vec2 oc=floor(vW*3.4); float oh=h21g(oc+9.2);
                  drip=(1.-smoothstep(.08,.34,length(fract(vW*3.4)-.5-(h22g(oc)-.5)*.4)+stT*.10))*step(.80,oh)*laneCtr*(1.-smoothstep(14.,26.,gDCam));
                }
                oil=clamp(oil+drip*.7,0.,.85);
                asp*=1.-oil*.60; baseR=mix(baseR,.48,oil*.8);
                if(sg && inn>3.5 && inn<18. && sideOk>.5){
                  float bZone=smoothstep(3.5,5.2,inn)*(1.-smoothstep(10.,18.,inn))*tr;
                  float rub=bZone*smoothstep(.34,.70,n3.g*.6+n2.b*.4)*.68;
                  asp=mix(asp,vec3(.016,.016,.018),rub);
                  baseR=mix(baseR,.54,rub*.6);
                }
              }
              // Faded & chipped lane markings with tyre dirt over them
              float paint=0.;
              vec3 pCol=vec3(.66,.65,.61);
              if(!jt&&inn>0.){
                float chip=smoothstep(.27,.40,gB.a*.55+n3.r*.45-tr*.09)*mix(1.,smoothstep(.12,.36,gA.a),.8);
                float worn=(.60+.40*n2.g)*chip*(1.-max(crack,seam));
                vec3 yel=vec3(.80,.52,.07);
                if(l==8.){
                  float fs=fract(s/9.);
                  float dash=smoothstep(0.,.014,fs)*(1.-smoothstep(.35,.38,fs));
                  if(one<.5){
                    float yy=bnd(abs(u),.16,.055)*worn;
                    paint=max(paint,yy); pCol=mix(pCol,yel,clamp(yy*1.5,0.,1.));
                  }
                  // At most one interior divider can overlap this fragment.
                  float divider=floor((u/w+.5)*ln+.5);
                  float o=w*(divider/ln-.5);
                  if(divider>0. && divider<ln && (one>.5 || abs(o)>=.4))
                    paint=max(paint,bnd(u,o,.058)*dash*worn);
                  float edgeL=bnd(abs(u),w*.5-.36,.045)*worn*.45;
                  paint=max(paint,edgeL);
                }
                if(sg&&w>5.){
                  float cw=smoothstep(.95,1.05,inn)*(1.-smoothstep(3.55,3.65,inn));
                  float fu=fract(u/1.1);
                  float st=cw*smoothstep(0.,.03,fu)*(1.-smoothstep(.48,.52,fu))*worn;
                  float sl=bnd(inn,4.9,.20)*sideOk*worn;
                  paint=max(paint,max(st,sl));
                }
                float tyreDirt=tr*(.28+.48*n2.b);
                pCol=mix(pCol,asp*1.6+vec3(.04,.038,.035),tyreDirt*.55)*(1.+stT*.18);
              }
              gPaint=paint;
              asp=mix(asp,pCol,paint);
              aN*=mix(1.,.55,paint);
              // Round manhole covers (in 32m sections) & slotted storm drains at the kerb near crossings
              if(!jt && gDCam<48. && inn>4.5){
                float mhCell=floor(s/32.0), hMh=h21g(vec2(mhCell,floor(v2.w*7.3+w*3.1)));
                if(hMh<.78){
                  float sMh=(mhCell+.28+.44*h21g(vec2(mhCell,v2.w+3.)))*32.0;
                  float uMh=(h21g(vec2(mhCell+2.,v2.w))>.5?1.:-1.)*(w*.20);
                  vec2 dM=vec2(s-sMh,u-uMh); float rM=length(dM);
                  if(rM<.56){
                    float f=pixelFootprint;
                    float collar=(1.-smoothstep(.42,.54,rM))*smoothstep(.38,.43,rM);
                    float frame=1.-smoothstep(.42-f,.42+f,rM);
                    float lid=1.-smoothstep(.35-f,.35+f,rM);
                    float gap=1.-smoothstep(.008,.018+f,abs(rM-.35));
                    float pat=0.;
                    if(hi>.25 && gDCam<40. && lid>.01){
                      float ang=atan(dM.y,dM.x);
                      float ringP=smoothstep(.2,.8,cos(rM*56.))*step(.08,rM)*step(rM,.31);
                      float radP=smoothstep(.3,.85,cos(ang*12.))*step(.12,rM)*step(rM,.29);
                      float keyH=max(1.-smoothstep(.02,.03+f,length(dM-vec2(.24,0.))),1.-smoothstep(.02,.03+f,length(dM+vec2(.24,0.))));
                      pat=max(ringP,radP)*(1.-smoothstep(22.,40.,gDCam))*(1.-keyH);
                      lid*=1.-keyH*.85;
                    }
                    vec3 ironCol=mix(vec3(.038,.036,.034),vec3(.090,.068,.050),n3.r*.6)*(.76+.68*pat);
                    float grSn=sm*(.26+.28*uSnow)*(1.-pat*.86)*lid;
                    ironCol=mix(ironCol,snowCol*.86,grSn);
                    asp*=1.-collar*(.48+.18*sm);
                    asp=mix(asp,ironCol,frame);
                    asp*=1.-gap*.68;
                    if(rM>.01){
                      vec2 rDir=normalize(dM.x*tS+dM.y*tU);
                      float rimSlp=(1.-smoothstep(0.,.035,abs(rM-.39)))*sign(rM-.35);
                      aN=mix(aN,-rDir*.85,frame*abs(rimSlp));
                    }
                    baseR=mix(baseR,mix(.42,.22,pat),frame);
                    baseR=mix(baseR,.78,grSn*frame);
                    baseR=mix(baseR,.20,collar*sm*.6);
                    gWet=max(gWet,collar*sm*.48);
                    gMetal=max(gMetal,frame*.78*(1.-grSn*.8));
                    gPaint*=1.-frame;
                  }
                }
              }
              if(!jt && gDCam<48. && v2.w>22.){
                float drainDs=abs(inn-5.8), drainDk=k-faceEnd;
                if(drainDs<.46 && drainDk>-.01 && drainDk<.48){
                  float f=pixelFootprint;
                  float inBox=(1.-smoothstep(.42-f,.42+f,drainDs))*(1.-smoothstep(.44-f,.44+f,drainDk))*smoothstep(-.01,.02,drainDk);
                  float inGrate=(1.-smoothstep(.35-f,.35+f,drainDs))*(1.-smoothstep(.37-f,.37+f,drainDk))*smoothstep(.04,.06,drainDk);
                  float slotP=abs(fract(drainDs/.095+.5)-.5);
                  float bar=smoothstep(.20-f*4.,.26+f*4.,slotP);
                  bar=max(bar,1.-smoothstep(.022-f,.022+f,abs(drainDk-.23)));
                  bar=mix(1.,bar,1.-smoothstep(16.,32.,gDCam));
                  vec3 dCol=mix(vec3(.006,.006,.008),vec3(.062,.060,.056),bar);
                  asp=mix(asp,dCol,inBox);
                  baseR=mix(baseR,mix(.95,.34,bar),inGrate);
                  gMetal=max(gMetal,inGrate*bar*.85);
                  gPaint*=1.-inBox;
                }
              }
              // A continuous film reflects at grazing angles. Only the grooves and gutter fill deeply.
              if(gWl>.001 || pudEnable>.001){
                // A rut lowers the local road bed. Deeper hollows spread beyond the tyre path.
                float bowl=(n1.g-.5)*.32+(n2.r-.5)*.68+(n3.b-.5)*.19;
                float basin=jt?.48:max(tr*.74,dirt);
                float depth=bowl+basin*.14-.151+uSoak*.055-stT*.04;
                if(hi<.25){
                  // Low skips SSR: soft wet rim, slightly tighter cores, keep grain & cracks visible through standing water
                  float pLo=pudEnable*smoothstep(-.07-pixelFootprint*.5,.09+pixelFootprint*.5,depth);
                  float rimLo=pudEnable*smoothstep(-.16,-.01,depth)*(1.-pLo);
                  gPud=pLo;
                  gWet=clamp(max(gWl,uRain*1.42)*(.83+bowl*.84+basin*.17-grain*.26)+rimLo*.28,0.,1.);
                  asp*=1.-gWet*mix(.74,.40,paint);
                  asp*=1.-rimLo*.26-pLo*.32;
                  float poke=smoothstep(.64,.92,gA.a)*(1.-smoothstep(-.10,.02,depth))*(1.-tr*.5);
                  baseR=mix(baseR,mix(.12+.09*smoothstep(-.5,.6,stM+(n2.r-.5)),.40,poke),gWet);
                  baseR=mix(baseR,.065,pLo);
                  aN*=mix(1.,.32,gWet)*(1.-pLo*.68);
                  aN+=pudRip(vW,uTime,pLo)*(1.-smoothstep(10.,38.,gDCam));
                } else {
                  float fw=.009+pixelFootprint*.36;
                  gPud=pudEnable*smoothstep(-fw,fw,depth);
                  float rim=pudEnable*smoothstep(-.075,0.,depth)*(1.-gPud);
                  // Exposed aggregate dries first. Leave a saturated, dark band outside the smooth surface.
                  gWet=clamp(max(gWl,uRain*1.42)*(.83+bowl*.84+basin*.17-grain*.26)+rim*.32,0.,1.);
                  asp*=1.-gWet*mix(.74,.40,paint);
                  asp*=1.-rim*.35-gPud*.25;
                  float poke=smoothstep(.64,.92,gA.a)*(1.-smoothstep(-.10,.02,depth))*(1.-tr*.5);
                  baseR=mix(baseR,mix(.09+.09*smoothstep(-.5,.6,stM+(n2.r-.5)),.40,poke),gWet);
                  baseR=mix(baseR,.04,gPud);
                  aN*=mix(1.,.26,gWet)*(1.-gPud*.96);
                  aN+=pudRip(vW,uTime,gPud)*(1.-smoothstep(10.,38.,gDCam));
                }
              }
            }
          }
          if(carriage){
            c=asp; gR=baseR; gN=aN; gSnow=0.;
          } else {
            // Snow accumulation & winter slush/salt transition (compacted tracks + brown slush + salt lines + footprints)
            cover=clamp(cover+uSnow*sm*(l==3.?.28:.74)*(.6+n2.r*.58),0.,1.);
            float brk=clamp((cl-.95)*1.05+(1.-aggH)*.28,-.42,.42);
            float cv=smoothstep(.20,.79,cover+brk*(1.-abs(cover*2.-1.))*.74)*smoothstep(0.,.3,sm);
            // Footprints on snowy pavements
            if(l==5. && hi>.25 && gDCam<24. && cv>.18 && w>0.){
              float wallDist=w*.5-abs(u);
              float trackZone=smoothstep(.55,.85,wallDist)*(1.-smoothstep(1.85,2.15,wallDist));
              if(trackZone>.01){
                float stride=.68, stepId=floor(s/stride), sLoc=fract(s/stride)-.5;
                float sideSign=mod(stepId,2.)*2.-1.;
                float uOff=sideSign*.11+(n2.r-.5)*.16;
                vec2 fp=vec2(sLoc*stride,wallDist-1.25-uOff);
                float bootD=length(fp/vec2(.13,.064));
                float foot=(1.-smoothstep(.42,1.12,bootD))*trackZone*(1.-smoothstep(14.,24.,gDCam));
                cv*=1.-foot*.32;
                snowCol*=1.-foot*.28;
                vec2 fDir=normalize(fp.x*tS+fp.y*tU+vec2(1e-5));
                snN+=fDir*smoothstep(.55,.92,bootD)*(1.-smoothstep(.92,1.16,bootD))*.24*cv;
              }
            }
            vec3 slushBase=mix(vec3(.23,.22,.21)*mix(crust,vec3(1.),.42),snowCol,.88+.12*smoothstep(.85,1.,cover));
            c=mix(asp,slushBase,cv);
            gR=mix(baseR,snowR,cv);
            gN=mix(aN,snN*.86+driftN*1.35,cv);
            gSnow=cv;
            gWet*=1.-cv;
            gPud*=1.-cv;
            gIce*=1.-cv;
            gPaint*=1.-cv*.88;
            gMetal*=1.-cv;
          }
          if(((l==5.&&rural<.5)||l==10.)&&sm>.001){
            // A shovelled city walk: trampled grey snow, concrete showing through in patches, deep rough snow along both edges
            float wd=w>0.?w*.5-abs(u):1.15;
            float rough=(n3.r-.5)*.34+(n2.g-.5)*.30;
            float inA=w>0.?smoothstep(.34,.42,wd+rough):1.;
            float inB=w>0.?1.-smoothstep(1.94,2.02,wd+rough*1.2):1.;
            float path=inA*inB;
            float near=1.-smoothstep(16.,34.,gDCam);
            float g1=texture2D(tN,vW*.61+.13).g, g2=texture2D(tN,ROT1*vW*1.37).b; // tN repeats: at a finer scale every half metre, which reads as knitted wool
            float wear=n2.r*.50+n3.b*.34+n1.g*.16+(g1-.5)*.16;
            float fresh=uSnow*.85;
            float bare=smoothstep(.505,.565,wear-.05*(1.-smoothstep(.1,.6,abs(wd-1.15))))*path*(1.-fresh);
            float thin=smoothstep(.43,.54,wear)*path*(1.-fresh)*(1.-bare);
            // concrete, damp at the melt edge, crusted with salt
            vec3 con=asp*vec3(1.12,1.0,.84)*(.92+.30*g2);
            float wetEdge=bare*(1.-smoothstep(.505,.63,wear));
            con*=1.-wetEdge*.26;
            float stain=smoothstep(.56,.70,n3.g*.62+g1*.38)+(1.-smoothstep(.0,.025,abs(n3.g*.7+g2*.3-.47)))*.8;
            con=mix(con,vec3(.47,.455,.42),clamp(stain,0.,1.)*.55*near);
            float sj=abs(fract(s/1.6)-.5), slabJ=max(bnd(sj*1.6,0.,.024),w>0.?bnd(wd,1.18,.020):0.)*(1.-gFar);
            float crk=hi>.25?crackLine((n2.b-.53)*3.+(g2-.5)*.10,.012)*smoothstep(.5,.66,n1.r)*near:0.;
            con*=1.-max(slabJ*.70,crk*.65);
            // trampled snow
            vec3 pk=mix(vec3(.43,.43,.43),vec3(.66,.665,.675),smoothstep(.3,.7,n2.b*.6+g1*.4));
            pk=mix(pk,vec3(.31,.27,.22),smoothstep(.52,.72,n2.g*.55+n3.r*.45)*.55*(1.-fresh));
            pk*=(.84+.32*g2)*vec3(1.04,1.0,.94);
            pk=mix(pk,con,thin*(.35+.45*smoothstep(.42,.60,g2))*near);
            pk=mix(pk,snowCol,fresh);
            pk*=1.-slabJ*.24;
            vec3 walk=mix(pk,con,bare);
            vec3 deep=snowCol*(.95+.10*g2);
            deep=mix(deep,vec3(.45,.42,.37),smoothstep(.55,.75,g1)*(1.-smoothstep(.0,.5,abs(wd-2.15)))*.5);
            vec3 col=mix(deep,walk,path);
            // the shovelled edge: a shaded little wall and a bright broken lip
            float eA=w>0.?wd+rough:9., eB=w>0.?wd+rough*1.2:9.;
            float wallS=(1.-smoothstep(.0,.13,abs(eA-.46)))+(1.-smoothstep(.0,.13,abs(eB-1.90)));
            float lip=(1.-smoothstep(.0,.07,abs(eA-.30)))+(1.-smoothstep(.0,.07,abs(eB-2.07)));
            col*=1.-clamp(wallS,0.,1.)*.24+clamp(lip,0.,1.)*.06;
            vec2 across=-sign(u)*tU;
            vec2 nn=vec2(g1-texture2D(tN,vW*.61+vec2(.13+.013,.13)).g, g1-texture2D(tN,vW*.61+vec2(.13,.13+.013)).g)*(1.-gFar)*near;
            vec2 eN=across*(((1.-smoothstep(.0,.16,abs(eA-.40)))-(1.-smoothstep(.0,.16,abs(eB-1.96))))*.9);
            vec2 wn=mix(snN*.7+nn*5.,aN+nn*.6,bare)+eN+mix(driftN*1.6+nn*7.,vec2(0.),path);
            // boot prints of walkers: old half-filled hollows (soft dark cool centre, no bright ring)
            if(hi>.25 && gDCam<30. && w>0.){
              for(int k=0;k<3;k++){
                float fk=float(k), off=k==0?.78:(k==1?1.22:1.55);
                float wob=(texture2D(tN,vec2(s*.011+fk*.31,fk*.17)).r-.5)*.7;
                vec3 bt=bootTrail(s*(k==1?-1.:1.)+fk*4.7,wd-off-wob);
                float fade=(1.-smoothstep(18.,30.,gDCam))*(1.-bare*.82)*path;
                float inF=(1.-smoothstep(.42,1.18,bt.z))*fade;
                float wallF=smoothstep(.45,.92,bt.z)*(1.-smoothstep(.92,1.18,bt.z))*fade;
                col=mix(col,col*vec3(.56,.63,.73),inF*(.42+.18*g2));
                wn-=normalize(bt.x*tS+bt.y*across+vec2(1e-5))*wallF*.26;
              }
            }
            col*=.86+.28*smoothstep(.3,.7,n2.r*.7+n3.r*.3);
            c=mix(c,col,sm);
            gR=mix(gR,mix(mix(.82,.62,thin+path*.2),mix(.80,.42,wetEdge),bare),sm);
            gN=mix(gN,wn,sm);
            gSnow=mix(gSnow,1.-bare,sm); gPud*=1.-sm; gWet*=1.-sm*(1.-wetEdge*.4); gPaint*=1.-sm*.6;
          }
          if(carriage&&sm>.001){
            // Winter carriageway: bare stone in the tracks, salt dried white in the pores between them, brown slush at the gutter
            float fresh=uSnow*.8;
            float ln=max(1.,mod(v2.x,100.)), lw=l==9.?1.:w/max(ln,2.);
            float lx=(fract((u+w*.5)/lw)-.5)*lw;
            float k=l==9.?9.:w*.5-abs(u);
            float near=1.-smoothstep(18.,45.,gDCam);
            float track=l==9.?.45:rutBias;
            float shoulder=smoothstep(.95,1.60,abs(lx));
            // salt dries in thin long streaks on the flanks of the wheel tracks and along the gutters, grainy, never in blots
            vec4 sk=l==9.?texture2D(tN,vW*.09):texture2D(tN,vec2(u*.87+n2.r*.06,s*.011+w*.17));
            float flank=1.-smoothstep(.05,.27,abs(abs(abs(lx)-.78)-.33));
            float where=l==9.?.45:max(max(flank*.85,shoulder*.65),1.-smoothstep(.2,1.0,k));
            float pore=1.-smoothstep(.22,.72,gA.a);
            float salt=smoothstep(.50,.66,sk.g*.55+sk.a*.45+(n3.g-.5)*.10)*where*(.22+pore*.62)*(1.-max(gPaint*.7,max(gMetal,seal*.9)));
            vec3 road=asp*vec3(1.13,1.0,.86);
            road=mix(road,vec3(.30,.285,.255)*(1.+stT*.30),salt);
            float gut=l==9.?0.:1.-smoothstep(.16,.74,k+(n3.b-.5)*.42+stM*.20);
            float slush=max(gut*.88,smoothstep(.30,.62,fresh*(1.-track*.86)+stM*.28+(n3.g-.5)*.36)*step(.02,fresh));
            vec3 slushCol=mix(vec3(.095,.074,.054),vec3(.29,.252,.20),smoothstep(.34,.72,n3.r*.6+gB.a*.4))*max(.4,1.+stT*.6);
            slushCol=mix(slushCol,snowCol,fresh*(1.-gut*.65));
            road=mix(road,slushCol,slush);
            float keep=smoothstep(faceEnd-.02,faceEnd+.02,k);
            c=mix(c,road,sm*keep);
            gR=mix(gR,mix(baseR,.90,max(salt,slush)),sm*keep);
            gN=mix(gN,aN*(1.-slush*.4)+(gB.gb-.5)*slush*1.8*near,sm*keep);
            gSnow=mix(gSnow,slush*fresh,sm*keep);
            gTrkSlush=clamp(slush*.92+fresh*.65,0.,1.)*keep*sm;
            gWet*=1.-sm*(1.-track*.35); gPaint*=1.-slush*sm;
          }
          if(verge>0.&&uSno<.999){
            // a cut lawn edge, uneven by a few blades, with bare soil along the slab
            float ve=verge+(n3.g-.5)*.03+(gcN.x+gcN.y)*.035, vw=.05+pixelFootprint*.5, vs=smoothstep(.5-vw,.5+vw,ve), vg=vs*(1.-sm);
            if(gTw>.5){ ve=verge>.5?1.:0.; vs=ve; vg=ve*(1.-sm); }
            c*=1.-mix(.42,.0,gTw)*(1.-smoothstep(0.,.10+vw,abs(ve-.5)))*(1.-sm);
            c=mix(c,gc,vg); gN=mix(gN,gcN,vg); gR=mix(gR,mix(.95,gTR,gTw),vg); gWet=mix(gWet,gTF,vg); gPud=mix(gPud,gTP,vg);
          }
          // Gutter grit ends 46 cm from the face. Beyond that the contact shadow is below 0.003%.
          if((l==7.||l==8.)&&kerbH>.01 && w*.5-abs(u)<faceEnd+.46){ float kSn=sm*smoothstep(.50,.62,n2.r*.55+n3.g*.45); // 15cm raised concrete kerb: lit top edge, view-angle vertical face, contact shadow, 3m joints, chips & scuffs
            float k=w*.5-abs(u), kf=pixelFootprint*.55+.008;
            float chip=smoothstep(.60,.78,n3.r*.6+n2.b*.4);
            float topW=.14-chip*.014*(1.-gFar*.8)+(n3.g-.5)*.006;
            float onTop=(1.-smoothstep(topW-kf,topW+kf,k))*(1.-kSn)*smoothstep(.0,.35,min(s-abs(v2.y),v2.w-s-abs(v2.z)));
            float onFace=smoothstep(topW-kf,topW+kf,k)*(1.-smoothstep(faceEnd-kf,faceEnd+kf,k))*(1.-kSn)*kerbH;
            float kb=max(onTop,onFace);
            gKerb=kb;
            float kJoint=bnd(abs(fract(s/1.83+.5)-.5)*1.83,0.,.011)*(1.-gFar*.6);
            float kTone=.80+.40*h21g(vec2(floor(s/1.83+.5),sign(u)+3.));
            float bevel=1.-smoothstep(0.,.026+kf,abs(k-topW));
            float scuff=smoothstep(.60,.78,n2.b*.65+n3.r*.35)*smoothstep(.07,.14,k)*(1.-smoothstep(faceEnd-.015,faceEnd+.015,k));
            float ky=l==8.&&min(s-abs(v2.y),v2.w-s-abs(v2.z))<15.?smoothstep(.28,.48,n3.g*.45+n2.r*.35+.20*(1.-scuff))*(1.-kJoint*.8):0.;
            vec3 kCol=mix(vec3(.33,.32,.295)*kTone*(.86+.28*n3.g)*(1.+stT*.30),vec3(.58,.38,.05),ky*.86);
            kCol*=1.+bevel*.16*kerbH*(1.-chip*.9);
            // broken corners at the joints
            kCol*=1.-.55*step(.62,n3.g*.5+n2.r*.5)*(1.-smoothstep(.02,.09,abs(fract(s/1.83+.5)-.5)*1.83+abs(k-topW)));
            kCol*=mix(1.,.74,onFace);
            kCol=mix(kCol,vec3(.115,.098,.078)*(.7+.6*n3.r),sm*smoothstep(.35,.62,n3.b*.6+n2.g*.4)*(onFace*.55+.42));
            kCol=mix(kCol,vec3(.026,.026,.028),scuff*.74);
            kCol*=(1.-kJoint*.48)*mix(1.,.58,gWet);
            c=mix(c,kCol,kb);
            // a concrete gutter pan runs along the foot of the kerb, sand lodged in it
            float pan=smoothstep(faceEnd-kf,faceEnd+kf,k)*(1.-smoothstep(faceEnd+.31-kf,faceEnd+.31+kf,k))*(1.-kSn)*kerbH;
            vec3 panCol=vec3(.175,.165,.148)*kTone*(.9+.2*n3.g)*max(.4,1.+stT*.55)*(1.-kJoint*.55)*mix(1.,.55,gWet);
            panCol=mix(panCol,vec3(.085,.068,.048)*max(.3,1.+stT*1.3),smoothstep(.46,.66,n2.g*.4+n3.r*.4+gB.r*.2)*.85*(1.-gFar*.6));
            c=mix(c,panCol,pan);
            c*=1.-.65*crackLine(k-(faceEnd+.315),.007)*kerbH*(1.-kSn);
            gR=mix(gR,mix(.86,.42,gWet),pan); gN=mix(gN,aN*.5,pan); gPaint*=1.-pan;
            // Contact shadow + dust & grit along the gutter
            float gDist=max(0.,k-faceEnd);
            float cShad=exp(-gDist*22.0)*.56*(1.-kSn)*kerbH*smoothstep(faceEnd-.01,faceEnd+.02,k);
            c*=1.-cShad;
            float gritZone=(1.-smoothstep(.04,.46,gDist))*(1.-kSn)*smoothstep(.38,.70,n2.g*.6+n3.r*.4)*(1.-gFar*.75)*smoothstep(faceEnd,faceEnd+.03,k);
            c=mix(c,vec3(.125,.112,.094)*(.82+.36*n3.r)*mix(1.,.5,gWet),gritZone*.52);
            gR=mix(gR,.94,gritZone*.5);
            gR=mix(gR,mix(.82,.45,gWet),kb);
            gN=mix(gN,-kerbDir*2.5*kerbH,onFace*(1.-gFar*.75));
            gN=mix(gN,-kerbDir*.65*kerbH,bevel*kb*(1.-gFar*.75));
            gPaint*=1.-kb; gPud*=1.-kb; gWet*=1.-kb*.5; gMetal*=1.-kb;
          }
          if(uLit>.01&&(l==5.||l==7.||l==8.||l==10.)){ // leaves blown along the kerb & pavements
            vec3 ld=scD(vW/1.5+warp*.3,11);
            float edge=l>=7.?smoothstep(w*.5-1.35,w*.5-.12,abs(u)):.55;
            float lm=uLit*(1.-sm)*edge*smoothstep(.50,.63,n2.r*.6+n3.g*.4)*smoothstep(.55,1.15,ld.r);
            c=mix(c,vec3(.225,.118,.036)*clamp(ld,vec3(.2),vec3(3.2)),lm*(1.-gFar*.6)); gR=mix(gR,.9,lm);
            if(hi>.25 && gDCam<22.){
              float lDens=l>=7.?edge*.42:.16;
              vec4 lf=fallLeaves(vW,uLit*lDens*(1.-sm),(1.-smoothstep(12.,22.,gDCam)));
              c=mix(c,lf.rgb,lf.a); gR=mix(gR,.86,lf.a);
            }
          }
        }
        if((l<2.5||l==6.||(l==5.&&rural>.5))&&l!=1.&&sm>.001){
          float town=l<-.5?smoothstep(.40,.60,texture2D(tTown,(vW-uTown.xy)*uTown.zw).r+(n2.g-.5)*.16):(l==0.||l==5.?0.:1.);
          float lay2=l==5.?smoothstep(.15,1.3,fromRoad+(n3.g-.5)*.9+(n2.r-.5)*.6):1.; // the plough scrapes the near edge of the shoulder
          float near=1.-smoothstep(20.,55.,gDCam);
          float g1=texture2D(tN,vW*.41+.13).g, g2=texture2D(tN,ROT1*vW*1.13).b; // tN repeats: at a finer scale every half metre, which reads as knitted wool
          float fresh=uSnow*.85;
          // deep snow: wind drifts, ripples and the shade each drift throws on itself
          const mat2 WIND=mat2(.92,.39,-.39,.92);
          vec2 sc2=vec2(.021,.062), pW=WIND*vW;
          float h0=texture2D(tN,pW*sc2).g;
          vec2 dN=vec2(0.);
          if(gDCam<110.) dN=(h0-vec2(textureGrad(tN,(WIND*(vW+vec2(.45,0.)))*sc2,(WIND*wpX)*sc2,(WIND*wpY)*sc2).g,textureGrad(tN,(WIND*(vW+vec2(0.,.45)))*sc2,(WIND*wpX)*sc2,(WIND*wpY)*sc2).g))*(1.-gFar*.6);
          vec2 sunXZ=normalize(uSun.xz+vec2(1e-4));
          float s1=texture2D(tN,(WIND*(vW+sunXZ*1.1))*sc2).g, s2=texture2D(tN,(WIND*(vW+sunXZ*2.8))*sc2).g;
          float lee=smoothstep(.012,.11,max(s1-h0,(s2-h0)*.75))*(1.-gFar*.6);
          float rpM=smoothstep(.46,.66,n2.b*.6+n1.r*.4)*(1.-smoothstep(14.,38.,gDCam));
          float ph=pW.y*11.+n2.r*17.+n3.g*2.5;
          vec2 ripN=vec2(.39,.92)*cos(ph)*rpM*.34;
          vec3 deep=snowCol*(.93+.14*g2*near+.07*(1.-near));
          deep*=.93+.12*smoothstep(.3,.7,h0);
          deep=mix(deep,deep*vec3(.72,.79,.90),lee*.75);
          deep*=1.+sin(ph)*rpM*.045;
          // trodden city snow with pavement and grit showing through
          float wear=n2.r*.50+n3.b*.34+n1.g*.16+(g1-.5)*.16;
          vec3 pk=mix(vec3(.45,.45,.45),vec3(.74,.745,.755),smoothstep(.34,.68,n2.b*.55+g1*.45))*(.86+.28*g2);
          pk=mix(pk,vec3(.30,.26,.21),smoothstep(.54,.74,n2.g*.55+n3.r*.45)*.55*(1.-fresh));
          float bare=smoothstep(.555,.62,wear)*(1.-fresh);
          pk*=vec3(1.035,1.0,.95);
          vec3 under=(l==2.||l==6.?vec3(.075,.075,.078):vec3(.19,.182,.167))*(.8+.4*g2);
          under=mix(under,vec3(.40,.39,.36),smoothstep(.56,.72,n3.g*.6+g1*.4)*.5);
          // tyre tracks wandering across lots
          vec2 tq=ROT1*vW; float lane=tq.x+(texture2D(tN,tq*.006).r-.5)*9.;
          float tm=abs(fract(lane/7.5)*7.5-3.75);
          float tyre=(1.-smoothstep(.13,.22,abs(tm-.82)))*smoothstep(.42,.55,texture2D(tN,vec2(floor(lane/7.5)*.137,tq.y*.004)).b)*(1.-smoothstep(30.,70.,gDCam));
          pk*=1.-tyre*(.20+.16*step(.5,fract(tq.y*5.5+tm*3.))*near);
          vec3 city=mix(pk,under,max(bare,tyre*smoothstep(.50,.60,wear)*.8));
          city=mix(city,deep,max(fresh,smoothstep(.50,.34,wear)*.75));
          city*=.83+.34*smoothstep(.3,.7,n2.r*.7+n3.b*.3);
          vec3 col=mix(deep,city,town);
          float laneT=1.;
          if(l==6.&&w>0.){
            // Break the straight ruler boundary between the ploughed back lane and deep snow (0 extra texture reads)
            float edgeD=max(0.,w*.5-abs(u));
            laneT=edgeD/max(.20,.38+n2.r*1.05+(n3.g-.5)*.45+(n1.b-.5)*.30);
            float bank=1.-smoothstep(0.,1.,laneT);
            float ridge=smoothstep(.08,.36,laneT)*(1.-smoothstep(.36,.92,laneT));
            col=mix(col,deep*(.95+.07*g2),bank);
            col*=1.-ridge*.16*(1.-bank*.35)+bank*.04;
            town*=1.-bank; bare*=1.-bank;
          }
          vec2 nn=vec2(0.);
          if(near>0.) nn=vec2(g1-textureGrad(tN,vW*.41+vec2(.13+.012,.13),wpX*.41,wpY*.41).g, g1-textureGrad(tN,vW*.41+vec2(.13,.13+.012),wpX*.41,wpY*.41).g)*near;
          vec2 wn=snN*.8+nn*mix(3.5,5.5,town)+dN*mix(7.,1.5,town)+ripN*(1.-town);
          if(l==6.&&w>0.) wn+=sign(u)*tU*(smoothstep(.05,.32,laneT)*(1.-smoothstep(.32,.62,laneT))-smoothstep(.38,.68,laneT)*(1.-smoothstep(.68,.98,laneT)))*1.55;
          // trails of old half-filled prints crossing the snow (soft dark hollow, no bright ring)
          if(hi>.25 && gDCam<34.){
            for(int k=0;k<2;k++){
              vec2 tdir=k==0?vec2(.80,.60):vec2(-.53,.848), tper=vec2(-tdir.y,tdir.x);
              float al=dot(vW,tdir), ac=dot(vW,tper)+(texture2D(tN,vec2(al*.006,float(k)*.29)).r-.5)*9.+float(k)*3.1;
              float sp=town>.5?3.4:9.;
              float cell=floor(ac/sp);
              vec3 bt=bootTrail(al+cell*5.3,(fract(ac/sp)-.5)*sp);
              float fade=(1.-smoothstep(22.,34.,gDCam))*step(.35,h21g(vec2(cell,float(k)*13.+2.)))*(1.-fresh*.7);
              float inF=(1.-smoothstep(.38,1.18,bt.z/1.10))*fade;
              float wallF=smoothstep(.45,.90,bt.z/1.10)*(1.-smoothstep(.90,1.16,bt.z/1.10))*fade;
              col=mix(col,col*vec3(.56,.63,.74),inF*mix(.36,.52,town));
              wn-=normalize(bt.x*tdir+bt.y*tper+vec2(1e-5))*wallF*.26;
            }
          }
          float sm2=sm*lay2;
          c=mix(c,col,sm2);
          gR=mix(gR,mix(snowR,.68,town*(1.-bare)),sm2);
          gN=mix(gN,wn,sm2);
          gSnow=mix(gSnow,1.-bare*town,sm2); gPud*=1.-sm2; gWet*=1.-sm2; gPaint*=1.-sm2*.8;
        }
        if(l<1.5&&uSno<.999){ c=mix(gc,c,sm); gR=mix(mix(.96,gTR,gTw),gR,sm); gN=mix(gcN*.9,gN,sm); gSnow=sm; gPud=gTP*(1.-sm); gWet=gTF*(1.-sm); }
        // Victoria Park round dance floor around the mandap (concrete slabs, brick soldier-course bands, curb & worn grass apron)
        if(l<1.5){
          vec2 gRel=vW-uGarba.xy;
          float gD2=dot(gRel,gRel);
          if(gD2<158.76){
            float gD=sqrt(gD2);
            float gFw=max(pixelFootprint,.004);
            float gAng=atan(gRel.y,gRel.x);
            vec2 gRad=gD>.01?gRel/gD:vec2(1.,0.);
            vec2 gTan=vec2(-gRad.y,gRad.x);
            // Worn turf / soil apron softly blending the outer stone curb into park grass
            float gEdgeW=gD+(n2.r-.5)*.42+(n3.g-.5)*.22;
            float gSoil=(1.-smoothstep(10.85,12.05,gEdgeW))*smoothstep(10.75,11.08,gD);
            vec3 soilCol=mix(vec3(.13,.105,.068),vec3(.20,.165,.105),n2.g*.6+n3.r*.4);
            c=mix(c,soilCol,gSoil*.62*(1.-sm*.75));
            // Outer curb contact shadow tucked right onto the grass
            float gOutSh=1.-.34*(1.-smoothstep(10.98,11.28,gD))*smoothstep(10.94,11.01,gD);
            c*=mix(gOutSh,1.,sm*.55);
            // Hardscape plaza disk (r <= 11.0m) with AA edge
            float pM=1.-smoothstep(10.96-gFw,11.03+gFw,gD);
            if(pM>.002){
              // Scanned Poly Haven concrete & red clay brick textures already bound in world.js
              vec2 cU=vW/2.55+warp*.06;
              vec3 cTex=scD(cU,4);
              vec2 cNm=sN(cU,4)*.45;
              float pGrit=0., pAggH=.5;
              if(gDCam<55.){
                vec4 pGr=textureGrad(tGrit,ROT1*vW/1.4,ROT1*wpX/1.4,ROT1*wpY/1.4);
                pGrit=(pGr.r-.5)*2.*(1.-smoothstep(30.,55.,gDCam));
                pAggH=pGr.a;
              }
              // Concentric ring layout: inner brick apron (5.2..5.95), inner slabs (5.95..7.78), mid brick band (7.78..8.22), outer slabs (8.22..10.12), outer brick border (10.12..10.56), precast curb (10.56..11.00)
              float bInner=1.-smoothstep(5.91-gFw,5.96+gFw,gD);
              float bMid=smoothstep(7.74-gFw,7.79+gFw,gD)*(1.-smoothstep(8.18-gFw,8.23+gFw,gD));
              float bOuter=smoothstep(10.08-gFw,10.13+gFw,gD)*(1.-smoothstep(10.52-gFw,10.57+gFw,gD));
              float isBrick=clamp(max(max(bInner,bMid),bOuter),0.,1.);
              float isCurb=smoothstep(10.53-gFw,10.58+gFw,gD);
              // Radial & concentric expansion joints on concrete fan slabs
              float isOuterSlab=smoothstep(8.18,8.25,gD);
              float segN=mix(16.,24.,isOuterSlab);
              float segId=floor((gAng+3.14159265)/6.2831853*segN);
              float ringId=isOuterSlab>0.5?1.:0.;
              float angF=fract((gAng+3.14159265)/6.2831853*segN);
              float jRad=min(angF,1.-angF)*(6.2831853*gD/segN);
              float jCon=min(min(abs(gD-5.94),abs(gD-7.77)),min(abs(gD-8.20),min(abs(gD-10.11),abs(gD-10.55))));
              float jLine=max(bnd(jRad,0.,.013),bnd(jCon,0.,.014))*(1.-gFar*.5);
              // Precast curb joints (~52 stones around circumference)
              float cAngF=fract((gAng+3.14159265)/6.2831853*52.);
              float cJoint=bnd(min(cAngF,1.-cAngF)*(6.2831853*gD/52.),0.,.014)*(1.-gFar*.5);
              float cId=floor((gAng+3.14159265)/6.2831853*52.);
              // Weathered warm grey-buff concrete slabs (per-slab tone variation + foot-traffic dance wear)
              float hSl=h21g(vec2(segId,ringId+3.7));
              float hSl2=h21g(vec2(segId+11.3,ringId+9.1));
              float gWornT=(gD-7.85)/1.75;
              float wornPath=exp(-gWornT*gWornT)*(.55+.45*n2.g);
              vec3 concCol=mix(vec3(.24,.225,.20),vec3(.36,.34,.30),clamp(hSl*.62+n2.g*.38,0.,1.));
              concCol*=max(.55,1.+pGrit*.38)*mix(clamp(cTex,vec3(.58),vec3(1.38)),vec3(1.),gFar*.55);
              concCol*=.92+.16*hSl2;
              concCol=mix(concCol,concCol*1.12,wornPath*.32); // slightly burnished dance ring
              concCol*=1.-.26*smoothstep(.58,.75,n3.g*.55+n2.r*.45); // grime & weathering patches
              // Hairline cracks across a few concrete slabs
              if(gDCam<36.){
                vec4 pWr=textureGrad(tWear,vW/8.7+.17,wpX/8.7,wpY/8.7);
                float pCrk=max(crackLine(pWr.r*.25,.005),crackLine(pWr.g*.25-.005,.004)*.55)*(1.-smoothstep(20.,36.,gDCam));
                concCol*=1.-pCrk*.55;
              }
              // Red clay paver soldier-course rings (aligned radially along the dance circle!)
              float brickArc=gAng*gD;
              vec2 bUv=vec2(gD,brickArc)/1.18;
              vec3 bTex=scD(bUv,5);
              vec2 bNm=sN(bUv,5)*.78;
              float bCourse=abs(fract(brickArc/.108)-.5);
              float bMortar=bnd(.5-bCourse,0.,.06)*(1.-gFar*.55);
              vec3 brickCol=mix(vec3(.225,.108,.076),vec3(.315,.158,.108),clamp(n2.g*.55+h21g(vec2(floor(brickArc/.108),floor(gD/.25)))*.45,0.,1.));
              brickCol*=mix(clamp(bTex,vec3(.55),vec3(1.35)),vec3(1.),gFar*.5);
              brickCol=mix(brickCol,vec3(.12,.105,.09),bMortar*.68);
              // Precast concrete curb ring
              float hc=h21g(vec2(cId,17.3));
              vec3 curbCol=mix(vec3(.30,.285,.258),vec3(.41,.385,.345),hc*.65+n2.r*.35)*mix(clamp(cTex,vec3(.62),vec3(1.3)),vec3(1.),gFar*.55);
              float cBevel=smoothstep(10.82,10.97,gD);
              curbCol*=mix(1.06,.74,cBevel);
              curbCol=mix(curbCol,vec3(.07,.06,.048),cJoint*.75);
              // Combine materials & darken recessed joints
              vec3 pCol=mix(concCol,brickCol,isBrick);
              pCol=mix(pCol,vec3(.075,.065,.052),jLine*.72*(1.-isCurb));
              pCol=mix(pCol,curbCol,isCurb);
              float pR=mix(mix(.82,.70,pAggH),mix(.86,.68,clamp(dot(bTex,vec3(.333))-.5,0.,1.)),isBrick);
              pR=mix(pR,.84,isCurb);
              vec2 pN=mix(cNm,gRad*bNm.x+gTan*bNm.y,isBrick);
              pN=mix(pN,cNm*.7+gRad*cBevel*.65,isCurb);
              pN+=gTan*((step(.5,angF)*2.-1.)*bnd(jRad,0.,.022)*(1.-isCurb)*.42);
              pN*=(1.-gFar*.8);
              // Winter snow: sweeps bare on the central dance circle, banks around outer curb & wind drifts
              float gCurbBank=smoothstep(9.55,10.92,gD+(n2.r-.5)*.55);
              float gDrift=smoothstep(.46,.76,big*.78+n2.r*.22+(n3.g-.5)*.22);
              float gTrkT=(gD-7.9)/1.85;
              float gTrackFree=1.-exp(-gTrkT*gTrkT)*.76;
              float gSn=clamp(max(gCurbBank*.92,gDrift*gTrackFree*.64),0.,1.)*sm;
              // Rain wetness & crisp shallow puddles (identical to sidewalks)
              float gPf=n1.r*.56+n2.g*.44+(n3.r-.5)*.05;
              float gPTh=.64-uSoak*.10, gPEw=.012+gFw*.7;
              float gP2=pudEnable*smoothstep(gPTh-gPEw,gPTh+gPEw,gPf)*(1.-smoothstep(.05,.30,gSn))*(1.-isCurb*.65);
              float gPRim=pudEnable*smoothstep(gPTh-.055,gPTh-.004,gPf)*(1.-gP2)*(1.-smoothstep(.05,.30,gSn))*(1.-isCurb*.65);
              float gW2=max(gWl*SOAK(smoothstep(.38,.68,n2.r*.7+n1.b*.3)),min(1.,uRain*1.5)*(.78+.3*n2.g))*(1.-smoothstep(.15,.72,gSn));
              float gWetAgg=(1.-smoothstep(.18,.72,pAggH))*gW2;
              pCol*=mix(1.,.40,max(gW2*.90,gP2))*(1.-gPRim*.30);
              pR=mix(pR,mix(.20,.075,gWetAgg),gW2);
              pR=mix(pR,.04,gP2);
              pN=pN*mix(1.,.38,gW2)*mix(1.,.06,gP2)+pudRip(vW,uTime,gP2);
              // Blend winter snow cleanly on top of the stone floor
              pCol=mix(pCol,snowCol,gSn);
              pR=mix(pR,snowR,gSn);
              pN=mix(pN,snN,gSn);
              c=mix(c,pCol,pM);
              gR=mix(gR,pR,pM);
              gN=mix(gN,pN,pM);
              gSnow=mix(gSnow,gSn,pM);
              gWet=mix(gWet,gW2,pM);
              gPud=mix(gPud,gP2,pM);
              gSpec=mix(gSpec,.50,pM);
            }
          }
          // Truck stop asphalt lot (30 x 22 m rotated by uTruck.z): real aggregate asphalt, concrete perimeter curb, parking lines, oil grime, rain puddles & winter snow
          vec2 tRel=vW-uTruck.xy;
          if(dot(tRel,tRel)<460.){
            float tCy=cos(uTruck.z), tSy=sin(uTruck.z);
            vec2 tL=vec2(tRel.x*tCy-tRel.y*tSy, tRel.x*tSy+tRel.y*tCy);
            vec2 tA=abs(tL);
            float tFw=max(pixelFootprint,.004);
            // Worn gravel/soil apron blending the outer curb softly into grass
            float tEdg=max(tA.x-15.0,tA.y-11.0)+(n2.r-.5)*.45+(n3.g-.5)*.22;
            float tApron=(1.-smoothstep(-.05,1.25,tEdg))*smoothstep(-.15,.15,max(tA.x-14.95,tA.y-10.95));
            c=mix(c,mix(vec3(.16,.14,.10),vec3(.24,.215,.165),n2.g),tApron*.58*(1.-sm*.75));
            // Outer contact shadow just off the curb
            float tSh=1.-.30*(1.-smoothstep(0.,.30,max(tA.x-15.0,tA.y-11.0)))*smoothstep(-.04,.02,max(tA.x-15.0,tA.y-11.0));
            c*=mix(tSh,1.,sm*.55);
            // Rounded-corner lot rectangle mask
            vec2 qR=max(tA-vec2(13.8,9.8),0.);
            float tSd=length(qR)+min(max(tA.x-13.8,tA.y-9.8),0.)-1.2;
            float tM=1.-smoothstep(-tFw,tFw,tSd);
            if(tM>.002){
              vec2 aU=vW/2.4+warp*.06;
              vec3 cTex=scD(aU,4);
              vec2 cNm=sN(aU,4)*.42;
              float tGrVal=0., tAgg=.5;
              if(gDCam<60.){
                vec4 gr=textureGrad(tGrit,ROT1*vW/1.25,ROT1*wpX/1.25,ROT1*wpY/1.25);
                tGrVal=(gr.r-.5)*2.*(1.-smoothstep(32.,60.,gDCam));
                tAgg=gr.a;
              }
              // Base weathered dark diesel asphalt + hairline cracks
              vec3 aspCol=vec3(.115,.112,.108)*(.86+.26*n1.b+(n2.g-.5)*.28)*max(.42,1.+tGrVal*.58);
              aspCol*=mix(clamp(cTex,vec3(.70),vec3(1.25)),vec3(1.),gFar*.55);
              if(gDCam<45.){
                vec4 wr=textureGrad(tWear,vW/9.1+.21,wpX/9.1,wpY/9.1);
                float crk=max(crackLine(wr.r*.25,.006),crackLine(wr.g*.25-.005,.004)*.55)*(1.-smoothstep(24.,45.,gDCam));
                aspCol*=1.-crk*.58;
              }
              // Diesel / oil dark staining around the pump islands (-3.5,2) & (3.5,2) and tyre shed (7.6,-4.2)
              float oil1=exp(-dot(tL-vec2(-3.5,2.3),tL-vec2(-3.5,2.3))/4.2);
              float oil2=exp(-dot(tL-vec2(3.5,1.6),tL-vec2(3.5,1.6))/3.6);
              float oil3=exp(-dot(tL-vec2(7.6,-4.2),tL-vec2(7.6,-4.2))/3.2);
              float oilM=clamp((oil1*.65+oil2*.58+oil3*.62)*(.65+.55*n2.r),0.,.85);
              aspCol*=mix(1.,.42,oilM);
              // Concrete perimeter curb (32 cm wide around the rounded rectangle)
              float isCurb=smoothstep(-.38-tFw,-.32+tFw,tSd);
              float cSeg=abs(fract((tL.x+tL.y)/1.5)-.5);
              float cJ=bnd(.5-cSeg,0.,.012)*(1.-gFar*.5);
              vec3 curbCol=mix(vec3(.28,.268,.246),vec3(.38,.365,.332),n2.r*.6+n3.g*.4)*mix(clamp(cTex,vec3(.65),vec3(1.25)),vec3(1.),gFar*.55);
              curbCol=mix(curbCol,vec3(.07,.06,.05),cJ*.72);
              // Faded painted yellow parking lines (6 stalls along front-west edge)
              float lineZ=smoothstep(6.7,6.75,tL.y)*(1.-smoothstep(10.0,10.05,tL.y));
              float lineIdx=floor((tL.x+11.55)/2.2);
              float lineX=bnd(fract((tL.x+11.55)/2.2)*2.2,0.,.065)*step(0.,lineIdx)*step(lineIdx,5.5);
              float pWear=.58+.42*smoothstep(.35,.75,n2.g);
              float paintM=lineZ*lineX*(1.-isCurb)*(1.-sm*.7);
              aspCol=mix(aspCol,vec3(.62,.50,.18)*(.86+.24*n3.r),paintM*.72*pWear);
              // Combine asphalt & concrete curb
              vec3 tCol=mix(aspCol,curbCol,isCurb);
              float tR=mix(mix(.88,.72,tAgg),mix(.84,.72,tAgg),isCurb);
              tR=mix(tR,.34,oilM*(1.-isCurb));
              vec2 tNm=cNm*(1.-gFar*.8);
              // Winter snow: ploughed traffic lanes under canopy stay bare/damp, banked drifts along edges & corners
              float underCanopy=(1.-smoothstep(6.2,9.2,abs(tL.x)))*(1.-smoothstep(3.8,5.8,abs(tL.y-2.0)));
              float edgeBank=smoothstep(-2.4,-.15,tSd+(n2.r-.5)*.9);
              float drift=smoothstep(.44,.76,big*.74+n2.r*.26+(n3.g-.5)*.22);
              float tSn=clamp(max(edgeBank*.92,drift*(1.-underCanopy*.90)*.62),0.,1.)*sm;
              // Rain wetness & puddles
              float tPf=n1.r*.56+n2.g*.44+(n3.r-.5)*.05;
              float tPTh=.63-uSoak*.10, tPEw=.012+tFw*.7;
              float tP2=pudEnable*smoothstep(tPTh-tPEw,tPTh+tPEw,tPf)*(1.-smoothstep(.05,.30,tSn))*(1.-isCurb*.7);
              float tPRim=pudEnable*smoothstep(tPTh-.055,tPTh-.004,tPf)*(1.-tP2)*(1.-smoothstep(.05,.30,tSn))*(1.-isCurb*.7);
              float tW2=max(gWl*SOAK(smoothstep(.38,.68,n2.r*.7+n1.b*.3)),min(1.,uRain*1.5)*(.78+.3*n2.g))*(1.-smoothstep(.15,.72,tSn));
              tCol*=mix(1.,.42,max(tW2*.88,tP2))*(1.-tPRim*.28);
              tR=mix(tR,mix(.20,.08,(1.-smoothstep(.18,.72,tAgg))),tW2);
              tR=mix(tR,.04,tP2);
              tNm=tNm*mix(1.,.36,tW2)*mix(1.,.06,tP2)+pudRip(vW,uTime,tP2);
              tCol=mix(tCol,snowCol,tSn);
              tR=mix(tR,snowR,tSn);
              tNm=mix(tNm,snN,tSn);
              c=mix(c,tCol,tM);
              gR=mix(gR,tR,tM);
              gN=mix(gN,tNm,tM);
              gSnow=mix(gSnow,tSn,tM);
              gWet=mix(gWet,tW2,tM);
              gPud=mix(gPud,tP2,tM);
              gSpec=mix(gSpec,.52,tM);
            }
          }
        }
        // Real-time top-down snow tracks (tyres + footprints): skipped on Low and in summer/rain (uTrackOn=0).
        if(hi>.25 && uTrackOn>.5 && gDCam<36. && gKerb<.85){
          vec2 trkOff=abs(vW-uTrack.xy);
          float trkBox=1.-smoothstep(uTrack.w-6.,uTrack.w-.5,max(trkOff.x,trkOff.y));
          float trkCam=1.-smoothstep(24.,36.,gDCam);
          float trkCov=max(gSnow,carriage?gTrkSlush:0.)*(1.-gKerb);
          float trkM=trkBox*trkCam*(carriage?smoothstep(.02,.24,trkCov):smoothstep(.04,.32,trkCov));
          if(trkM>.005){
            vec2 tUv=fract(vW*uTrack.z);
            vec3 trk=texture2D(tTrack,tUv,0.0).rgb; // 3-arg call: untouched by gather.js fine()
            float tDep=trk.r*trkM;
            vec2 tSl=(trk.gb-vec2(128./255.))*2.*trkM;
            float tSlLen=length(tSl);
            // Keep rim brightening thin on the outer edge only so prints never turn into bright rings in low sun
            float tRim=smoothstep(.10,.48,tSlLen)*(1.-smoothstep(.02,.24,trk.r))*trkM;
            if(tDep>.008 || tSlLen>.03){
              float deepK=smoothstep(.18,.88,trkCov);
              vec3 packedCol=c*vec3(.34,.41,.53);
              vec3 thinUnder=carriage?vec3(.078,.076,.074):vec3(.14,.132,.125);
              vec3 floorCol=mix(thinUnder,packedCol,mix(carriage?.18:.25,.88,deepK));
              float gT=texture2D(tN,vW*4.2).b;
              floorCol*=.84+.30*gT;
              float dStr=smoothstep(.02,.82,tDep);
              c=mix(c,floorCol,clamp(dStr*.95,0.,1.));
              c=mix(c,mix(c,snowCol*1.08,.50),clamp(tRim*mix(.38,.44,deepK),0.,1.));
              gN+=tSl*mix(1.3,2.4,deepK);
              // Damp tyre-polished groove on thin-snow roads catches sky/lamp sheen instead of looking like flat paint
              gR=mix(gR,mix(carriage?.36:.42,.54,deepK),clamp(dStr*.90,0.,1.));
              gSnow=mix(gSnow,gSnow*mix(.18,.72,deepK),dStr);
            }
          }
        }
        diffuseColor.rgb=c;`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        float wetAlpha=gWet*mix(mix(.12,.28,uNight),mix(.32,.68,uNight),smoothstep(.1,.5,uWet));
        // Keep the wet reflection continuous across pool shores, including in daylight.
        if(carriage) wetAlpha=gWet*mix(.34,.72,uNight)*(1.18-gR);
        gl_FragColor.a = 1. - clamp(max(wetAlpha, gPud) * (1. - gPaint * .3) + gIce * .90, 0., .98);
        // only the wet-mirror pass reads this. Low draws straight to the page, and Safari shows a see-through pixel as black
        if(hi<.25) gl_FragColor.a = 1.;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMetal;')
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
      { // water mirrors half as much as stone, and the open-sky picture knows nothing of the walls round a street
        float sk=mix(mix(gSpec,.34,clamp(max(gWet*1.6,gPud),0.,1.)),1.,max(gIce,max(gLake,gSnow*.6))); material.specularColor*=sk; material.specularColorBlended*=sk; material.specularF90*=sk; }`)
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
          float film=max(max(gWet*.85,gPud),gIce)*(1.-gSnow), sheen=(.07+film)*(1.-gSnow*.9), gl=mix(.34,mix(.16,.065,max(gPud,gIce)),film);
          vec3 mir=vec3(0.); float shL=sheen;
          #ifndef SNOW_LAMPS
          shL*=smoothstep(.010,.020,sheen); // deep snow has no mirror image of a lamp worth the sum over all of them
          #endif
          if(shL>0.) for(int i=0;i<uLN;i++){
            vec4 lp=uLP[i], lc=uLC[i]; vec3 dl=lp.xyz-Pw; float k=lp.w;
            if(lc.w<8.){ vec3 dn=normalize(dl); k*=smoothstep(.05,.6,-dot(dn.xz,vec2(sin(lc.w),cos(lc.w)))); } // a signal only shines the way it faces
            if(k>.001) mir+=lc.rgb*k*wspec(dl,Vw,Nw,gl);
          }
          mir*=mix(1.,clamp(.95+gGrain*.9+(n3.g-.5)*1.6,.15,2.),film*(1.-gPud)*(1.-gFar));
          totalEmissiveRadiance+=mir*shL*uNight*(330.+film*165.);
          for(int i=0;i<8;i++){
            vec4 cp=uCarP[i], cc=uCarC[i];
            if(cc.x+cc.y+cc.z<.01) continue;
            vec2 d=vW-cp.xy;
            float face=dot(vdir,cp.zw); vec2 cw=uCarW[i], sd2=vec2(cp.w,-cp.z)*cw.y;
            if(dot(d,d)<8100. && cc.x+cc.y>.01){ // two lamps mirrored under each end of the car
              bool hd=face>0.; vec2 e=cp.xy+cp.zw*hl0(cc.w,hd); float y=hd?cw.x:cw.x+.12;
              vec2 out2=normalize(vW-e); float dirK=smoothstep(-.1,.75,dot(out2,hd?cp.zw:-cp.zw));
              if(dirK>0.){ // behind the lamps there is nothing to mirror
                float s2=wspec(vec3(e.x+sd2.x-vW.x,y,e.y+sd2.y-vW.y),Vw,Nw,gl)+(cw.y>.01?wspec(vec3(e.x-sd2.x-vW.x,y,e.y-sd2.y-vW.y),Vw,Nw,gl):0.);
                totalEmissiveRadiance+=(hd?vec3(1.,.90,.72)*cc.x*13.:vec3(1.,.035,.02)*cc.y*8.)*s2*dirK*sheen*uNight;
              }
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
              // low lamps graze the road: the face of each stone that looks back at the car is lit, its far side is not
              float graze=clamp(1.+gGrain*.75-dot(gN,cp.zw)*2.6*(1.-gSnow*.5),.25,2.4);
              vec3 hCol=vec3(1.,.90,.70)*cc.x*hDiff*beam*(.72+twin*.62)*(1.-film*.45)*graze*uNight;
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
          // Low skips SSR. Model dark wet water with true Schlick Fresnel (om^5) so sky shine grows only at flat viewing angles.
          #ifdef USE_FOG
          if(carriage && hi<.25 && gPud+gWet>.01){
            float ndv=clamp(dot(geometryNormal,geometryViewDir),0.,1.);
            float om=1.-ndv, om2=om*om, om5=om2*om2*om;
            float fres=.02+.98*om5;
            float horVis=smoothstep(.60,.94,om);
            float film=max(gPud,.22*gWet*(1.-gR));
            float texL=dot(diffuseColor.rgb,vec3(.30,.59,.11));
            float grainVis=clamp(texL*8.5,.28,1.);
            float dim=film*(.34+.42*fres);
            reflectedLight.directDiffuse*=1.-dim;
            reflectedLight.indirectDiffuse*=1.-dim;
            vec3 skyRef=mix(fogColor*.16,fogColor*.78,horVis);
            float reflAmt=fres*mix(.32,.95,horVis)*film*mix(.68,1.,grainVis);
            reflectedLight.indirectSpecular=reflectedLight.indirectSpecular*mix(1.,.24+.56*horVis,gPud)+skyRef*reflAmt;
          }
          #endif
          if(gLake>.01){
            // Rough water never mirrors like glass at a flat angle: waves hide each other and show their steep sides.
            vec3 upL=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz), rfL=reflect(-geometryViewDir,geometryNormal);
            float dnL=dot(rfL,upL); if(dnL<.06) rfL=normalize(rfL+upL*(.12-2.*min(dnL,0.)-min(dnL,.06)));
            vec3 nrL=normalize(rfL+geometryViewDir);
            float fresL=.02+.98*pow(1.-clamp(dot(nrL,geometryViewDir),0.,1.),5.);
            float reflAmt=min(fresL,.80)*gLake;
            vec3 skyRef=vec3(.32,.44,.58);
            #ifdef USE_ENVMAP
            skyRef=getIBLRadiance(geometryViewDir,nrL,.05+.25*gLakeD);
            #else
            #ifdef USE_FOG
            skyRef=fogColor*1.08;
            #endif
            #endif
            reflectedLight.directDiffuse*=1.-reflAmt*.78;
            reflectedLight.indirectDiffuse*=1.-reflAmt*.82;
            reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,skyRef,reflAmt);
              // Sun glitter: many small circular sparkles instead of square cells or one big white blob
              if(uSun.y>.02 && uNight<.7){
                vec3 vdL=normalize(cameraPosition-vec3(vW.x,0.,vW.y));
                vec3 hvL=normalize(vdL+normalize(uSun));
                vec2 g1=texture2D(tN,vW*.9+uTime*vec2(.11,.07)).rg-.5, g2=texture2D(tN,ROT1*vW*2.3-uTime*vec2(.13,.17)).gb-.5;
                vec3 spN=normalize(vec3(gN.x+(g1.x+g2.x)*.75,1.,gN.y+(g1.y+g2.y)*.75));
                float glit=pow(max(dot(spN,hvL),0.),900.)*(1.-smoothstep(30.,160.,gDCam));
                vec3 sunTint=mix(vec3(1.15,.68,.38),vec3(1.08,1.05,.98),smoothstep(.04,.28,uSun.y));
                reflectedLight.directSpecular+=sunTint*glit*5.*gLake*(1.-uNight);
              }
          }
          // Thin dielectric water-film / ice clearcoat IBL reflection (without washing out dark wet asphalt)
          float flatAmt=max(gPud,gIce*.85);
          float film=clamp(max(gPud*.42,gWet*.14)+gIce*.88,0.,1.)*(1.-gSnow*.94);
          #ifdef USE_ENVMAP
          // Wet surfaces already use the Standard material's filtered environment and the SSR puddle mask.
          if(gIce>.02){
            vec3 filmN=normalize(mix(geometryNormal,gUpV,flatAmt*.92));
            float ndv=clamp(dot(filmN,geometryViewDir),0.,1.);
            float om=1.-ndv; float om2=om*om;
            float fres=.022+(1.-.022)*(om2*om2*om);
            float fRough=mix(.24,.045,flatAmt);
            vec3 coatEnv=getIBLRadiance(geometryViewDir,filmN,fRough);
            // Attenuate underlying diffuse at grazing angles for energy balance
            reflectedLight.directDiffuse*=1.-fres*film*.28;
            reflectedLight.indirectDiffuse*=1.-fres*film*.35;
            reflectedLight.indirectSpecular+=coatEnv*fres*film*mix(.20,.48,flatAmt);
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
  m.onBeforeCompile = inject(false); m.customProgramCacheKey = () => 'gr1s_v23';
  const bm = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: .92, depthWrite: false }); bm.onBeforeCompile = inject(true); bm.customProgramCacheKey = () => 'gr0s_v19';
  const base = new THREE.Mesh(new THREE.PlaneGeometry(36000, 36000).rotateX(-Math.PI / 2), bm); base.position.y = -.03; base.receiveShadow = true; base.renderOrder = 4.9;
  // The land is painted after everything that stands on it, so no work goes into ground hidden behind buildings, cars and
  // trees. Its layers are stacked in order without writing depth; this last invisible sheet gives them all one depth.
  const sheet = new THREE.Mesh(base.geometry, new THREE.MeshBasicMaterial({ colorWrite: false })); sheet.position.y = -.03; sheet.renderOrder = 6;
  for (const q of [m, bm]) { q.stencilRef = 1; q.stencilFunc = THREE.NotEqualStencilFunc; q.stencilZPass = THREE.ReplaceStencilOp; } // switched on by Ground.front
  return { base, sheet, mat: m };
}
function noiseTex() { const N = 256, d = new Uint8Array(N * N * 4); const oct = (f, seed) => { const g = new Float32Array(f * f).map((_, i) => hash(i % f, Math.floor(i / f), seed)); return (x, y) => { const u = x / N * f, v = y / N * f, i = Math.floor(u), j = Math.floor(v); let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const q = (m, n) => g[((n + f) % f) * f + (m + f) % f]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; };
  for (let c = 0; c < 4; c++) { const o = [8, 16, 32, 64].map((f, i) => oct(f, c * 9 + i)); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0, a = .5; for (const q of o) { v += q(x, y) * a; a *= .5; } d[(y * N + x) * 4 + c] = Math.min(255, v / .9375 * 255); } }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }
// ---------- mesh builder for facades
export class GB {
  constructor() { this.p = []; this.n = []; this.c = []; this.t = []; this.i = []; }
  v(x, y, z, nx, ny, nz, col, u, v, l) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(col[0], col[1], col[2]); this.t.push(u, v, l); return this.p.length / 3 - 1; }
  wall(x0, z0, x1, z1, y0, y1, col, l, cw, fh, ou = 0, ov = 0, vf, col1 = col) { const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz); if (L < .02) return; const nx = dz / L, nz = -dx / L, nu = Math.max(1, Math.round(L / cw)), v1 = vf ?? Math.max(1, Math.round((y1 - y0) / fh)); const a = this.v(x1, y0, z1, nx, 0, nz, col, ou, ov, l), b = this.v(x0, y0, z0, nx, 0, nz, col, ou + nu, ov, l), c = this.v(x0, y1, z0, nx, 0, nz, col1, ou + nu, ov + v1, l), d = this.v(x1, y1, z1, nx, 0, nz, col1, ou, ov + v1, l); this.i.push(a, b, c, a, c, d); }
  quad(pts, col, l, sc = 4) { const [a, b, c] = pts, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const q = Math.hypot(nx, ny, nz) || 1; nx /= q; ny /= q; nz /= q; const ul = Math.hypot(ux, uy, uz) || 1; const id = pts.map(p => { const wx = p[0] - a[0], wy = p[1] - a[1], wz = p[2] - a[2], u = (wx * ux + wy * uy + wz * uz) / ul, d2 = Math.sqrt(Math.max(0, wx * wx + wy * wy + wz * wz - u * u)); return this.v(p[0], p[1], p[2], nx, ny, nz, col, u / sc, d2 / sc, l); }); for (let k = 2; k < id.length; k++) this.i.push(id[0], id[k - 1], id[k]); }
  box(cx, cz, w, d, y0, y1, ry, col, l = L.plain, top = col, tl = l) { const c = Math.cos(ry), s = Math.sin(ry), P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [cx + a * w / 2 * c + b * d / 2 * s, cz - a * w / 2 * s + b * d / 2 * c]); for (let i = 0; i < 4; i++) { const q = P[(i + 1) % 4]; this.wall(P[i][0], P[i][1], q[0], q[1], y0, y1, col, l, 3, 3); } this.quad([P[3], P[2], P[1], P[0]].map(q => [q[0], y1, q[1]]), top, tl); }
  flat(p, y, col, l) { const c = []; for (let i = 0; i < p.length; i += 2) c.push(new THREE.Vector2(p[i], p[i + 1])); let t; try { t = THREE.ShapeUtils.triangulateShape(c, []); } catch { return; } const o = this.p.length / 3; c.forEach(q => this.v(q.x, y, q.y, 0, 1, 0, col, q.x / 4, q.y / 4, l)); t.forEach(f => { const [a, b, d] = f, A = c[a], B = c[b], D = c[d]; ((B.x - A.x) * (D.y - A.y) - (B.y - A.y) * (D.x - A.x)) > 0 ? this.i.push(o + a, o + d, o + b) : this.i.push(o + a, o + b, o + d); }); }
  cyl(cx, cz, r0, r1, y0, y1, col, l, n = 20, uv = 1) { for (let i = 0; i < n; i++) { const a = i / n * 6.28319, b = (i + 1) / n * 6.28319; const f = (t, r, y) => [cx + Math.cos(t) * r, y, cz + Math.sin(t) * r]; const A = f(a, r0, y0), B = f(b, r0, y0), C = f(b, r1, y1), D = f(a, r1, y1); const sl = (r0 - r1) / (y1 - y0 || 1), q = Math.hypot(1, sl); const id = [[A, a, 0], [B, b, 0], [C, b, 1], [D, a, 1]].map(([p, t, v]) => this.v(p[0], p[1], p[2], Math.cos(t) / q, sl / q, Math.sin(t) / q, col, t * uv, v * uv, l)); this.i.push(id[0], id[2], id[1], id[0], id[3], id[2]); } }
  // the same mesh made over several frames: copying a big square's numbers in one go is a visible hitch
  *geoSteps() { const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', this.p], ['normal', this.n], ['color', this.c], ['aT', this.t]]) { g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); yield; } g.setIndex(this.i); yield; g.computeBoundingSphere(); yield; return g; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(this.t, 3)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}
const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const HC = ['#ebe4d6', '#c6cfd2', '#a8b7a5', '#d9c6a3', '#8ea1b2', '#f1ede3', '#c8a384', '#869783', '#c8cac7', '#b3866c', '#e2d2ad', '#758b9a', '#be9688', '#6f7d71', '#69727a', '#bd9a66', '#94564a', '#546475'].map(lin), BC = ['#a5583f', '#8d4a38', '#b97a5a', '#9c6a50', '#c2a184', '#7c4638', '#d2c0a4', '#6d4a40'].map(lin), WHITE = lin('#ffffff'), SNOW = lin('#f7faff'), SLUSH_SNOW = lin('#aeb5be'), TRIM = lin('#f3f1ec'), DARK = lin('#4d5156'), STONE = lin('#f3e9d2');
const CONC = lin('#8f8d88');
const DOOR = ['#8b2f2a', '#2f5d50', '#2c4a6e', '#6a4a2f', '#e0a526', '#5b2f55'].map(lin);
export function obb(p) { const n = p.length / 2; let best = null; for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = p[j * 2] - p[i * 2], dz = p[j * 2 + 1] - p[i * 2 + 1], l = Math.hypot(dx, dz); if (l < 1) continue; const ux = dx / l, uz = dz / l; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (let k = 0; k < n; k++) { const a = p[k * 2] * ux + p[k * 2 + 1] * uz, b = -p[k * 2] * uz + p[k * 2 + 1] * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); } const A = (a1 - a0) * (b1 - b0); if (!best || A < best.A) best = { A, ux, uz, a0, a1, b0, b1 }; } return best; }
// One real window: a pane set back inside a deep casing with shadow jambs, drip cap and sill
function pane3(g, x, z, tx, tz, nx, nz, y0, w, h, trim, id, { bars = 1, rail = 1, lite = 0 } = {}) {
  const at = (s, y, d) => [x + tx * s + nx * d, y, z + tz * s + nz * d], hw = w / 2, y1 = y0 + h, F = .095, O = .085, q = (a, b, c, d, col = trim) => g.quad([a, b, c, d], col, L.plain, 3);
  const jamb = trim.map(v => v * .70);
  const v = (s, y, u, t) => g.v(...at(s, y, .012), nx, 0, nz, WHITE, id + u, (id * 7 % 13) + t, L.pane), a = v(hw, y0, .02, .02), b = v(-hw, y0, .98, .02), c = v(-hw, y1, .98, .98), e = v(hw, y1, .02, .98); g.i.push(a, b, c, a, c, e);
  if (lite) { q(at(hw + F, y0 - F, O), at(-hw - F, y0 - F, O), at(-hw - F, y0, O), at(hw + F, y0, O)); q(at(hw + F, y1, O), at(-hw - F, y1, O), at(-hw - F, y1 + F, O), at(hw + F, y1 + F, O)); for (const s of [-1, 1]) { const i = s * hw, o = s * (hw + F), A = Math.max(i, o), B = Math.min(i, o); q(at(A, y0, O), at(B, y0, O), at(B, y1, O), at(A, y1, O)); } return; }
  const box = (s0, s1, a0, a1, d, jc = trim) => { q(at(s1, a0, d), at(s0, a0, d), at(s0, a1, d), at(s1, a1, d)); q(at(s0, a0, d), at(s0, a0, 0), at(s0, a1, 0), at(s0, a1, d), jc); q(at(s1, a0, 0), at(s1, a0, d), at(s1, a1, d), at(s1, a1, 0), jc); q(at(s1, a1, d), at(s0, a1, d), at(s0, a1, 0), at(s1, a1, 0), jc); q(at(s1, a0, 0), at(s0, a0, 0), at(s0, a0, d), at(s1, a0, d), jc); };
  box(-hw - F, -hw, y0 - F, y1 + F, O, jamb); box(hw, hw + F, y0 - F, y1 + F, O, jamb); box(-hw - F - .04, hw + F + .04, y1, y1 + F + .05, O + .035, jamb); box(-hw - F - .06, hw + F + .06, y0 - F, y0, O + .085, jamb);
  for (let i = 1; i <= bars; i++) { const s = -hw + w * i / (bars + 1); box(s - .022, s + .022, y0, y1, .036, jamb); } if (rail) box(-hw, hw, y0 + h * .5 - .022, y0 + h * .5 + .022, .038, jamb);
}
// what a house is clad in. The far city (farcity.js) asks too, so a street keeps its colours when you come near
export function houseSkin(b, r, r2, h3, h4) {
  const age = hash(b.x, b.z, 41), ageShade = 1.0 - age * .13;
  const rawCol = HC[Math.floor((r * 7.3 + (b.i || 0) * .37) % 1 * HC.length)];
  const q = read(b.look), w = q.wall, earth = w === 3 || w === 10 || w === 11;
  const bcol = (earth || w === 2 ? brick(w, h4) : BC[Math.floor(h4 * BC.length)]).map(v => v * (.92 + .12 * (1 - age)));
  // Varied Regina neighbourhood cladding: full brick, brick lower + siding, lapped siding, stucco, board & batten
  const fullBrick = q.mat === 1 || (w && !earth && w !== 2 ? false : h3 > (earth ? .55 : .80) && r2 >= .16);
  const l = fullBrick ? L.bare : r2 < .14 ? L.render : h3 < .66 ? L.lap : h3 < .80 ? L.batten : L.lap;
  // roof: how far its ends slope in (a share of the width), and which shingle the shader picks
  return { age, bcol, fullBrick, l, col: fullBrick ? bcol : (w ? siding(w, h4) : rawCol).map(v => v * ageShade), hipK: q.shape === 3 ? .5 : q.shape === 2 || q.shape === 4 ? 0 : r < .35 ? .35 : 0, hue: roofHue(q, hash(b.x, b.z, 9)) };
}
function house(g, b, r, r2, meta) {
  const p = b.p, n = p.length / 2, st = Math.max(1, Math.round(b.h / 2.9)), y = b.h, h3 = hash(b.x, b.z, 21 + (b.i || 0) * .13), h4 = hash(b.z, b.x, 33 + (b.i || 0) * .29), fine = !!meta && !LEAN && !LITE;
  const { age, bcol, fullBrick, l, col, hipK, hue } = houseSkin(b, r, r2, h3, h4);
  const base = !fullBrick && h3 > .66 && r2 >= .14 ? (st > 1 ? .45 + 2.75 : 1.25) : 0;
  const trim = h4 < .62 ? TRIM.map(v => v * (1 - age * .08)) : h4 < .82 ? lin('#2f3237') : lin('#5e4939');
  const sh = h4 > .28 && h4 < .62 ? DOOR[Math.floor((h3 * 97 + (b.i || 0))) % DOOR.length].map(v => v * .55) : null;
  const fl = b.f, fj = (fl + 1) % n, fle = Math.hypot(p[fj * 2] - p[fl * 2], p[fj * 2 + 1] - p[fl * 2 + 1]), fdt = (.3 + r2 * .4) * fle, pk = hash(r * 91, r2 * 47), ffar = fdt > fle / 2 ? fdt / 2 - .4 : fdt + (fle - fdt) / 2 + .4, taken = fle >= 7 && pk < .72;
  const concBot = fine ? CONC.map(v => v * .55) : CONC, concTop = fine ? CONC.map(v => v * .84) : CONC;
  const eaveAO = fine ? col.map(v => v * .64) : col, baseBot = fine ? col.map(v => v * .90) : col;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = p[i * 2], az = p[i * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1], le = Math.hypot(bx - ax, bz - az); if (le < .05) continue; const tx = (bx - ax) / le, tz = (bz - az) / le, nx = tz, nz = -tx, front = i === fl;
    g.wall(ax, az, bx, bz, 0, .45, concBot, L.slab, 3, 3, 0, 0, undefined, concTop);
    const wallStart = base || .45;
    if (base) g.wall(ax, az, bx, bz, .45, base, bcol.map(v => v * (fine ? .88 : 1)), L.bare, 3.3, 2.9, 0, 0, undefined, bcol);
    if (fine && y - wallStart > .8) {
      const ye = y - .52;
      g.wall(ax, az, bx, bz, wallStart, ye, baseBot, l, 3.3, 2.9, 0, 0, Math.max(.2, (ye - wallStart) / 2.9), col);
      g.wall(ax, az, bx, bz, ye, y, col, l, 3.3, 2.9, 0, (ye - wallStart) / 2.9, (y - ye) / 2.9, eaveAO);
    } else {
      g.wall(ax, az, bx, bz, wallStart, y, col, l, 3.3, 2.9);
    }
    if (base && fine && le > 1.5) g.box((ax + bx) / 2 + nx * .035, (az + bz) / 2 + nz * .035, le, .11, base - .05, base + .06, Math.atan2(nx, nz), trim);
    else if (fine && le > 2.2) g.box((ax + bx) / 2 + nx * .025, (az + bz) / 2 + nz * .025, le, .08, .42, .50, Math.atan2(nx, nz), trim);
    if (fine) { g.box(ax, az, .18, .18, .45, y, Math.atan2(nx, nz), trim); if (le > 3) g.box((ax + bx) / 2 + nx * .025, (az + bz) / 2 + nz * .025, le, .08, y - .24, y - .04, Math.atan2(nx, nz), trim); }
    if (fine && le > 4.5 && !front) for (const u of le > 8 ? [.24, .72] : [.4]) { const s = le * u; pane3(g, ax + tx * s + nx * .01, az + tz * s + nz * .01, tx, tz, nx, nz, .11, .74, .27, trim, Math.floor(hash(ax + u, az, 13) * 97), { lite: 1 }); }
    if (le < 2.2) continue; const nb = Math.max(1, Math.round(le / (front ? 2.9 : 3.5))), bw = le / nb;
    for (let f = 0; f < st; f++) {
      let sideCount = 0;
      for (let k = 0; k < nb; k++) {
        const s = (k + .5) * bw, q = hash(b.x + i * 7.3 + k * 1.9, b.z + f * 3.1, 5), pic = fine && front && f === 0, y0 = .45 + f * (y - .45) / st + (pic ? .72 : .95), h = Math.min(pic ? 1.52 : 1.3, (y - .45) / st - (pic ? 1.12 : 1.35)); if (h < .6 || y0 + h > y - .32) continue;
        if (front && f === 0 && (Math.abs(s - fdt) < 1.35 || taken && Math.abs(s - ffar) < 2.1)) continue;
        // Guarantee at least one framed window on side walls instead of blank dark panels
        const forceSide = !front && fine && le >= 3.8 && sideCount === 0 && k === nb - 1;
        if (!front && !forceSide && q < (fine ? .26 : .34)) continue;
        const w = Math.min(bw - .7, front && f === 0 ? (fine ? 2.2 : 1.9) : q > .78 ? 1.45 : 1.05); if (w < .5) continue; const X = ax + tx * s, Z = az + tz * s, id = Math.floor(hash(X, Z, 11) * 97);
        sideCount++;
        pane3(g, X, Z, tx, tz, nx, nz, y0, w, h, trim, id, { bars: w > 1.6 ? 2 : w > 1.15 ? 1 : 0, rail: w <= 1.15 ? 1 : 0, lite: !fine });
        if (sh && front && fine && w < 1.6) for (const e of [-1, 1]) { const o = e * (w / 2 + .31); g.box(X + tx * o + nx * .03, Z + tz * o + nz * .03, .36, .06, y0 - .06, y0 + h + .06, Math.atan2(nx, nz), sh, L.batten); }
      }
    }
  }
  const o = obb(p); if (!o) return; let { ux, uz, a0, a1, b0, b1 } = o; if (a1 - a0 < b1 - b0) { [a0, a1, b0, b1] = [b0, b1, -a1, -a0]; [ux, uz] = [-uz, ux]; }
  const e = fine ? .6 : .45, P = (a, h, q) => [a * ux - q * uz, h, a * uz + q * ux], bm = (b0 + b1) / 2, H = Math.min(3.4, (b1 - b0) * (.24 + r2 * .14)), hip = (b1 - b0) * hipK, y1 = y + H, k = L.shingle, rc = r > .45 ? [SNOW[0], SNOW[1], 1 - .1 * hue] : [.62, .66, .7 - .1 * hue], th = .16;
  const A = P(a0 - e, y - .1, b0 - e), B = P(a1 + e, y - .1, b0 - e), C = P(a1 + e, y - .1, b1 + e), D = P(a0 - e, y - .1, b1 + e), R0 = P(a0 - e + hip, y1, bm), R1 = P(a1 + e - hip, y1, bm), up = q => [q[0], q[1] + th, q[2]];
  g.quad([up(D), up(C), up(R1), up(R0)], rc, r2 > .35 ? L.snow : k); g.quad([up(B), up(A), up(R0), up(R1)], rc, r2 > .55 ? L.snow : k);
  if (hip) { g.quad([up(A), up(D), up(R0)], rc, L.snow); g.quad([up(C), up(B), up(R1)], rc, L.snow); } else { const E0 = P(a0, y, b0), E1 = P(a0, y, b1), E2 = P(a0, y1 - .05, bm), F0 = P(a1, y, b0), F1 = P(a1, y, b1), F2 = P(a1, y1 - .05, bm); const gl = (l === L.bare || l === L.render) ? l : l === L.lap ? (r2 > .5 ? L.lap : L.batten) : l; g.quad([E0, E1, E2], fine ? eaveAO : col, gl); g.quad([F1, F0, F2], fine ? eaveAO : col, gl);
    if (fine && H > 1.05) for (const [a, s] of [[a0, -1], [a1, 1]]) { const c = P(a, 0, bm), nx = ux * s, nz = uz * s; if (H > 1.85) pane3(g, c[0], c[2], -nz, nx, nx, nz, y + .22, .68, .76, trim, Math.floor(h3 * 70), { bars: 0 }); else { g.box(c[0] + nx * .03, c[2] + nz * .03, .54, .07, y + H * .34, y + H * .34 + .52, Math.atan2(nx, nz), trim); for (let i = 0; i < 4; i++) g.box(c[0] + nx * .06, c[2] + nz * .06, .42, .05, y + H * .34 + .06 + i * .105, y + H * .34 + .10 + i * .105, Math.atan2(nx, nz), DARK); } } }
  // shaded undersides so overhangs cast realistic contact shadow instead of glowing white
  const soffitC = fine ? TRIM.map(v => v * .58) : TRIM;
  g.quad([A, B, C, D], soffitC, L.plain); if (!hip) { g.quad([R0, R1, C, D], soffitC, L.plain); g.quad([R1, R0, A, B], soffitC, L.plain); }
  for (const [q, w] of [[A, B], [B, C], [C, D], [D, A]]) { g.quad([[w[0], w[1] - .12, w[2]], [q[0], q[1] - .12, q[2]], up(q), up(w)], trim, L.plain); }
  if (!hip) for (const [q, w] of [[D, R0], [R0, A], [B, R1], [R1, C]]) g.quad([w, q, up(q), up(w)].map(v => [v[0], v[1], v[2]]), trim, L.plain);
  // snow hanging over both eaves (rounded uneven lip built in addHouseDetails)
  if (fine && !meta) for (const q of [b0 - e + .05, b1 + e - .05]) for (let s = 0; s < 3; s++) { const len = (a1 - a0 + e * 2 - hip * .6) / 3, c = P(a0 - e + hip * .3 + len * (s + .5), 0, q), t = .08 + .16 * hash(b.x + s, b.z + q, 63); g.box(c[0], c[2], len + .02, .26 + t * .4, y - .02, y + t, Math.atan2(-uz, ux), SNOW, L.snow + .3); }
  // the porch: where it stands, what roof it has, and whether the main roof slopes down to the street behind it
  const plan = frontPlan(fle, fdt, pk), wide = fine && porchKind(y, fle, r, r2, plan), fnx = (p[fj * 2 + 1] - p[fl * 2 + 1]) / (fle || 1), fnz = -(p[fj * 2] - p[fl * 2]) / (fle || 1), fd = fnx * -uz + fnz * ux;
  const toStreet = hip > 0 || Math.abs(fd) > .7 && Math.abs((p[fl * 2] * -uz + p[fl * 2 + 1] * ux) - (fd > 0 ? b1 : b0)) < .6;
  if (fine) roofTrim(g, b, { P, a0, a1, b0, b1, bm, e, y, y1, H, hip, rc, k, trim, col, l, ux, uz, fl, fj, p, fdt, fle, h3, plain: wide === 'gable' });
  if (r > .28) { const c = P(a0 + (a1 - a0) * (.3 + r2 * .4), 0, bm + (b1 - b0) * .12); g.box(c[0], c[2], .78, .64, y, y1 + .75, 0, lin('#8a5240'), L.brick, SNOW, L.snow); g.box(c[0], c[2], .9, .76, y1 + .65, y1 + .8, 0, lin('#4c5055'), L.plain, SNOW, L.snow); }
  const f = b.f, j = (f + 1) % n, x0 = p[f * 2], z0 = p[f * 2 + 1], dx = p[j * 2] - x0, dz = p[j * 2 + 1] - z0, le = Math.hypot(dx, dz) || 1, nx = dz / le, nz = -dx / le, t = .3 + r2 * .4, dx0 = x0 + dx * t, dz0 = z0 + dz * t, ry = Math.atan2(nx, nz);
  porch(g, { x0, z0, dx: dx / le, dz: dz / le, le, nx, nz, ry, r, r2, y, dt: t * le, col, trim, rc, snowy: r2 > .35 });
  
  if (wide) veranda(g, { x0, z0, dx: dx / le, dz: dz / le, nx, nz, ry, r, r2, y, dt: t * le, trim, brick: bcol, col, wall: base ? L.bare : l, roof: rc, snowy: r2 > .35, kind: wide, eave: toStreet ? { slope: (H + .1) / (hip && Math.abs(fd) < .7 ? hip : (b1 - b0) / 2 + e), over: e } : null }, plan);
  if (le > 3) { g.box(dx0 + nx * .04, dz0 + nz * .04, 1.25, .16, .45, 2.75, ry, trim); const dc = DOOR[Math.floor(r * 97) % DOOR.length]; g.box(dx0 + nx * .1, dz0 + nz * .1, .95, .14, .5, 2.6, ry, dc); if (fine) { const tx = dx / le, tz = dz / le; for (const s of [-1, 1]) for (const [a, c] of [[.62, 1.15], [1.25, 1.75]]) g.box(dx0 + nx * .175 + tx * s * .22, dz0 + nz * .175 + tz * s * .22, .3, .02, a, c, ry, dc.map(v => v * .72)); pane3(g, dx0 + nx * .175, dz0 + nz * .175, tx, tz, nx, nz, 1.95, .56, .42, dc, Math.floor(r * 90), { bars: 1, rail: 0 }); g.box(dx0 + nx * .2 + tx * .37, dz0 + nz * .2 + tz * .37, .05, .09, 1.42, 1.5, ry, lin('#c9b27a')); } if (!wide) { g.box(dx0 + nx * .7, dz0 + nz * .7, 1.95, 1.35, 0, .42, ry, lin('#9a968e'), L.slab, SNOW, L.snow); g.box(dx0 + nx * 1.58, dz0 + nz * 1.58, 1.55, .52, 0, .2, ry, lin('#9a968e'), L.slab, SNOW, L.snow); }
    if (r2 > .18 && !wide) { g.box(dx0 + nx * .78, dz0 + nz * .78, 2.4, 1.6, 2.86, 3.04, ry, trim, L.plain, SNOW, L.snow); g.box(dx0 + nx * .78, dz0 + nz * .78, 2.46, 1.66, 2.82, 2.88, ry, DARK, L.plain); for (const s of [-1, 1]) { g.box(dx0 + nx * 1.32 + nz * s * 1.0, dz0 + nz * 1.32 - nx * s * 1.0, .13, .13, .4, 2.86, ry, trim); g.box(dx0 + nx * 1.32 + nz * s * 1.0, dz0 + nz * 1.32 - nx * s * 1.0, .20, .20, .4, .54, ry, trim); } } }
  if (meta) addHouseDetails(g, { x0, z0, dx: dx / le, dz: dz / le, le, nx, nz, ry, y, r, r2, dt: t * le, col, y1, bm, o: { a0, a1, b0, b1, ux, uz }, bulbs: meta.bulbs, plumes: meta.plumes, b, fine, under: wide && y < 4.4 ? plan : null, gable: wide === 'gable' });
}
// Eavestroughs with dark lip shadow, ridge cap, vents, and front gable dormer
function roofTrim(g, b, { P, a0, a1, b0, b1, bm, e, y, y1, H, hip, rc, k, trim, col, l, ux, uz, fl, fj, p, fdt, fle, h3, plain }) {
  const ry = Math.atan2(-uz, ux), mid = (a0 + a1) / 2, len = a1 - a0 + e * 2, wid = b1 - b0 + e * 2;
  const troughC = trim.map(v => v * .90);
  for (const q of [b0 - e - .06, b1 + e + .06]) {
    const c = P(mid, 0, q);
    g.box(c[0], c[2], len + .04, .14, y - .15, y - .01, ry, troughC, L.plain, DARK, L.plain);
  }
  if (hip > 0) {
    const ry2 = Math.atan2(ux, -uz);
    for (const q of [a0 - e - .06, a1 + e + .06]) {
      const c = P(q, 0, bm);
      g.box(c[0], c[2], wid + .04, .14, y - .15, y - .01, ry2, troughC, L.plain, DARK, L.plain);
    }
  }
  const rl = len - hip * 2; if (rl > 1) { const c = P(mid, 0, bm); g.box(c[0], c[2], rl, .26, y1 + .12, y1 + .2, ry, rc.map(v => v * .8), k); }
  for (const u of [.24, .7]) { const c = P(a0 + (a1 - a0) * (u + h3 * .1), 0, bm + (b1 - b0) * .2), yy = y1 - H * .4; g.box(c[0], c[2], .09, .09, yy, yy + .55, ry, DARK); }
  const x0 = p[fl * 2], z0 = p[fl * 2 + 1], tx = (p[fj * 2] - x0) / fle, tz = (p[fj * 2 + 1] - z0) / fle, nx = tz, nz = -tx, slope = H / ((b1 - b0) / 2 + e); if (fle < 7.5 || Math.abs(nx * ux + nz * uz) > .2 || h3 > .58 || plain) return;
  const side = nx * -uz + nz * ux, wallB = x0 * -uz + z0 * ux, edge = side > 0 ? b1 : -b0; if (Math.abs((side > 0 ? wallB : -wallB) - edge) > .4) return; const w = Math.min(2.3, H / slope * .8), up = w * slope, s = Math.min(fle - w - .3, Math.max(w + .3, fdt)), at = (q, d, yy) => [x0 + tx * (s + q) + nx * d, yy, z0 + tz * (s + q) + nz * d];
  const o = .28, yb = y + .06, W = w + o, u2 = W * slope, back = -(u2 / slope) + e, T = at(0, e + .12, yb + u2), BK = at(0, back, yb + u2);
  g.quad([at(w, .02, y - .05), at(-w, .02, y - .05), at(0, .02, y + up)], col, l === L.lap ? L.batten : l, 3); pane3(g, x0 + tx * s, z0 + tz * s, tx, tz, nx, nz, y + .12, .62, Math.min(.55, up * .42), trim, Math.floor(h3 * 90), { bars: 0, rail: 0 });
  const E0 = at(W, e + .12, yb), E1 = at(-W, e + .12, yb), V0 = at(W, e, yb), V1 = at(-W, e, yb), sn = rc[0] > .9 ? L.snow : k; g.quad([E0, V0, BK, T], rc, sn); g.quad([V1, E1, T, BK], rc, sn); // both slopes
  const dn = q => [q[0], q[1] - .16, q[2]]; g.quad([dn(E0), dn(T), T, E0].reverse(), trim, L.plain); g.quad([dn(T), dn(E1), E1, T].reverse(), trim, L.plain); g.quad([dn(E0), dn(V0), dn(BK), dn(T)].reverse(), trim, L.plain); g.quad([dn(V1), dn(E1), dn(T), dn(BK)].reverse(), trim, L.plain);
}
function porch(g, { x0, z0, dx, dz, le, nx, nz, ry, r, r2, y, dt, col, trim, rc, snowy }) {
  if (le < 7) return; const at = (s, d) => [x0 + dx * s + nx * d, z0 + dz * s + nz * d], far = dt > le / 2 ? dt / 2 - .4 : dt + (le - dt) / 2 + .4, room = Math.abs(dt > le / 2 ? dt : le - dt) - 1.4, k = hash(r * 91, r2 * 47);
  if (k < .3 && room > 4) { const q = at(far, .06); g.box(q[0], q[1], 3.35, .18, 0, 2.52, ry, TRIM); g.box(q[0] + nx * .06, q[1] + nz * .06, 3.45, .12, 2.46, 2.58, ry, DARK); const d = at(far, .10); const gc = k < .15 ? lin('#dcded8') : lin('#5d6870'); g.box(d[0], d[1], 2.9, .14, .02, 2.3, ry, gc); for (let a = 0; a < 4; a++) for (let c = 0; c < 4; c++) { const e = at(far + (c - 1.5) * .69, .175); if (a === 3) pane3(g, e[0], e[1], dx, dz, nx, nz, 1.84, .52, .28, gc, 90 + c, { lite: 1 }); else g.box(e[0], e[1], .56, .035, .12 + a * .56, .52 + a * .56, ry, gc.map(v => v * .74)); } }
  else if (k < .72 && room > 3.2) { const q = at(far, .35); g.box(q[0], q[1], 2.6, .8, .9, 2.55, ry, TRIM, L.plain, SNOW, L.snow); const w = at(far, .77); for (const s of [-1, 0, 1]) pane3(g, w[0] + dx * s * .72 - nx * .01, w[1] + dz * s * .72 - nz * .01, dx, dz, nx, nz, 1.15, .6, 1.2, TRIM, Math.floor(r * 90), { bars: 0, rail: 0 }); g.box(q[0], q[1], 2.3, .7, .45, .9, ry, col); }
  if (k < .3 && room > 4 && !LEAN && !LITE && y > 2.9) garageFrame(g, at, nx, nz, ry, far, trim, rc, snowy);
  if (!LEAN && !LITE && porchKind(y, le, r, r2, frontPlan(le, dt, k))) return;
  // Connected porch side railings anchored to house wall and front post
  for (const s of [-1, 1]) { const q = at(dt + s * 1.0, .68); g.box(q[0], q[1], .08, 1.32, .94, 1.03, ry, TRIM); g.box(q[0], q[1], .06, 1.32, .48, .54, ry, TRIM); for (let i = 0; i < 4; i++) { const e = at(dt + s * 1.0, .16 + i * .39); g.box(e[0], e[1], .06, .06, .42, .96, ry, TRIM); } }
}
// neighbouring office blocks are different stone and metal: warm limestone, buff, grey, bronze, plain
const TOWER = ['#ffffff', '#f1e2c8', '#d9c3a6', '#c9cdd2', '#b9a797', '#e8ded0'].map(lin);
// house numbers climb by a hundred a block, away from the middle of town, as Regina's do
const houseNo = b => { const v = Math.abs(Math.abs(b.x) > Math.abs(b.z) ? b.x : b.z); return 100 * (1 + Math.floor(v / 120)) + 1 + Math.floor(v % 120 / 1.3); };
// what a block is made of: wall picture, colour, height of a floor, width of a bay, height of the shop floor
export function blockSkin(b, r, r2, name) {
  const k = b.k, H = b.h, q = read(b.look), w = q.wall, mc = /McCallum Hill Centre - Tower/.test(name), earth = w === 3 || w === 10 || w === 11;
  let ley = k === 2 ? (r2 > .72 ? L.arch : L.brick) : k === 3 ? (r < .5 ? L.apt : r < .62 ? L.ribbon : L.brick) : k === 4 ? (mc || r < .2 ? L.bluglass : r < .45 ? L.curtain : r < .62 ? L.glass : r < .85 ? L.ribbon : L.apt) : k === 5 ? L.metal : L.stone;
  // what the open map says about it decides the kind of wall: blue and mirrored is all glass, brown and orange is brick
  if (w && k === 4) ley = q.mat === 2 || w === 7 || w === 12 ? L.bluglass : earth || q.mat === 1 ? L.brick : w === 6 ? L.curtain : q.use === 1 ? L.apt : L.ribbon;
  if (w && k === 3) ley = earth || q.mat === 1 ? L.brick : L.apt;
  let col = k === 2 ? BC[Math.floor(r * BC.length)] : k === 3 ? (ley === L.apt ? HC[Math.floor(r2 * HC.length)] : BC[Math.floor(r2 * BC.length)]) : k === 5 ? lin(['#c8d0d4', '#9fb3c4', '#d8cdb8', '#a8b8a6'][Math.floor(r * 4)]) : k === 6 ? STONE : mc ? lin('#9fc4d4') : ley === L.ribbon || ley === L.glass || ley === L.curtain ? TOWER[Math.floor(r2 * TOWER.length)] : WHITE;
  if (w && k !== 6) col = ley === L.bluglass ? WHITE : ley === L.brick || ley === L.arch ? brick(w, r2) : siding(w, r2);
  // tall neighbours are never one stone: each takes its own depth of tone
  else if (H > 18) { const t = [1, .74, 1.06, .86, .64][Math.floor(hash(b.x, b.z, 91) * 5)]; col = col.map(v => v * t); }
  const sh = k === 2 || (k === 4 && H > 14) ? Math.min(3.6, H - .7) : 0, fl = q.floors - (sh ? 1 : 0); // the real number of floors, where it is known
  return { mc, ley, col, fh: fl > 0 && k !== 5 ? Math.max(2.5, Math.min(5, (H - sh) / fl)) : k === 4 ? 3.5 : k === 6 ? 4.2 : k === 5 ? 4 : 3.4, cw: k === 4 ? 3.2 : k === 6 ? 3.8 : k === 5 ? 6 : 3.6, sh, ov: Math.floor(r2 * 31), style: Math.floor(hash(b.x, b.z, 57) * 8) };
}
function block(g, b, r, r2, name, meta, mid = !!meta) {
  const p = b.p, n = p.length / 2, k = b.k, H = b.h, par = Math.min(.6, H * .08), { mc, ley, col, fh, cw, sh, ov, style } = blockSkin(b, r, r2, name);
  let fireDone = false, adDone = false;
  for (let i = 0; i < (inKit(b) ? 0 : n); i++) { const j = (i + 1) % n, a = [p[i * 2], p[i * 2 + 1], p[j * 2], p[j * 2 + 1]]; const le = Math.hypot(a[2] - a[0], a[3] - a[1]), front = i === b.f || k === 4;
    const start = Math.floor(hash(b.x + i * 3.7, b.z, 19) * 32), ou = start, nx = le > 0.01 ? (a[3] - a[1]) / le : 0, nz = le > 0.01 ? -(a[2] - a[0]) / le : 0;
    // a real way in on the street side of flats, offices and public buildings
    const wayIn = !LEAN && !LITE && (mid || H > 26) && i === b.f && le > 7 && H > 5 && (k === 3 || k === 4 || k === 6); let door = null;
    if (sh && front && le > 3) { if (wayIn) door = wallWithDoor(g, a, le, sh, WHITE, L.shop, 3.6, 3.6, i, ov); else g.wall(...a, 0, sh, WHITE, L.shop, 3.6, 3.6, i, ov, 1); if (H - sh > 2.4) g.wall(...a, sh, H, col, styled(ley, style), cw, fh, ou, ov); else g.wall(...a, sh, H, col, L.plain, cw, fh); g.box((a[0] + a[2]) / 2 + nx * .14, (a[1] + a[3]) / 2 + nz * .14, le, .34, sh, sh + .26, Math.atan2(nx, nz), DARK, L.plain, SNOW, L.snow); }
    else if (k === 2 && H < 6 && front && le > 5) { g.wall(...a, 0, H, col, L.brick, cw, 40, 0, 0, .05); g.wall(a[0] + (a[2] - a[0]) * .06 + nx * .06, a[1] + (a[3] - a[1]) * .06 + nz * .06, a[2] - (a[2] - a[0]) * .06 + nx * .06, a[3] - (a[3] - a[1]) * .06 + nz * .06, 0, Math.min(3.1, H - .9), WHITE, L.shop, 3.4, 3.3, i, ov, 1); }
    else if (k === 2 && H < 6) { g.wall(...a, 0, H, col, r2 < .5 ? L.plain : L.metal, cw, fh); if (meta && le > 6) { const ry = Math.atan2(nx, nz), tx = (a[2] - a[0]) / le, tz = (a[3] - a[1]) / le, at = (s, d) => [a[0] + tx * s + nx * d, a[1] + tz * s + nz * d], bn = Math.min(6, Math.max(1, Math.floor(le / 8))); for (let q = 0; q <= bn; q++) { const p2 = at(.35 + (le - .7) * q / bn, .09); g.box(p2[0], p2[1], .34, .2, 0, H - .1, ry, col.map(v => v * .76), L.plain); } const pm = at(le * .5, .05); g.box(pm[0], pm[1], le, .12, 0, Math.min(.55, H * .18), ry, lin('#4c5258'), L.plain); if (le > 8 && H > 3.2) { const ds = le * (.25 + r2 * .45), pd = at(ds, .06); g.box(pd[0], pd[1], 1.25, .12, 0, 2.28, ry, DARK, L.plain); g.box(pd[0], pd[1], .96, .15, .02, 2.15, ry, lin('#3d4349'), L.plain); const pc = at(ds, .46); g.box(pc[0], pc[1], 1.65, .92, 2.38, 2.52, ry, DARK, L.plain, SNOW, L.snow); const pe = at(ds + 1.35, .12); g.box(pe[0], pe[1], .54, .22, 1.15, 1.85, ry, lin('#8c949c'), L.plain, SNOW, L.snow); const pv = at(le * .78, .08); g.box(pv[0], pv[1], 1.3, .16, H - 1.9, H - 1.2, ry, lin('#363c42'), L.metal, SNOW, L.snow); } } }
    else if (wayIn) door = wallWithDoor(g, a, le, H, col, styled(ley, style), cw, fh, ou, ov);
    else g.wall(...a, 0, H, col, styled(ley, style), cw, fh, ou, ov);
    if (door) entrance(g, a, le, nx, nz, door, { k, r, r2, H, no: houseNo(b) });
    if (!LEAN && !LITE && (k === 5 || (k === 2 && H < 14 && (H < 6 || (i !== b.f && !sh)))) && le > 1) {
      // where this wall's own doors already are, so the snow bank leaves them clear
      const nd = k === 5 ? Math.min(5, Math.floor(le / 12)) : 0, doors = Array.from({ length: nd }, (_, q) => [le * (q + .5) / nd, 2.3]);
      if (k === 2 && H < 6 && meta && le > 8 && H > 3.2 && !(front && le > 5)) doors.push([le * (.25 + r2 * .45), 1.1]);
      dressWall(g, b, a, le, nx, nz, { H, col, r, r2, i, front: i === b.f, hashFn: hash, doors });
    }
    if (le > 1) { g.box((a[0] + a[2]) / 2, (a[1] + a[3]) / 2, le + .26, .42, H - .04, H + .22, Math.atan2(nx, nz), k === 6 ? STONE : LEAN || LITE ? DARK : capColour(r2), L.plain, LEAN || LITE ? SNOW : capColour(r2), LEAN || LITE ? L.snow : L.plain);
      if (le > 5) {
        trims(g, a, le, nx, nz, { k, H, sh, front: i === b.f, col, r, r2, ley, i, start, cw, fh });
        if (mid && !LEAN && !LITE && (k === 6 || (door && k === 3))) footAndBelt(g, a, le, nx, nz, door || { s0: le + .06, s1: le + .06, cv: H / grid(le, H, cw, fh)[1] }, { k, col });
        if ((meta || H > 26) && k === 4 && !mc) addOfficeFrame(g, a, le, nx, nz, { H, sh: sh && front ? sh : 0, fh, r, door });
        else if (meta && !LEAN && !LITE && k !== 5 && !(k === 2 && H < 6) && ley !== L.bluglass && ley !== L.curtain && (front || ((k === 2 || k === 3) && r > .45) || k === 6)) {
          addWindowRelief(g, a, le, nx, nz, { w: { l: ley, style, start, y0: sh && front ? sh : 0, y1: H, cw, fh }, skip: sh && front ? sh + .25 : 0, door: door?.c, top: H - .3, k, col, r });
        }
        if (meta && i === b.f && H < 14 && r > .45) {
          addIcicleRow(g, a[0] + nx * .18, a[1] + nz * .18, a[2] + nx * .18, a[3] + nz * .18, H - .12, nx, nz, b.x + i * 7.3, .45, 2.2);
        }
        if (meta && (k === 2 || k === 3 || k === 5 || k === 6) && (i % 2 === 0 || (k === 5 && le > 20)) && H < 28) addDownpipe(g, a[0], a[1], nx, nz, 0, H - .2);
        if (meta && i !== b.f && H < 26) addWallDetails(g, a, le, nx, nz, { k, H, r, r2, i, front: i === b.f });
        if (meta && !fireDone && k === 2 && i !== b.f && H >= 7 && H < 24 && le > 6 && r < .48) {
          fireDone = true;
          addFireEscape(g, a, le, nx, nz, H, le * (.35 + r2 * .3));
        }
        // Faded vintage Gujarati/English painted wall ad on blank brick side wall
        if (meta && !adDone && k === 2 && i !== b.f && H >= 6.5 && H < 24 && le >= 7.5 && r2 > .28) {
          adDone = true;
          const slot = Math.floor(hash(b.x, b.z, 77) * 4), u0 = (slot % 2) * .5, v0 = slot < 2 ? .5 : 0;
          const aw = Math.min(le * .68, 7.6), ah = aw * .5, ay = Math.min(H - ah - 1.2, Math.max(2.6, H * .50));
          const tx = (a[2] - a[0]) / le, tz = (a[3] - a[1]) / le, sc = le * .5;
          const ax0 = a[0] + tx * (sc + aw * .5) + nx * .035, az0 = a[1] + tz * (sc + aw * .5) + nz * .035;
          const ax1 = a[0] + tx * (sc - aw * .5) + nx * .035, az1 = a[1] + tz * (sc - aw * .5) + nz * .035;
          const v0i = g.v(ax0, ay, az0, nx, 0, nz, WHITE, u0, v0, L.ad);
          const v1i = g.v(ax1, ay, az1, nx, 0, nz, WHITE, u0 + .5, v0, L.ad);
          const v2i = g.v(ax1, ay + ah, az1, nx, 0, nz, WHITE, u0 + .5, v0 + .5, L.ad);
          const v3i = g.v(ax0, ay + ah, az0, nx, 0, nz, WHITE, u0, v0 + .5, L.ad);
          g.i.push(v0i, v1i, v2i, v0i, v2i, v3i);
        }
      }
    }
  }
  const o = obb(p);
  if (LEAN || LITE) g.flat(p, H - par, SNOW, L.snow); else roofDeck(g, b, o, par, r, r2, hash, pip, !!meta);
  if (meta && o) addRoofClutter(g, b, o, par, r, r2, hash, pip, meta.plumes);
  else if (!meta && o && H > 24 && !/Sasktel|Legislative/.test(name)) { addSkylinePlant(g, b, o, par, r, r2, pip); if (!LEAN && !LITE) addRoofClutter(g, b, o, par, r, r2, hash, pip, null); }
}
// what makes a wall read as a building: cornices, piers, awnings, canopies, balconies
const AWN = ['#a3262c', '#1f5c46', '#1d3f6e', '#c98414', '#3a3d42', '#6b2447'].map(lin), RAIL = lin('#3a4046');
function trims(g, a, le, nx, nz, { k, H, sh, front, col, r, r2, ley, i, start, cw, fh }) {
  const ry = Math.atan2(nx, nz), tx = (a[2] - a[0]) / le, tz = (a[3] - a[1]) / le, at = (s, d) => [a[0] + tx * s + nx * d, a[1] + tz * s + nz * d], mid = at(le / 2, .14), dim = col.map(v => v * .8);
  if ((k === 2 || k === 6 || (k === 3 && ley === L.brick)) && H > 5) { const c = k === 6 ? STONE : r2 < .5 ? TRIM : dim; g.box(mid[0], mid[1], le + .34, .60, H - .55, H - .18, ry, c, L.plain, SNOW, L.snow); g.box(mid[0], mid[1], le + .12, .32, H - .95, H - .55, ry, dim); if (front && le < 45) for (let s = .5; s < le; s += 1.5) { const q = at(s, .32); g.box(q[0], q[1], .22, .32, H - .85, H - .55, ry, c); } }
  if ((k === 2 || k === 3) && H > 6 && le > 9) { const n = Math.min(9, Math.round(le / 7)); for (let q = 0; q <= n; q++) { const nu = grid(le, H, cw, fh)[0], w = at(Math.min(le - .3, Math.max(.3, Math.round(q * nu / n) * le / nu)), .09); g.box(w[0], w[1], .58, .22, sh && front ? sh + .25 : 0, H - .95, ry, dim, L.plain); } }
  if (k === 2 && front) { const c = AWN[Math.floor(r * 53) % AWN.length], n = Math.max(1, Math.round(le / 7.2)), y = Math.min(3, H - 1), w = le / n; for (let q = 0; q < n; q++) {
    if (hash(q, r * 99) < .25) continue;
    const s0 = w * q + .5, span = w - 1, m = Math.max(3, Math.round(span / .55)), y1 = y - .15, y0 = y - .85;
    const P = (s, d, h) => { const p = at(s, d); return [p[0], h, p[1]]; };
    const face = (pts, col, l = L.plain) => { g.quad(pts.slice().reverse(), col, l); g.quad(pts, col.map(v => v * .55), L.plain); };
    for (let k = 0; k < m; k++) {
      const u = s0 + span * k / m, v = s0 + span * (k + 1) / m, mu = (u + v) / 2, tone = c.map(x => x * (k % 2 ? .9 : 1.04));
      for (const [e, f] of [[u, mu], [mu, v]]) {
        const se = e === mu ? .07 : 0, sf = f === mu ? .07 : 0;
        const ym = (y0 + y1) / 2;
        face([P(f, 1.35, y0 - sf * .5), P(f, .74, ym - sf), P(e, .74, ym - se), P(e, 1.35, y0 - se * .5)].reverse(), tone);
        face([P(f, .74, ym - sf), P(f, .12, y1), P(e, .12, y1), P(e, .74, ym - se)].reverse(), tone);
        g.quad([P(e, .13, y1 + .05), P(e, .5 + .12 * hash(k, q), (y1 + ym) / 2 + .12 - se), P(f, .5 + .12 * hash(k + 1, q), (y1 + ym) / 2 + .12 - sf), P(f, .13, y1 + .05)], SNOW, L.snow);
      }
      face([P(u, 1.35, y0 - .17), P(u, 1.35, y0), P(mu, 1.35, y0 - .035), P(mu, 1.35, y0 - .27)], tone.map(x => x * .86));
      face([P(mu, 1.35, y0 - .27), P(mu, 1.35, y0 - .035), P(v, 1.35, y0), P(v, 1.35, y0 - .17)], tone.map(x => x * .86));
    }
  } }
  // Apartment balconies: clean slab + slim handrail + corner posts + mid/picket bars (no solid floating cyan boxes)
  if (k === 3 && H > 6 && H < 45 && le > 12 && ley === L.apt) { const [nu, fl] = grid(le, H, cw, fh), skip = nu > 14 ? 4 : 2; for (let q = 0; q < nu; q++) if (((start + q) & 1) && (start + q) % skip < 2) for (let f = 1; f < fl; f++) { const s = le - (q + .5) * le / nu, w = at(s, .72), y = f * H / fl, o = at(s, 1.40); g.box(w[0], w[1], 3.3, 1.42, y - .10, y + .06, ry, TRIM, L.plain, SNOW, L.snow); g.box(o[0], o[1], 3.3, .06, y + .98, y + 1.04, ry, RAIL, L.plain); g.box(o[0], o[1], 3.3, .04, y + .16, y + .20, ry, RAIL, L.plain); for (const sd of [-1, 0, 1]) { const ep = at(s + sd * 1.6, 1.40); g.box(ep[0], ep[1], .06, .06, y + .06, y + 1.02, ry, RAIL, L.plain); } } }
  if (k === 5) { // Real paneled steel roll-up loading doors (no L.siding house window!) with hood, bollards & lamp
    const n = Math.min(5, Math.floor(le / 12)), dh = Math.min(3.8, H - .8);
    for (let q = 0; q < n; q++) {
      const s = le * (q + .5) / n, w = at(s, .07), dc = q % 2 ? lin('#d4d8dc') : lin('#8a96a0');
      g.box(w[0], w[1], 3.8, .18, 0, dh, ry, dc, L.plain);
      // Horizontal recessed panel ribs on roll-up door
      for (let py = .65; py < dh - .3; py += .72) g.box(w[0] + nx * .09, w[1] + nz * .09, 3.64, .05, py, py + .08, ry, dc.map(v => v * .72), L.plain);
      for (const sd of [-1, 1]) { const tr = at(s + sd * 1.94, .09); g.box(tr[0], tr[1], .12, .22, 0, dh + .08, ry, DARK, L.plain); const bl = at(s + sd * 2.15, .52); g.cyl(bl[0], bl[1], .085, .085, 0, .95, lin('#d4a62a'), L.plain, 6); }
      g.box(w[0] + nx * .38, w[1] + nz * .38, 4.3, .85, dh, dh + .22, ry, DARK, L.plain, SNOW, L.snow);
      g.box(w[0] + nx * .14, w[1] + nz * .14, .28, .16, dh + .30, dh + .52, ry, lin('#ffd88a'), L.plain);
    }
  }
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
// the big flat roofs of the landmarks get the same wind-shaped snow and plant; their own parapets stay
const deck = LEAN || LITE ? null : (g, p, y) => { const o = obb(p); if (!o || o.A < 250) return false; let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i] * 2 / p.length; z += p[i + 1] * 2 / p.length; } roofDeck(g, { p, x, z, h: y }, o, 0, 0, 0, hash, pip, true, false); return true; };
export const CTX = { L, lin, SNOW, WHITE, DARK, STONE, dome, pip, hash, deck }, named = (g, b) => { const o = obb(b.p); if (!o) return false; const n = [g.p.length, g.n.length, g.c.length, g.t.length, g.i.length]; try { return buildLandmark(g, b, o, CTX); } catch (e) { console.warn('landmark', b.name, e); g.p.length = n[0]; g.n.length = n[1]; g.c.length = n[2]; g.t.length = n[3]; g.i.length = n[4]; return false; } };
// A ploughed curb is dirtier on the road side. Each slice is keyed to its
// distance along the street, so banks meet even across streamed tile edges.
const BANK_OFFSETS = [-.74, -.58, -.40, -.22, -.04, .14, .32, .50, .72], BANK_HEIGHTS = [0, .30, .72, .80, 1, .84, .60, .34, 0];
const BANK_COLORS = [lin('#948e85'), lin('#a39d94'), lin('#b8b3ab'), lin('#cfccc6'), lin('#e2e1de'), lin('#eceef0'), lin('#f0f2f4'), lin('#e8eaec'), lin('#dcdfe2')];
// At a tight bend the inside edge can double back. Taper both ends of the gap.
function curbFolds(a, b, width) {
  const x = b.x - a.x, z = b.z - a.z;
  const advance = Math.min(x * a.dx + z * a.dz, x * b.dx + z * b.dz);
  const turn = Math.abs(a.dx * b.dz - a.dz * b.dx);
  return advance <= (width / 2 + 1.5) * turn;
}

// Check whether a curb point lands inside another c<=3 road's carriageway + gutter pad (flat stride-6 array: [id,w,x0,z0,x1,z1,...]).
function onOtherRoad(near, eId, x, z, pad = 0.55) {
  if (!near) return false;
  for (let i = 0; i < near.length; i += 6) {
    if (near[i] === eId) continue;
    const hw = near[i + 1] * 0.5 + pad;
    const x0 = near[i + 2], z0 = near[i + 3], x1 = near[i + 4], z1 = near[i + 5];
    if (x < (x0 < x1 ? x0 : x1) - hw || x > (x0 > x1 ? x0 : x1) + hw || z < (z0 < z1 ? z0 : z1) - hw || z > (z0 > z1 ? z0 : z1) + hw) continue;
    const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz || 1;
    let t = ((x - x0) * dx + (z - z0) * dz) / l2;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = x - x0 - dx * t, ez = z - z0 - dz * t;
    if (ex * ex + ez * ez < hw * hw) return true;
  }
  return false;
}

function snowbank(g, e, s, side, A, B, zones, near) {
  const seed = e.id * 1.7 + side;
  const height = (q, t) => {
    if (q.clear) return 0;
    // Skip banks where the curb or flank lands inside a neighbouring road (e.g. divided twin carriageways, slip lanes).
    const curb = (e.w / 2 + .38) * side, outer = (e.w / 2 + .90) * side;
    const kx = q.x - q.dz * curb, kz = q.z + q.dx * curb;
    if (onOtherRoad(near, e.id, kx, kz) || onOtherRoad(near, e.id, q.x - q.dz * outer, q.z + q.dx * outer, 0.35)) return 0;
    // Leave a shovelled path from the road to each stall and its customers.
    for (const [x, z, radius] of zones) {
      if (Math.hypot(kx - x, kz - z) < radius + 2.8) return 0;
    }
    const drift = hash(seed, t / 4);
    return drift < .22 ? 0 : .085 + .2 * drift;
  };
  const h0 = height(A, s), h1 = height(B, s + 4);
  if (!h0 && !h1) return;

  // value noise along the street, the same on both sides of a tile edge
  const vn = (t, k) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return hash(seed, i, k) * (1 - u) + hash(seed, i + 1, k) * u; };
  const N = BANK_OFFSETS.length, rows = LITE ? 5 : 8, first = g.p.length / 3, P = [];
  for (let r = 0; r <= rows; r++) {
    const f = r / rows, t = s + 4 * f;
    const endFade = !h0 ? f * f * (3 - 2 * f) : !h1 ? 1 - f * f * (3 - 2 * f) : 1;
    const h = !h0 ? h1 * endFade : !h1 ? h0 * endFade : h0 + (h1 - h0) * f;
    let dx = A.dx + (B.dx - A.dx) * f, dz = A.dz + (B.dz - A.dz) * f; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
    const x = A.x + (B.x - A.x) * f, z = A.z + (B.z - A.z) * f, nx = -dz * side, nz = dx * side;
    const width = (.8 + vn(t / 2.6, 2) * .55) * (.22 + .78 * Math.sqrt(endFade)); // taper and narrow softly to nothing
    const curb = e.w / 2 + .38 + (vn(t / 5, 3) - .5) * .28 + (1 - endFade) * (vn(t * 1.9, 12) - .3) * .24, swell = .3 + 1.5 * vn(t / 1.7, 4), row = [];
    for (let i = 0; i < N; i++) {
      const inner = i && i < N - 1;
      const off = curb + (BANK_OFFSETS[i] + (inner ? (vn(t * .9 + i * 7.3, 5) - .5) * .08 : (vn(t * 1.5 + i * 3.7, 6) - .5) * .22)) * width;
      // ploughed snow lands in clods and crumbles out softly at the bank end
      const clod = inner && h > .01 ? (Math.max(0, vn(t * 1.6 + i * 3.7, 9) - .45) * .34 + (vn(t * 2.7 + i * 11.3, 10) - .5) * .17) * endFade : 0;
      const crumble = inner && endFade < 1 ? (vn(t * 2.9 + i * 5.3, 11) - .55) * .10 * (1 - endFade) * Math.min(1, endFade * 3) : 0;
      const y = h > .005 ? h * BANK_HEIGHTS[i] * swell * 1.15 - (inner ? .05 : .068) + clod + crumble + (inner ? (vn(t * 1.3 + i * 2.1, 7) - .5) * .09 * endFade : 0) : -.085;
      row.push([x + nx * off, y, z + nz * off]);
    }
    P.push(row);
  }
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let r = 0; r <= rows; r++) for (let i = 0; i < N; i++) {
    const u0 = P[r][Math.max(0, i - 1)], u1 = P[r][Math.min(N - 1, i + 1)], v0 = P[Math.max(0, r - 1)][i], v1 = P[Math.min(rows, r + 1)][i];
    a.set(u1[0] - u0[0], u1[1] - u0[1], u1[2] - u0[2]); b.set(v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]); a.cross(b).normalize(); if (a.y < 0) a.negate();
    const p = P[r][i], t = s + 4 * r / rows, grit = vn(t * 1.6 + i * 5.1, 8), c = BANK_COLORS[i], k = i < 5 ? 1 - Math.max(0, grit - .40) * (i < 3 ? 1.0 : .45) : 1 - Math.max(0, grit - .72) * .5;
    g.v(p[0], p[1], p[2], a.x, a.y, a.z, [c[0] * k, c[1] * k, c[2] * k * .99], i * .125, t / 2, L.snow);
  }
  for (let r = 0; r < rows; r++) for (let i = 0; i < N - 1; i++) {
    const q = first + r * N + i, w = q + N;
    // The lateral axis flips across the road. Keep both strips facing up.
    if (side > 0) g.i.push(q, q + 1, w, w, q + 1, w + 1);
    else g.i.push(q, w, q + 1, w, w + 1, q + 1);
  }
}

// the heavy part of one square, every wall, roof and snow bank as plain numbers: in small steps here while the game opens,
// in a background thread (blockwork.js) while you drive
// Detached back-lane garage: concrete plinth, weathered siding, trim, overlapped gable roof (no light seam),
// overhead sectional garage door facing away from the nearest house, and side door/window detail.
function garage(g, b, r, r2, d, detail) {
  const p = b.p, n = p.length / 2, fine = detail >= 1 && !LEAN && !LITE;
  // Muted, weathered Regina garage palette (never flat bright pastel)
  const raw = HC[Math.floor(r * HC.length)], wear = .72 + r2 * .20;
  const col = raw.map(v => v * wear);
  const botC = col.map(v => v * .84), eaveC = col.map(v => v * .74);
  const l = r2 < .65 ? L.lap : L.batten;
  const trim = r2 < .58 ? TRIM.map(v => v * .86) : r2 < .82 ? lin('#35393f') : lin('#5c493a');
  const doorC = r < .62 ? TRIM.map(v => v * (.84 - r2 * .10)) : r < .82 ? col.map(v => v * .78) : lin('#55483d');
  const concBot = CONC.map(v => v * .58), concTop = CONC.map(v => v * .84);

  // Direction away from the closest house points straight toward the back lane
  let hx = 0, hz = 0, hd = 32;
  for (const q of d.b) {
    if (q.k !== 0) continue;
    const dd = Math.hypot(b.x - q.x, b.z - q.z);
    if (dd < hd) { hd = dd; hx = (b.x - q.x) / (dd || 1); hz = (b.z - q.z) / (dd || 1); }
  }
  let doorIdx = -1, bestScore = -1e9;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = p[i * 2], az = p[i * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1];
    const le = Math.hypot(bx - ax, bz - az); if (le < 2.6) continue;
    const nx = (bz - az) / le, nz = -(bx - ax) / le;
    const sc = (hd < 32 ? (nx * hx + nz * hz) * 3.0 : 0) + le * .15;
    if (sc > bestScore) { bestScore = sc; doorIdx = i; }
  }

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = p[i * 2], az = p[i * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1];
    const le = Math.hypot(bx - ax, bz - az); if (le < .05) continue;
    const tx = (bx - ax) / le, tz = (bz - az) / le, nx = tz, nz = -tx, ry = Math.atan2(nx, nz);
    // Concrete plinth + weathered siding up past roof eave line (prevents seam gap)
    g.wall(ax, az, bx, bz, 0, .28, concBot, L.slab, 3, 3, 0, 0, undefined, concTop);
    if (fine && b.h > 1.1) {
      g.wall(ax, az, bx, bz, .28, b.h - .32, botC, l, 3.0, 2.4, 0, 0, Math.max(.2, (b.h - .6) / 2.4), col);
      g.wall(ax, az, bx, bz, b.h - .32, b.h + .04, col, l, 3.0, 2.4, 0, .8, .25, eaveC);
    } else {
      g.wall(ax, az, bx, bz, .28, b.h + .04, col, l, 3.0, 2.4);
    }
    // Corner trim board (~9.5 cm) + slim base trim + eave frieze
    g.box(ax, az, .095, .095, .28, b.h + .02, ry, trim);
    if (le > 1.8) g.box((ax + bx) * .5 + nx * .018, (az + bz) * .5 + nz * .018, le, .045, .26, .315, ry, trim);
    if (le > 2.2) g.box((ax + bx) * .5 + nx * .02, (az + bz) * .5 + nz * .02, le, .055, b.h - .11, b.h + .02, ry, trim);

    // Main overhead sectional garage door on the lane-facing wall
    if (i === doorIdx && le >= 2.8) {
      const mx = (ax + bx) * .5, mz = (az + bz) * .5;
      const dw = le >= 6.0 ? 4.4 : le >= 3.8 ? 2.6 : Math.max(1.9, le - .75);
      const dh = Math.min(2.18, b.h - .36);
      // Slim ~9.5 cm jambs + header frame (never a solid box occluding the door slab!)
      for (const s of [-1, 1]) {
        g.box(mx + tx * s * (dw * .5 + .048) + nx * .045, mz + tz * s * (dw * .5 + .048) + nz * .045, .095, .10, 0, dh + .095, ry, trim);
      }
      g.box(mx + nx * .045, mz + nz * .045, dw + .19, .10, dh, dh + .095, ry, trim);
      // Door slab recessed just inside the jambs, dark rubber bottom seal
      g.box(mx + nx * .03, mz + nz * .03, dw, .05, .02, dh, ry, doorC, L.plain);
      g.box(mx + nx * .042, mz + nz * .042, dw + .02, .045, 0, .06, ry, DARK, L.plain);
      // Horizontal sectional panel ribs + raised-panel rectangles (4 panels high)
      const seamC = doorC.map(v => v * .52), panelC = doorC.map(v => v * .88);
      for (let k = 1; k < 4; k++) {
        const sy = .06 + (dh - .06) * (k / 4);
        g.box(mx + nx * .062, mz + nz * .062, dw - .04, .022, sy - .02, sy + .02, ry, seamC, L.plain);
      }
      const cols = dw > 3.6 ? 4 : 2, pw = (dw - .28) / cols;
      for (let row = 0; row < 3; row++) {
        const ry0 = .14 + (dh - .52) * (row / 3), ry1 = ry0 + (dh - .52) / 3 - .14;
        for (let ci = 0; ci < cols; ci++) {
          const s = (ci - (cols - 1) * .5) * pw;
          g.box(mx + tx * s + nx * .058, mz + tz * s + nz * .058, pw - .16, .014, ry0, ry1, ry, panelC, L.plain);
        }
      }
      // Steel lift handle on lower panel
      g.box(mx + nx * .076, mz + nz * .076, .26, .026, .52, .565, ry, DARK, L.plain);
      // Top row of small garage door lite windows (~70% of doors)
      if (fine && r2 > .28 && dw >= 2.3) {
        const nl = dw > 3.6 ? 4 : 3, lw = (dw - .42) / nl;
        for (let k = 0; k < nl; k++) {
          const s = (k - (nl - 1) * .5) * lw;
          pane3(g, mx + tx * s + nx * .058, mz + tz * s + nz * .058, tx, tz, nx, nz, dh - .40, lw * .72, .26, trim, Math.floor(r * 73) + k, { bars: 0, rail: 0, lite: 1 });
        }
      }
      // Slim drip cap + light snow lip above door opening
      g.box(mx + nx * .08, mz + nz * .08, dw + .26, .14, dh + .085, dh + .15, ry, trim, L.plain, SNOW, L.snow);
    } else if (fine && le >= 4.2) {
      // Side service man door or small framed window on longer walls
      const sideS = .30 + hash(ax, az, 17) * .40;
      const sx = ax + tx * (le * sideS), sz = az + tz * (le * sideS);
      if (i === (doorIdx + 1) % n) {
        for (const s of [-1, 1]) g.box(sx + tx * s * .47 + nx * .04, sz + tz * s * .47 + nz * .04, .08, .08, .22, 2.16, ry, trim);
        g.box(sx + nx * .04, sz + nz * .04, 1.02, .08, 2.08, 2.16, ry, trim);
        g.box(sx + nx * .028, sz + nz * .028, .86, .055, .24, 2.08, ry, DOOR[Math.floor(r * 83) % DOOR.length].map(v => v * .82));
        g.box(sx + nx * .07 + tx * .30, sz + nz * .07 + tz * .30, .038, .048, 1.08, 1.16, ry, DARK);
      } else {
        pane3(g, sx + nx * .012, sz + nz * .012, tx, tz, nx, nz, Math.min(1.12, b.h * .42), .92, .68, trim, Math.floor(hash(sx, sz, 29) * 97), { bars: 1, rail: 0, lite: 0 });
      }
    }
  }

  // Overlapped gable roof + shaded soffits + full fascia (zero dashed light seam on High & Low)
  const o = obb(p);
  if (o) {
    const P = (a, h, q) => [a * o.ux - q * o.uz, h, a * o.uz + q * o.ux];
    const m = (o.b0 + o.b1) / 2, e = .28, H = b.h + .92, y0 = b.h - .14;
    const A = P(o.a0 - e, y0, o.b0 - e), B = P(o.a1 + e, y0, o.b0 - e), C = P(o.a1 + e, y0, o.b1 + e), D = P(o.a0 - e, y0, o.b1 + e);
    const R0 = P(o.a0 - e, H, m), R1 = P(o.a1 + e, H, m), up = v => [v[0], v[1] + .14, v[2]];
    const sf = TRIM.map(v => v * .54), fc = trim, rc = r > .35 ? SNOW : [.62, .66, .70];
    g.quad([up(D), up(C), up(R1), up(R0)], rc, r > .35 ? L.snow : L.shingle);
    g.quad([up(B), up(A), up(R0), up(R1)], rc, r > .52 ? L.snow : L.shingle);
    g.quad([A, B, C, D], sf, L.plain); g.quad([R0, R1, C, D], sf, L.plain); g.quad([R1, R0, A, B], sf, L.plain);
    for (const [q, w] of [[A, B], [C, D], [D, R0], [R0, A], [B, R1], [R1, C]]) g.quad([w, q, up(q), up(w)], fc, L.plain);
    g.quad([P(o.a0, y0, o.b0), P(o.a0, y0, o.b1), P(o.a0, H + .02, m)], eaveC, l);
    g.quad([P(o.a1, y0, o.b1), P(o.a1, y0, o.b0), P(o.a1, H + .02, m)], eaveC, l);
  }
}

export function* shape(k, d, nr, allZones, detail, near) {
  const g = new GB(), meta = detail >= 2 ? { plumes: [], bulbs: [] } : null; g.plain = detail < 2;
  for (const b of d.b) { yield; const r = hash(b.x, b.z), r2 = hash(b.z, b.x, 3); if (b.k === 0) house(g, b, r, r2, detail >= 1 ? (meta || { plumes: [], bulbs: [] }) : null); else if (b.k === 1) garage(g, b, r, r2, d, detail); else if (!named(g, b)) { block(g, b, r, r2, b.name, detail >= 2 ? meta : null, detail >= 1); landmark(g, b, b.name); } }
  const [tx, tz] = k.split(',').map(Number);
  const cx = (tx + .5) * TILE, cz = (tz + .5) * TILE;
  // Include adjacent curbs whose centreline belongs to this tile.
  const zones = allZones.filter(([x, z, r]) => Math.max(Math.abs(x - cx), Math.abs(z - cz)) < TILE / 2 + r + 32);
  const A = {}, B = {}, neighbor = {}, bk = new GB();
  let en = 0; for (const [e, s] of d.e) {
    if (en++ % 24 === 0) yield;
    const start = (nr[e.a] || 0) + 6, end = e.len - (nr[e.b] || 0) - 6;
    if (s < start || s + 4 > end) continue;
    sampleEdge(e, s, A);
    sampleEdge(e, s + 4, B);
    if (curbFolds(A, B, e.w)) continue;
    A.clear = s - 4 < start || curbFolds(sampleEdge(e, s - 4, neighbor), A, e.w);
    B.clear = s + 8 > end || curbFolds(B, sampleEdge(e, s + 8, neighbor), e.w);
    for (const side of [-1, 1]) snowbank(bk, e, s, side, A, B, zones, near);
  }
  return { g, bk, meta };
}

// General concrete bridge builder (parapet plinth, balusters, piers, end pylons w/ lanterns, flared wing-walls, expansion joints & Walls collision).
// Uses facadeMaterial (+0 draw calls, +0 shaders). Pass opts.sides (e.g. [-1, 1] or [-1] for twin divided decks) and optional opts.median for joint strip inner extent.
function buildBridge(g, e, walls, opts = {}) {
  if (!e || e.p.length < 4) return;
  const p = e.p, x0 = p[0], z0 = p[1], x1 = p[p.length - 2], z1 = p[p.length - 1];
  const len = Math.hypot(x1 - x0, z1 - z0); if (len < 10) return;
  const tx = (x1 - x0) / len, tz = (z1 - z0) / len, nx = tz, nz = -tx, ry = Math.atan2(nx, nz);
  const at = (s, d) => [x0 + tx * s + nx * d, z0 + tz * s + nz * d];
  const hw = e.w / 2 + 2.6; // outer edge of the 2.6 m sidewalks
  const s0 = opts.s0 ?? 0.5, s1 = opts.s1 ?? (len - 0.5), midS = (s0 + s1) * 0.5, spanL = s1 - s0;
  const bays = opts.bays ?? 5, sides = opts.sides ?? [-1, 1];
  const jA = sides.includes(-1) ? -hw - 0.1 : -(opts.median ?? hw + 0.1);
  const jB = sides.includes(1) ? hw + 0.1 : (opts.median ?? hw + 0.1);
  const jMid = (jA + jB) * 0.5, jW = jB - jA;
  const conc = lin('#beb7aa'), concDark = conc.map(v => v * .70), concLight = conc.map(v => Math.min(1, v * 1.10));
  const lampC = lin('#ffd58a'), jointC = lin('#3a3e44');
  // Expansion joint strips across the road + sidewalk width at both deck ends
  for (const sj of [s0 + 0.45, s1 - 0.45]) {
    const jp = at(sj, jMid);
    g.box(jp[0], jp[1], 0.22, jW, -0.02, 0.008, ry, jointC, L.plain, jointC, L.plain);
  }
  for (const sd of sides) {
    // Deep cast-concrete deck edge girder (reaches below lake LEVEL = 0.14) + projecting coping drip lip
    const gp = at(midS, sd * (hw + 0.24));
    g.box(gp[0], gp[1], spanL, 0.48, -0.75, 0.06, ry, concDark, L.slab, conc, L.slab);
    const lp = at(midS, sd * (hw + 0.30));
    g.box(lp[0], lp[1], spanL + 0.24, 0.60, 0.06, 0.20, ry, conc, L.slab, SNOW, L.snow);
    // Low concrete parapet plinth & upper cast-concrete handrail coping (inner face flush at sd * hw)
    const pp = at(midS, sd * (hw + 0.18));
    g.box(pp[0], pp[1], spanL, 0.36, 0.20, 0.44, ry, conc, L.slab, concLight, L.slab);
    g.box(pp[0], pp[1], spanL, 0.34, 1.06, 1.20, ry, concLight, L.slab, SNOW, L.snow);
    // Intermediate square concrete piers (every ~6 m, inner face flush at sd * hw)
    for (let k = 1; k < bays; k++) {
      const sp = s0 + spanL * (k / bays), qp = at(sp, sd * (hw + 0.25));
      g.box(qp[0], qp[1], 0.48, 0.50, -0.75, 1.26, ry, conc, L.slab, concLight, L.slab);
      g.box(qp[0], qp[1], 0.58, 0.60, 1.24, 1.34, ry, concLight, L.slab, SNOW, L.snow);
    }
    // Vertical balustrade balusters between piers
    for (let k = 0; k < bays; k++) {
      const ba = s0 + spanL * (k / bays) + (k === 0 ? 0.80 : 0.48);
      const bb = s0 + spanL * ((k + 1) / bays) - (k === bays - 1 ? 0.80 : 0.48);
      const nb = Math.max(2, Math.floor((bb - ba) / 0.64));
      for (let bi = 0; bi <= nb; bi++) {
        const bs = ba + (bb - ba) * (bi / nb), bp = at(bs, sd * (hw + 0.18));
        g.box(bp[0], bp[1], 0.13, 0.15, 0.44, 1.06, ry, conc, L.plain, concLight, L.plain);
      }
    }
    // Monument end pylons with warm vintage lanterns (inner face flush with parapet at sd * hw so sliding cars never snag)
    for (const [endS, dir] of [[s0, -1], [s1, 1]]) {
      const ep = at(endS, sd * (hw + 0.48));
      g.box(ep[0], ep[1], 0.94, 0.96, -0.75, 1.52, ry, conc, L.slab, concLight, L.slab);
      g.box(ep[0], ep[1], 1.08, 1.10, 1.48, 1.60, ry, concLight, L.slab, SNOW, L.snow);
      g.box(ep[0], ep[1], 0.26, 0.26, 1.60, 1.92, ry, DARK, L.plain, DARK, L.plain);
      g.box(ep[0], ep[1], 0.22, 0.22, 1.92, 2.18, ry, lampC, L.plain, lampC, L.plain);
      g.box(ep[0], ep[1], 0.34, 0.34, 2.18, 2.26, ry, DARK, L.plain, SNOW, L.snow);
      // Angled concrete wing-wall flaring outward from the pylon outer edge and stepping down into the bank
      const wAng = ry + sd * dir * 0.576;
      const wp1 = at(endS + dir * 1.41, sd * (hw + 1.17));
      g.box(wp1[0], wp1[1], 2.25, 0.40, -0.75, 0.96, wAng, conc, L.slab, SNOW, L.snow);
      const wp2 = at(endS + dir * 2.35, sd * (hw + 1.78));
      g.box(wp2[0], wp2[1], 0.52, 0.52, -0.75, 1.06, ry, concLight, L.slab, SNOW, L.snow);
    }
    // Collision walls (heights set so jumping players/camera rays clear them):
    // continuous flush inner parapet face + closed pylon box + flared wing-walls (zero corner gap or trap)
    if (walls) {
      const pA = at(s0 - 0.47, sd * hw), pB = at(s1 + 0.47, sd * hw);
      walls.add(pA[0], pA[1], pB[0], pB[1], 1.25);
      for (const [endS, dir] of [[s0, -1], [s1, 1]]) {
        const cIn = at(endS + dir * 0.47, sd * hw);
        const cOut = at(endS + dir * 0.47, sd * (hw + 0.56));
        const pOut1 = at(endS + dir * 0.47, sd * (hw + 0.96));
        const pOut2 = at(endS - dir * 0.47, sd * (hw + 0.96));
        const pIn = at(endS - dir * 0.47, sd * hw);
        const wTip = at(endS + dir * 2.35, sd * (hw + 1.78));
        walls.add(cIn[0], cIn[1], pOut1[0], pOut1[1], 1.60);
        walls.add(pOut1[0], pOut1[1], pOut2[0], pOut2[1], 1.60);
        walls.add(pOut2[0], pOut2[1], pIn[0], pIn[1], 1.60);
        walls.add(cOut[0], cOut[1], wTip[0], wTip[1], 1.06);
      }
    }
  }
}

const BRIDGES = [
  // Albert Street Memorial Bridge (4-lane c=0 arterial linking downtown to the Legislature)
  { c: 0, x0: -414.6, z0: 1302.0, z1: 1333.5, sides: [-1, 1], bays: 5 },
  // Broad Street Bridge (divided twin one-way c=1 decks; outer parapets only, meeting at median=3.85)
  { c: 1, x0: 624.3, z0: 1996.4, z1: 2029.0, sides: [-1], bays: 5, median: 3.85 },
  { c: 1, x0: 645.5, z0: 2026.0, z1: 1993.3, sides: [-1], bays: 5, median: 3.85 },
];

export class City {
  get view() { return this._view; }
  set view(distance) {
    this._view = distance;
    this.groundU.qual.value = distance > 900 ? 1 : distance > 600 ? .5 : 0;
  }
  constructor(M, U, opt) {
    this.M = M; this.U = U; this.group = new THREE.Group();
    this.zones = opt.zones || [];
    this.groundU = { qual: { value: 0 } };
    this.detail = (opt.view || 900) > 850 ? 2 : (opt.view || 900) > 600 ? 1 : 0;
    this.ground = new Ground(M, U, opt, this.groundU); this.group.add(this.ground.group); this.walls = opt.walls; this.mat = facadeMaterial(opt.aniso, U, opt.pics); this.mat.shadowSide = THREE.FrontSide;
    this.tiles = new Map(); this.queue = []; const T = new Map(), pend = new Map(), self = this; const tk = (x, z) => Math.floor(x / TILE) + ',' + Math.floor(z / TILE); const at = k => { let t = T.get(k); if (!t) T.set(k, t = { b: [], e: [], s: [] }); return t; }; this.T = { has: k => T.has(k) || pend.has(k) || !!M.outer.b[k] || !!M.outer.s[k], get: k => { self.grow(k); return T.get(k); } }; this.at = at; this.at0 = k => T.get(k); this.pend = pend; const far = new GB();
    for (const b of M.blds) { b.h = HEIGHT[b.name] || HEIGHT[b.i] || b.h; if (b.h > 26 || /Legislative/.test(b.name)) { const r = hash(b.x, b.z), r2 = hash(b.z, b.x, 3); if (named(far, b)) continue; block(far, b, r, r2, b.name, null); if (/Legislative|Brandt|Rosary/.test(b.name)) { const big = M.blds.filter(q => q.n === b.n).every(q => q.r <= b.r); if (big) landmark(far, b, b.name); } } else at(tk(b.x, b.z)).b.push(b); }
    for (const br of BRIDGES) {
      const be = M.edges.find(e => e.c === br.c && e.p.length >= 4 && Math.abs(e.p[0] - br.x0) < 3 && Math.abs(e.p[1] - br.z0) < 3 && Math.abs(e.p[e.p.length - 1] - br.z1) < 3);
      if (be) buildBridge(far, be, this.walls, br);
    }
    this.lod = new Lod(opt.clusters); this.lod.far = this.detail >= 2 ? 1 : this.detail ? .85 : .7; this.lod.add(far.geo(), this.mat, this.group, 250);
    this.roadSegs = new Map();
    for (const e of M.edges) if (e.c <= 3) {
      const p = e.p;
      for (let i = 2; i < p.length; i += 2) {
        const x0 = p[i - 2], z0 = p[i - 1], x1 = p[i], z1 = p[i + 1], pad = e.w * 0.5 + 32;
        for (let a = Math.floor((Math.min(x0, x1) - pad) / TILE); a <= Math.floor((Math.max(x0, x1) + pad) / TILE); a++)
          for (let b = Math.floor((Math.min(z0, z1) - pad) / TILE); b <= Math.floor((Math.max(z0, z1) + pad) / TILE); b++) {
            const key = a + ',' + b; let arr = this.roadSegs.get(key); if (!arr) this.roadSegs.set(key, arr = []);
            arr.push(e.id, e.w, x0, z0, x1, z1);
          }
      }
    }
    for (const e of M.edges) if (e.c <= 3) { let l = ''; for (let s = 0; s <= e.len + 19; s += 20) { const q = sampleEdge(e, s), k = tk(q.x, q.z); if (k !== l) { l = k; let a = pend.get(k); if (!a) pend.set(k, a = []); if (a.at(-1) !== e) a.push(e); } } }
    for (const s of M.signs) at(tk(s[0] / 10, s[1] / 10)).s.push(s);
    this.signMat = []; this.view = opt.view || 900; this.gu = opt.gu || {}; this.jobs = []; this.tileMeta = new Map(); this.banks = new Set(); this.beyond = new FarCity(this);
  }
  // Unpacks a tile the first time anything asks for it: road pieces, and outside the middle also buildings with their walls
  grow(k) {
    const M = this.M, E = this.pend.get(k), B = M.outer.b[k]; if (E) { this.pend.delete(k); const t = this.at(k), q = {}, [i, j] = k.split(',').map(Number); for (const e of E) for (let s = 0; s < e.len; s += 4) { sampleEdge(e, s + .01, q); if (Math.floor(q.x / TILE) === i && Math.floor(q.z / TILE) === j) t.e.push([e, s]); } }
    if (B) { delete M.outer.b[k]; const t = this.at(k), id = outerId(k); for (const [n, raw] of B.entries()) { const b = mkBld(raw, id + n, M.names); M.blds.push(b); this.walls?.house(b); t.b.push(b); } }
  }
  // what stands in a square, without unpacking it: enough for the far city and its trees
  peek(k) {
    const M = this.M, t = this.T.has(k) ? this.at0(k) : null, B = M.outer.b[k], id = outerId(k), out = { b: B ? B.map((raw, n) => mkBld(raw, id + n, M.names)) : t?.b || [], e: t?.e || [] }, E = this.pend.get(k);
    if (E) { const q = {}, [i, j] = k.split(',').map(Number); out.e = []; for (const e of E) for (let s = 0; s < e.len; s += 4) { sampleEdge(e, s + .01, q); if (Math.floor(q.x / TILE) === i && Math.floor(q.z / TILE) === j) out.e.push([e, s]); } }
    return out;
  }
  bankY() { const s = SZ.sno.value; return s > .995 ? 1 : Math.max(0, (s - .7) / .3) * .9; }
  melt() { const y = this.bankY(); if (y === this.bankH) return; this.bankH = y; for (const m of this.banks) { m.scale.y = y; m.visible = y > .02; m.updateMatrixWorld(true); } }
  build(k) { const it = this.steps(k); let r; do r = it.next(); while (!r.done); return r.value; }
  // one square of the city, a few houses at a time, so that driving into a new part of town never holds up the picture
  *steps(k) {
    const d = this.T.get(k), G = new THREE.Group(); if (!d) return G; const nearArr = this.roadSegs.get(k); const { g, bk, meta } = yield* shape(k, d, this.M.nr, this.zones, this.detail, nearArr ? new Float32Array(nearArr) : null);
    if (bk.i.length) this.bank(yield* bk.geoSteps(), G);
    yield; if (g.i.length) this.lod.add(yield* g.geoSteps(), this.mat, G, cellFor(g.i.length));
    if (d.s.length) { yield; G.add(this.signs(d.s)); }
    const kit = facadeKit(d.b, this.mat); if (kit) G.add(kit);
    this.tileMeta.set(k, meta);
    return G;
  }
  bank(geo, G) { const m = new THREE.Mesh(geo, this.bankMat ||= bankMaterial()); m.receiveShadow = true; m.scale.y = this.bankY(); m.visible = m.scale.y > .02; m.userData.bank = 1; this.banks.add(m); G.add(m); this.bankNew = true; }
  // ----- the background builder. Squares come back ready made; until it is up, or if it fails, they are built here in steps
  helperNew() { return new Worker(helperUrl + (helperUrl.includes('?') ? '&' : '?') + (LEAN ? 'lean=1&' : '') + 'lite=' + LITE, { type: 'module' }); }
  brief(w) { w.postMessage({ nr: this.M.nr, detail: this.detail, clusters: this.lod.clusters }); }
  hire(w) {
    if (this.hired) return; this.hired = 1; this.sent = new Map(); this.back = [];
    try {
      const up = w; w ||= this.helperNew();
      const quit = e => { console.warn('block builder', e?.message || ''); w.terminate(); this.helper = null; this.sent.clear(); this.lx = null; };
      w.onerror = quit; w.onmessage = ({ data: m }) => { if (m.ready) { this.brief(w); this.helper = w; return; } if (this.sent.delete(m.k)) m.bad ? quit({ message: m.bad }) : this.back.push(m); };
      if (up) this.helper = w;
    } catch (e) { console.warn('block builder', e); }
  }
  // While the game opens several builders work side by side, and the page gets on with cars and people. One of them stays on
  // for the drive. If any of them fails or stays silent (see streets in main.js), what is left goes back in the queue and is built here, as before.
  crew(n) {
    this.hands = []; if (typeof Worker === 'undefined') return;
    try { for (let i = 0; i < n; i++) { const w = this.helperNew(), h = { w, up: false, n: 0 }; this.hands.push(h); w.onerror = e => this.strike(e.message); w.onmessage = ({ data: m }) => { if (m.ready) { this.brief(w); h.up = true; } else { h.n--; if (m.bad) return this.strike(m.bad); this.raised(m); } this.deal(); }; } } catch (e) { this.strike(e.message); }
  }
  deal() { const R = this.raise_; if (!R) return; for (let r = 0; r < 2; r++) for (const h of this.hands) if (h.up && h.n <= r && R.list.length) { h.n++; h.w.postMessage(this.parcel(R.list.shift())); } if (!R.left.size) this.dismiss(); }
  raised(m) { if (!this.raise_?.left.delete(m.k) || this.tiles.has(m.k)) return; const it = this.settle(m, true); let r; do r = it.next(); while (!r.done); this.put(m.k, r.value); }
  strike(why) { console.warn('block builders', why || ''); for (const h of this.hands) h.w.terminate(); this.hands = []; const R = this.raise_; if (R) { this.queue.unshift(...[...R.left].map(k => [0, k])); this.raise_ = null; R.done(); } }
  dismiss() { const R = this.raise_; this.raise_ = null; const [first, ...rest] = this.hands; for (const h of rest) h.w.terminate(); this.hands = []; if (first?.up) this.hire(first.w); else first?.w.terminate(); R.done(); }
  // orders all squares round here but the outermost `keep`, and builds the far city meanwhile. Await it before the first picture
  raise(x, z, keep) {
    this.update(x, z, 2); if (!this.hands?.length) return Promise.resolve(); const list = this.queue.splice(0, Math.max(0, this.queue.length - keep)).map(q => q[1]).filter(k => this.T.get(k));
    const all = new Promise(done => { this.raise_ = { list, left: new Set(list), done }; this.deal(); });
    for (let i = 0; i < 30 && this.beyond.busy; i++) this.beyond.update(x, z, true); return all;
  }
  put(k, t) { this.tiles.set(k, t); this.group.add(t); t.husk = huskRound(t, 12); }
  send(k) { if (!this.T.get(k)) return this.tiles.set(k, new THREE.Group()); this.sent.set(k, 1); this.helper.postMessage(this.parcel(k)); }
  parcel(k) {
    const d = this.T.get(k), slim = new Map(), [i, j] = k.split(',').map(Number), cx = (i + .5) * TILE, cz = (j + .5) * TILE;
    const e = d.e.map(([e, s]) => { let q = slim.get(e); if (!q) slim.set(e, q = { id: e.id, a: e.a, b: e.b, w: e.w, len: e.len, p: e.p, cum: e.cum }); return [q, s]; });
    const b = d.b.map(({ i, k, h, f, n, name, p, x, z, r, look }) => ({ i, k, h, f, n, name, p, x, z, r, look }));
    const nearArr = this.roadSegs.get(k);
    return { k, b, e, near: nearArr ? new Float32Array(nearArr) : null, zones: this.zones.filter(([x, z, r]) => Math.max(Math.abs(x - cx), Math.abs(z - cz)) < TILE / 2 + r + 32) };
  }
  // a finished square: its numbers go to the graphics chip a little per frame, and only then is it shown
  *settle(m, opening) {
    const G = new THREE.Group(), geo = q => { const g = new THREE.BufferGeometry(); for (const [n, a] of q.attr) g.setAttribute(n, new THREE.BufferAttribute(a, 3)); return g; };
    if (m.bk) { const g = geo(m.bk); g.setIndex(new THREE.BufferAttribute(m.bk.ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...m.bk.ball), m.bk.ball[3]); this.bank(g, G); yield; }
    if (m.g) { this.lod.add(geo(m.g), this.mat, G, 0, m.g.bins); yield; }
    const seen = new Set(), feed = []; if (!opening) G.traverse(o => { if (o.geometry) for (const a of [...Object.values(o.geometry.attributes), o.geometry.index]) if (a && !seen.has(a)) { seen.add(a); feed.push(a); } });
    let n = 0; for (const a of feed) { if (n && n + a.array.byteLength > 1.6e6) { yield 'chip'; n = 0; } n += a.array.byteLength; Feed.add(a); } if (!opening) do yield 'chip'; while (Feed.busy && !this.rush);
    const s = this.T.get(m.k)?.s; if (s?.length) { G.add(this.signs(s)); yield; }
    const kit = facadeKit(this.T.get(m.k)?.b, this.mat); if (kit) { G.add(kit); yield; }
    this.tileMeta.set(m.k, m.meta); return G;
  }
  signs(list) { // one canvas atlas per tile: real brand cabinets with 3D box depth (same single draw call)
    const cols = list.length > 12 ? 2 : 1, rows = Math.ceil(list.length / cols), W = 512 * cols, rh = LEAN ? 80 : 128, H = rows * rh, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), p = [], n = [], uv = [], ix = [];
    const quad = (pts, nn, u0, v0, u1, v1) => { const o = p.length / 3; for (const pt of pts) { p.push(pt[0], pt[1], pt[2]); n.push(nn[0], nn[1], nn[2]); } uv.push(u0, v0, u1, v0, u1, v1, u0, v1); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    list.forEach((s, i) => {
      const nm = this.M.names[s[5]], gu = this.gu[nm], w = s[3] / 10, b = brandFor(nm, s[6] || 1), h = b.big ? 1.25 : gu ? 1.05 : .88;
      const X = (i % cols) * 512, Y = Math.floor(i / cols) * rh;
      x.save(); x.translate(X, Y); x.beginPath(); x.rect(0, 0, 512, rh); x.clip();
      drawCabinet(x, 512, rh, b, gu || b.sub);
      x.restore();
      const a = s[2] / 1000, nx = Math.sin(a), nz = Math.cos(a), rx = nz, rz = -nx, d = LEAN ? 0 : .14, cx = s[0] / 10 + nx * (.28 + d), cz = s[1] / 10 + nz * (.28 + d), y = s[4] / 10 + .12;
      const u0 = (X + 1) / W, u1 = (X + 511) / W, v0 = 1 - (Y + rh - 1) / H, v1 = 1 - (Y + 1) / H;
      const pt = (u, v, z) => [cx + rx * u * w / 2 - nx * z, y + v * h, cz + rz * u * w / 2 - nz * z];
      quad([pt(-1, 0, 0), pt(1, 0, 0), pt(1, 1, 0), pt(-1, 1, 0)], [nx, 0, nz], u0, v0, u1, v1);
      if (!LEAN) { // anodized aluminum cabinet return sides/top/bottom sampling dark outer bezel corner
        const eu = (X + 2) / W, ev = 1 - (Y + 2) / H;
        quad([pt(-1, 1, 0), pt(1, 1, 0), pt(1, 1, d), pt(-1, 1, d)], [0, 1, 0], eu, ev, eu, ev);
        quad([pt(-1, 0, d), pt(1, 0, d), pt(1, 0, 0), pt(-1, 0, 0)], [0, -1, 0], eu, ev, eu, ev);
        quad([pt(-1, 0, d), pt(-1, 0, 0), pt(-1, 1, 0), pt(-1, 1, d)], [-rx, 0, -rz], eu, ev, eu, ev);
        quad([pt(1, 0, 0), pt(1, 0, d), pt(1, 1, d), pt(1, 1, 0)], [rx, 0, rz], eu, ev, eu, ev);
      }
    });
    const t = leanTex(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, roughness: .42, metalness: .16 }); m.emissiveIntensity = .08 + this.U.night.value * .95; this.signMat.push(m); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const M = new THREE.Mesh(g, m); M.userData.sign = m; return M; }
  update(x, z, budget = 1, vx = 0, vz = 0) { this.lod.update(x, z); if (this.bankNew || !(Math.hypot(x - this.bx, z - this.bz) < 4)) { this.bankNew = false; this.bx = x; this.bz = z; for (const m of this.banks) bankDetail(m, x, z); } const whole = budget > 1; this.gN = (this.gN || 0) + 1; if (this.gN % 5 === 1 || budget > 1) this.ground.update(x, z, this.view > 1300 ? 3600 : this.view * 1.4 + 500); const cx = Math.floor(x / TILE), cz = Math.floor(z / TILE), R = Math.ceil(this.view / TILE); if (this.lx !== cx || this.lz !== cz || this.lv !== this.view) { this.lx = cx; this.lz = cz; this.lv = this.view; this.queue = []; for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) { const k = (cx + i) + ',' + (cz + j), d = Math.hypot(i, j); if (d < 2.3) this.grow(k); if (d <= R + .3 && !this.tiles.has(k) && k !== this.job?.k && !this.sent?.has(k) && !this.back?.some(m => m.k === k) && this.T.has(k)) this.queue.push([d, k]); } this.queue.sort((a, b) => a[0] - b[0]);
      for (const [k, t] of this.tiles) { const [i, j] = k.split(',').map(Number); if (Math.hypot(i - cx, j - cz) > R + 1.6) { this.group.remove(t); t.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.userData.lod) this.lod.drop(o); if (o.userData.kit) kitDrop(o); if (o.userData.bank) this.banks.delete(o); if (o.userData.sign) { o.material.map.dispose(); o.material.dispose(); this.signMat.splice(this.signMat.indexOf(o.material), 1); } }); this.tiles.delete(k); this.tileMeta.delete(k); } } }
    // nearest tiles first, leaning towards where you are heading; anything close by is never left waiting
    if (this.queue.length > 1 && (this.qn = (this.qn || 0) + 1) % 8 === 0) { const px = (x + vx * 2.5) / TILE - .5, pz = (z + vz * 2.5) / TILE - .5; for (const q of this.queue) { const [i, j] = q[1].split(',').map(Number); q[0] = Math.hypot(i - px, j - pz); } this.queue.sort((a, b) => a[0] - b[0]); if (this.queue[0][0] < 1.6) budget++; }
    const put = (k, t) => this.put(k, t), near = this.queue[0]?.[0] ?? 9;
    if (whole) { if (this.job) { const { k, it } = this.job; let r; this.rush = true; /* no frames are drawn in here, so nothing would ever empty the feed */ try { do r = it.next(); while (!r.done); } finally { this.rush = false; } this.job = null; put(k, r.value); } while (budget-- > 0 && this.queue.length) { const [, k] = this.queue.shift(); put(k, this.build(k)); } }
    else if (this.helper) {
      while (this.sent.size < 2 && this.queue.length) { const k = this.queue.shift()[1]; if (!this.tiles.has(k)) this.send(k); }
      if (!this.job && this.back.length) { const m = this.back.shift(), [i, j] = m.k.split(',').map(Number); if (!this.tiles.has(m.k) && Math.hypot(i - cx, j - cz) <= R + 1.6) this.job = { k: m.k, it: this.settle(m) }; }
      const end = performance.now() + 1.5; while (this.job) { const r = this.job.it.next(); if (r.done) { put(this.job.k, r.value); this.job = null; } if (r.done || r.value || performance.now() > end) break; }
    } else if (this.job || this.queue.length) { if (!this.hired) this.hire(); const end = performance.now() + (near < 1.3 ? 6 : 3); do { if (!this.job) { const k = this.queue.shift()[1]; this.job = { k, it: this.steps(k) }; } const r = this.job.it.next(); if (r.done) { put(this.job.k, r.value); this.job = null; if (!this.queue.length) break; } } while (performance.now() < end); }
    this.around(x, z, whole);
    return this.queue.length + (this.job ? 1 : 0) + (this.sent?.size || 0) + (this.back?.length || 0); }
  around(x, z, whole) {
    this.beyond.update(x, z, whole);
    this.kitBusy = kitUpdate(x, z, this.view > 900 ? 70 : this.view > 600 ? 55 : 40, whole);
  }
  night(v) { for (const m of this.signMat) m.emissiveIntensity = .08 + v * .95; }
}
