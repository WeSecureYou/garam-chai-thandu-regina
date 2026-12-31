// Streamed Regina winter clutter: lived-in streets, utility poles + sagging wires, yards, parking lots,
// dead prairie grass, shrubs, rocks, fences, distant horizon treeline/grain elevators/silos/pylons,
// festive string lights, steam/chimney/manhole plumes. Birds are in birds.js.
import { cellKey, streetKey, inZone } from './streetgrid.js';
import { Birds } from './birds.js';
import { onTrack, inVenue } from './track.js';
import { SZ, SEASONS, onSeason, bareCaps, MOSSY } from './season.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash, sampleEdge, insideBend, TILE, pip, paved } from './world.js';
import { getNatureExtra } from './nature.js';
import { parkedShapes, snowFrom, PAINT } from './parked.js';
import { signalMap, kerbDist } from './actors.js';
import { parkedClose } from './carmodels.js';
import { skinShape, skinCoat } from './carskin.js';
import { snowLook, contactShadow } from './vehicles-look.js';
import { AIRFIELD } from './plane.js';
import { Dressing, dressSpot } from './dressing.js';
import { placer, roadside } from './roadplace.js';
import { yards } from './yardplace.js';
import { prairie } from './prairie.js';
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
      // a weathered cedar pole, thicker and darker at the foot, with a ground lead up one side
      cy(.125, .165, 3.2, 0, 1.6, 0, '#4a3a2c', 11), cy(.105, .125, 6.0, 0, 6.2, 0, '#6a5845', 11), cy(.02, .02, 7.4, .05, 3.7, .152, '#2b2a27', 4),
      bx(.11, .08, .02, 0, 1.65, .16, '#c9ccce'), cy(.17, .17, .2, 0, .1, 0, '#3f352b', 11),
      bx(2.4, .13, .11, 0, 8.65, .12, '#524234'), bx(1.8, .11, .1, 0, 7.9, .12, '#524234'),
      ...[-1, 1].map(k => bx(.05, .95, .03, k * .34, 8.31, .17, '#585c60', 0, 0, k * .72)),
      // pin insulators on the upper arm, two more on the lower
      ...[-1.1, -.45, .45, 1.1].flatMap(x => [cy(.012, .012, .12, x, 8.77, .12, '#3a3d40', 4), cy(.035, .055, .09, x, 8.86, .12, '#6f97a8', 8), cy(.045, .035, .04, x, 8.93, .12, '#7fa8b8', 8)]),
      ...[-.8, .8].map(x => cy(.04, .05, .1, x, 8.02, .12, '#d8d4c8', 8)),
      // the transformer can, its lid, two bushings and the leads up to the line
      cy(.27, .27, .72, .38, 6.75, 0, '#8d949a', 12), cy(.29, .29, .06, .38, 7.14, 0, '#6f767c', 12), cy(.24, .27, .05, .38, 6.38, 0, '#6f767c', 12),
      ...[-.09, .12].flatMap(z => [cy(.028, .04, .16, .38, 7.25, z, '#b9c2c6', 6), cy(.008, .008, .9, .42, 7.72, z * .9, '#222428', 3, 0, -.06)]),
      bx(.2, .06, .09, .13, 7.0, 0, '#585c60'), bx(.2, .06, .09, .13, 6.5, 0, '#585c60'), bx(.09, .16, .012, .38, 6.82, .275, '#d8c02a'),
      cy(.135, .135, .05, 0, 9.19, 0, snow, 11), bx(2.38, .035, .09, 0, 8.74, .12, snow),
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
    flag: merge([
      cy(.014, .014, 1.65, 0, .825, 0, '#c4beb2', 5),
      bx(.28, .16, .016, .14, 1.56, 0, '#d4511e'),
    ]),
    manhole: normGeo(new THREE.CircleGeometry(.48, 24).rotateX(-Math.PI / 2).translate(0, .008, 0), '#2a2826'),
    lotPole: merge([
      cy(.28, .32, .85, 0, .425, 0, '#96928b', 8),
      cy(.09, .12, 7.6, 0, 4.65, 0, '#444a50', 7),
      bx(1.65, .09, .12, 0, 8.35, 0, '#444a50'),
      bx(.58, .14, .34, -.65, 8.28, 0, '#30343a'),
      bx(.58, .14, .34, .65, 8.28, 0, '#30343a'),
      bx(.46, .04, .24, -.65, 8.20, 0, '#ffe3b2'),
      bx(.46, .04, .24, .65, 8.20, 0, '#ffe3b2'),
    ]),
    trailer: merge([
      // Weathered muted aluminum dry-van box (zero logos) with vertical ribs, chassis rails, rear door lock bars & DOT reflective strip
      bx(2.55, 2.75, 11.8, 0, 2.48, 0, '#9fa5ab'),
      ...Array.from({ length: 12 }, (_, k) => -5.2 + k * 0.94).flatMap(z => [
        bx(.04, 2.55, .07, -1.29, 2.48, z, '#888f96'),
        bx(.04, 2.55, .07, 1.29, 2.48, z, '#888f96'),
      ]),
      // Lower steel rub rail & red/white DOT conspicuity tape strip on both sides
      ...[-1.295, 1.295].flatMap(x => [
        bx(.03, .14, 11.8, x, 1.15, 0, '#4d5359'),
        bx(.04, .06, 11.2, x, 1.28, 0, '#b5332a'),
      ]),
      // Rear double doors + lock bars at -z
      bx(.04, 2.52, .05, 0, 2.48, -5.91, '#31363c'),
      ...[-.38, .38].map(x => cy(.022, .022, 2.50, x, 2.48, -5.94, '#6e757c', 6)),
      bx(2.45, .14, 11.6, 0, 3.89, 0, snow),
      bx(2.2, .18, 11.2, 0, 1.05, 0, dark),
      ...[-1.08, 1.08].flatMap(x => [-4.4, -3.3].map(z => cy(.5, .5, .28, x, .5, z, '#222428', 8, 0, Math.PI / 2))),
      bx(.12, 1.0, .12, -.9, .5, 4.6, dark),
      bx(.12, 1.0, .12, .9, .5, 4.6, dark),
    ]),
    rock: merge([
      (() => { const g = new THREE.DodecahedronGeometry(.62, 0); g.scale(1.25, .62, 1.0); g.translate(0, .24, 0); const q = normGeo(g, '#747270'), P = q.attributes.position, c = q.attributes.color; for (let i = 0; i < P.count; i++) { const k = .42 + .58 * Math.min(1, Math.max(0, P.getY(i) / .42)); c.setXYZ(i, c.getX(i) * k, c.getY(i) * (k + .03), c.getZ(i) * k); } return q; })(), // damp at the foot
      (() => { const g = new THREE.DodecahedronGeometry(.48, 0); g.scale(1.22, .32, .92); g.translate(0, .50, 0); const q = normGeo(g, snow), c = q.attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, ...MOSSY); return q; })(),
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

// things this file places that the roadside kit draws
const two = (a, b) => (x, z) => hash(x, z, 77) < .5 ? a : b, one = a => () => a;
const ASKIT = { prairieFence: one('barbed'), fence: one('boards'), shed: two('shedA', 'shedB'), hoop: one('hoop2'), meter: one('meter'), elecBox: one('elecBox'), dumpster: two('dumpA', 'dumpB'), barricade: one('barricade'), wheelie: two('trash', 'recycle'), cart: one('cart') };

// Shared predicate: only large industrial warehouse lots (>= 2500 m2, min side >= 30 m, near k===5) become freight yards.
// Smaller lots stay ordinary car parks.
const indPolyArea = p => { let s = 0, n = p.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; s += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; } return Math.abs(s) * 0.5; };
export function isBigIndLot(a, blds5) {
  if (a.k !== 'k') return false;
  a.bb ||= a.p.reduce((b, v, n) => (n % 2 ? (b[1] = Math.min(b[1], v), b[3] = Math.max(b[3], v)) : (b[0] = Math.min(b[0], v), b[2] = Math.max(b[2], v)), b), [1e9, 1e9, -1e9, -1e9]);
  const b = a.bb, w = b[2] - b[0], d = b[3] - b[1];
  if (Math.min(w, d) < 30 || w * d < 2500 || indPolyArea(a.p) < 2500) return false;
  const cx = (b[0] + b[2]) * 0.5, cz = (b[1] + b[3]) * 0.5;
  return blds5.some(wh => Math.hypot(cx - wh.x, cz - wh.z) < wh.r + 95);
}
export function bigIndPolys(AR, blds5) {
  const out = [];
  for (const a of AR) if (isBigIndLot(a, blds5)) out.push(a);
  return out;
}

const _kc = new THREE.Color(), S1 = new THREE.Vector3();
export class Clutter {
  carAt(x, z, r) {
    const i = Math.floor(x / 8), j = Math.floor(z / 8);
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) {
      const cars = this.cars.get(cellKey(a, b));
      if (cars) for (const c of cars) if (Math.hypot(c.x - x, c.z - z) < r) return c;
    }
    return null;
  }
  // is this point inside a parked car's outline (with a margin for the camera's near plane)
  inCar(x, z, pad) {
    const i = Math.floor(x / 8), j = Math.floor(z / 8);
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) {
      const cars = this.cars.get(cellKey(a, b));
      if (cars) for (const c of cars) {
        const dx = x - c.x, dz = z - c.z, s = Math.sin(c.ry), k = Math.cos(c.ry);
        if (Math.abs(dx * s + dz * k) < (c.id === 'pickup' ? 2.6 : 2.25) + pad && Math.abs(dx * k - dz * s) < .95 + pad) return c;
      }
    }
    return null;
  }
  // the pavement at the middle of the map is kept open: no parked car within 14 m of it, so nothing walls in whoever stands there
  openSpot() { if (!this.open) { const q = this.G.roads.near(0, 0, e => e.c <= 3, 4), dx = q.e.p[2] - q.e.p[0], dz = q.e.p[3] - q.e.p[1], l = Math.hypot(dx, dz) || 1, o = q.e.w / 2 + 1.4; this.open = { x: q.x + dz / l * o, z: q.z - dx / l * o }; } return this.open; }
  putCar(items, x, z, ry) {
    const O = this.openSpot(); if (Math.hypot(x - O.x, z - O.z) < 14) return;
    const h = hash(x, z, 61), id = h < .45 ? 'sedan' : h < .78 ? 'suv' : 'pickup', col = PAINT[Math.floor(hash(z, x, 29) * PAINT.length)], P = this.G.props, sn = Math.sin(ry), cs = Math.cos(ry);
    const c = { x, y: 0, z, ry, s: 1, col, id, posts: [] }; for (const o of [-1.35, 0, 1.35]) { const q = P?.post?.(x + sn * o, z + cs * o, .92); if (q) c.posts.push(q); }
    (items['car_' + id] ||= []).push(c); if (hash(x, z, 67) < .8) (items['snow_' + id] ||= []).push(c.top = { x, y: 0, z, ry, s: 1 });
    const k = streetKey(x, z); let l = this.cars.get(k); if (!l) this.cars.set(k, l = []); l.push(c); c.items = items;
  }
  drop(c) { const cut = (a, v) => { const i = a?.indexOf(v) ?? -1; if (i >= 0) a.splice(i, 1); }; cut(this.cars.get(streetKey(c.x, c.z)), c); for (const q of c.posts) cut(q.home, q); }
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
    // world.js city.T omits e.c===4 back lanes from d.e; index them locally for Med/High yard dressing (0 cost on Low)
    if (this.tier >= 1) {
      this.alleyTiles = new Map();
      const tmpQ = {};
      for (const e of G.M.edges) {
        if (e.c !== 4 || e.len <= 28) continue;
        let last = '';
        for (let s = 0; s <= e.len; s += 20) {
          sampleEdge(e, s, tmpQ);
          const tk = Math.floor(tmpQ.x / TILE) + ',' + Math.floor(tmpQ.z / TILE);
          if (tk !== last) {
            last = tk;
            let a = this.alleyTiles.get(tk);
            if (!a) this.alleyTiles.set(tk, a = []);
            if (a[a.length - 1] !== e) a.push(e);
          }
        }
      }
    }
    this.wireDirty = false;
    this.wireTime = 0;

    const A = buildAssets();
    const vm = vMat(.82, .08);
    const vmMetal = vMat(.55, .45);
    // the iron lids in the road sit flush: cast-iron relief, recessed rim, melted wet ring & snow in grooves in winter
    const wetIron = vMat(.42, .48), wi = wetIron.onBeforeCompile, wk = wetIron.customProgramCacheKey?.() || '';
    wetIron.onBeforeCompile = (sh, r) => {
      wi.call(wetIron, sh, r);
      sh.uniforms.uWet = G.U.wet;
      sh.uniforms.uSnow = G.U.snow;
      sh.vertexShader = 'varying vec2 vMh; varying vec3 vMhX, vMhZ;\n' + sh.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vMh = position.xz;
        #ifdef USE_INSTANCING
          vMhX = normalize(mat3(modelViewMatrix) * (mat3(instanceMatrix) * vec3(1., 0., 0.)));
          vMhZ = normalize(mat3(modelViewMatrix) * (mat3(instanceMatrix) * vec3(0., 0., 1.)));
        #else
          vMhX = normalize(normalMatrix * vec3(1., 0., 0.));
          vMhZ = normalize(normalMatrix * vec3(0., 0., 1.));
        #endif`
      );
      sh.fragmentShader = 'uniform float uWet, uSnow; varying vec2 vMh; varying vec3 vMhX, vMhZ;\n' + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
        float mhR = length(vMh);
        float mhAng = atan(vMh.y, vMh.x);
        float mhLip = 1. - smoothstep(.355, .372, mhR);
        float mhGap = 1. - smoothstep(.008, .022, abs(mhR - .358));
        float mhOuter = smoothstep(.415, .45, mhR);
        float mhMelt = smoothstep(.385, .43, mhR) * (1. - smoothstep(.445, .48, mhR));
        float mhRing = smoothstep(.18, .78, cos(mhR * 58.)) * step(.06, mhR) * step(mhR, .325);
        float mhRad = smoothstep(.30, .82, cos(mhAng * 12.)) * step(.09, mhR) * step(mhR, .305);
        float mhPat = max(mhRing, mhRad) * mhLip;
        float mhKey = max(1. - smoothstep(.018, .028, length(vMh - vec2(.21, 0.))), 1. - smoothstep(.018, .028, length(vMh + vec2(.21, 0.))));
        float mhRust = fract(sin(dot(floor(vMh * 24.), vec2(12.9, 78.2))) * 43758.5);
        vec3 mhIron = mix(vec3(.048, .045, .043), vec3(.105, .082, .060), mhRust * .55) * (.76 + .72 * mhPat);
        mhIron = mix(mhIron, vec3(.026, .025, .024), mhOuter * (1. - .25 * uSnow));
        mhIron *= 1. - mhGap * .76 - mhKey * .86;
        // Winter: snow packed into the recessed grooves, dark melted wet rim around the frame
        float mhSn = uSnow * (1. - mhPat * .86) * mhLip * .58 * (1. - mhKey * .7);
        mhIron = mix(mhIron, vec3(.74, .79, .86), mhSn);
        mhIron *= 1. - mhMelt * uSnow * .38;
        diffuseColor.rgb = mhIron;`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(mix(.44, .28, mhPat), .84, mhSn);
        roughnessFactor = mix(roughnessFactor, .16, mhMelt * max(uWet, uSnow * .75));`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec2 mhDir = mhR > .001 ? vMh / mhR : vec2(0.);
        float mhSlope = (1. - smoothstep(0., .045, abs(mhR - .385))) * sign(mhR - .358) * .55;
        float mhRibN = -sin(mhR * 58.) * step(.06, mhR) * step(mhR, .325) * mhLip * .24;
        normal = normalize(normal + (vMhX * mhDir.x + vMhZ * mhDir.y) * (mhSlope + mhRibN));`)
        .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        gl_FragColor.a = 1. - max(.62 * uWet, mhMelt * uSnow * .42);`);
    };
    wetIron.customProgramCacheKey = () => wk + 'wetiron2';
    const vmCar = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .38 });
    const vmSnow = new THREE.MeshStandardMaterial({ color: '#eef3fa', roughness: .82, metalness: 0 });
    const vmLot = vMat(.62, .35);

    const cap = this.tier === 2 ? 1.0 : this.tier === 1 ? .62 : .16;
    const lowSkip = this.tier === 0 ? new Set(['trailer', 'manhole', 'flag']) : null;
    const mk = (geo, mat, max, sh = false, key = '') => {
      const m = new THREE.InstancedMesh(geo, mat, lowSkip?.has(key) ? 0 : Math.max(4, Math.round(max * cap)));
      m.count = 0; m.frustumCulled = true; m.matrixAutoUpdate = false; m.castShadow = sh; m.receiveShadow = !sh;
      if (!lowSkip?.has(key)) this.group.add(m);
      return m;
    };

    this.meshes = {
      utilPole: mk(A.utilPole, vm, 220, this.tier >= 1, 'utilPole'),
      stopSign: mk(A.stopSign, vmMetal, 110, false, 'stopSign'),
      streetSign: mk(A.streetSign, vmMetal, 110, false, 'streetSign'),
      flag: mk(A.flag, vm, 90, false, 'flag'),
      manhole: mk(A.manhole, wetIron, 220, false, 'manhole'),
      lotPole: mk(A.lotPole, vmLot, 95, false, 'lotPole'),
      trailer: mk(A.trailer, vm, 84, this.tier >= 1, 'trailer'),
      rock: mk(A.rock, vm, 180, false, 'rock'),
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
    const NC = this.tier === 2 ? 100 : this.tier === 1 ? 62 : 32, one = (geo, mat, n, sh) => { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.userData.cullInstances = true; m.matrixAutoUpdate = false; m.castShadow = sh; m.receiveShadow = !sh; if (mat === vmCar) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); this.group.add(m); return m; };
    this.lots = {}; for (const id in cars) this.lots[id] = { max: NC, n: 0, m: new Float32Array(NC * 16), c: new Float32Array(NC * 3), top: new Uint8Array(NC), cl: new Uint8Array(NC), next: null, near: one(cars[id].body, vmCar, NC, this.tier === 2), far: one(cars[id].body, vmCar, NC, this.tier === 2), snow: one(cars[id].snow, snowMat, NC, false), fsnow: one(cars[id].snow, snowMat, NC, false) };
    for (const id in cars) Promise.all([skinShape(id), skinShape(id, 2), skinCoat(id)]).then(([a, b, m]) => { const L = this.lots[id]; L.near.geometry = a; L.far.geometry = b; L.near.material = L.far.material = m; L.snow.geometry = snowFrom(a, this.tier === 2 ? .075 : .14); L.fsnow.geometry = snowFrom(b, this.tier === 2 ? .18 : .32); }, () => {});
    // and a third one for the few you can walk up to: the real car, with glass, seats and round wheels
    this.nClose = [4, 8, 12][this.tier]; for (const id in cars) parkedClose(id).then(P => { if (!P) return; const n = this.nClose, im = new THREE.InstancedBufferAttribute(new Float32Array(n * 16), 16), ic = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); this.lots[id].close = P.map(p => { const m = new THREE.InstancedMesh(p.g, p.m, n); m.instanceMatrix = im; if (p.k === 'paint') m.instanceColor = ic; m.count = 0; m.frustumCulled = false; m.userData.cullInstances = true; m.matrixAutoUpdate = false; m.castShadow = this.tier > 0 && (p.k === 'paint' || p.k === 'trim'); m.receiveShadow = p.k !== 'glass'; if (p.k === 'glass') m.renderOrder = 2; this.group.add(m); return m; }); this.lots[id].im = im; this.lots[id].ic = ic; }, () => {});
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
    this.sUni = { uPx: { value: 450 }, uCol: { value: new THREE.Color('#dfe6f0') }, uFogC: { value: new THREE.Color('#b0c0d0') }, uFogD: { value: 0 } };
    const m = new THREE.ShaderMaterial({
      uniforms: this.sUni, transparent: true, depthWrite: false,
      vertexShader: `attribute vec3 aS; uniform float uPx; varying float vA; varying float vP; varying float vZ;
        void main(){ vP=aS.z; vec4 v=modelViewMatrix*vec4(position,1.); vZ=-v.z; gl_Position=projectionMatrix*v;
          gl_PointSize=clamp(uPx*aS.x/max(1.,-v.z), 0., 160.); vA=aS.y; }`,
      fragmentShader: `uniform vec3 uCol, uFogC; uniform float uFogD; varying float vA; varying float vP; varying float vZ;
        void main(){ vec2 p=gl_PointCoord-.5; float a=vP*6.28; p=mat2(cos(a),-sin(a),sin(a),cos(a))*p; float d=length(p)*2.; float n=sin(p.x*11.+vP*40.)*sin(p.y*9.+vP*23.)*.5+sin(p.x*23.-p.y*17.+vP*61.)*.25; float s=smoothstep(1.,0.,d+n*.38); s*=s*smoothstep(1.,.8,d);
          if(vA*s<.006)discard; vec3 col=mix(uCol,uFogC,1.-exp(-vZ*vZ*uFogD*uFogD)); gl_FragColor=vec4(col, vA*s);\n#include <colorspace_fragment>\n}`,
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

  // airliners high up with their white trails
  buildSkyLife() {
    const G = this.G, trail = new THREE.PlaneGeometry(1, 1, 1, 24).rotateX(-Math.PI / 2).translate(0, 0, -.5);
    this.trailM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uA: { value: 1 }, uC: { value: new THREE.Color(1, 1, 1) } }, vertexShader: 'varying vec2 u; void main(){ u = uv; vec3 p = position; p.x *= mix(.35, 1.6, uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }', fragmentShader: 'varying vec2 u; uniform float uA; uniform vec3 uC; void main(){ float s = 1. - abs(u.x * 2. - 1.), n = .75 + .25 * sin(u.y * 190. + sin(u.y * 61.) * 3.); float a = smoothstep(0., .8, s) * n * (1. - u.y) * smoothstep(0., .012, u.y) * uA * .8; if(a < .01) discard; gl_FragColor = vec4(uC, a);\n#include <colorspace_fragment>\n}' });
    const body = mergeGeometries([new THREE.CylinderGeometry(2.6, 1.6, 52, 8).rotateX(Math.PI / 2), new THREE.BoxGeometry(56, .8, 7).translate(0, 0, -2), new THREE.BoxGeometry(20, .6, 4).translate(0, 1, -23), new THREE.BoxGeometry(.7, 9, 5).translate(0, 5, -23)].map(g => { g.deleteAttribute('uv'); return g; })), bm = new THREE.MeshBasicMaterial({ color: '#e9eef4', fog: false });
    this.jets = [0, 1].map(i => { const g = new THREE.Group(), t = new THREE.Mesh(trail, this.trailM); t.scale.set(26, 1, 2100); t.position.z = -30; t.renderOrder = -5; const b = new THREE.Mesh(body, bm); b.scale.setScalar(1.25); g.add(b, t); g.traverse(o => { o.frustumCulled = false; }); this.group.add(g); return { g, u: i * 5200, h: .7 + i * 2.1, off: i ? -700 : 500 }; });
  }
  skyLife(dt, x, z) {
    const S = this.G.sky, w = S.w, clear = Math.max(0, 1 - Math.max(w.rain * 3, w.fog * 160, Math.max(0, w.cloud - .55) * 3)), t = this.wireTime; this.trailM.uniforms.uA.value = clear * (.25 + .75 * S.day); this.trailM.uniforms.uC.value.set('#8fa0c0').lerp(_kc.set('#ffffff'), S.day).multiplyScalar(.35 + .75 * S.day);
    for (const j of this.jets) { j.u = (j.u + dt * 95) % 10400; j.g.visible = clear > .05; const s = j.u - 5200, a = Math.sin(j.h), b = Math.cos(j.h); j.g.position.set(x + a * s + b * j.off, 1150, z + b * s - a * j.off); j.g.rotation.y = j.h; }
  }

  buildBirds() {
    this.birds = new Birds(this.G, this.group, this.tier);
    this.buildSkyLife();
  }

  *genTile(k) { let step = 0;
    const G = this.G;
    const d = G.city.T.get(k), AR = G.M.areasIn(k);
    // Pre-ensure parking lot bounding boxes once & cache big industrial freight yards (shared with streets.js)
    const blds5 = G.M.blds.filter(b => b.k === 5);
    const indPolys = bigIndPolys(AR, blds5);
    const inInd = (x, z) => indPolys.some(a => x >= a.bb[0] && x <= a.bb[2] && z >= a.bb[1] && z <= a.bb[3] && pip(x, z, a.p));
    for (const a of AR) {
      if (a.k === 'k' && !a.bb) {
        a.bb = a.p.reduce((b, v, n) => (n % 2 ? (b[1] = Math.min(b[1], v), b[3] = Math.max(b[3], v)) : (b[0] = Math.min(b[0], v), b[2] = Math.max(b[2], v)), b), [1e9, 1e9, -1e9, -1e9]);
      }
    }
    const items = {};
    const push = (type, x, z, ry = 0, s = 1, y = 0, col = null, rx = 0, rz = 0, sy = 1) => {
      if (AIRFIELD(x, z)) return; // the airfield is kept clear
      const as = ASKIT[type];
      if (as) { const id = as(x, z); if (this.dress.kinds[id]) { dress.push({ id, x, z, ry, sx: type === 'fence' ? 1.34 : type === 'prairieFence' ? .96 : 1 }); place.claim(x, z, type === 'shed' ? 1.7 : type === 'fence' ? 1.4 : .5); } return; }
      const it = { x, y, z, ry, s, col };
      if (rx) it.rx = rx;
      if (rz) it.rz = rz;
      if (sy !== 1) it.sy = sy;
      (items[type] ||= []).push(it);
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
    dress.walls = []; // wall collision segments (containers, trailers, barriers, fences) removed when tile is evicted
    const place = placer(G, dress, dress.posts, (x, z, r) => this.inCar(x, z, r));
    const post = (x, z, r) => { const q = G.props?.post?.(x, z, r); if (q) dress.posts.push(q); };
    const addWallBox = (cx, cz, hw, hd, ry, h) => {
      const c = Math.cos(ry), s = Math.sin(ry);
      const pt = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];
      const P = [pt(-hw, -hd), pt(hw, -hd), pt(hw, hd), pt(-hw, hd)];
      for (let i = 0; i < 4; i++) dress.walls.push(G.walls.add(P[i][0], P[i][1], P[(i + 1) % 4][0], P[(i + 1) % 4][1], h));
    };
    const put = (id, x, z, ry, rad, sx) => {
      if (!this.dress.kinds[id] || AIRFIELD(x, z)) return; // phones draw less of it, so there is less to walk into
      if (id === 'elecBox' && inInd(x, z)) return;
      // rad 0: fixed to a wall or slung overhead, with nothing on the ground to walk into
      if (rad && !okClear(x, z, Math.abs(rad), this._e)) return;
      dress.push({ id, x, z, ry, sx });
      if (rad) place.claim(x, z, Math.abs(rad));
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
              yield; if ((e.c === 4 && inInd(px, pz)) || !okClear(px, pz, .45, e)) { prev = null; continue; }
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
              if (px >= x0 && px < x0 + TILE && pz >= z0 && pz < z0 + TILE && !inInd(px, pz) && okClear(px, pz, 1.1, e)) {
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
        const mine = G.player?.car; // you may be standing here already, after a jump across town
        const busy = e.c >= 1 && e.c <= 3 && (shopSide(1) || shopSide(-1)); // the kerb is full outside shops
        if (e.main && e.c >= 1 && e.c <= 3 && e.w >= 9 && e.w < 16 && (busy || (e.c > 1 && e.w < 12 && !e.one)) && i % 2 === 0 && s > r0 + 5 && s < e.len - r1 - 5) for (const sd of [-1, 1]) {
          if (hash(e.id * 1.9 + sd, i, 83) > (busy ? .72 : e.c === 2 ? .42 : .34) || insideBend(e, s, q, sd)) continue;
          const o = e.w / 2 - .55, px = q.x - q.dz * sd * o, pz = q.z + q.dx * sd * o; if (G.occupied(px, pz, 4) || mine && Math.hypot(mine.x - px, mine.z - pz) < mine.spec.length / 2 + 3 || this.carAt(px, pz, 6) || G.walls.push({ x: px, z: pz }, 1.2)) continue;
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
          if ((id === 'elecBox' || id === 'barricade') && inInd(px, pz)) continue;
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

    // 4. Big empty parking lots & industrial warehouse yards
    const roadClear = (x, z, r) => { const n = G.roads.near(x, z, e => e.c <= 3); return !n || n.d > n.e.w / 2 + r; };
    const indSet = new Set(indPolys);
    for (const a of AR) {
      if (a.k !== 'k') continue;
      a.bb ||= a.p.reduce((b, v, n) => (n % 2 ? (b[1] = Math.min(b[1], v), b[3] = Math.max(b[3], v)) : (b[0] = Math.min(b[0], v), b[2] = Math.max(b[2], v)), b), [1e9, 1e9, -1e9, -1e9]);
      const b = a.bb;
      if (b[0] > x0 + TILE || b[2] < x0 || b[1] > z0 + TILE || b[3] < z0) continue;
      if (indSet.has(a)) {
        a.ind = true; // tells roadplace.js to skip shopping-cart corrals & price boards here
        // Dress each big industrial warehouse yard once (in the tile owning its centroid)
        const cx = (b[0] + b[2]) * 0.5, cz = (b[1] + b[3]) * 0.5;
        if (this.tier === 0 || LEAN || cx < x0 || cx >= x0 + TILE || cz < z0 || cz >= z0 + TILE) continue;
        const p = a.p, n = p.length / 2, areaM2 = indPolyArea(p);
        const signed = (() => { let s = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; s += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; } return s; })();
        const edges = [];
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n, ax = p[i * 2], az = p[i * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1];
          const le = Math.hypot(bx - ax, bz - az); if (le < 4) continue;
          const ux = (bx - ax) / le, uz = (bz - az) / le;
          let nx = signed > 0 ? -uz : uz, nz = signed > 0 ? ux : -ux;
          const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
          if (!pip(mx + nx * 1.2, mz + nz * 1.2, p)) { nx = -nx; nz = -nz; }
          const nr = G.roads.near(mx - nx * 4, mz - nz * 4, e => e.c <= 3);
          const nearStreet = !!nr && nr.d - nr.e.w * 0.5 < 18;
          edges.push({ ax, az, bx, bz, ux, uz, nx, nz, le, ry: Math.atan2(nx, nz), i, nearStreet });
        }
        edges.sort((e1, e2) => e2.le - e1.le);
        // Gate edges: open a wide 12 m driveway on the 2 longest edges + any street-facing end edge >= 28 m
        const gateEdges = new Set(edges.slice(0, 2).map(e => e.i));
        for (const e of edges) if (e.nearStreet && e.le >= 28 && gateEdges.size < 3) gateEdges.add(e.i);
        // Track yard-interior obstacles directly (using OBB-friendly circle checks)
        const staged = [];
        const stageFree = (x, z, r) => !staged.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + r);
        const stagePut = (x, z, r) => staged.push([x, z, r]);
        const hitBld = (x, z, r) => G.walls.inside(G.M, x, z) || (() => {
          const W = G.walls, C = W.C;
          for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++)
            for (let j = Math.floor((z - r) / C); j <= Math.floor((z + r) / C); j++) {
              const q = W.g.get(W.key(i, j)); if (!q) continue;
              for (const s of q) {
                if (!s[5]) continue;
                const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz || 1;
                let t = ((x - s[0]) * dx + (z - s[1]) * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
                if (Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t) < r) return true;
              }
            }
          return false;
        })();
        // Keep interior props safely inside the fence perimeter (no clipping through indFence)
        const inLotPad = (x, z, pad) => pip(x, z, p)
          && pip(x + pad, z, p) && pip(x - pad, z, p)
          && pip(x, z + pad, p) && pip(x, z - pad, p);
        // 1. Tall 2.3 m industrial chain-link perimeter fence + 12 m open gates + guard bollards + flanking Jersey barriers
        for (const e of edges) {
          if (e.le < 6) continue;
          const mid = e.le * 0.5, hasGate = gateEdges.has(e.i) && e.le >= 22;
          const gateA = hasGate ? mid - 6.0 : -1, gateB = hasGate ? mid + 6.0 : -1;
          const runs = hasGate ? [[1.0, gateA], [gateB, e.le - 1.0]] : [[1.0, e.le - 1.0]];
          for (const [ra, rb] of runs) {
            const rl = rb - ra; if (rl < 2.2) continue;
            const nb = Math.max(1, Math.round(rl / 3.0)), bayW = rl / nb;
            let runStart = null, runEnd = null;
            const flushRun = () => {
              if (runStart !== null && runEnd !== null) {
                const xA = e.ax + e.ux * runStart + e.nx * 0.4, zA = e.az + e.uz * runStart + e.nz * 0.4;
                const xB = e.ax + e.ux * runEnd + e.nx * 0.4, zB = e.az + e.uz * runEnd + e.nz * 0.4;
                dress.walls.push(G.walls.add(xA, zA, xB, zB, 2.30));
              }
              runStart = runEnd = null;
            };
            for (let bi = 0; bi < nb; bi++) {
              const s0 = ra + bi * bayW, s1 = s0 + bayW, sm = (s0 + s1) * 0.5;
              const fx = e.ax + e.ux * sm + e.nx * 0.4, fz = e.az + e.uz * sm + e.nz * 0.4;
              if (!roadClear(fx, fz, 1.8) || hitBld(fx, fz, 0.35)) { flushRun(); continue; }
              dress.push({ id: 'indFence', x: fx, z: fz, ry: e.ry, sx: bayW / 3.0 });
              if (runStart === null) runStart = s0;
              runEnd = s1;
            }
            flushRun();
          }
          if (hasGate) {
            for (const sgn of [-1, 1]) {
              const gs = mid + sgn * 6.35;
              const gx = e.ax + e.ux * gs + e.nx * 0.85, gz = e.az + e.uz * gs + e.nz * 0.85;
              if (roadClear(gx, gz, 1.5) && !hitBld(gx, gz, 0.25)) {
                dress.push({ id: 'guard', x: gx, z: gz, ry: e.ry });
                post(gx, gz, 0.22); stagePut(gx, gz, 0.65);
              }
              const jb = mid + sgn * 8.6;
              const jx = e.ax + e.ux * jb + e.nx * 1.85, jz = e.az + e.uz * jb + e.nz * 1.85;
              if (jb > 2 && jb < e.le - 2 && pip(jx, jz, p) && roadClear(jx, jz, 1.8) && !hitBld(jx, jz, 0.55)) {
                const jry = Math.atan2(e.ux, e.uz) + Math.PI * 0.5;
                dress.push({ id: 'jersey', x: jx, z: jz, ry: jry });
                addWallBox(jx, jz, 1.30, 0.31, jry, 0.85);
                stagePut(jx, jz, 1.5);
              }
            }
            // Matching tall swung-open industrial gate leaves (inward, clear of 12 m driveway opening)
            const gLx = e.ax + e.ux * (mid - 4.55) + e.nx * 0.45, gLz = e.az + e.uz * (mid - 4.55) + e.nz * 0.45;
            const gRx = e.ax + e.ux * (mid + 4.55) + e.nx * 0.45, gRz = e.az + e.uz * (mid + 4.55) + e.nz * 0.45;
            if (roadClear(gLx, gLz, 1.6)) dress.push({ id: 'indGateL', x: gLx, z: gLz, ry: e.ry });
            if (roadClear(gRx, gRz, 1.6)) dress.push({ id: 'indGateR', x: gRx, z: gRz, ry: e.ry });
          }
          yield;
        }
        // 2. Yard lamp poles along inner perimeter (every ~32 m, skipping gates)
        for (const e of edges) {
          if (e.le < 18) continue;
          const mid = e.le * 0.5, hasGate = gateEdges.has(e.i) && e.le >= 22;
          for (let s = 8; s <= e.le - 8; s += 32) {
            if (hasGate && Math.abs(s - mid) < 8.5) continue;
            const lx = e.ax + e.ux * s + e.nx * 2.5, lz = e.az + e.uz * s + e.nz * 2.5;
            if (pip(lx, lz, p) && roadClear(lx, lz, 2.2) && !hitBld(lx, lz, 0.6)) {
              push('lotPole', lx, lz, e.ry);
              post(lx, lz, 0.32); stagePut(lx, lz, 0.85);
            }
          }
        }
        // 3. Working freight yard core layout in the lot's primary (u, v) axis frame:
        //    - row of 5-8 semi trailers side-by-side (3.9 m pitch, v = -12.6 m)
        //    - clear 12 m truck lane straight down the center (v = -6.0 .. +6.0 m)
        //    - 2-high stacked container block (8-12 containers, v = +9.2..+12.2 m, base y=0 + upper y=2.59)
        //    - row of 8-12 staff cars (existing putCar) near gate / office side
        //    - pallets/crates/boxes/dumpsters ONLY beside actually placed base containers (zero orphan props!)
        const e0 = edges[0];
        const ux = e0.ux, uz = e0.uz, vx = e0.nx, vz = e0.nz;
        const alongRy = Math.atan2(ux, uz); // +z along u
        const perpRy = Math.atan2(vx, vz);  // +z along v (trailers backed across lane)
        let uMin = 1e9, uMax = -1e9, vMin = 1e9, vMax = -1e9;
        for (let i = 0; i < n; i++) {
          const dx = p[i * 2] - cx, dz = p[i * 2 + 1] - cz;
          const u = dx * ux + dz * uz, v = dx * vx + dz * vz;
          if (u < uMin) uMin = u; if (u > uMax) uMax = u;
          if (v < vMin) vMin = v; if (v > vMax) vMax = v;
        }
        const uv = (u, v) => [cx + ux * u + vx * v, cz + uz * u + vz * v];
        const vSpan = vMax - vMin;
        const cKinds = ['containerA', 'containerB', 'containerC'];
        const lotSeed = Math.round(Math.abs(cx + cz * 3));
        const maxTr = areaM2 > 5000 ? 8 : 5;
        const maxCont = areaM2 > 5000 ? 12 : 8;
        const maxCars = areaM2 > 5000 ? 12 : 8;
        const placedUV = []; // [u, v, hu, hv] exact yard-axis footprints for tight parallel rows
        const uvFree = (u, v, hu, hv) => !placedUV.some(q => Math.abs(q[0] - u) < q[2] + hu && Math.abs(q[1] - v) < q[3] + hv);
        const uvPut = (u, v, hu, hv) => placedUV.push([u, v, hu, hv]);
        const putTrailer = (u, v, ang = perpRy) => {
          const [tx, tz] = uv(u, v);
          if (!inLotPad(tx, tz, 6.2) || !roadClear(tx, tz, 6.2) || hitBld(tx, tz, 5.2)) return false;
          // Check both ends so trailer body never pokes into a road or fence
          const [fX, fZ] = uv(u, v + 5.2), [bX, bZ] = uv(u, v - 5.2);
          if (!pip(fX, fZ, p) || !pip(bX, bZ, p) || !roadClear(fX, fZ, 2.0) || !roadClear(bX, bZ, 2.0)) return false;
          if (!uvFree(u, v, 1.55, 6.0) || !stageFree(tx, tz, 1.5)) return false;
          push('trailer', tx, tz, ang + (hash(tx, tz, 31) - 0.5) * 0.03);
          addWallBox(tx, tz, 1.28, 5.90, ang, 3.80);
          uvPut(u, v, 1.55, 6.0);
          return true;
        };
        const putContainerStack = (u, v, stacked, seedIdx) => {
          const [ox, oz] = uv(u, v);
          if (!inLotPad(ox, oz, 3.4) || !roadClear(ox, oz, 3.3) || hitBld(ox, oz, 3.1)) return false;
          const [fX, fZ] = uv(u + 2.8, v), [bX, bZ] = uv(u - 2.8, v);
          if (!pip(fX, fZ, p) || !pip(bX, bZ, p) || !roadClear(fX, fZ, 1.8) || !roadClear(bX, bZ, 1.8)) return false;
          if (!uvFree(u, v, 3.15, 1.32) || !stageFree(ox, oz, 1.8)) return false;
          const ang = alongRy + (hash(ox, oz, 19) - 0.5) * 0.04;
          const c1 = cKinds[(seedIdx + Math.floor(hash(ox, oz, 23) * 3)) % 3];
          dress.push({ id: c1, x: ox, z: oz, ry: ang });
          addWallBox(ox, oz, 1.22, 3.03, ang, 2.60);
          uvPut(u, v, 3.15, 1.32);
          contN++;
          if (stacked && contN < maxCont) {
            const c2 = cKinds[(seedIdx + 1 + Math.floor(hash(oz, ox, 27) * 2)) % 3];
            dress.push({ id: c2, x: ox, z: oz, ry: ang + (hash(ox, oz, 28) - 0.5) * 0.03, y: 2.59 });
            contN++;
          }
          return [ox, oz, u, v, ang];
        };
        // A. Primary semi trailer row (side-by-side, 4.1 m pitch, facing the 12 m central truck lane)
        const trRowV = -12.6;
        let trN = 0, contN = 0, carN = 0;
        const uSlotsTr = [];
        for (let u = uMin + 12; u <= uMax - 12; u += 4.1) uSlotsTr.push(u);
        // Sort outward from yard center (u = 0) so the first 40 m is always dense!
        uSlotsTr.sort((a1, a2) => Math.abs(a1) - Math.abs(a2));
        for (const u of uSlotsTr) {
          if (trN >= maxTr) break;
          if (putTrailer(u, trRowV)) trN++;
        }
        // B. 2-high stacked container block across the 12 m truck lane (v = +9.2 and parallel v = +12.15 on wider lots)
        const contRows = vSpan >= 40 ? [9.2, 12.15] : [9.2];
        const uContCandidates = [];
        for (let u = uMin + 9; u <= uMax - 9; u += 6.75) uContCandidates.push(u);
        uContCandidates.sort((a1, a2) => Math.abs(a1) - Math.abs(a2));
        const baseConts = [];
        for (const cv of contRows) {
          for (const u of uContCandidates) {
            if (contN >= maxCont) break;
            // Stack ~85% of bases 2-high so silhouette looks like an actively worked yard
            const doStack = hash(u, cv, lotSeed + 11) < 0.85 || baseConts.length < 3;
            const res = putContainerStack(u, cv, doStack, baseConts.length + (cv > 10 ? 1 : 0));
            if (res) baseConts.push(res);
          }
        }
        // C. On very wide yards (vSpan >= 64 m, e.g. lot1747), add a second row of trailers on the outer margin
        if (vSpan >= 64 && trN < maxTr + 3) {
          let extraTr = 0;
          for (const u of uSlotsTr) {
            if (extraTr >= 4) break;
            if (putTrailer(u, -27.0, perpRy + Math.PI)) { extraTr++; trN++; }
          }
        }
        // D. Staff car row (8-12 cars via putCar) near gate / office side so yard feels alive
        const carRows = [];
        if (vSpan >= 52) carRows.push([21.5, uMin + 12, uMax - 12, perpRy]); // dedicated office row on wide yards
        carRows.push([trRowV, uMin + 8, uMax - 8, perpRy]); // extension beside trailer row on long narrow yards
        if (vSpan >= 40) carRows.push([18.2, uMin + 8, uMax - 8, perpRy]);
        for (const [cv, ua, ub, cry] of carRows) {
          const uCarSlots = [];
          for (let u = ua; u <= ub; u += 2.85) uCarSlots.push(u);
          // Prefer slots closest to the central zone / visible end
          uCarSlots.sort((a1, a2) => Math.abs(a1 - 14) - Math.abs(a2 - 14));
          for (const u of uCarSlots) {
            if (carN >= maxCars) break;
            const [px, pz] = uv(u, cv);
            if (!inLotPad(px, pz, 3.2) || !roadClear(px, pz, 3.0) || hitBld(px, pz, 2.4)) continue;
            if (!uvFree(u, cv, 1.25, 2.55) || !stageFree(px, pz, 1.6) || this.carAt(px, pz, 2.6)) continue;
            this.putCar(items, px, pz, cry + (hash(px, pz, 71) < 0.35 ? Math.PI : 0));
            uvPut(u, cv, 1.25, 2.55);
            carN++;
          }
        }
        // E. Pallets, crates, boxes, dumpsters & Jersey barriers ONLY right beside actually placed base containers
        let propN = 0;
        for (const [, , u, v, ang] of baseConts) {
          if (propN >= 8) break;
          const [px, pz] = uv(u + 4.15, v);
          if (inLotPad(px, pz, 1.8) && roadClear(px, pz, 1.8) && !hitBld(px, pz, 1.0) && uvFree(u + 4.15, v, 0.9, 0.9) && stageFree(px, pz, 1.0)) {
            const pk = propN % 4 === 0 ? 'pallets' : propN % 4 === 1 ? 'crates' : propN % 4 === 2 ? 'dumpA' : 'boxes';
            dress.push({ id: pk, x: px, z: pz, ry: ang + (hash(px, pz, 29) - 0.5) * 0.25 });
            post(px, pz, pk === 'dumpA' ? 1.0 : 0.72);
            uvPut(u + 4.15, v, 0.9, 0.9);
            propN++;
          }
        }
        // Protective Jersey barriers at the ends of the primary container block
        if (baseConts.length) {
          const endU = Math.max(...baseConts.map(c => c[2])) + 4.3;
          const minU = Math.min(...baseConts.map(c => c[2])) - 4.3;
          for (const bu of [minU, endU]) {
            const [jx, jz] = uv(bu, 9.2);
            if (inLotPad(jx, jz, 1.8) && roadClear(jx, jz, 1.8) && !hitBld(jx, jz, 0.6) && uvFree(bu, 9.2, 0.55, 1.4)) {
              const jry = alongRy + Math.PI * 0.5;
              dress.push({ id: 'jersey', x: jx, z: jz, ry: jry });
              addWallBox(jx, jz, 1.30, 0.31, jry, 0.85);
              uvPut(bu, 9.2, 0.55, 1.4);
            }
          }
        }
        continue;
      }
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

    // 5. Empty prairie land & parks: drifted, wind-leaned clusters of golden grass tufts, shrubs & field rocks
    const isOuter = Math.hypot(x0 + TILE * .5, z0 + TILE * .5) > 900;
    const grassStep = isOuter ? 10 : 14;
    // Slight prevailing NW-to-SE prairie wind tilt shared softly across a field
    const wxTilt = 0.08, wzTilt = 0.05;
    for (let gx = x0; gx < x0 + TILE; gx += grassStep) {
      for (let gz = z0; gz < z0 + TILE; gz += grassStep) {
        if (++step % 6 === 0) yield;
        const h = hash(gx, gz, 88);
        const X = gx + (hash(gz, gx, 31) - .5) * grassStep * .92;
        const Z = gz + (hash(gx, gz, 37) - .5) * grassStep * .92;
        // Macro drift field leaves wide bare wind-swept gaps and pulls tufts into natural pockets
        const patch = Math.sin(X * 0.043 + Z * 0.027) * 0.5
          + Math.cos(X * 0.019 - Z * 0.053) * 0.5
          + 0.35 * Math.sin(X * 0.088 - Z * 0.064);
        if (patch < -0.05) continue;
        const p01 = Math.min(1, (patch + 0.05) / 1.2);
        if (h > (isOuter ? (.28 + p01 * .64) : (.18 + p01 * .38))) continue;
        if (onTrack(X, Z, 9) || G.onIce(X, Z) || G.walls.inside(G.M, X, Z) || inZone(G.zones, X, Z, 1.8)) continue;
        if (!G.roads.open(G.M, X, Z)) continue;
        // Skip parking lots
        let inLot = false;
        for (const a of AR) {
          if (a.k !== 'k') continue;
          const b = a.bb;
          if (b && X >= b[0] && X <= b[2] && Z >= b[1] && Z <= b[3] && pip(X, Z, a.p)) { inLot = true; break; }
        }
        if (inLot) continue;
        if (paved(X, Z)) continue;
        const wild = isOuter && !G.walls.push({ x: X, z: Z }, 15); // tall wild grass belongs outside town
        const baseS = .44 + Math.pow(hash(X, Z, 91), 1.45) * 1.48;
        if (wild) {
          const nClust = this.tier === 0 ? 1 : (1 + Math.floor(p01 * (this.tier === 2 ? 5.2 : 3.2) * (0.5 + 0.5 * hash(Z, X, 43))));
          for (let ci = 0; ci < nClust; ci++) {
            const ang = hash(gx + ci * 17, gz - ci * 11, 53) * 6.283;
            const rad = ci === 0 ? 0 : (0.55 + Math.pow(hash(gz + ci * 7, gx + ci * 13, 59), 1.2) * 3.1);
            const tx = X + Math.cos(ang) * rad * 1.15;
            const tz = Z + Math.sin(ang) * rad * 0.85;
            if (ci > 0 && (G.onIce(tx, tz) || G.walls.inside(G.M, tx, tz) || !G.roads.open(G.M, tx, tz) || paved(tx, tz))) continue;
            const hs = hash(tx, tz, 67), hl = hash(tz, tx, 71);
            const s = baseS * (ci === 0 ? 1 : (0.38 + hs * 0.72));
            const sy = 0.70 + hash(tx, tz, 73) * 0.62;
            const rx = wxTilt + (hl - .5) * 0.34;
            const rz = wzTilt + (hash(tx + 3, tz, 79) - .5) * 0.34;
            push('grass', tx, tz, hs * 6.283, s, -0.02 - hs * 0.04, null, rx, rz, sy);
          }
        }
        if (patch > 0.22 && h < 0.16) {
          const hs = hash(Z, X, 83);
          const s = 0.58 + Math.pow(hs, 1.3) * 1.05;
          push('shrub', X + 1.4, Z - .9, h * 29, s, -0.02, null, (hs - .5) * 0.18 + wxTilt * .5, (hash(X, Z, 87) - .5) * 0.18 + wzTilt * .5, 0.82 + hs * 0.36);
          if (this.tier >= 1 && patch > 0.52 && hs < 0.52) {
            push('shrub', X + 2.9, Z - 2.1, h * 11, s * 0.68, -0.03, null, (hs - .5) * 0.22, (hash(Z, X, 89) - .5) * 0.22, 0.78 + hs * 0.32);
          }
        } else if (h > .16 && h < .22 && isOuter) {
          push('rock', X - 1.2, Z + 1.1, h * 17, .65 + hash(X, Z) * 1.35);
        }
      }
    }
    yield; // Outer prairie post-and-wire fence lines
    if (isOuter && Math.hypot(x0, z0) > 1800 && (!d || d.b.length < 4)) {
      const fz = z0 + 60;
      for (let fx = x0; fx < x0 + TILE; fx += 3.85) {
        if (!inVenue(fx, fz) && !onTrack(fx, fz, 3) && !G.onIce(fx, fz) && !G.walls.inside(G.M, fx, fz)) {
          const rn = G.roads.near(fx, fz, null);
          if (!rn || rn.d > rn.e.w / 2 + 4) push('prairieFence', fx, fz, 0);
        }
      }
    }

    // Back lane yards (Med/High only — zero cost on Low): wooden board fences, occasional detached sheds/garages,
    // wheelie bins, and stacked firewood reusing existing Dressing pool (0 extra draw calls)
    const alleyList = this.tier >= 1 ? this.alleyTiles?.get(k) : null;
    if (alleyList) {
      const okYard = (px, pz, r, e) => {
        if (px < x0 || px >= x0 + TILE || pz < z0 || pz >= z0 + TILE) return false;
        if (AIRFIELD(px, pz) || G.onIce(px, pz) || onTrack(px, pz, r + 3) || inZone(G.zones, px, pz, r + 1.2)) return false;
        for (const a of AR) {
          if (a.k !== 'k') continue;
          const b = a.bb;
          if (b && px >= b[0] - 1 && px <= b[2] + 1 && pz >= b[1] - 1 && pz <= b[3] + 1 && pip(px, pz, a.p)) return false;
        }
        if (!okClear(px, pz, r, e)) return false;
        const nr = G.roads.near(px, pz, null);
        return !nr || nr.d > nr.e.w / 2 + 1.65 + r * 0.45;
      };
      const yStep = this.tier === 2 ? 19 : 24;
      for (const e of alleyList) {
        if (++step % 3 === 0) yield;
        for (const sd of [-1, 1]) {
          for (let ys = 12; ys < e.len - 10; ys += yStep) {
            const hy = hash(e.id * 3 + sd, ys, 101);
            if (hy > 0.85) continue; // natural drive/open gaps
            const hw = e.w / 2;
            const nBays = 2 + Math.floor(hash(ys, e.id + sd, 103) * 4);
            const hasShed = hash(e.id, ys * 2 + sd, 107) < 0.34;
            const fenceOff = hw + 2.55 + (hy - 0.4) * 0.45;
            let placedFence = false, gateSpot = null;
            for (let bi = 0; bi < nBays; bi++) {
              const bs = ys + (bi - (nBays - 1) * 0.5) * 2.42;
              if (bs < 6 || bs > e.len - 6) continue;
              // Leave a visible walk-gate gap in longer runs instead of a solid wall
              if (hasShed && bi === nBays - 1) continue;
              sampleEdge(e, bs, q);
              const bnx = -q.dz * sd, bnz = q.dx * sd;
              const fx = q.x + bnx * fenceOff, fz = q.z + bnz * fenceOff;
              if (bi === 0 && nBays >= 3 && hash(e.id, ys, 117) < 0.55 && this.dress.kinds.walkGate && okYard(fx, fz, 0.75, e)) {
                dress.push({ id: 'walkGate', x: fx, z: fz, ry: Math.atan2(-bnx, -bnz) });
                place.claim(fx, fz, 0.8);
                gateSpot = { s: bs, q: { ...q }, bnx, bnz };
                placedFence = true;
                continue;
              }
              if (this.dress.kinds.boards && okYard(fx, fz, 0.9, e)) {
                dress.push({ id: 'boards', x: fx, z: fz, ry: Math.atan2(bnx, bnz), sx: 1.02 });
                place.claim(fx, fz, 1.15);
                for (const u of [-0.75, 0, 0.75]) post(fx + q.dx * u, fz + q.dz * u, 0.22);
                placedFence = true;
              }
            }
            if (hasShed) {
              const ss = ys + Math.min(nBays * 1.1, 3.2);
              if (ss < e.len - 8) {
                sampleEdge(e, ss, q);
                const snx = -q.dz * sd, snz = q.dx * sd;
                const sScale = 1.24 + hash(ss, e.id, 109) * 0.16;
                const gx = q.x + snx * (hw + 6.0), gz = q.z + snz * (hw + 6.0);
                const sid = hash(e.id, ss, 113) < 0.5 ? 'shedA' : 'shedB';
                if (this.dress.kinds[sid] && okYard(gx, gz, 2.8, e)) {
                  dress.push({ id: sid, x: gx, z: gz, ry: Math.atan2(-snx, -snz), s: sScale });
                  place.claim(gx, gz, 2.2);
                  post(gx, gz, 1.55);
                }
              }
            }
            if (gateSpot || hash(e.id + 7, ys, 127) < 0.68) {
              const bs = gateSpot ? gateSpot.s - 1.55 : ys + (nBays * 0.8 + 0.8) * (hy < 0.4 ? -1 : 1);
              if (bs > 6 && bs < e.len - 6) {
                sampleEdge(e, bs, q);
                const bnx = -q.dz * sd, bnz = q.dx * sd;
                const bx0 = q.x + bnx * (hw + 1.95), bz0 = q.z + bnz * (hw + 1.95);
                if (this.dress.kinds.trash && okYard(bx0, bz0, 0.55, e)) {
                  const jy = (hash(bx0, bz0, 131) - 0.5) * 0.35;
                  dress.push({ id: 'trash', x: bx0, z: bz0, ry: Math.atan2(-bnx, -bnz) + jy });
                  place.claim(bx0, bz0, 0.5);
                  post(bx0, bz0, 0.32);
                  const rx = bx0 + q.dx * 0.78, rz = bz0 + q.dz * 0.78;
                  if (hash(ys, e.id, 137) < 0.7 && this.dress.kinds.recycle && okYard(rx, rz, 0.55, e)) {
                    dress.push({ id: 'recycle', x: rx, z: rz, ry: Math.atan2(-bnx, -bnz) - jy * 0.7 });
                    place.claim(rx, rz, 0.5);
                    post(rx, rz, 0.32);
                  }
                }
              }
            }
            if ((placedFence || hasShed) && hash(e.id, ys + 5, 139) < 0.44) {
              const ws = ys - 1.2;
              if (ws > 6 && ws < e.len - 6) {
                sampleEdge(e, ws, q);
                const wnx = -q.dz * sd, wnz = q.dx * sd;
                const wx = q.x + wnx * (fenceOff - 0.65), wz = q.z + wnz * (fenceOff - 0.65);
                if (this.dress.kinds.woodPile && okYard(wx, wz, 0.95, e)) {
                  dress.push({ id: 'woodPile', x: wx, z: wz, ry: Math.atan2(-wnx, -wnz) });
                  place.claim(wx, wz, 0.9);
                  post(wx, wz, 0.65);
                }
              }
            }
          }
        }
      }
    }

    yield* roadside(G, { x0, z0, d, AR, place });
    yield* yards(G, { x0, z0, d, place, carAt: (x, z, r) => this.carAt(x, z, r) });
    yield* prairie(G, { x0, z0, d, AR, place });

    // filed under 'planter', which the street kit already keeps clear of
    if (dress.length || dress.posts.length) items.planter = dress;
    return { items, wirePos, wireIdx, manholes };
  }

  // Every frame: only cars the camera can see, detailed ones close by and light ones beyond
  showCars() {
    const cam = this.G.cam, e = cam.matrixWorld.elements, X = e[12], Z = e[14], fx = -e[8], fz = -e[10], l = Math.hypot(fx, fz), side = l > .5 ? -.12 * l : -2, all = !!this.G.cockpit?._rt && this.G.cockpit._on, near = this.tier === 2 ? 40 : 14, D = this.tier === 2 ? 34 : this.tier === 1 ? 26 : 17;
    const invL = l > 1e-4 ? 1 / l : 0, nfx = fx * invL, nfz = fz * invL;
    const sc = this._sc;
    if (sc && !this._carsDirty && sc.all === all && Math.hypot(X - sc.X, Z - sc.Z) < 1.0 && nfx * sc.fx + nfz * sc.fz > 0.996) return;
    this._carsDirty = false;
    this._sc = sc || (this._sc = { X: 0, Z: 0, fx: 0, fz: 0, all: false });
    this._sc.X = X; this._sc.Z = Z; this._sc.fx = nfx; this._sc.fz = nfz; this._sc.all = all;
    const C = this._cl ||= [], R = [13, 22, 28][this.tier]; C.length = 0; for (const id in this.lots) { const L = this.lots[id]; L.on = 0; L.cl.fill(0); if (L.close) for (let i = 0; i < L.n; i++) { const d = Math.hypot(L.m[i * 16 + 12] - X, L.m[i * 16 + 14] - Z); if (d < R) C.push({ d, L, i }); } }
    if (C.length > this.nClose) C.sort((a, b) => a.d - b.d); for (let q = 0; q < C.length && q < this.nClose; q++) { const { L, i } = C[q]; L.cl[i] = 1; L.im.array.set(L.m.subarray(i * 16, i * 16 + 16), L.on * 16); L.ic.array.set(L.c.subarray(i * 3, i * 3 + 3), L.on * 3); L.on++; }
    let shade = 0; const U = this.under; for (const id in this.lots) { const L = this.lots[id], wide = id === 'pickup' ? 1.0 : id === 'suv' ? .96 : .92, long = id === 'pickup' ? 1.0 : .86; for (let i = 0; i < L.n && shade < 64; i++) { const k = i * 16; if (Math.hypot(L.m[k + 12] - X, L.m[k + 14] - Z) > 45) continue; const a = U.instanceMatrix.array, o = shade++ * 16; a.set(L.m.subarray(k, k + 16), o); a[o + 0] *= wide; a[o + 2] *= wide; a[o + 8] *= long; a[o + 10] *= long; } } U.count = shade; U.instanceMatrix.needsUpdate = true;
    for (const id in this.lots) {
      const L = this.lots[id], K = [L.near, L.far, L.snow, L.fsnow], n = [0, 0, 0, 0]; if (L.close) { for (const m of L.close) m.count = L.on; if (L.on) L.im.needsUpdate = L.ic.needsUpdate = true; }
      const far = this.carReach(L, X, Z, fx, fz, side, near, all);
      const put = (k, i) => { K[k].instanceMatrix.array.set(L.m.subarray(i * 16, i * 16 + 16), n[k]++ * 16); };
      for (let i = 0; i < L.n; i++) {
        const dx = L.m[i * 16 + 12] - X, dz = L.m[i * 16 + 14] - Z, d = Math.hypot(dx, dz); if (L.cl[i]) { if (L.top[i]) put(2, i); continue; } if (d > far || !all && d > near && dx * fx + dz * fz < side * d || n[0] >= L.max || n[1] >= L.max) continue;
        const k = d < D ? 0 : 1; for (let q = 0; q < 3; q++) K[k].instanceColor.array[n[k] * 3 + q] = L.c[i * 3 + q]; put(k, i); if (L.top[i]) put(k + 2, i);
      }
      K.forEach((m, k) => { m.count = n[k]; if (!n[k]) return; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n[k] * 16); m.instanceMatrix.needsUpdate = true; if (k < 2) { m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, n[k] * 3); m.instanceColor.needsUpdate = true; } });
    }
  }
  // How far out parked cars can be drawn with the places there are. Every one of them is solid, so it is the far ones that must
  // give way when a street is full, never one in front of the bumper.
  carReach(L, X, Z, fx, fz, side, near, all) {
    if (L.n <= L.max) return 1e9; const H = this._far ||= new Uint16Array(128); H.fill(0);
    for (let i = 0; i < L.n; i++) { if (L.cl[i]) continue; const dx = L.m[i * 16 + 12] - X, dz = L.m[i * 16 + 14] - Z, d = Math.hypot(dx, dz); if (!all && d > near && dx * fx + dz * fz < side * d) continue; H[Math.min(127, d / 6 | 0)]++; }
    let n = 0; for (let b = 0; b < 128; b++) { n += H[b]; if (n > L.max) return Math.max(6, b * 6); } return 1e9;
  }
  // put a block's parked cars at the end of a list, which grows when a street is full
  listCars(to, list) {
    const need = to.n + list.length; if (need * 16 > to.m.length) { const k = Math.ceil(need * 1.5), grow = (a, n) => { const b = new a.constructor(n); b.set(a); return b; }; to.m = grow(to.m, k * 16); to.c = grow(to.c, k * 3); to.top = grow(to.top, k); to.cl = grow(to.cl, k); }
    for (const it of list) { const n = to.n++; M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.ry), S.setScalar(1)).toArray(to.m, n * 16); COL.set(it.col).toArray(to.c, n * 3); to.top[n] = it.top ? 1 : 0; }
  }
  // written over several frames; what is on screen changes only at the end
  *rebuildVisible(x, z) {
    for (const id in this.lots) { const L = this.lots[id]; L.next ||= { n: 0, m: new Float32Array(L.m.length), c: new Float32Array(L.c.length), top: new Uint8Array(L.top.length), cl: new Uint8Array(L.cl.length) }; L.next.n = 0; }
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
        if (type.startsWith('car_')) { this.listCars(this.lots[type.slice(4)].next, list); continue; }
        const mesh = this.meshes[type];
        if (!mesh) continue;
        const max = mesh.instanceMatrix.count;
        for (const it of list) {
          const idx = counters[type];
          if (idx >= max) break;
          if (it.rx || it.rz) Q.setFromEuler(E.set(it.rx || 0, it.ry, it.rz || 0, 'YXZ'));
          else Q.setFromAxisAngle(UP, it.ry);
          M4.compose(V.set(it.x, it.y, it.z), Q, S.set(it.s, it.s * (it.sy || 1), it.s * (it.sz || 1)));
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

    for (const id in this.lots) { const L = this.lots[id], N = L.next; for (const k of ['n', 'm', 'c', 'top', 'cl']) { const o = L[k]; L[k] = N[k]; N[k] = o; } }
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

    this.birds.update(dt, x, z);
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
      if (this.G.scene.fog) { this.sUni.uFogC.value.copy(this.G.scene.fog.color); this.sUni.uFogD.value = this.G.scene.fog.density; }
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
      if (r.done) { this.job = null; if (j.tk) { this.tiles.set(j.tk, r.value); for (const id in this.lots) if (r.value.items['car_' + id]) this.listCars(this.lots[id], r.value.items['car_' + id]); this._carsDirty = true; /* solid from now on, so seen from now on */ this.dress.add(r.value.items.planter || []); this.wireDirty ||= true; this.fresh = (this.fresh || 0) + 1; } } else if (r.value) break;
    } while (performance.now() < end);
  }
}
