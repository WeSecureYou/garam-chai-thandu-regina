// Streamed Regina winter clutter: lived-in streets, utility poles + sagging wires, yards, parking lots,
// dead prairie grass, shrubs, rocks, fences, distant horizon treeline/grain elevators/silos/pylons,
// festive string lights, steam/chimney/manhole plumes, and wheeling winter birds.
import { onTrack, inVenue } from './track.js';
import { SZ, SEASONS, onSeason, bareCaps } from './season.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash, sampleEdge, TILE, pip, paved } from './world.js';
import { getNatureExtra } from './nature.js';
import { parkedShapes, snowFrom, PAINT } from './parked.js';
import { signalMap, kerbDist } from './actors.js';
import { parkedClose } from './carmodels.js';
import { skinShape, skinCoat } from './carskin.js';
import { snowLook, contactShadow } from './vehicles-look.js';
import { AIRFIELD } from './plane.js';
import { Dressing, dressSpot } from './dressing.js';
import { LEAN } from './lean.js';
import { LITE } from './power.js';

const M4 = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);
const V = new THREE.Vector3();
const S = new THREE.Vector3();
const E = new THREE.Euler();
const COL = new THREE.Color();

// Normalize geometries before mergeGeometries (ensure position, normal, color, non-indexed)
function normGeo(g, hex) {
  const n = g.index ? g.toNonIndexed() : g.clone();
  for (const k of Object.keys(n.attributes)) {
    if (k !== 'position' && k !== 'normal') n.deleteAttribute(k);
  }
  if (!n.attributes.normal) n.computeVertexNormals();
  const c = new THREE.Color(hex);
  const cnt = n.attributes.position.count;
  const col = new Float32Array(cnt * 3);
  for (let i = 0; i < cnt; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  n.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.dispose();
  return n;
}
const bx = (w, h, d, x, y, z, col, rx = 0, ry = 0, rz = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx || ry || rz) g.rotateX(rx), g.rotateY(ry), g.rotateZ(rz);
  g.translate(x, y, z);
  return normGeo(g, col);
};
const cy = (rt, rb, h, x, y, z, col, seg = 7, rx = 0, rz = 0) => {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg);
  if (rx) g.rotateX(rx);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  return normGeo(g, col);
};
const merge = list => {
  const g = mergeGeometries(list, false);
  list.forEach(x => x.dispose());
  g.computeBoundingSphere();
  return g;
};

// Shared material helper
const vMat = (rough = .85, metal = 0, extra = {}) => bareCaps(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal, ...extra }));

// ----- Low-poly procedural asset library (muted, realistic Saskatchewan winter palette)
function buildAssets() {
  const snow = '#eef3fa', wood = '#6a5643', woodD = '#4f3e30', iron = '#33383e', galv = '#9aa2a9', dark = '#2b2e33';
  return {
    utilPole: merge([
      cy(.12, .16, 9.2, 0, 4.6, 0, '#5d4c3b', 7),
      bx(2.4, .16, .14, 0, 8.65, 0, '#524234'),
      bx(1.8, .12, .12, 0, 7.9, 0, '#524234'),
      // Ceramic insulators
      ...[-1.05, -.4, .4, 1.05].map(x => cy(.05, .06, .16, x, 8.81, 0, '#b5c2c8', 6)),
      // Small transformer drum on some visual variety
      cy(.26, .26, .72, .36, 6.8, 0, '#7c8288', 8),
      bx(.32, .05, .14, .16, 7.05, 0, iron),
    ]),
    meter: merge([
      cy(.04, .045, 1.15, 0, .575, 0, galv, 6),
      bx(.18, .32, .13, 0, 1.25, 0, '#5a6168'),
      bx(.14, .12, .14, 0, 1.29, .01, '#2d3742'),
      bx(.19, .04, .14, 0, 1.43, 0, snow),
    ]),
    elecBox: merge([
      bx(1.15, .14, .95, 0, .07, 0, '#8d8c88'),
      bx(.95, 1.15, .72, 0, .71, 0, '#6a746c'),
      bx(.99, .06, .76, 0, 1.31, 0, snow),
      bx(.08, .22, .04, .32, .85, .37, dark),
    ]),
    dumpster: merge([
      bx(2.05, 1.25, 1.25, 0, .66, 0, '#364d3e'),
      bx(2.12, .12, 1.32, 0, 1.32, 0, '#272b30', .08),
      bx(2.06, .08, 1.22, 0, 1.41, 0, snow, .08),
      bx(.12, .14, .12, -.85, .07, -.48, dark),
      bx(.12, .14, .12, .85, .07, -.48, dark),
    ]),
    stopSign: merge([
      cy(.035, .035, 2.55, 0, 1.275, 0, galv, 6),
      cy(.38, .38, .04, 0, 2.38, .04, '#e8e4dc', 8, Math.PI / 2),
      cy(.34, .34, .05, 0, 2.38, .044, '#a62626', 8, Math.PI / 2),
      // Crisp white lettering hint band reading like "STOP" from street distance
      bx(.46, .11, .058, 0, 2.38, .048, '#f0ece4'),
      bx(.04, .11, .062, -.11, 2.38, .049, '#a62626'),
      bx(.04, .11, .062, .01, 2.38, .049, '#a62626'),
      bx(.04, .11, .062, .12, 2.38, .049, '#a62626'),
    ]),
    streetSign: merge([
      cy(.035, .035, 2.46, 0, 1.23, 0, galv, 6),
      cy(.046, .046, .04, 0, 2.46, 0, dark, 6),
      // Narrow mounting bracket stem between lower and upper blade (no face occlusion)
      cy(.018, .018, .12, 0, 2.71, 0, dark, 6),
    ]),
    barricade: merge([
      bx(1.8, .22, .05, 0, .85, 0, '#c76424'),
      bx(.32, .225, .055, -.52, .85, 0, '#e6e4de'),
      bx(.32, .225, .055, .16, .85, 0, '#e6e4de'),
      bx(1.8, .16, .04, 0, .46, 0, '#c9c6be'),
      bx(.06, 1.05, .06, -.78, .50, .18, galv, .28),
      bx(.06, 1.05, .06, -.78, .50, -.18, galv, -.28),
      bx(.06, 1.05, .06, .78, .50, .18, galv, .28),
      bx(.06, 1.05, .06, .78, .50, -.18, galv, -.28),
    ]),
    flag: merge([
      cy(.014, .014, 1.65, 0, .825, 0, '#c4beb2', 5),
      bx(.28, .16, .016, .14, 1.56, 0, '#d4511e'),
    ]),
    manhole: merge([
      cy(.44, .46, .025, 0, .014, 0, '#2a2826', 12),
      cy(.37, .37, .028, 0, .015, 0, '#3a3633', 10),
    ]),
    wheelie: merge([
      bx(.54, .92, .60, 0, .48, 0, '#31363c'),
      bx(.58, .08, .64, 0, .96, 0, '#262b30'),
      bx(.55, .06, .60, 0, 1.02, 0, snow),
      cy(.09, .09, .06, -.28, .09, -.24, dark, 8, 0, Math.PI / 2),
      cy(.09, .09, .06, .28, .09, -.24, dark, 8, 0, Math.PI / 2),
    ]),
    fence: merge([
      bx(3.2, 1.38, .08, 0, .72, 0, wood),
      bx(.12, 1.58, .12, -1.55, .79, 0, woodD),
      bx(.12, 1.58, .12, 1.55, .79, 0, woodD),
      bx(3.26, .08, .14, 0, 1.44, 0, snow),
    ]),
    shed: merge([
      bx(2.6, 2.05, 2.1, 0, 1.025, 0, '#9fa5a8'),
      bx(.82, 1.72, .08, 0, .86, 1.06, '#5c4b3c'),
      bx(2.85, .16, 1.35, 0, 2.28, .54, snow, .34),
      bx(2.85, .16, 1.35, 0, 2.28, -.54, snow, -.34),
    ]),
    hoop: merge([
      cy(.055, .065, 3.05, 0, 1.525, 0, dark, 6),
      bx(.08, .08, .75, 0, 2.95, .36, dark),
      bx(1.18, .82, .05, 0, 3.05, .74, '#cfd6dc'),
      bx(.38, .28, .06, 0, 2.86, .75, '#a8362a'),
      cy(.24, .24, .035, 0, 2.75, .98, '#c25128', 10),
    ]),
    lotPole: merge([
      cy(.28, .32, .85, 0, .425, 0, '#96928b', 8),
      cy(.09, .12, 7.6, 0, 4.65, 0, '#444a50', 7),
      bx(1.65, .09, .12, 0, 8.35, 0, '#444a50'),
      bx(.58, .14, .34, -.65, 8.28, 0, '#30343a'),
      bx(.58, .14, .34, .65, 8.28, 0, '#30343a'),
      bx(.46, .04, .24, -.65, 8.20, 0, '#ffe3b2'),
      bx(.46, .04, .24, .65, 8.20, 0, '#ffe3b2'),
    ]),
    cart: merge([
      bx(.56, .42, .82, 0, .66, 0, galv),
      bx(.58, .05, .05, 0, .94, -.44, '#9c362e'),
      bx(.04, .55, .04, -.24, .28, -.32, galv),
      bx(.04, .55, .04, .24, .28, -.32, galv),
      bx(.04, .55, .04, -.24, .28, .32, galv),
      bx(.04, .55, .04, .24, .28, .32, galv),
    ]),
    trailer: merge([
      bx(2.55, 2.75, 11.8, 0, 2.48, 0, '#c8ccd0'),
      bx(2.45, .14, 11.6, 0, 3.89, 0, snow),
      bx(2.2, .18, 11.2, 0, 1.05, 0, dark),
      ...[-1.08, 1.08].flatMap(x => [-4.4, -3.3].map(z => cy(.5, .5, .28, x, .5, z, '#222428', 8, 0, Math.PI / 2))),
      bx(.12, 1.0, .12, -.9, .5, 4.6, dark),
      bx(.12, 1.0, .12, .9, .5, 4.6, dark),
    ]),
    rock: merge([
      (() => { const g = new THREE.DodecahedronGeometry(.62, 0); g.scale(1.25, .62, 1.0); g.translate(0, .24, 0); return normGeo(g, '#747270'); })(),
      (() => { const g = new THREE.DodecahedronGeometry(.48, 0); g.scale(1.22, .32, .92); g.translate(0, .50, 0); return normGeo(g, snow); })(),
    ]),
    prairieFence: merge([
      cy(.07, .08, 1.35, -1.9, .675, 0, woodD, 5),
      cy(.07, .08, 1.35, 1.9, .675, 0, woodD, 5),
      bx(3.85, .035, .035, 0, 1.05, 0, '#5a5e63'),
      bx(3.85, .035, .035, 0, .68, 0, '#5a5e63'),
      bx(3.85, .035, .035, 0, .38, 0, '#5a5e63'),
    ]),
    // Distant prairie grain elevator (classic wooden Saskatchewan crib + annex)
    elevator: merge([
      bx(10, 26, 11, 0, 13, 0, '#8d362d'),
      bx(10.6, 4.2, 6.2, 0, 28, 0, '#782d26'),
      bx(10.8, .3, 6.4, 0, 30.2, 0, snow),
      bx(8.5, 18, 9, 9.5, 9, 0, '#969a9e'),
      bx(8.7, .3, 9.2, 9.5, 18.1, 0, snow),
      bx(4.5, 6.5, 7, -7.2, 3.25, 0, '#782d26'),
      bx(4.8, .3, 7.2, -7.2, 6.6, 0, snow),
    ]),
    silo: merge([
      cy(3.4, 3.4, 21, -3.5, 10.5, 0, '#b9b6ae', 10),
      cy(3.4, 3.4, 21, 3.5, 10.5, 0, '#adaaa2', 10),
      cy(3.55, .15, 3.2, -3.5, 22.6, 0, snow, 10),
      cy(3.55, .15, 3.2, 3.5, 22.6, 0, snow, 10),
      bx(10.5, 2.2, 2.2, 0, 22.1, 0, '#6e7278'),
    ]),
    pylon: merge([
      // Tapered steel lattice silhouette (legs + crossarms)
      cy(.22, .45, 28, -2.4, 14, -2.4, '#626b73', 4, 0, -.12),
      cy(.22, .45, 28, 2.4, 14, -2.4, '#626b73', 4, 0, .12),
      cy(.22, .45, 28, -2.4, 14, 2.4, '#626b73', 4, 0, -.12),
      cy(.22, .45, 28, 2.4, 14, 2.4, '#626b73', 4, 0, .12),
      bx(14.5, .45, .5, 0, 21, 0, '#5a636a'),
      bx(11.2, .42, .45, 0, 26.5, 0, '#5a636a'),
      bx(5.6, .36, 4.8, 0, 14, 0, '#5a636a'),
      bx(3.8, .32, 3.4, 0, 21, 0, '#5a636a'),
    ]),
  };
}

// flowers that go well together, one list per garden
const PETAL = [['#e23b5a', '#ffffff', '#f08fb0'], ['#7b4fd0', '#f4c21d', '#ffffff'], ['#ff7a1c', '#ffd21f', '#d92a2a'], ['#f06aa8', '#b45ae0', '#ffe9f2'], ['#e8262f', '#ffd24a', '#ffffff'], ['#4f6fe8', '#ffffff', '#f5b61f']];
// Crossed-quad helper for prairie grass tufts & shrubs
function crossedQuads(w, h) {
  const a = new THREE.PlaneGeometry(w, h); a.translate(0, h / 2 - .04, 0);
  const b = a.clone(); b.rotateY(Math.PI / 3);
  const c = a.clone(); c.rotateY(2 * Math.PI / 3);
  const g = mergeGeometries([a, b, c], false);
  a.dispose(); b.dispose(); c.dispose();
  return g;
}

// Build a catenary sagging wire curve as a thin vertical ribbon quad strip (2 tris/seg)
// so wires read crisply at 1280x720 on Metal/WebGL where GL_LINES is forced to 1px.
function pushWireRibbon(pos, idx, x0, y0, z0, x1, y1, z1, sag = .45, seg = 4, hw = .028) {
  const base = pos.length / 3;
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    const x = x0 + (x1 - x0) * t;
    const z = z0 + (z1 - z0) * t;
    const y = y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * sag;
    pos.push(x, y - hw, z, x, y + hw, z);
    if (i > 0) {
      const a = base + (i - 1) * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
}

// Keep line helper for ultra-distant transmission pylons
function pushWire(pos, x0, y0, z0, x1, y1, z1, sag = .45, seg = 5) {
  for (let i = 0; i < seg; i++) {
    const t0 = i / seg, t1 = (i + 1) / seg;
    const ax = x0 + (x1 - x0) * t0, az = z0 + (z1 - z0) * t0, ay = y0 + (y1 - y0) * t0 - Math.sin(t0 * Math.PI) * sag;
    const bx = x0 + (x1 - x0) * t1, bz = z0 + (z1 - z0) * t1, by = y0 + (y1 - y0) * t1 - Math.sin(t1 * Math.PI) * sag;
    pos.push(ax, ay, az, bx, by, bz);
  }
}

// shovelled concrete: ragged snowy edges, scraped patches, two tyre lines
function driveTex(snowy = true) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#82817f'; g.fillRect(7, 0, 114, 256); g.fillStyle = 'rgba(48,46,45,.3)'; g.fillRect(28, 0, 17, 256); g.fillRect(83, 0, 17, 256); g.fillStyle = 'rgba(40,40,42,.5)'; g.fillRect(7, 84, 114, 2); g.fillRect(7, 170, 114, 2);
  const im = g.getImageData(0, 0, 128, 256), D = im.data, vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, f = (a, b) => hash(a, b, 41), k = t => t * t * (3 - 2 * t), a = f(i, j) + (f(i + 1, j) - f(i, j)) * k(u), b = f(i, j + 1) + (f(i + 1, j + 1) - f(i, j + 1)) * k(u); return a + (b - a) * k(v); };
  for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) { const e = Math.abs(x - 64) / 64, n = vn(x / 17, y / 26) * .5 + vn(x / 6, y / 9) * .3 + hash(x, y) * .2, q = Math.min(1, Math.max(0, (n + e * e * .55 - .62) * 5)) * (snowy ? 1 : 0), o = (y * 128 + x) * 4; for (let c = 0; c < 3; c++) D[o + c] += ([232, 237, 245][c] - D[o + c]) * q * .92; } g.putImageData(im, 0, 0);
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { const y = i, w = 3 + hash(i >> 2, 31) * 6 + hash(i, 33) * 3; g.fillRect(0, y, w, 1); g.fillRect(128 - w, y, w, 1); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// Canadian municipal street-name formatting & shared atlas helpers
const STREET_ABBR = {
  street: 'ST',
  avenue: 'AVE',
  drive: 'DR',
  boulevard: 'BLVD',
  road: 'RD',
  crescent: 'CRES',
  place: 'PL',
  bay: 'BAY',
};
const STREET_RE = /\b(street|avenue|drive|boulevard|road|crescent|place|bay)\b/gi;
function shortStreet(name) {
  return String(name || '')
    .trim()
    .replace(STREET_RE, m => STREET_ABBR[m.toLowerCase()] || m)
    .replace(/\s+/g, ' ')
    .toUpperCase();
}
function edgeOutDir(e, nid) {
  const p = e.p, n = p.length / 2;
  if (n < 2) return null;
  let dx, dz;
  if (e.a === nid) { dx = p[2] - p[0]; dz = p[3] - p[1]; }
  else if (e.b === nid) { dx = p[n * 2 - 4] - p[n * 2 - 2]; dz = p[n * 2 - 3] - p[n * 2 - 1]; }
  else return null;
  const l = Math.hypot(dx, dz);
  return l > 0.01 ? [dx / l, dz / l] : null;
}
function pickJunctionBlades(M, nid) {
  const adj = M.adj[nid];
  if (!adj || adj.length < 3) return [];
  const byName = new Map();
  for (const e of adj) {
    if (e.n < 0) continue;
    const raw = M.names[e.n];
    if (!raw) continue;
    const label = shortStreet(raw);
    if (!label) continue;
    const dir = edgeOutDir(e, nid);
    if (!dir) continue;
    const prev = byName.get(label);
    if (!prev || e.c < prev.c || (e.c === prev.c && (e.w || 0) > prev.w)) {
      byName.set(label, { label, c: e.c, w: e.w || 0, dx: dir[0], dz: dir[1] });
    }
  }
  const list = [...byName.values()].sort((a, b) => a.c - b.c || b.w - a.w);
  if (!list.length) return [];
  const s1 = list[0];
  let s2 = null, bestDot = 0.85;
  for (let i = 1; i < list.length; i++) {
    const dot = Math.abs(s1.dx * list[i].dx + s1.dz * list[i].dz);
    if (dot < bestDot) { bestDot = dot; s2 = list[i]; }
  }
  const chosen = s2 ? [s1, s2] : [s1];
  return chosen.map(s => ({
    label: s.label,
    ry: Math.atan2(-s.dz, s.dx),
    len: Math.max(0.62, Math.min(1.24, 0.24 + s.label.length * 0.068)),
  }));
}

function buildStreetBladeGeo() {
  const g = new THREE.BoxGeometry(1, 0.185, 0.024);
  const uv = g.attributes.uv;
  // Faces 0..3 (+X, -X, +Y, -Y) sample solid sign green in the bottom-left corner of the slot.
  // Faces 4..5 (+Z front, -Z back) keep full upright 0..1 UVs so text reads left-to-right on both sides.
  for (let i = 0; i < 16; i++) uv.setXY(i, 0.008, 0.025);
  uv.needsUpdate = true;
  return g;
}

class SignAtlas {
  constructor(small = false, maxAniso = 4) {
    this.cols = 4;
    this.rows = 24;
    this.cap = this.cols * this.rows; // 96 slots (max unique names in any 5x5 Regina tile window is 62)
    this.W = small ? 512 : 1024;
    this.H = small ? 512 : 1024;
    this.sw = this.W / this.cols; // 256 (or 128 on LEAN/LITE)
    this.sh = Math.floor(this.H / this.rows); // 42 (or 21 on LEAN/LITE)
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.W;
    this.canvas.height = this.H;
    this.ctx = this.canvas.getContext('2d');
    this.ctx.fillStyle = '#11472c';
    this.ctx.fillRect(0, 0, this.W, this.H);

    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.generateMipmaps = true;
    this.tex.minFilter = THREE.LinearMipmapLinearFilter;
    this.tex.magFilter = THREE.LinearFilter;
    this.tex.anisotropy = Math.min(8, maxAniso);
    this.tex.needsUpdate = true;

    this.slots = new Map(); // label -> { slot, lastUsed, len }
    this.owner = new Array(this.cap).fill(null);
    this.stamp = 0;
    this.nextFree = 0;
    this.dirty = false;
  }

  ensure(label) {
    this.stamp++;
    const hit = this.slots.get(label);
    if (hit) {
      hit.lastUsed = this.stamp;
      return hit;
    }
    let idx = -1;
    if (this.nextFree < this.cap) {
      idx = this.nextFree++;
    } else {
      let oldest = Infinity;
      for (let i = 0; i < this.cap; i++) {
        const nm = this.owner[i];
        const info = nm ? this.slots.get(nm) : null;
        if (!info || info.lastUsed < oldest) {
          oldest = info ? info.lastUsed : -1;
          idx = i;
        }
      }
      if (this.owner[idx]) this.slots.delete(this.owner[idx]);
    }
    const info = this._paint(idx, label);
    this.owner[idx] = label;
    this.slots.set(label, info);
    this.dirty = true;
    return info;
  }

  _paint(idx, label) {
    const col = idx % this.cols, row = Math.floor(idx / this.cols);
    const sx = col * this.sw, sy = row * this.sh;
    const g = this.ctx, sw = this.sw, sh = this.sh;
    const s = sw / 256;

    // Solid municipal green background (fills full slot so mipmaps never bleed white)
    g.fillStyle = '#11472c';
    g.fillRect(sx, sy, sw, sh);

    // Thin reflective white perimeter border
    const bi = Math.max(1.5, 3 * s);
    g.strokeStyle = '#dde4dc';
    g.lineWidth = Math.max(1, 2 * s);
    g.strokeRect(sx + bi, sy + bi, sw - bi * 2, sh - bi * 2);

    // Crisp uppercase white street name using already-loaded Hind Vadodara font
    const fontSize = Math.round(sh * 0.60);
    const padX = Math.max(6, 14 * s);
    const maxTextW = sw - padX * 2;
    g.font = `700 ${fontSize}px "Hind Vadodara", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#f4f7f2';

    const measured = g.measureText(label).width;
    const scaleX = measured > maxTextW ? maxTextW / measured : 1;
    g.save();
    g.translate(sx + sw * 0.5, sy + sh * 0.53);
    if (scaleX < 1) g.scale(scaleX, 1);
    g.fillText(label, 0, 0);
    g.restore();

    // Inset UV by 1 texel to prevent neighbor-slot filtering bleed
    const u0 = (sx + 1) / this.W;
    const v0 = 1 - (sy + sh - 1) / this.H;
    const uS = (sw - 2) / this.W;
    const vS = (sh - 2) / this.H;
    const frac = Math.min(1, Math.max(0.45, (measured * scaleX + padX * 2.2) / sw));
    return {
      slot: idx,
      lastUsed: this.stamp,
      u0, v0, uS, vS,
      // World blade length proportional to rendered text width (between 0.62 m and 1.24 m)
      len: Math.max(0.62, Math.min(1.24, 0.34 + frac * 0.9)),
    };
  }

  flush() {
    if (!this.dirty) return;
    this.tex.needsUpdate = true;
    this.dirty = false;
  }
}

const _kc = new THREE.Color(), S1 = new THREE.Vector3();
export class Clutter {
  carAt(x, z, r) { const i = Math.floor(x / 8), j = Math.floor(z / 8); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const c of this.cars.get((i + a) + ',' + (j + b)) || []) if (Math.hypot(c.x - x, c.z - z) < r) return c; return null; }
  // is this point inside a parked car's outline (with a margin for the camera's near plane)
  inCar(x, z, pad) { const i = Math.floor(x / 8), j = Math.floor(z / 8); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const c of this.cars.get((i + a) + ',' + (j + b)) || []) { const dx = x - c.x, dz = z - c.z, s = Math.sin(c.ry), k = Math.cos(c.ry); if (Math.abs(dx * s + dz * k) < (c.id === 'pickup' ? 2.6 : 2.25) + pad && Math.abs(dx * k - dz * s) < .95 + pad) return c; } return null; }
  // the pavement at the middle of the map is kept open: no parked car within 14 m of it, so nothing walls in whoever stands there
  openSpot() { if (!this.open) { const q = this.G.roads.near(0, 0, e => e.c <= 3, 4), dx = q.e.p[2] - q.e.p[0], dz = q.e.p[3] - q.e.p[1], l = Math.hypot(dx, dz) || 1, o = q.e.w / 2 + 1.4; this.open = { x: q.x + dz / l * o, z: q.z - dx / l * o }; } return this.open; }
  putCar(items, x, z, ry) {
    const O = this.openSpot(); if (Math.hypot(x - O.x, z - O.z) < 14) return;
    const h = hash(x, z, 61), id = h < .45 ? 'sedan' : h < .78 ? 'suv' : 'pickup', col = PAINT[Math.floor(hash(z, x, 29) * PAINT.length)], P = this.G.props, sn = Math.sin(ry), cs = Math.cos(ry);
    const c = { x, y: 0, z, ry, s: 1, col, id, posts: [] }; for (const o of [-1.35, 0, 1.35]) { const q = P?.post?.(x + sn * o, z + cs * o, .92); if (q) c.posts.push(q); }
    (items['car_' + id] ||= []).push(c); if (hash(x, z, 67) < .8) (items['snow_' + id] ||= []).push(c.top = { x, y: 0, z, ry, s: 1 });
    const k = Math.floor(x / 8) + ',' + Math.floor(z / 8); let l = this.cars.get(k); if (!l) this.cars.set(k, l = []); l.push(c); c.items = items;
  }
  drop(c) { const cut = (a, v) => { const i = a?.indexOf(v) ?? -1; if (i >= 0) a.splice(i, 1); }; cut(this.cars.get(Math.floor(c.x / 8) + ',' + Math.floor(c.z / 8)), c); for (const q of c.posts) cut(q.home, q); }
  // the player gets in: take the shape out of the street and hand back where it stood
  take(c) { this.drop(c); for (const [k, v] of [['car_', c], ['snow_', c.top]]) { const a = c.items[k + c.id], i = a ? a.indexOf(v) : -1; if (i >= 0) a.splice(i, 1); } this.wireDirty = 'now'; return c; }
  constructor(G) {
    this.G = G;
    this.tier = (G.q.view || 700) > 800 ? 2 : (G.q.view || 700) > 550 ? 1 : 0; // 2=high, 1=med, 0=low
    this.group = new THREE.Group();
    G.scene.add(this.group);

    this.tiles = new Map();
    this.queue = [];
    this.lx = 1e9; this.lz = 1e9;
    this.wireDirty = false;
    this.wireTime = 0;

    const A = buildAssets();
    const vm = vMat(.82, .08);
    const vmMetal = vMat(.55, .45);
    // the iron lids in the road get wet with it: they write the same water mask as the ground, so they mirror lamps too
    const wetIron = vMat(.45, .3), wi = wetIron.onBeforeCompile, wk = wetIron.customProgramCacheKey?.() || '';
    wetIron.onBeforeCompile = (sh, r) => { wi.call(wetIron, sh, r); sh.uniforms.uWet = G.U.wet; sh.fragmentShader = 'uniform float uWet;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.a = 1. - .62 * uWet;'); };
    wetIron.customProgramCacheKey = () => wk + 'wetiron';
    const vmCar = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .38 });
    const vmSnow = new THREE.MeshStandardMaterial({ color: '#eef3fa', roughness: .82, metalness: 0 });
    const vmLot = vMat(.62, .35);

    const cap = this.tier === 2 ? 1.0 : this.tier === 1 ? .62 : .16;
    const lowSkip = this.tier === 0 ? new Set(['dumpster', 'wheelie', 'shed', 'hoop', 'cart', 'trailer', 'fence', 'hedge', 'barricade', 'elecBox', 'manhole', 'flag']) : null;
    const mk = (geo, mat, max, sh = false, key = '') => {
      const m = new THREE.InstancedMesh(geo, mat, lowSkip?.has(key) ? 0 : Math.max(4, Math.round(max * cap)));
      m.count = 0; m.frustumCulled = true; m.matrixAutoUpdate = false; m.castShadow = sh; m.receiveShadow = !sh;
      if (!lowSkip?.has(key)) this.group.add(m);
      return m;
    };

    this.meshes = {
      utilPole: mk(A.utilPole, vm, 220, this.tier >= 1, 'utilPole'),
      meter: mk(A.meter, vmMetal, 200, false, 'meter'),
      elecBox: mk(A.elecBox, vm, 75, false, 'elecBox'),
      dumpster: mk(A.dumpster, vm, 110, false, 'dumpster'),
      stopSign: mk(A.stopSign, vmMetal, 110, false, 'stopSign'),
      streetSign: mk(A.streetSign, vmMetal, 110, false, 'streetSign'),
      barricade: mk(A.barricade, vm, 45, false, 'barricade'),
      flag: mk(A.flag, vm, 90, false, 'flag'),
      manhole: mk(A.manhole, wetIron, 220, false, 'manhole'),
      wheelie: mk(A.wheelie, vm, 260, false, 'wheelie'),
      fence: mk(A.fence, vm, 480, false, 'fence'),
      shed: mk(A.shed, vm, 150, false, 'shed'),
      hoop: mk(A.hoop, vm, 60, false, 'hoop'),
      lotPole: mk(A.lotPole, vmLot, 95, false, 'lotPole'),
      cart: mk(A.cart, vmMetal, 85, false, 'cart'),
      trailer: mk(A.trailer, vm, 28, this.tier >= 1, 'trailer'),
      rock: mk(A.rock, vm, 180, false, 'rock'),
      prairieFence: mk(A.prairieFence, vm, 240, false, 'prairieFence'),
    };

    // Street-name blades: 1 shared atlas + 1 instanced mesh (1 extra draw call total, compiled at load)
    const maxAniso = G.r?.renderer?.capabilities?.getMaxAnisotropy?.() || 4;
    this.signAtlas = new SignAtlas(LEAN || LITE > 0 || this.tier === 0, maxAniso);
    const bladeMax = Math.max(8, Math.round(220 * cap));
    const bladeGeo = buildStreetBladeGeo();
    this.streetBladeSlots = new THREE.InstancedBufferAttribute(new Float32Array(bladeMax * 4), 4);
    bladeGeo.setAttribute('aSlot', this.streetBladeSlots);
    const bladeMat = new THREE.MeshStandardMaterial({ map: this.signAtlas.tex, roughness: .42, metalness: .16 });
    bladeMat.onBeforeCompile = sh => {
      sh.vertexShader = 'attribute vec4 aSlot;\n' + sh.vertexShader.replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv = aSlot.xy + vMapUv * aSlot.zw;\n#endif'
      );
    };
    bladeMat.customProgramCacheKey = () => 'streetblade1';
    this.streetBlades = new THREE.InstancedMesh(bladeGeo, bladeMat, bladeMax);
    this.streetBlades.count = 0;
    this.streetBlades.frustumCulled = true;
    this.streetBlades.matrixAutoUpdate = false;
    this.streetBlades.castShadow = false;
    this.streetBlades.receiveShadow = true;
    this.group.add(this.streetBlades);

    this.dress = new Dressing(G, this.group, this.tier === 0);
    const cars = parkedShapes(), snowMat = snowLook(new THREE.MeshStandardMaterial({ color: '#e6ecf4', roughness: .9 }));
    this.under = contactShadow(64); this.group.add(this.under);
    // Each kind has two meshes: `car_` for the few close to the camera and `far_` for the rest (see showCars)
    const NC = this.tier === 2 ? 100 : this.tier === 1 ? 62 : 32, one = (geo, mat, n, sh) => { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.matrixAutoUpdate = false; m.castShadow = sh; m.receiveShadow = !sh; if (mat === vmCar) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); this.group.add(m); return m; };
    this.lots = {}; for (const id in cars) this.lots[id] = { max: NC, n: 0, m: new Float32Array(NC * 16), c: new Float32Array(NC * 3), top: new Uint8Array(NC), near: one(cars[id].body, vmCar, NC, this.tier === 2), far: one(cars[id].body, vmCar, NC, this.tier === 2), snow: one(cars[id].snow, snowMat, NC, false), fsnow: one(cars[id].snow, snowMat, NC, false) };
    for (const id in cars) Promise.all([skinShape(id), skinShape(id, 2), skinCoat(id)]).then(([a, b, m]) => { const L = this.lots[id]; L.near.geometry = a; L.far.geometry = b; L.near.material = L.far.material = m; L.snow.geometry = snowFrom(a, this.tier === 2 ? .075 : .14); L.fsnow.geometry = snowFrom(b, this.tier === 2 ? .18 : .32); }, () => {});
    // and a third one for the few you can walk up to: the real car, with glass, seats and round wheels
    this.nClose = [4, 8, 12][this.tier]; for (const id in cars) parkedClose(id).then(P => { if (!P) return; const n = this.nClose, im = new THREE.InstancedBufferAttribute(new Float32Array(n * 16), 16), ic = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); this.lots[id].close = P.map(p => { const m = new THREE.InstancedMesh(p.g, p.m, n); m.instanceMatrix = im; if (p.k === 'paint') m.instanceColor = ic; m.count = 0; m.frustumCulled = false; m.matrixAutoUpdate = false; m.castShadow = this.tier > 0 && (p.k === 'paint' || p.k === 'trim'); m.receiveShadow = p.k !== 'glass'; if (p.k === 'glass') m.renderOrder = 2; this.group.add(m); return m; }); this.lots[id].im = im; this.lots[id].ic = ic; }, () => {});
    this.cars = new Map(); // 8 m grid of the parked cars, so nothing else is put on top of them

    // Dead prairie grass tufts & winter shrubs using procedural nature textures
    const nat = getNatureExtra();
    this.meshes.grass = nat
      ? mk(crossedQuads(1.18, .78), nat.grassMat, 2600, false)
      : mk(crossedQuads(1.0, .68), new THREE.MeshStandardMaterial({ color: '#9c865e', roughness: .95, side: THREE.DoubleSide }), 1200, false);
    this.meshes.shrub = nat
      ? mk(crossedQuads(1.72, 1.42), nat.shrubMat, 650, false)
      : mk(crossedQuads(1.35, 1.05), new THREE.MeshStandardMaterial({ color: '#58493c', roughness: .95, side: THREE.DoubleSide }), 320, false);

    // Flower beds: rows of blooms in a round of dark soil with a stone rim. Only out in spring and summer.
    if (nat) {
      this.meshes.flower = mk(crossedQuads(.95, .66), nat.flowerMat, 3000, false);
      const soil = new THREE.LatheGeometry([[0, .13], [.72, .11], [.93, .05], [.94, .14], [1, .14], [1.01, 0]].map(q => new THREE.Vector2(...q)).reverse(), 26), n = soil.attributes.position, c = []; for (let i = 0; i < n.count; i++) { const e = Math.hypot(n.getX(i), n.getZ(i)) > .935; c.push(...(e ? [.2, .185, .165] : [.045, .03, .02])); } soil.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      this.meshes.bed = mk(soil, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }), 120, false);
      // the material, not the mesh: every rebuild sets the mesh visible again
      onSeason(({ id }) => { this.meshes.flower.material.visible = this.meshes.bed.material.visible = id === 'spring' || id === 'summer'; });
    }

    // Flat shovelled driveway strips (subtle concrete rectangle slightly above ground)
    const dGeo = new THREE.PlaneGeometry(3.2, 6.5).rotateX(-Math.PI / 2);
    dGeo.translate(0, .022, 0);
    this.meshes.driveway = mk(dGeo, this.driveMat = new THREE.MeshStandardMaterial({ map: driveTex(), roughness: .9, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 240, false);
    const driveM = [this.driveMat.map, driveTex(false)];
    onSeason(({ snowy }) => { this.driveMat.map = driveM[snowy ? 0 : 1]; for (const id in cars) this.lots[id].snow.visible = this.lots[id].fsnow.visible = snowy; });

    // Soft warm pool glow under parking lot poles at night
    const pc = document.createElement('canvas'); pc.width = pc.height = 64;
    const px = pc.getContext('2d'), gr = px.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0, 'rgba(255,214,150,.85)'); gr.addColorStop(.4, 'rgba(255,190,110,.35)'); gr.addColorStop(1, 'rgba(255,180,90,0)');
    px.fillStyle = gr; px.fillRect(0, 0, 64, 64);
    const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace;
    this.lotPool = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(24, 24).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: pt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }),
      96
    );
    this.lotPool.count = 0; this.lotPool.frustumCulled = false; this.lotPool.renderOrder = 2;
    this.group.add(this.lotPool);

    // Sagging utility wires rendered as crisp double-sided ribbon mesh (1 draw call!)
    this.wireMat = new THREE.MeshBasicMaterial({ color: '#1f2328', side: THREE.DoubleSide, transparent: true, opacity: .88 });
    this.wireGeo = new THREE.BufferGeometry();
    this.wireGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3));
    this.wireMesh = new THREE.Mesh(this.wireGeo, this.wireMat);
    this.wireMesh.frustumCulled = false;
    this.group.add(this.wireMesh);

    // Festive Christmas / Diwali house string lights (emissive instanced tiny bulbs!)
    const bulbMax = this.tier === 2 ? 1200 : this.tier === 1 ? 650 : 250;
    this.bulbMat = new THREE.MeshBasicMaterial({ toneMapped: false });
    this.bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.075, 5, 4), this.bulbMat, bulbMax);
    this.bulbs.count = 0; this.bulbs.frustumCulled = false;
    this.group.add(this.bulbs);

    // Steam & smoke plumes (chimneys, rooftop HVAC vents, street manholes)
    this.buildSteam();

    // Distant horizon skyline: treeline ring, grain elevators, silos, power pylons, gentle snow berms
    this.buildHorizon(A, vm, nat);

    // Wheeling winter birds (ravens & Canada geese)
    this.buildBirds();
  }

  buildSteam() {
    const N = this.tier === 2 ? 520 : this.tier === 1 ? 300 : 120;
    this.sCount = N;
    this.sPos = new Float32Array(N * 3);
    this.sAttr = new Float32Array(N * 3); // size, alpha, phase
    this.sAnchors = [];
    this.sMeta = Array.from({ length: N }, (_, i) => ({ t: (i * 0.13) % 1, spd: .18 + (i % 7) * .025, ai: i, sx: 1 }));
    const g = this.sGeo = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.sPos, 3));
    g.setAttribute('aS', new THREE.BufferAttribute(this.sAttr, 3));
    this.sUni = { uPx: { value: 450 }, uCol: { value: new THREE.Color('#dfe6f0') } };
    const m = new THREE.ShaderMaterial({
      uniforms: this.sUni, transparent: true, depthWrite: false,
      vertexShader: `attribute vec3 aS; uniform float uPx; varying float vA; varying float vP;
        void main(){ vP=aS.z; vec4 v=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v;
          gl_PointSize=clamp(uPx*aS.x/max(1.,-v.z), 0., 160.); vA=aS.y; }`,
      fragmentShader: `uniform vec3 uCol; varying float vA; varying float vP;
        void main(){ vec2 p=gl_PointCoord-.5; float a=vP*6.28; p=mat2(cos(a),-sin(a),sin(a),cos(a))*p; float d=length(p)*2.; float n=sin(p.x*11.+vP*40.)*sin(p.y*9.+vP*23.)*.5+sin(p.x*23.-p.y*17.+vP*61.)*.25; float s=smoothstep(1.,0.,d+n*.38); s*=s*smoothstep(1.,.8,d);
          if(vA*s<.006)discard; gl_FragColor=vec4(uCol, vA*s);\n#include <colorspace_fragment>\n}`,
    });
    this.steam = new THREE.Points(g, m);
    this.steam.frustumCulled = false; this.steam.renderOrder = 18;
    this.group.add(this.steam);
  }

  buildHorizon(A, vm, nat) {
    // Multi-ring distant hazy treeline silhouette so the horizon is NEVER bare white!
    // Stored in horizonMats so update() dims smoothly into a dark silhouette at night.
    this.horizonMats = [];
    const treeTex = nat?.treeLineTex;
    if (treeTex) {
      for (const [R, H, rep, op, col] of [[2520, 42, 42, .88, '#8596a8'], [3180, 62, 34, .70, '#9db0c2']]) {
        const tg = new THREE.CylinderGeometry(R, R, H, 64, 1, true);
        const uv = tg.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * rep);
        const tp = tg.attributes.position;
        for (let i = 0; i < tp.count; i++) {
          const y = tp.getY(i);
          if (y > 0) {
            const a = Math.atan2(tp.getZ(i), tp.getX(i));
            tp.setY(i, y * (.78 + .32 * Math.sin(a * 7 + R) + .18 * Math.cos(a * 17)));
          }
        }
        const tm = new THREE.MeshBasicMaterial({
          map: treeTex, color: col, transparent: true, alphaTest: .18, side: THREE.BackSide, depthWrite: false, opacity: op,
        });
        tm.userData.base = new THREE.Color(col); tm.userData.far = col;
        this.horizonMats.push(tm);
        const ring = new THREE.Mesh(tg, tm);
        ring.position.y = H * .42 - 1.5;
        ring.renderOrder = -4; ring.frustumCulled = false; (this.rings ||= []).push(ring); // stays this far from the player, or it would tower over the edge of town
        this.group.add(ring);
      }
    }

    // Subtle rolling prairie horizon snow ridge ring around the outer map bounds
    const [bx0, bz0, bx1, bz1] = this.G.M.bounds, bcx = (bx0 + bx1) / 2, bcz = (bz0 + bz1) / 2;
    const hg = new THREE.RingGeometry(1, 3, 128, 3);
    hg.rotateX(-Math.PI / 2);
    const hp = hg.attributes.position;
    for (let i = 0; i < hp.count; i++) {
      const x = hp.getX(i), z = hp.getZ(i), r = Math.hypot(x, z) - 1; // 0 at the city limits, 2 far out on the prairie
      const a = Math.atan2(z, x), q = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
      const h = r > .4 ? 12 + Math.sin(a * 9) * 8 + Math.cos(a * 23 + 1.2) * 5 + Math.sin(a * 41) * 3 : -.4;
      hp.setXYZ(i, bcx + Math.cos(a) * q * ((bx1 - bx0) / 2 + 60 + r * 1500), h, bcz + Math.sin(a) * q * ((bz1 - bz0) / 2 + 60 + r * 1500));
    }
    hg.computeVertexNormals();
    const hm = new THREE.MeshStandardMaterial({ color: '#cfd9e6', roughness: .92 });
    const hMesh = new THREE.Mesh(hg, hm);
    onSeason(({ id }) => { const s = SEASONS[id]; hm.color.set(s.ridge); for (const m of this.horizonMats) { m.userData.base.set(m.userData.far); if (s.far !== 1) m.userData.base.lerp(COL.set(s.far), .8); } });
    hMesh.renderOrder = -7;
    this.group.add(hMesh);

    // Distant iconic Saskatchewan grain elevators & silos ringing outskirts
    const elevPos = [];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + .22;
      const q = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), o = 240 + hash(i, 7) * 500;
      elevPos.push([bcx + Math.cos(a) * q * ((bx1 - bx0) / 2 + o), bcz + Math.sin(a) * q * ((bz1 - bz0) / 2 + o), a + Math.PI / 2]);
    }
    const em = new THREE.InstancedMesh(A.elevator, vm, elevPos.length);
    const sm = new THREE.InstancedMesh(A.silo, vm, elevPos.length);
    elevPos.forEach(([x, z, ry], i) => {
      Q.setFromAxisAngle(UP, ry); M4.compose(V.set(x, 0, z), Q, S.setScalar(.85 + hash(x, z) * .45));
      em.setMatrixAt(i, M4);
      M4.compose(V.set(x + Math.cos(ry) * 26, 0, z - Math.sin(ry) * 26), Q, S.setScalar(.8 + hash(z, x) * .35));
      sm.setMatrixAt(i, M4);
    });
    em.frustumCulled = sm.frustumCulled = false;
    this.group.add(em, sm);

    // High-voltage transmission steel pylons running along the outer prairie edge with sagging lines
    const pylons = [];
    const pWire = [];
    const pn = Math.round(bz0 - 60), pe = Math.round(bx1 + 60);
    for (let s = bx0; s <= bx1; s += 280) {
      pylons.push([s, pn, 0]);
      if (s > bx0) {
        for (const off of [-6.4, 0, 6.4]) {
          pushWire(pWire, s - 280, 21, pn + off * .4, s, 21, pn + off * .4, 3.8, 6);
        }
      }
    }
    for (let s = bz0; s <= bz1; s += 300) {
      pylons.push([pe, s, Math.PI / 2]);
      if (s > bz0) {
        for (const off of [-6.4, 0, 6.4]) {
          pushWire(pWire, pe + off * .4, 21, s - 300, pe + off * .4, 21, s, 4.1, 6);
        }
      }
    }
    const pm = new THREE.InstancedMesh(A.pylon, vm, pylons.length);
    pylons.forEach(([x, z, ry], i) => {
      Q.setFromAxisAngle(UP, ry); M4.compose(V.set(x, 0, z), Q, S.setScalar(1));
      pm.setMatrixAt(i, M4);
    });
    pm.frustumCulled = false;
    this.group.add(pm);
    const pwg = new THREE.BufferGeometry();
    pwg.setAttribute('position', new THREE.Float32BufferAttribute(pWire, 3));
    const pwm = new THREE.LineSegments(pwg, new THREE.LineBasicMaterial({ color: '#394048', transparent: true, opacity: .55 }));
    pwm.frustumCulled = false;
    this.group.add(pwm);
  }

  // airliners high up with their white trails, and Uttarayan kites over the parks on dry, mild days
  buildSkyLife() {
    const G = this.G, trail = new THREE.PlaneGeometry(1, 1, 1, 24).rotateX(-Math.PI / 2).translate(0, 0, -.5);
    this.trailM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uA: { value: 1 }, uC: { value: new THREE.Color(1, 1, 1) } }, vertexShader: 'varying vec2 u; void main(){ u = uv; vec3 p = position; p.x *= mix(.35, 1.6, uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }', fragmentShader: 'varying vec2 u; uniform float uA; uniform vec3 uC; void main(){ float s = 1. - abs(u.x * 2. - 1.), n = .75 + .25 * sin(u.y * 190. + sin(u.y * 61.) * 3.); float a = smoothstep(0., .8, s) * n * (1. - u.y) * smoothstep(0., .012, u.y) * uA * .8; if(a < .01) discard; gl_FragColor = vec4(uC, a);\n#include <colorspace_fragment>\n}' });
    const body = mergeGeometries([new THREE.CylinderGeometry(2.6, 1.6, 52, 8).rotateX(Math.PI / 2), new THREE.BoxGeometry(56, .8, 7).translate(0, 0, -2), new THREE.BoxGeometry(20, .6, 4).translate(0, 1, -23), new THREE.BoxGeometry(.7, 9, 5).translate(0, 5, -23)].map(g => { g.deleteAttribute('uv'); return g; })), bm = new THREE.MeshBasicMaterial({ color: '#e9eef4', fog: false });
    this.jets = [0, 1].map(i => { const g = new THREE.Group(), t = new THREE.Mesh(trail, this.trailM); t.scale.set(26, 1, 2100); t.position.z = -30; t.renderOrder = -5; const b = new THREE.Mesh(body, bm); b.scale.setScalar(1.25); g.add(b, t); g.traverse(o => { o.frustumCulled = false; }); this.group.add(g); return { g, u: i * 5200, h: .7 + i * 2.1, off: i ? -700 : 500 }; });
    const kp = [0, .62, 0, .5, 0, 0, 0, -.62, 0, 0, .62, 0, 0, -.62, 0, -.5, 0, 0, .03, -.6, 0, .10, -1.7, .1, -.03, -.6, 0], kg = new THREE.BufferGeometry(); kg.setAttribute('position', new THREE.Float32BufferAttribute(kp, 3)); kg.computeVertexNormals();
    const col = ['#e6322e', '#ffd23c', '#1f8fe0', '#26a35a', '#ff7a1a', '#c2309a'], P = ['victoriapark', 'legislature', 'wascanalake', 'university'].map(k => G.places[k]).filter(Boolean); this.kites = new THREE.InstancedMesh(kg, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), P.length * 7); this.kites.frustumCulled = false; this.kiteAt = [];
    for (const p of P) for (let i = 0; i < 7; i++) { this.kites.setColorAt(this.kiteAt.length, new THREE.Color(col[i % 6])); this.kiteAt.push([p.x + Math.sin(i * 2.4) * (18 + i * 9), 24 + (i * 13) % 34, p.z + Math.cos(i * 2.4) * (18 + i * 9), i * 1.7]); } this.group.add(this.kites);
  }
  skyLife(dt, x, z) {
    const S = this.G.sky, w = S.w, clear = Math.max(0, 1 - Math.max(w.rain * 3, w.fog * 160, Math.max(0, w.cloud - .55) * 3)), t = this.wireTime; this.trailM.uniforms.uA.value = clear * (.25 + .75 * S.day); this.trailM.uniforms.uC.value.set('#8fa0c0').lerp(_kc.set('#ffffff'), S.day).multiplyScalar(.35 + .75 * S.day);
    for (const j of this.jets) { j.u = (j.u + dt * 95) % 10400; j.g.visible = clear > .05; const s = j.u - 5200, a = Math.sin(j.h), b = Math.cos(j.h); j.g.position.set(x + a * s + b * j.off, 1150, z + b * s - a * j.off); j.g.rotation.y = j.h; }
    const on = this.kites.visible = S.day > .3 && w.rain < .05 && S.temp > 4; if (on) this.kiteAt.forEach((k, i) => { const q = t * .7 + k[3]; E.set(.5 + Math.sin(q * 1.3) * .2, k[3] + Math.sin(q * .4) * .8, Math.sin(q * 1.9) * .45); Q.setFromEuler(E); this.kites.setMatrixAt(i, M4.compose(V.set(k[0] + Math.sin(q) * 4, k[1] + Math.sin(q * 1.7) * 2.2, k[2] + Math.cos(q * .8) * 4), Q, S1.setScalar(2.1))); }); if (on) this.kites.instanceMatrix.needsUpdate = true;
  }

  buildBirds() {
    const N = this.tier === 2 ? 58 : this.tier === 1 ? 44 : 16;
    // Simple sculpted raven/goose V-wing silhouette (2 angled triangles per wing + body)
    const p = [
      // Left wing
      0, 0, .18, -.95, .08, -.1, 0, 0, -.25,
      // Right wing
      0, 0, .18, 0, 0, -.25, .95, .08, -.1,
      // Tail
      0, 0, -.18, -.16, 0, -.52, .16, 0, -.52,
    ];
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    bg.computeVertexNormals();
    this.bUni = { uT: { value: 0 } };
    const bm = new THREE.MeshBasicMaterial({ color: '#1b1d20', side: THREE.DoubleSide });
    bm.onBeforeCompile = sh => {
      sh.uniforms.uT = this.bUni.uT;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uT;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat ph = float(gl_InstanceID)*1.9; transformed.y += abs(transformed.x)*sin(uT*5.2+ph)*0.42;');
    };
    this.birds = new THREE.InstancedMesh(bg, bm, N);
    this.birds.frustumCulled = false;
    this.birdData = Array.from({ length: N }, (_, i) => ({
      a: i * 1.15,
      flock: i < 10 ? 0 : 1 + (i - 10) % 2, k: Math.floor((i - 10) / 2),
      r: 35 + (i % 5) * 28,
      y: 26 + (i % 4) * 11,
      spd: .06 + (i % 3) * .025,
      s: .85 + (i % 3) * .35,
      ox: (i % 2 ? 1 : -1) * 20,
      oz: (i % 3 - 1) * 25,
    }));
    this.group.add(this.birds);
    this.buildGroundBirds();
    this.buildSkyLife();
  }

  // Procedural bird geometry (~280-340 tris, smooth normals, vertex colours, real sizes).
  // pose: 'stand' (folded wings) or 'fly' (two-joint outstretched wings, flaps in vertex shader).
  _makeBirdGeo(kind, flying) {
    const pos = [], col = [], wing = [];
    const tmpC = new THREE.Color();
    const pushTri = (ax, ay, az, bx, by, bz, cx, cy, cz, cHex, w0 = 0, w1 = 0, w2 = 0) => {
      tmpC.set(cHex);
      pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
      col.push(tmpC.r, tmpC.g, tmpC.b, tmpC.r, tmpC.g, tmpC.b, tmpC.r, tmpC.g, tmpC.b);
      wing.push(w0, w1, w2);
    };
    const pushQuad = (a, b, c, d, cHex, wA = 0, wB = 0, wC = 0, wD = 0) => {
      pushTri(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], cHex, wA, wB, wC);
      pushTri(a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2], cHex, wA, wC, wD);
    };
    const L = kind === 'duck' ? 0.55 : kind === 'gull' ? 0.48 : 0.45;
    const span = kind === 'gull' ? 1.20 : kind === 'crow' ? 0.95 : 0.90;
    const s = L / 0.48;
    const legH = kind === 'duck' ? (flying ? 0.02 : 0.0) : 0.14 * s;
    const bodyY = flying ? 0 : kind === 'duck' ? -0.035 : legH + 0.07 * s;

    const palette = kind === 'crow'
      ? { body: '#141822', back: '#1d2536', chest: '#12151e', neck: '#161c28', ring: '#161c28', head: '#11151d', beak: '#0f1116', wingIn: '#182030', wingOut: '#10141c', tip: '#0c0f15', tail: '#121620', leg: '#1a1c20' }
      : kind === 'gull'
        ? { body: '#eef2f6', back: '#9aa6b4', chest: '#f4f7fa', neck: '#f2f5f8', ring: '#f2f5f8', head: '#f5f8fb', beak: '#e5b920', wingIn: '#8e9ba8', wingOut: '#7e8c9a', tip: '#1a1d22', tail: '#edf1f5', leg: '#d98f76' }
        : { body: '#a6a8a2', back: '#6d7068', chest: '#5d3221', neck: '#1c5a37', ring: '#f2f2ec', head: '#165232', beak: '#d6b428', wingIn: '#5a5f58', wingOut: '#3f4b52', tip: '#1d2638', tail: '#282a26', leg: '#d96c24' };

    // 1. Body loft: 9 oval rings (z from front chest + to rump -)
    const rings = [
      { z: 0.15 * s, y: 0.04 * s, rx: 0.042 * s, ry: 0.044 * s, c: palette.chest },
      { z: 0.11 * s, y: 0.025 * s, rx: 0.068 * s, ry: 0.066 * s, c: palette.chest },
      { z: 0.06 * s, y: 0.012 * s, rx: 0.084 * s, ry: 0.078 * s, c: palette.chest },
      { z: 0.00 * s, y: 0.005 * s, rx: 0.088 * s, ry: 0.080 * s, c: palette.body },
      { z: -0.06 * s, y: 0.008 * s, rx: 0.082 * s, ry: 0.072 * s, c: palette.body },
      { z: -0.12 * s, y: 0.018 * s, rx: 0.066 * s, ry: 0.058 * s, c: palette.body },
      { z: -0.17 * s, y: 0.028 * s, rx: 0.046 * s, ry: 0.040 * s, c: palette.body },
      { z: -0.21 * s, y: 0.036 * s, rx: 0.028 * s, ry: 0.024 * s, c: palette.tail },
      { z: -0.24 * s, y: 0.040 * s, rx: 0.012 * s, ry: 0.010 * s, c: palette.tail },
    ];
    const segs = 8;
    const ringPt = (r, k) => {
      const a = (k / segs) * Math.PI * 2;
      return [Math.cos(a) * r.rx, bodyY + r.y + Math.sin(a) * r.ry, r.z];
    };
    for (let i = 0; i < rings.length - 1; i++) {
      const r0 = rings[i], r1 = rings[i + 1];
      for (let k = 0; k < segs; k++) {
        const k1 = (k + 1) % segs;
        const a = Math.sin(((k + 0.5) / segs) * Math.PI * 2);
        const cHex = a > 0.35 && i >= 2 && i <= 6 ? palette.back : r0.c;
        pushQuad(ringPt(r0, k), ringPt(r0, k1), ringPt(r1, k1), ringPt(r1, k), cHex, 0, 0, 0, 0);
      }
    }

    // 2. Neck + round head loft (4 rings)
    const headBase = flying ? { z: 0.18 * s, y: 0.03 * s } : { z: 0.155 * s, y: 0.088 * s };
    const nRings = [
      { z: 0.13 * s, y: 0.042 * s, rx: 0.042 * s, ry: 0.042 * s, c: palette.neck },
      { z: headBase.z - 0.008 * s, y: headBase.y - 0.018 * s, rx: 0.038 * s, ry: 0.038 * s, c: palette.ring },
      { z: headBase.z, y: headBase.y + 0.012 * s, rx: 0.044 * s, ry: 0.042 * s, c: palette.head },
      { z: headBase.z + 0.025 * s, y: headBase.y + 0.022 * s, rx: 0.036 * s, ry: 0.035 * s, c: palette.head },
      { z: headBase.z + 0.044 * s, y: headBase.y + 0.016 * s, rx: 0.016 * s, ry: 0.016 * s, c: palette.head },
    ];
    for (let i = 0; i < nRings.length - 1; i++) {
      const r0 = nRings[i], r1 = nRings[i + 1];
      for (let k = 0; k < 6; k++) {
        const k1 = (k + 1) % 6;
        const p0 = r => { const a = (k / 6) * Math.PI * 2; return [Math.cos(a) * r.rx, bodyY + r.y + Math.sin(a) * r.ry, r.z]; };
        const p1 = r => { const a = (k1 / 6) * Math.PI * 2; return [Math.cos(a) * r.rx, bodyY + r.y + Math.sin(a) * r.ry, r.z]; };
        pushQuad(p0(r0), p1(r0), p1(r1), p0(r1), r0.c, 0, 0, 0, 0);
      }
    }

    // 3. Beak (species-specific)
    const bz0 = headBase.z + 0.036 * s, by0 = bodyY + headBase.y + 0.014 * s;
    const bLen = kind === 'duck' ? 0.068 * s : kind === 'gull' ? 0.056 * s : 0.062 * s;
    const bW = kind === 'duck' ? 0.026 * s : 0.014 * s;
    const bH = kind === 'duck' ? 0.011 * s : 0.015 * s;
    const bDrop = kind === 'gull' ? -0.018 * s : kind === 'crow' ? -0.012 * s : -0.004 * s;
    const tipPt = [0, by0 + bDrop, bz0 + bLen];
    pushTri(-bW, by0, bz0, bW, by0, bz0, tipPt[0], tipPt[1], tipPt[2], palette.beak);
    pushTri(bW, by0, bz0, 0, by0 + bH, bz0, tipPt[0], tipPt[1], tipPt[2], palette.beak);
    pushTri(0, by0 + bH, bz0, -bW, by0, bz0, tipPt[0], tipPt[1], tipPt[2], palette.beak);

    // 4. Eyes (small dark glints on sides of head)
    for (const sd of [-1, 1]) {
      const ex = sd * 0.035 * s, ey = bodyY + headBase.y + 0.026 * s, ez = headBase.z + 0.022 * s;
      pushTri(ex, ey - 0.006, ez, ex, ey + 0.006, ez, ex, ey, ez + 0.010, '#050608');
    }

    // 5. Wedge tail
    const tz0 = -0.19 * s, ty0 = bodyY + 0.036 * s, tLen = kind === 'crow' ? 0.16 * s : 0.12 * s;
    for (const sd of [-1, 1]) {
      pushQuad(
        [0, ty0, tz0], [sd * 0.045 * s, ty0 - 0.004, tz0 - 0.02 * s],
        [sd * 0.075 * s, ty0 - 0.012, tz0 - tLen * 0.85], [0, ty0 - 0.008, tz0 - tLen],
        palette.tail, 0, 0, 0, 0,
      );
    }

    // 6. Wings (folded on standing bird, two-joint outstretched on flying bird)
    if (!flying) {
      for (const sd of [-1, 1]) {
        const w0 = [sd * 0.072 * s, bodyY + 0.048 * s, 0.08 * s];
        const w1 = [sd * 0.090 * s, bodyY + 0.018 * s, 0.00 * s];
        const w2 = [sd * 0.068 * s, bodyY + 0.022 * s, -0.17 * s];
        const w3 = [sd * 0.036 * s, bodyY + 0.066 * s, -0.01 * s];
        const w4 = [sd * 0.028 * s, bodyY + 0.052 * s, -0.18 * s];
        const w5 = [sd * 0.014 * s, bodyY + 0.036 * s, -0.25 * s];
        pushQuad(w0, w1, w2, w3, palette.wingIn);
        pushQuad(w3, w2, w5, w4, palette.wingOut);
      }
    } else {
      const half = span * 0.5;
      const mid = half * 0.48;
      for (const sd of [-1, 1]) {
        // Inner arm (joint 1: aWing = 1)
        const s0 = [sd * 0.05 * s, bodyY + 0.04 * s, 0.08 * s];
        const s1 = [sd * 0.05 * s, bodyY + 0.03 * s, -0.09 * s];
        const m0 = [sd * mid, bodyY + 0.06 * s, 0.06 * s];
        const m1 = [sd * mid, bodyY + 0.04 * s, -0.10 * s];
        pushQuad(s0, m0, m1, s1, palette.wingIn, 0, 1, 1, 0);
        // Outer hand (joint 2: aWing = 2)
        const t0 = [sd * half * 0.92, bodyY + 0.05 * s, -0.02 * s];
        const t1 = [sd * half * 0.90, bodyY + 0.035 * s, -0.12 * s];
        pushQuad(m0, t0, t1, m1, palette.wingOut, 1, 2, 2, 1);
        // Wing tip / crow finger feathers
        const fingers = kind === 'crow' ? 4 : 2;
        for (let f = 0; f < fingers; f++) {
          const frac = fingers === 1 ? 0 : f / (fingers - 1);
          const fz = -0.01 - frac * 0.095;
          const fx = half * (kind === 'crow' ? 1.06 - frac * 0.08 : 1.02);
          pushTri(
            t0[0], t0[1], t0[2] + (f - 0.5) * 0.018,
            t1[0], t1[1], t1[2] + (f + 0.5) * 0.012,
            sd * fx, bodyY + 0.048 * s + (kind === 'crow' ? 0.018 * (1 - frac) : 0), fz,
            palette.tip, 2, 2, 2,
          );
        }
      }
    }

    // 7. Two thin legs + toes (standing only; tucked when flying)
    if (!flying && kind !== 'duck') {
      for (const sd of [-1, 1]) {
        const lx = sd * 0.034 * s, lz = -0.015 * s;
        pushQuad(
          [lx - 0.005, legH + 0.02, lz], [lx + 0.005, legH + 0.02, lz],
          [lx + 0.004, 0.004, lz], [lx - 0.004, 0.004, lz],
          palette.leg,
        );
        // 3 toes splayed slightly forward
        for (const a of [-0.45, 0, 0.45]) {
          pushTri(lx, 0.006, lz, lx + Math.sin(a) * 0.01, 0.004, lz, lx + Math.sin(a) * 0.042, 0.004, lz + Math.cos(a) * 0.045, palette.leg);
        }
      }
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('aWing', new THREE.Float32BufferAttribute(wing, 1));
    g.computeVertexNormals();
    // round bodies: corners that meet share one normal, except over sharp edges such as wing rims and beaks
    const N = g.attributes.normal, near = new Map(), src = N.array.slice();
    for (let i = 0; i < N.count; i++) { const k = `${Math.round(pos[i * 3] * 2e3)},${Math.round(pos[i * 3 + 1] * 2e3)},${Math.round(pos[i * 3 + 2] * 2e3)}`; (near.get(k) || near.set(k, []).get(k)).push(i); }
    for (const l of near.values()) for (const i of l) { let x = 0, y = 0, z = 0; for (const j of l) { const d = src[i * 3] * src[j * 3] + src[i * 3 + 1] * src[j * 3 + 1] + src[i * 3 + 2] * src[j * 3 + 2]; if (d > .15) { x += src[j * 3]; y += src[j * 3 + 1]; z += src[j * 3 + 2]; } } const m = Math.hypot(x, y, z) || 1; N.setXYZ(i, x / m, y / m, z / m); }
    return g;
  }

  // Player-centered flock pool: crows (downtown/parks), gulls (lake shore), ducks (on open water).
  // 3 species x 2 poses = 6 instanced draw calls total.
  buildGroundBirds() {
    this.gbUni = { uT: { value: 0 } };
    const mkMat = (flying) => {
      const m = new THREE.MeshStandardMaterial({
        vertexColors: true, roughness: 0.62, metalness: 0.08, side: THREE.DoubleSide,
      });
      if (flying) {
        m.onBeforeCompile = sh => {
          sh.uniforms.uT = this.gbUni.uT;
          sh.vertexShader = sh.vertexShader
            .replace('#include <common>', '#include <common>\nuniform float uT;\nattribute float aWing;')
            .replace('#include <begin_vertex>', `#include <begin_vertex>
              if (aWing > 0.5) {
                float ph = float(gl_InstanceID) * 2.1;
                float cyc = mod(uT * 1.15 + ph * 0.3, 4.6);
                float amp = cyc < 3.4 ? 1.0 : 0.12; // gliding pause
                float flap = sin(uT * 10.5 + ph);
                float fold = max(0.0, flap) * 0.14 * (aWing - 0.5);
                transformed.x *= (1.0 - fold * amp);
                transformed.y += abs(transformed.x) * (flap * 0.48 * amp + (aWing > 1.5 ? flap * 0.22 * amp : 0.0));
              }`);
        };
        m.customProgramCacheKey = () => 'bird-fly-2j';
      } else {
        m.customProgramCacheKey = () => 'bird-stand-v1';
      }
      return m;
    };

    const standMat = mkMat(false);
    const flyMat = mkMat(true);
    const cap = this.tier === 2 ? 24 : this.tier === 1 ? 15 : 12; // every group can be crows: a count above the buffer draws nothing at all
    this.gbMeshes = {};
    this.gbCounts = { crow: 0, gull: 0, duck: 0 };
    for (const kind of ['crow', 'gull', 'duck']) {
      const sMesh = new THREE.InstancedMesh(this._makeBirdGeo(kind, false), standMat, cap);
      const fMesh = new THREE.InstancedMesh(this._makeBirdGeo(kind, true), flyMat, cap);
      sMesh.frustumCulled = fMesh.frustumCulled = false; sMesh.castShadow = fMesh.castShadow = this.tier > 0; sMesh.receiveShadow = true;
      this.group.add(sMesh, fMesh);
      this.gbMeshes[kind] = { stand: sMesh, fly: fMesh, cap };
    }

    this.gbGroups = [];
    this.gbData = [];
    this._birdCallT = 2.5 + Math.random() * 4;
    this._gbSpawned = false;
  }

  _placeGroup(grp, kind, cx, cz, n, isWater) {
    grp.kind = kind; grp.cx = cx; grp.cz = cz; grp.isWater = isWater;
    for (let i = 0; i < grp.birds.length; i++) {
      const b = grp.birds[i];
      b.kind = kind;
      if (i >= n) { b.active = false; continue; }
      const ang = (i / n) * 6.283 + Math.random() * 0.6;
      const rad = 0.8 + Math.random() * (isWater ? 4.5 : 3.2);
      b.active = true;
      b.x = cx + Math.cos(ang) * rad;
      b.z = cz + Math.sin(ang) * rad;
      b.y = isWater ? 0.02 : 0;
      b.yaw = Math.random() * 6.283;
      b.st = 0; b.delay = 0; b.t = Math.random() * 3;
      b.mode = i % 4; // 0=stand/look, 1=walk, 2=peck, 3=hop/preen
      b.vx = b.vy = b.vz = 0;
      b.landX = b.x; b.landZ = b.z;
    }
  }

  _initGroundGroups(px, pz) {
    this._gbSpawned = true;
    const G = this.G;
    const gN = this.tier === 2 ? 4 : 3;
    const perGrp = this.tier === 2 ? 6 : this.tier === 1 ? 5 : 4;
    for (let gi = 0; gi < gN; gi++) {
      const birds = [];
      for (let i = 0; i < perGrp; i++) {
        const b = { kind: 'crow', active: true, x: px, y: 0, z: pz, yaw: 0, vx: 0, vy: 0, vz: 0, st: 0, delay: 0, t: 0, mode: i % 4, landX: px, landZ: pz, grp: gi };
        birds.push(b);
        this.gbData.push(b);
      }
      const grp = { kind: 'crow', cx: px, cz: pz, isWater: false, birds };
      this.gbGroups.push(grp);
      this._relocateGroup(grp, px, pz, gi);
    }
  }

  _relocateGroup(grp, px, pz, seed = 0) {
    const G = this.G, winter = SZ.sno.value > 0.5;
    // Try to find a nearby open lake shore for gull/duck groups in summer
    let shore = null;
    if (!winter && G.water?.nearestShore && (seed % 3 !== 0)) {
      const sh = G.water.nearestShore(px, pz);
      if (sh && sh.d < 140) shore = sh;
    }
    if (shore && !winter) {
      const isDuck = seed % 2 === 1;
      let gx = shore.x, gz = shore.z;
      if (isDuck) {
        // Nudge slightly into water
        const dx = shore.x - px, dz = shore.z - pz, dl = Math.hypot(dx, dz) || 1;
        gx = shore.x + (dx / dl) * 6;
        gz = shore.z + (dz / dl) * 6;
      }
      this._placeGroup(grp, isDuck ? 'duck' : 'gull', gx, gz, grp.birds.length, isDuck);
      return;
    }
    // Crow group near player (16-55 m away), avoiding driving lane if possible
    let gx = px + 22, gz = pz + 16;
    for (let k = 0; k < 10; k++) {
      const a = Math.random() * 6.283, r = 14 + Math.random() * 38;
      const cx = px + Math.cos(a) * r, cz = pz + Math.sin(a) * r;
      const sf = G.surface?.(cx, cz)?.k;
      if (sf !== 'road' && sf !== 'water') { gx = cx; gz = cz; break; }
    }
    this._placeGroup(grp, 'crow', gx, gz, winter ? Math.max(2, grp.birds.length - 2) : grp.birds.length, false);
  }

  *genTile(k) { let step = 0;
    const G = this.G;
    const d = G.city.T.get(k), AR = G.M.areasIn(k);
    // Pre-ensure parking lot bounding boxes once
    for (const a of AR) {
      if (a.k === 'k' && !a.bb) {
        a.bb = a.p.reduce((b, v, n) => (n % 2 ? (b[1] = Math.min(b[1], v), b[3] = Math.max(b[3], v)) : (b[0] = Math.min(b[0], v), b[2] = Math.max(b[2], v)), b), [1e9, 1e9, -1e9, -1e9]);
      }
    }
    const items = {};
    const push = (type, x, z, ry = 0, s = 1, y = 0, col = null) => {
      if (AIRFIELD(x, z)) return; // the airfield is kept clear
      (items[type] ||= []).push({ x, y, z, ry, s, col });
    };
    const wirePos = [];
    const wireIdx = [];
    const manholes = [];
    const okClear = (x, z, r, e) => {
      if (G.occupied(x, z, r + .6)) return false;
      const t = { x, z };
      if (G.walls.push(t, r)) return false;
      if (G.walls.inside(G.M, x, z)) return false;
      const n = G.roads.near(x, z, null);
      return !n || n.d > n.e.w / 2 + (n.e === e ? .2 : .9);
    };

    const [ti, tj] = k.split(',').map(Number);
    const x0 = ti * TILE, z0 = tj * TILE;
    const q = {};
    // shop and downtown fronts around this tile: anything that is not a house
    const fronts = G.M.blds.filter(b => b.k && b.x > x0 - 60 && b.x < x0 + TILE + 60 && b.z > z0 - 60 && b.z < z0 + TILE + 60);
    const dress = [];
    dress.posts = []; // taken out again when the tile is forgotten
    const post = (x, z, r) => { const q = G.props?.post?.(x, z, r); if (q) dress.posts.push(q); };
    const put = (id, x, z, ry, rad, sx) => {
      if (!this.dress.scale || AIRFIELD(x, z)) return; // phones draw none of it, so nothing to walk into
      // rad 0: fixed to a wall or slung overhead, with nothing on the ground to walk into
      if (rad && !okClear(x, z, Math.abs(rad), this._e)) return;
      dress.push({ id, x, z, ry, sx });
      if (rad > 0) post(x, z, rad * .75);
      else if (rad < 0) for (const u of [-1.15, 1.15]) post(x + Math.cos(ry) * u, z - Math.sin(ry) * u, .5);
    };

    // 1. Road-edge furniture, utility poles + sagging wires, dumpsters in back lanes, manholes
    const edgesSeen = new Set();
    if (d) {
      for (const [e, s] of d.e) {
        if (++step % 6 === 0) yield;
        if (!edgesSeen.has(e.id)) {
          edgesSeen.add(e.id);
          // Utility poles with sagging wires running cleanly along residential & secondary streets
          if ((e.c === 2 || e.c === 3 || e.c === 4) && e.len > 28 && hash(e.id, 41) < .65) {
            const sd = hash(e.id, 52) < .5 ? 1 : -1;
            const step = e.c === 4 ? 32 : 36;
            const off = e.w / 2 + (e.c === 4 ? 1.1 : 3.0);
            let prev = null;
            for (let ps = 10; ps < e.len - 8; ps += step) {
              sampleEdge(e, ps, q);
              const nx = -q.dz * sd, nz = q.dx * sd;
              const px = q.x + nx * off, pz = q.z + nz * off;
              if (px < x0 - 4 || px > x0 + TILE + 4 || pz < z0 - 4 || pz > z0 + TILE + 4) { prev = null; continue; }
              yield; if (!okClear(px, pz, .45, e)) { prev = null; continue; }
              const ry = Math.atan2(q.dx, q.dz);
              push('utilPole', px, pz, ry, e.c === 4 ? .86 : 1);
              G.props?.post?.(px, pz, .22);
              const cur = { x: px, z: pz, tx: q.dx, tz: q.dz, nx, nz, h: e.c === 4 ? 7.45 : 8.65 };
              if (prev && Math.hypot(cur.x - prev.x, cur.z - prev.z) < 48) {
                for (const woff of [-.95, -.35, .45, .95]) {
                  pushWireRibbon(
                    wirePos, wireIdx,
                    prev.x + prev.nx * woff, prev.h, prev.z + prev.nz * woff,
                    cur.x + cur.nx * woff, cur.h, cur.z + cur.nz * woff,
                    .56 + hash(e.id, ps) * .30, 4, .032
                  );
                }
              }
              prev = cur;
            }
          }
          // Back lane dumpsters along service edges
          if (e.c === 4 && e.len > 18) {
            for (let ds = 8; ds < e.len - 8; ds += 24) {
              if (hash(e.id, ds, 9) > .45) continue;
              const sd = hash(ds, e.id) < .5 ? 1 : -1;
              sampleEdge(e, ds, q);
              const nx = -q.dz * sd, nz = q.dx * sd;
              const px = q.x + nx * (e.w / 2 + 1.45), pz = q.z + nz * (e.w / 2 + 1.45);
              if (px >= x0 && px < x0 + TILE && pz >= z0 && pz < z0 + TILE && okClear(px, pz, 1.1, e)) {
                push('dumpster', px, pz, Math.atan2(nx, nz));
                G.props?.post?.(px, pz, .85);
              }
            }
          }
        }

        // Per-4m furniture pass
        const i = Math.round(s / 4);
        const r0 = (G.M.nr[e.a] || 3) + 5, r1 = (G.M.nr[e.b] || 3) + 5;
        if (s < r0 || s > e.len - r1) continue;
        sampleEdge(e, s, q);

        // Cast-iron manhole covers flush in road lane (every ~28m, deterministic)
        if (e.c <= 3 && i % 7 === 3 && hash(e.id, i, 77) < .6) {
          const mx = q.x - q.dz * (hash(i, e.id) - .5) * (e.w * .45);
          const mz = q.z + q.dx * (hash(i, e.id) - .5) * (e.w * .45);
          push('manhole', mx, mz, 0, 1);
          if (hash(mx, mz, 19) < .24) manholes.push({ x: mx, y: .12, z: mz, k: 'manhole' });
        }

        // Cars parked along the kerb
        const shopSide = sd => { const x = q.x - q.dz * sd * (e.w / 2 + 7), z = q.z + q.dx * sd * (e.w / 2 + 7); return fronts.some(b => Math.hypot(b.x - x, b.z - z) < b.r + 4); };
        const busy = e.c >= 1 && e.c <= 3 && (shopSide(1) || shopSide(-1)); // the kerb is full outside shops
        if (e.main && e.c >= 1 && e.c <= 3 && e.w >= 9 && e.w < 16 && (busy || (e.c > 1 && e.w < 12 && !e.one)) && i % 2 === 0 && s > r0 + 5 && s < e.len - r1 - 5) for (const sd of [-1, 1]) {
          if (hash(e.id * 1.9 + sd, i, 83) > (busy ? .72 : e.c === 2 ? .42 : .34)) continue;
          const o = e.w / 2 - .55, px = q.x - q.dz * sd * o, pz = q.z + q.dx * sd * o; if (G.occupied(px, pz, 4) || this.carAt(px, pz, 6) || G.walls.push({ x: px, z: pz }, 1.2)) continue;
          this.putCar(items, px, pz, Math.atan2(q.dx * sd, q.dz * sd) + (hash(px, pz) - .5) * .05);
        }
        for (const sd of [-1, 1]) {
          const h = hash(e.id * 5.7 + sd, i);
          const h2 = hash(i, e.id * 2.9 + sd);
          const nx = -q.dz * sd, nz = q.dx * sd;
          // Keep walking line (w/2 + 0.6 to +2.6) clear! Place on curb verge (~w/2 + 0.42) or building edge (~w/2 + 2.9..3.3)
          let id = null, o = 0, rad = .35;
          // shop and downtown fronts are dressed by their own rules
          if (e.c <= 3 && !(e.c === 3 && !e.main) && shopSide(sd)) {
            this._e = e;
            const wall = G.walls.ray(q.x, q.z, nx, nz, e.w / 2 + 11);
            const solid = wall < e.w / 2 + 10 && G.walls.inside(G.M, q.x + nx * (wall + .6), q.z + nz * (wall + .6));
            // a one-way side with no front of its own is a median: nothing is set out there
            if (solid || !e.one) dressSpot({ e, i, sd, q, nx, nz, wall: solid ? wall : 99, r0, r1, s }, put);
            // garlands across the street where there are shops on both sides
            if (sd > 0 && e.c >= 2 && e.w < 14 && i % 16 === 4 && shopSide(-1)) {
              const sx = (e.w + 1.1) / 14;
              put('garland', q.x, q.z, Math.atan2(q.dx, q.dz), 0, sx);
              if (this.dress.scale) for (const u of [-1, 1]) post(q.x - q.dz * u * 7 * sx, q.z + q.dx * u * 7 * sx, .1);
            }
            continue;
          }
          if (e.c <= 1 && i % 5 === 1 && h < .55) { id = 'meter'; o = .46; rad = .14; }
          else if (e.c <= 3 && h > .918) { id = 'elecBox'; o = 4.1; rad = .68; }
          else if (e.c <= 2 && h > .913) { id = 'barricade'; o = .48; rad = .85; }
          else if (h > .985) { id = 'flag'; o = 1.9; rad = 0; } // hydrant snow-marker flag
          if (!id) continue;
          const px = q.x + nx * (e.w / 2 + o), pz = q.z + nz * (e.w / 2 + o);
          if (rad > 0 && !okClear(px, pz, rad, e)) continue;
          const ry = Math.atan2(-nx, -nz) + (id === 'aBoard' ? (h2 - .5) * .6 : 0);
          push(id, px, pz, ry);
          if (rad > .2) G.props?.post?.(px, pz, rad * .65);
        }
      }

      // 2. Street signs & Stop signs at intersections inside this tile
      for (const n of G.M.adj.keys ? [] : []) {}
      // Scan edges endpoints in tile
      const nodesDone = new Set();
      for (const e of edgesSeen) {
        const edgeObj = G.M.edges[e];
        if (!edgeObj) continue;
        for (const nid of [edgeObj.a, edgeObj.b]) {
          if (nid < 0 || nodesDone.has(nid)) continue;
          const nx0 = G.M.nodes[nid * 2], nz0 = G.M.nodes[nid * 2 + 1];
          if (nx0 < x0 || nx0 >= x0 + TILE || nz0 < z0 || nz0 >= z0 + TILE) continue;
          nodesDone.add(nid);
          const adj = G.M.adj[nid];
          if (!adj || adj.length < 3) continue;
          const r = (G.M.nr[nid] || 4) + 1.3;
          const sx = nx0 + r * .72, sz = nz0 + r * .72;
          if (!G.walls.inside(G.M, sx, sz)) {
            if (!G.M.signals.has(nid) && kerbDist(G.roads, sx, sz) > .5 && !signalMap(G.M).list.some(s => Math.hypot(s.x - nx0, s.z - nz0) < 30)) {
              push('stopSign', sx, sz, Math.atan2(nx0 - sx, nz0 - sz));
            }
            const blades = pickJunctionBlades(G.M, nid);
            if (blades.length) {
              const px = nx0 - r * .72, pz = nz0 - r * .72;
              push('streetSign', px, pz, 0);
              blades.forEach((b, bi) => {
                const by = blades.length === 1 ? 2.57 : bi === 0 ? 2.85 : 2.57;
                (items.streetBlade ||= []).push({ x: px, y: by, z: pz, ry: b.ry, len: b.len, label: b.label });
              });
            }
          }
        }
      }

      // 3. Residential yard clutter around houses (fences, hedges/shrubs, sheds, bins, hoops, shovelled driveways)
      for (const b of d.b) {
        if (++step % 2 === 0) yield;
        if (b.k === 0) {
          const r = hash(b.x, b.z), r2 = hash(b.z, b.x, 3);
          const p = b.p, n = p.length / 2;
          const f = b.f, j = (f + 1) % n;
          const fx = p[f * 2], fz = p[f * 2 + 1], fdx = p[j * 2] - fx, fdz = p[j * 2 + 1] - fz;
          const le = Math.hypot(fdx, fdz) || 1;
          const nx = fdz / le, nz = -fdx / le;
          const ry = Math.atan2(nx, nz);

          // Shovelled driveway apron in front of garage side of house
          if (r2 < .72 && le > 6) {
            const side = r < .5 ? .2 : .8, ax = fx + fdx * side, az = fz + fdz * side; let L = 0;
            for (let t = 4; t < 17; t += .5) { const n1 = G.roads.near(ax + nx * t, az + nz * t, null); if (n1 && n1.e.c <= 3 && n1.d < n1.e.w / 2 + .3) { L = t; break; } if (G.walls.inside(G.M, ax + nx * t, az + nz * t)) break; }
            if (L > 6) {
              push('driveway', ax + nx * L / 2, az + nz * L / 2, ry, 1); items.driveway.at(-1).sz = L / 6.5;
              const cx = ax + nx * 3.1, cz = az + nz * 3.1; if (r2 < .5 && L > 8.6 && !this.carAt(cx, cz, 5) && !G.walls.push({ x: cx, z: cz }, 1)) this.putCar(items, cx, cz, ry + (r < .3 ? Math.PI : 0));
              else if (r < .32) push('hoop', ax + nx * 1.2 + fdx / le * 1.9, az + nz * 1.2 + fdz / le * 1.9, ry);
            }
          }
          // Wheelie bins beside house corner
          if (r < .55) {
            const bx0 = fx + fdx * .08 + nx * 1.2, bz0 = fz + fdz * .08 + nz * 1.2;
            if (!G.walls.inside(G.M, bx0, bz0)) {
              push('wheelie', bx0, bz0, ry);
              if (r < .28) push('wheelie', bx0 + fdx / le * .72, bz0 + fdz / le * .72, ry + .1);
            }
          }
          // Back/side wooden fence section
          const backX = b.x - nx * (b.r + 3.8), backZ = b.z - nz * (b.r + 3.8);
          if (r2 > .32 && !G.walls.inside(G.M, backX, backZ)) {
            const rn = G.roads.near(backX, backZ, null);
            if (!rn || rn.d > rn.e.w / 2 + 2.6) {
              push('fence', backX, backZ, ry, 1);
              if (r > .45 && !G.walls.inside(G.M, backX + fdx / le * 3.2, backZ + fdz / le * 3.2)) {
                push('fence', backX + fdx / le * 3.2, backZ + fdz / le * 3.2, ry, 1);
              }
            }
          }
          // Dormant winter hedge/shrubs beside front walkway
          if (r > .35) {
            const hx = fx + fdx * .22 + nx * 1.5, hz = fz + fdz * .22 + nz * 1.5;
            if (!G.walls.inside(G.M, hx, hz)) push('shrub', hx, hz, r * 6.28, .65 + r2 * .35);
          }
          // Flowers along the front wall, on both sides of the door
          if (r2 > .22) { const pal = PETAL[Math.floor(r * 97) % PETAL.length];
            for (let v = 0; v < n; v++) { const w = (v + 1) % n, ax = p[v * 2], az = p[v * 2 + 1], ex = p[w * 2] - ax, ez = p[w * 2 + 1] - az, el = Math.hypot(ex, ez); if (el < 2 || (ez * nx - ex * nz) / el < .9) continue;
              for (let t = .7, i = 0; t < el - .5; t += .74, i++) { if (v === f && (Math.abs(t - el / 2) < 1.2 || r2 < .72 && Math.abs(t - el * (r < .5 ? .2 : .8)) < 2)) continue; const X = ax + ex * t / el + nx * .55, Z = az + ez * t / el + nz * .55; push('flower', X, Z, t * 9, .8 + hash(X, Z) * .42, 0, pal[i % pal.length]); } } }
          // Small garden shed in backyard on ~22% of lots
          if (r2 > .78) {
            const sx = b.x - nx * (b.r + 5.6) + fdx / le * 2.5;
            const sz = b.z - nz * (b.r + 5.6) + fdz / le * 2.5;
            if (okClear(sx, sz, 1.8, null)) push('shed', sx, sz, ry);
          }
        } else if (b.k === 5) {
          // Parked semi trailers next to warehouses / industrial buildings
          for (let q2 = 0; q2 < 2; q2++) {
            const a = hash(b.x, b.z, q2 + 3) * Math.PI * 2;
            const tx = b.x + Math.cos(a) * (b.r + 7.5), tz = b.z + Math.sin(a) * (b.r + 7.5);
            if (okClear(tx, tz, 4.2, null)) push('trailer', tx, tz, a + Math.PI / 2);
          }
        }
      }
    }

    // 4. Big empty parking lots: light poles, snow-covered parked cars, shopping carts
    for (const a of AR) {
      if (a.k !== 'k') continue;
      a.bb ||= a.p.reduce((b, v, n) => (n % 2 ? (b[1] = Math.min(b[1], v), b[3] = Math.max(b[3], v)) : (b[0] = Math.min(b[0], v), b[2] = Math.max(b[2], v)), b), [1e9, 1e9, -1e9, -1e9]);
      const b = a.bb;
      if (b[0] > x0 + TILE || b[2] < x0 || b[1] > z0 + TILE || b[3] < z0) continue;
      const sx0 = Math.max(x0, Math.floor(b[0] / 17) * 17);
      const sz0 = Math.max(z0, Math.floor(b[1] / 17) * 17);
      for (let lx = sx0; lx < Math.min(x0 + TILE, b[2]); lx += 17) {
        yield;
        for (let lz = sz0; lz < Math.min(z0 + TILE, b[3]); lz += 17) {
          const cx = lx + 8.5, cz = lz + 8.5;
          if (!pip(cx, cz, a.p) || G.walls.inside(G.M, cx, cz)) continue;
          // Light pole every other grid cell
          if (Math.floor(lx / 17) % 2 === 0 && Math.floor(lz / 17) % 2 === 0) {
            push('lotPole', cx, cz, 0);
            G.props?.post?.(cx, cz, .3);
          }
          // Snow-covered parked cars aligned to painted stall spacing (2.8m wide)
          for (let stall = 0; stall < 4; stall++) {
            const px = lx + 1.4 + stall * 2.8;
            const pz = lz + 3.2;
            const ch = hash(px, pz, 13);
            if (ch < .42 && pip(px, pz, a.p) && !G.walls.inside(G.M, px, pz)) {
              this.putCar(items, px, pz, ch < .17 ? 0 : Math.PI);
            }
          }
          // Occasional stray shopping cart in parking lot
          if (hash(lx, lz, 44) < .24) {
            const cx2 = lx + 4 + hash(lz, lx) * 8, cz2 = lz + 10 + hash(lx, lz) * 5;
            if (pip(cx2, cz2, a.p)) push('cart', cx2, cz2, hash(cx2, cz2) * 6.28);
          }
        }
      }
    }

    // Round flower gardens in the parks
    for (const a of AR) { if (a.k !== 'p') continue; yield; const S5 = 38; for (let gx = Math.ceil(x0 / S5) * S5; gx < x0 + TILE; gx += S5) for (let gz = Math.ceil(z0 / S5) * S5; gz < z0 + TILE; gz += S5) { const h = hash(gx, gz, 71); if (h > .62) continue; const X = gx + (hash(gz, gx, 72) - .5) * 20, Z = gz + (hash(gx, gz, 73) - .5) * 20, R = 1.9 + h * 2.6; if (!pip(X, Z, a.p) || G.onIce(X, Z) || !okClear(X, Z, R + .8, null)) continue; const pal = PETAL[Math.floor(h * 971) % PETAL.length]; push('bed', X, Z, 0, R);
      for (let q5 = .22, i = 0; q5 < .9; q5 += .72 / R, i++) { const n = Math.max(3, Math.round(6.283 * q5 * R / .78)); for (let w = 0; w < n; w++) { const an = w / n * 6.283 + i, f = hash(X + w, Z + i, 74); push('flower', X + Math.cos(an) * q5 * R, Z + Math.sin(an) * q5 * R, f * 6, 1.12 - q5 * .3 + f * .2, .06, pal[i % pal.length]); } } } }

    // 5. Empty prairie land & parks: clustered dead golden grass tufts, shrubs, field rocks, fence lines
    const isOuter = Math.hypot(x0 + TILE * .5, z0 + TILE * .5) > 900;
    const grassStep = isOuter ? 10 : 14;
    for (let gx = x0; gx < x0 + TILE; gx += grassStep) {
      for (let gz = z0; gz < z0 + TILE; gz += grassStep) {
        if (++step % 6 === 0) yield;
        const h = hash(gx, gz, 88);
        if (h > (isOuter ? .78 : .52)) continue;
        const X = gx + (hash(gz, gx, 31) - .5) * grassStep * .85;
        const Z = gz + (hash(gx, gz, 37) - .5) * grassStep * .85;
        if (onTrack(X, Z, 9) || G.onIce(X, Z) || G.walls.inside(G.M, X, Z) || G.zones.some(q => Math.hypot(q[0] - X, q[1] - Z) < q[2] + 1.8)) continue;
        if (!G.roads.open(G.M, X, Z)) continue;
        // Skip parking lots
        let inLot = false;
        for (const a of AR) {
          if (a.k !== 'k') continue;
          const b = a.bb;
          if (b && X >= b[0] && X <= b[2] && Z >= b[1] && Z <= b[3] && pip(X, Z, a.p)) { inLot = true; break; }
        }
        if (inLot) continue;
        const s = .82 + h * 1.15;
        if (paved(X, Z)) continue;
        const wild = isOuter && !G.walls.push({ x: X, z: Z }, 15); // tall wild grass belongs outside town
        if (wild) push('grass', X, Z, h * 40, s);
        if (wild && this.tier >= 1 && h < .42) push('grass', X + .85, Z - .55, h * 19, s * .78);
        if (wild && this.tier >= 2 && h < .24) push('grass', X - .7, Z + .95, h * 31, s * .68);
        if (h < .14) push('shrub', X + 1.5, Z - .9, h * 29, .78 + hash(Z, X) * .85);
        else if (h > .14 && h < .19 && isOuter) push('rock', X - 1.2, Z + 1.1, h * 17, .75 + hash(X, Z) * 1.2);
      }
    }
    yield; // Outer prairie post-and-wire fence lines
    if (isOuter && (!d || d.b.length < 4)) {
      const fz = z0 + 60;
      for (let fx = x0; fx < x0 + TILE; fx += 3.85) {
        if (!inVenue(fx, fz) && !onTrack(fx, fz, 3) && !G.onIce(fx, fz) && !G.walls.inside(G.M, fx, fz)) {
          const rn = G.roads.near(fx, fz, null);
          if (!rn || rn.d > rn.e.w / 2 + 4) push('prairieFence', fx, fz, 0);
        }
      }
    }

    // filed under 'planter', which the street kit already keeps clear of
    if (dress.length || dress.posts.length) items.planter = dress;
    return { items, wirePos, wireIdx, manholes };
  }

  // Every frame: only cars the camera can see, detailed ones close by and light ones beyond
  showCars() {
    if (this.job?.list) return; // the list of parked cars is being written afresh
    const cam = this.G.cam, e = cam.matrixWorld.elements, X = e[12], Z = e[14], fx = -e[8], fz = -e[10], l = Math.hypot(fx, fz), side = l > .5 ? -.12 * l : -2, all = !!this.G.cockpit?._rt && this.G.cockpit._on, near = this.tier === 2 ? 40 : 14, D = this.tier === 2 ? 34 : this.tier === 1 ? 26 : 17;
    const invL = l > 1e-4 ? 1 / l : 0, nfx = fx * invL, nfz = fz * invL;
    const sc = this._sc;
    if (sc && !this._carsDirty && sc.all === all && Math.hypot(X - sc.X, Z - sc.Z) < 1.0 && nfx * sc.fx + nfz * sc.fz > 0.996) return;
    this._carsDirty = false;
    this._sc = sc || (this._sc = { X: 0, Z: 0, fx: 0, fz: 0, all: false });
    this._sc.X = X; this._sc.Z = Z; this._sc.fx = nfx; this._sc.fz = nfz; this._sc.all = all;
    const C = this._cl ||= [], R = [13, 22, 28][this.tier]; C.length = 0; for (const id in this.lots) { const L = this.lots[id]; L.on = 0; (L.cl ||= new Uint8Array(L.max)).fill(0); if (L.close) for (let i = 0; i < L.n; i++) { const d = Math.hypot(L.m[i * 16 + 12] - X, L.m[i * 16 + 14] - Z); if (d < R) C.push({ d, L, i }); } }
    if (C.length > this.nClose) C.sort((a, b) => a.d - b.d); for (let q = 0; q < C.length && q < this.nClose; q++) { const { L, i } = C[q]; L.cl[i] = 1; L.im.array.set(L.m.subarray(i * 16, i * 16 + 16), L.on * 16); L.ic.array.set(L.c.subarray(i * 3, i * 3 + 3), L.on * 3); L.on++; }
    let shade = 0; const U = this.under; for (const id in this.lots) { const L = this.lots[id], wide = id === 'pickup' ? 1.0 : id === 'suv' ? .96 : .92, long = id === 'pickup' ? 1.0 : .86; for (let i = 0; i < L.n && shade < 64; i++) { const k = i * 16; if (Math.hypot(L.m[k + 12] - X, L.m[k + 14] - Z) > 45) continue; const a = U.instanceMatrix.array, o = shade++ * 16; a.set(L.m.subarray(k, k + 16), o); a[o + 0] *= wide; a[o + 2] *= wide; a[o + 8] *= long; a[o + 10] *= long; } } U.count = shade; U.instanceMatrix.needsUpdate = true;
    for (const id in this.lots) {
      const L = this.lots[id], K = [L.near, L.far, L.snow, L.fsnow], n = [0, 0, 0, 0]; if (L.close) { for (const m of L.close) m.count = L.on; if (L.on) L.im.needsUpdate = L.ic.needsUpdate = true; }
      const put = (k, i) => { K[k].instanceMatrix.array.set(L.m.subarray(i * 16, i * 16 + 16), n[k]++ * 16); };
      for (let i = 0; i < L.n; i++) {
        const dx = L.m[i * 16 + 12] - X, dz = L.m[i * 16 + 14] - Z, d = Math.hypot(dx, dz); if (L.cl[i]) { if (L.top[i]) put(2, i); continue; } if (!all && d > near && dx * fx + dz * fz < side * d) continue;
        const k = d < D ? 0 : 1; for (let q = 0; q < 3; q++) K[k].instanceColor.array[n[k] * 3 + q] = L.c[i * 3 + q]; put(k, i); if (L.top[i]) put(k + 2, i);
      }
      K.forEach((m, k) => { m.count = n[k]; if (!n[k]) return; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n[k] * 16); m.instanceMatrix.needsUpdate = true; if (k < 2) { m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, n[k] * 3); m.instanceColor.needsUpdate = true; } });
    }
  }
  // written over several frames; what is on screen changes only at the end
  *rebuildVisible(x, z) {
    for (const id in this.lots) this.lots[id].n = 0;
    const cx = Math.floor(x / TILE), cz = Math.floor(z / TILE);
    const R = this.tier === 2 ? 2 : 1;
    const counters = {};
    for (const k of Object.keys(this.meshes)) counters[k] = 0;
    let poolCount = 0;
    let bulbCount = 0;
    let bladeCount = 0;
    const bladeMax = this.streetBlades.instanceMatrix.count;
    const wirePosAll = [];
    const wireIdxAll = [];
    const plumes = [];
    const bulbPalette = ['#ffe5a8', '#ffad38', '#e8685a', '#6eb8ff', '#5fd68c'];

    // Sort visible tiles nearest-first so closest blocks ALWAYS win instance budget!
    const order = [];
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) {
      order.push([Math.hypot(i, j), i, j]);
    }
    order.sort((a, b) => a[0] - b[0]);

    // On low tier, skip minor micro-props so clutter costs ~10 draw calls while keeping big silhouettes
    const lowSkip = this.tier === 0 ? new Set(['cafe', 'parasol', 'tub', 'aBoard', 'barricade', 'bikeRack', 'newsbox', 'mailbox', 'hoop', 'cart', 'flag', 'manhole', 'meter', 'planter', 'rock', 'wheelie', 'elecBox']) : null;

    for (const [, i, j] of order) {
      const tk = (cx + i) + ',' + (cz + j);
      const t = this.tiles.get(tk);
      if (!t) continue;

      yield; for (const [type, list] of Object.entries(t.items)) {
        if (lowSkip?.has(type)) continue;
        if (type === 'streetBlade') {
          for (const it of list) {
            if (bladeCount >= bladeMax) break;
            const info = this.signAtlas.ensure(it.label);
            Q.setFromAxisAngle(UP, it.ry);
            M4.compose(V.set(it.x, it.y, it.z), Q, S.set(info.len || it.len, 1, 1));
            this.streetBlades.setMatrixAt(bladeCount, M4);
            this.streetBladeSlots.setXYZW(bladeCount, info.u0, info.v0, info.uS, info.vS);
            bladeCount++;
          }
          continue;
        }
        if (type.startsWith('car_')) { const L = this.lots[type.slice(4)]; for (const it of list) { if (L.n >= L.max) break; const n = L.n++; M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.ry), S.setScalar(1)).toArray(L.m, n * 16); COL.set(it.col).toArray(L.c, n * 3); L.top[n] = it.top ? 1 : 0; } continue; }
        const mesh = this.meshes[type];
        if (!mesh) continue;
        const max = mesh.instanceMatrix.count;
        for (const it of list) {
          const idx = counters[type];
          if (idx >= max) break;
          Q.setFromAxisAngle(UP, it.ry);
          M4.compose(V.set(it.x, it.y, it.z), Q, S.set(it.s, it.s, it.s * (it.sz || 1)));
          mesh.setMatrixAt(idx, M4);
          if (it.col) {
            COL.set(it.col);
            mesh.setColorAt(idx, COL);
          }
          counters[type]++;
          if (type === 'lotPole' && poolCount < 96) {
            M4.makeTranslation(it.x, .06, it.z);
            this.lotPool.setMatrixAt(poolCount++, M4);
          }
        }
      }

      if (Math.abs(i) <= 1 && Math.abs(j) <= 1 && t.wirePos.length && wirePosAll.length < 90000) {
        const base = wirePosAll.length / 3;
        for (let w = 0; w < t.wirePos.length; w++) wirePosAll.push(t.wirePos[w]);
        for (let w = 0; w < t.wireIdx.length; w++) wireIdxAll.push(base + t.wireIdx[w]);
      }

      // Collect chimney/vent steam anchors + festive house string lights from City tileMeta
      const meta = this.G.city.tileMeta?.get?.(tk);
      if (meta) {
        for (const p of meta.plumes) if (Math.hypot(p.x - x, p.z - z) < 220) plumes.push(p);
        for (const b of meta.bulbs) {
          if (bulbCount >= this.bulbs.instanceMatrix.count) break;
          if (Math.hypot(b.x - x, b.z - z) > 130) continue;
          M4.makeTranslation(b.x, b.y, b.z);
          this.bulbs.setMatrixAt(bulbCount, M4);
          const hex = b.p === 0 ? bulbPalette[0] : b.p === 1 ? bulbPalette[b.i % 2 ? 0 : 1] : bulbPalette[b.i % bulbPalette.length];
          COL.set(hex).multiplyScalar(1.35);
          this.bulbs.setColorAt(bulbCount, COL);
          bulbCount++;
        }
      }
      for (const mh of t.manholes) if (Math.hypot(mh.x - x, mh.z - z) < 160) plumes.push(mh);
    }

    const send = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; };
    let sent = 0; for (const [type, mesh] of Object.entries(this.meshes)) {
      const n = mesh.count = counters[type];
      mesh.visible = n > 0; if (!n) continue;
      (mesh.boundingSphere ||= new THREE.Sphere()).set(new THREE.Vector3(x, 0, z), (R + 1.2) * TILE * 1.5);
      send(mesh.instanceMatrix, n); if (mesh.instanceColor) send(mesh.instanceColor, n);
      if ((sent += n * 76) > 3e5) { sent = 0; yield 'frame'; }
    }
    this.signAtlas.flush();
    this.streetBlades.count = bladeCount;
    this.streetBlades.visible = bladeCount > 0;
    if (bladeCount > 0) {
      (this.streetBlades.boundingSphere ||= new THREE.Sphere()).set(new THREE.Vector3(x, 0, z), (R + 1.2) * TILE * 1.5);
      send(this.streetBlades.instanceMatrix, bladeCount);
      send(this.streetBladeSlots, bladeCount);
    }
    this.lotPool.count = poolCount;
    this.lotPool.instanceMatrix.needsUpdate = true;

    this.bulbs.count = bulbCount;
    this.bulbs.instanceMatrix.needsUpdate = true;
    if (this.bulbs.instanceColor) this.bulbs.instanceColor.needsUpdate = true;

    // Update sagging utility wire ribbon mesh
    const wg = new THREE.BufferGeometry();
    if (wirePosAll.length) {
      wg.setAttribute('position', new THREE.Float32BufferAttribute(wirePosAll, 3));
      wg.setIndex(wireIdxAll);
    } else {
      wg.setAttribute('position', new THREE.Float32BufferAttribute([0, -100, 0, 0, -100, 0, 0, -100, 0], 3));
    }
    this.wireMesh.geometry.dispose();
    this.wireMesh.geometry = wg;

    this.sAnchors = plumes.slice(0, 64); this._carsDirty = true;
  }

  update(x, z, dt) {
    const night = this.G.sky.U.night.value;
    const day = this.G.sky.day;
    this.wireTime += dt;

    // Dim distant treeline silhouette cleanly at night & blend with winter haze by day
    if (Math.abs(day - (this._lastDay ?? -1)) > 0.005) {
      this._lastDay = day;
      if (this.horizonMats?.length) {
        const k = .16 + day * .84;
        for (const m of this.horizonMats) m.color.copy(m.userData.base).multiplyScalar(k);
      }
      this.wireMat.color.setHex(0x1f2328).multiplyScalar(.35 + day * .65);
    }

    // Night emissive toggles
    if (night !== this._lastNight) {
      this._lastNight = night;
      this.lotPool.material.opacity = night * .36;
      this.lotPool.visible = night > .02;
      this.bulbs.visible = night > .08;
    }
    const su = this.under?.userData?.u;
    if (su) {
      const sk = this.G.sky;
      su.uSun.value.copy(sk.sunDir || sk.U.sunDir?.value || UP);
      su.uNight.value = night;
      su.uSnow.value = sk.w?.snowy || 0;
      su.uOver.value = sk.w?.cloud || 0;
    }

    // Animate birds wheeling slowly overhead (30 Hz update is smooth in the sky)
    this.bUni.uT.value = this.wireTime;
    this._bdt = (this._bdt || 0) + dt;
    if ((this._bf = ((this._bf || 0) + 1) & 1) === 0) {
      const bdt = this._bdt; this._bdt = 0;
      const bx0 = x, bz0 = z;
      for (let i = 0; i < this.birdData.length; i++) {
        const b = this.birdData[i];
        b.a += bdt * b.spd;
        let px = bx0 + b.ox + Math.cos(b.a) * b.r, pz = bz0 + b.oz + Math.sin(b.a) * b.r, py = b.y + Math.sin(b.a * 2.1 + i) * 2.4;
        E.set(0, -b.a + Math.PI, Math.sin(b.a) * .22);
        if (b.flock) { // geese in a V, crossing the sky and coming back from another side
          const T = this.wireTime * 11 + b.flock * 410, leg = Math.floor(T / 900), u = T % 900 - 450, h = leg * 2.4 + b.flock * 1.3, dx = Math.sin(h), dz = Math.cos(h), side = b.k % 2 ? 1 : -1, row = Math.ceil(b.k / 2), off = (b.flock === 1 ? 50 : -130) + side * row * 3.1 + Math.sin(T * .02 + b.k) * .7, al = u - row * 3.4 + Math.cos(T * .03 + b.k * 2) * .6;
          px = bx0 + dx * al + dz * off; pz = bz0 + dz * al - dx * off; py = 62 + b.flock * 22 + Math.sin(T * .015 + b.k * .5) * 1.4; E.set(0, h, 0);
        }
        Q.setFromEuler(E);
        M4.compose(V.set(px, py, pz), Q, S.setScalar(b.s));
        this.birds.setMatrixAt(i, M4);
      }
      this.birds.instanceMatrix.needsUpdate = true;
    }
    // Ground / park / lake birds update + random 3D bird calls
    if (this.gbMeshes) {
      if (!this._gbSpawned) this._initGroundGroups(x, z);
      this.gbUni.uT.value = this.wireTime;
      const winter = SZ.sno.value > 0.5;
      const pc = this.G.player?.car;
      const tx = pc ? pc.x : x, tz = pc ? pc.z : z;
      const fast = pc ? Math.hypot(pc.vx || 0, pc.vz || 0) > 6 : false;
      const trigR2 = fast ? 144 : 36; // 12 m when fast, 6 m otherwise

      // Relocate groups further than 110 m from player
      for (let gi = 0; gi < this.gbGroups.length; gi++) {
        const grp = this.gbGroups[gi];
        const gd2 = (grp.cx - tx) * (grp.cx - tx) + (grp.cz - tz) * (grp.cz - tz);
        if (gd2 > 110 * 110) this._relocateGroup(grp, tx, tz, gi + Math.floor(this.wireTime));
        // Check if any bird in this group is startled -> stagger whole group takeoff
        let spook = false;
        for (const b of grp.birds) {
          if (!b.active || b.st !== 0) continue;
          const d2 = (b.x - tx) * (b.x - tx) + (b.z - tz) * (b.z - tz);
          if (d2 < trigR2) { spook = true; break; }
        }
        if (spook) {
          const outBase = Math.atan2(grp.cx - tx, grp.cz - tz);
          for (let i = 0; i < grp.birds.length; i++) {
            const b = grp.birds[i];
            if (!b.active || b.st !== 0) continue;
            b.st = 2; // waiting for staggered takeoff
            b.delay = i * 0.075 + Math.random() * 0.04;
            b.yaw = outBase + (Math.random() - 0.5) * 0.6;
          }
          this.G.audio?.birdCall?.(grp.kind === 'duck' ? 'goose' : grp.kind, grp.cx, grp.cz);
        }
      }

      const sIdx = { crow: 0, gull: 0, duck: 0 };
      const fIdx = { crow: 0, gull: 0, duck: 0 };
      for (let i = 0; i < this.gbData.length; i++) {
        const b = this.gbData[i];
        if (!b.active || (winter && b.kind !== 'crow')) continue;
        let pitch = 0, roll = 0;
        if (b.st === 2) {
          b.delay -= dt;
          if (b.delay <= 0) {
            b.st = 1; b.t = 0;
            const spd = b.kind === 'gull' ? 9.5 : 8.0;
            b.vx = Math.sin(b.yaw) * spd; b.vz = Math.cos(b.yaw) * spd; b.vy = 4.2 + (i % 3) * 0.5;
            b.landX = b.x + Math.sin(b.yaw) * (25 + Math.random() * 25);
            b.landZ = b.z + Math.cos(b.yaw) * (25 + Math.random() * 25);
          }
        }
        if (b.st === 1) {
          b.t += dt;
          if (b.t < 2.2) {
            b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt;
            b.vy -= 1.2 * dt;
          } else {
            // Circle slightly then descend to landing spot
            const dx = b.landX - b.x, dz = b.landZ - b.z, dl = Math.hypot(dx, dz) || 1;
            const spd = b.kind === 'gull' ? 7.5 : 6.5;
            b.vx = (dx / dl) * spd; b.vz = (dz / dl) * spd;
            b.yaw = Math.atan2(b.vx, b.vz);
            b.x += b.vx * dt; b.z += b.vz * dt;
            b.y = Math.max(b.kind === 'duck' ? 0.02 : 0, b.y - 2.4 * dt);
            if (b.y <= (b.kind === 'duck' ? 0.03 : 0.02)) {
              b.y = b.kind === 'duck' ? 0.02 : 0; b.st = 0; b.vx = b.vy = b.vz = 0; b.t = 0;
            }
          }
          pitch = Math.max(-0.35, Math.min(0.35, -b.vy * 0.06));
          roll = Math.sin(this.wireTime * 2 + i) * 0.08;
        } else {
          b.t += dt;
          if (b.t > 2.2 + (i % 5) * 0.65) {
            b.t = 0; b.mode = (b.mode + 1) % 4;
            if (b.mode === 0 || b.mode === 3) b.yaw += (Math.random() - 0.5) * 1.4;
          }
          if (b.kind === 'duck') {
            b.y = (this.G.water?.lake?.sample(b.x, b.z).y ?? 0) + 0.045; // sit IN the water, riding the waves
          } else if (b.mode === 1) { // walk with head bob
            b.x += Math.sin(b.yaw) * 0.28 * dt; b.z += Math.cos(b.yaw) * 0.28 * dt;
            pitch = Math.sin(this.wireTime * 8 + i) * 0.09;
            b.y = 0;
          } else if (b.mode === 2) { // peck
            pitch = Math.max(0, Math.sin(this.wireTime * 6 + i)) * 0.42;
            b.y = 0;
          } else if (b.mode === 3) { // hop / preen
            b.y = Math.abs(Math.sin(this.wireTime * 4.5 + i)) * 0.06;
            roll = Math.sin(this.wireTime * 3 + i) * 0.14;
          } else {
            b.y = 0;
          }
        }
        E.set(pitch, b.yaw, roll);
        Q.setFromEuler(E);
        M4.compose(V.set(b.x, b.y, b.z), Q, S.setScalar(1));
        const pair = this.gbMeshes[b.kind];
        if (b.st === 1) {
          const idx = fIdx[b.kind]++;
          if (idx < pair.cap) pair.fly.setMatrixAt(idx, M4);
        } else {
          const idx = sIdx[b.kind]++;
          if (idx < pair.cap) pair.stand.setMatrixAt(idx, M4);
        }
      }
      for (const kind of ['crow', 'gull', 'duck']) {
        const pair = this.gbMeshes[kind];
        pair.stand.count = Math.min(pair.cap, sIdx[kind]); pair.stand.instanceMatrix.needsUpdate = true;
        pair.fly.count = Math.min(pair.cap, fIdx[kind]); pair.fly.instanceMatrix.needsUpdate = true;
      }

      // Occasional 3D bird calls (never annoying or constantly repeating)
      this._birdCallT -= dt;
      if (this._birdCallT <= 0 && this.G.audio?.birdCall) {
        const day = this.G.sky?.day ?? 0.5;
        const morning = !winter && day > 0.3 && (this.G.sky?.time ?? 12) < 11;
        this._birdCallT = (winter ? 11 : morning ? 4.5 : 7.5) + Math.random() * 8;
        const grp = this.gbGroups[Math.floor(Math.random() * this.gbGroups.length)];
        if (grp && !(winter && grp.kind !== 'crow')) {
          const kind = morning && Math.random() < 0.45 ? 'song' : grp.kind === 'duck' ? 'goose' : grp.kind;
          this.G.audio.birdCall(kind, grp.cx, grp.cz);
        }
      }
    }
    this.skyLife(dt, x, z);
    this.dress.update(x, z);
    for (const r of this.rings || []) { r.position.x = x; r.position.z = z; }

    // Animate steam / smoke plumes drifting downwind from chimneys, HVAC vents & manholes
    const W = this.G.sky.U.uWind?.value || { x: 2, y: 1 };
    const nAnc = this.sAnchors.length;
    this.steam.visible = nAnc > 0 && this.G.sky.temp < 0;
    if (this.steam.visible) {
      this.sUni.uPx.value = this.G.r.inner * .75;
      this.sUni.uCol.value.set('#dce5f0').multiplyScalar(.32 + day * .68);
      for (let i = 0; i < this.sCount; i++) {
        const m = this.sMeta[i];
        m.t = (m.t + dt * m.spd) % 1;
        const anc = this.sAnchors[i % nAnc];
        const life = m.t;
        const rise = anc.k === 'manhole' ? life * 2.4 : life * (anc.k === 'chimney' ? 6.5 : 4.2);
        const drift = life * life * (anc.k === 'manhole' ? 1.8 : 4.8);
        const o = i * 3;
        this.sPos[o] = anc.x + W.x * drift * .16 + Math.sin(this.wireTime * 1.1 + i) * .22;
        this.sPos[o + 1] = anc.y + rise;
        this.sPos[o + 2] = anc.z + W.y * drift * .16 + Math.cos(this.wireTime * .9 + i) * .22;
        this.sAttr[o + 2] = (i * .377) % 1; this.sAttr[o] = (anc.k === 'manhole' ? .7 : 1) + life * (anc.k === 'chimney' ? 3.2 : 2.1);
        this.sAttr[o + 1] = Math.sin(life * Math.PI) * (anc.k === 'manhole' ? .2 : .24);
      }
      this.sGeo.attributes.position.needsUpdate = true;
      this.sGeo.attributes.aS.needsUpdate = true;
    }

    // Stream tile queue (at most 1 tile built per frame -> zero hitch > 12 ms!)
    const cx = Math.floor(x / TILE), cz = Math.floor(z / TILE);
    if (cx !== this.lx || cz !== this.lz) {
      this.lx = cx; this.lz = cz;
      const R = this.tier === 2 ? 2 : 1;
      this.queue = [];
      for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) {
        const tk = (cx + i) + ',' + (cz + j);
        if (!this.tiles.has(tk) && this.job?.tk !== tk) this.queue.push([Math.hypot(i, j), tk]);
      }
      this.queue.sort((a, b) => a[0] - b[0]);
      // Evict far cached clutter tiles
      for (const tk of this.tiles.keys()) {
        const [ti, tj] = tk.split(',').map(Number);
        if (Math.hypot(ti - cx, tj - cz) > R + 2) { for (const [k, a] of Object.entries(this.tiles.get(tk).items)) if (k.startsWith('car_')) for (const c of a) this.drop(c); this.dress.remove(this.tiles.get(tk).items.planter); this.tiles.delete(tk); }
      }
      this.wireDirty ||= true;
    }

    // a car was just taken: its parked double has to go at once
    if (this.wireDirty === 'now' && !this.job?.tk) { for (const _ of this.rebuildVisible(x, z)); this.job = null; this.wireDirty = false; return; }
    const end = performance.now() + (Math.hypot(this.G.focus.vx || 0, this.G.focus.vz || 0) > 8 ? 1.3 : 4); do {
      if (!this.job) {
        if (this.wireDirty && (!this.queue.length || this.wireDirty === 'now' || (this.fresh || 0) > 2)) { this.wireDirty = false; this.fresh = 0; this.job = { list: 1, it: this.rebuildVisible(x, z) }; }
        else if (this.queue.length) { const [, tk] = this.queue.shift(); this.job = { tk, it: this.genTile(tk) }; } else break;
      }
      const j = this.job, r = j.it.next();
      if (r.done) { this.job = null; if (j.tk) { this.tiles.set(j.tk, r.value); this.dress.add(r.value.items.planter || []); this.wireDirty ||= true; this.fresh = (this.fresh || 0) + 1; } } else if (r.value) break;
    } while (performance.now() < end);
  }
}
