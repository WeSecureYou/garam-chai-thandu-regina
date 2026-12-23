// Original procedural vehicles. Forward = +Z, origin on the ground at centre, metres.
// Per vehicle: one vertex-coloured PBR mesh, one painted-art atlas mesh, one glass mesh,
// one lamp mesh, plus wheels (and a steering fork on open front ends).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (id, gu, en, length, width, height, wheelbase, mass, topSpeed, accel, grip, seats, horn, engine, weight, driver, extra) =>
  [id, { gu, en, length, width, height, wheelbase, mass, topSpeed, accel, grip, seats, horn, engine, weight, driver, ...extra }];

export const VEHICLES = Object.fromEntries([
  V('rickshaw', 'રિક્ષા', 'Auto rickshaw', 2.8, 1.42, 1.9, 2.02, 420, 22, 5.2, 0.62, 4, 'rickshaw', 'rickshaw', 22, { x: 0, y: 0.82, z: 0.36 }, { open: true }),
  V('hatch', 'નાની ગાડી', 'City hatchback', 3.7, 1.66, 1.6, 2.4, 900, 43, 6.2, 0.78, 4, 'car', 'car', 16, { x: -0.36, y: 0.62, z: 0.08 }),
  V('sedan', 'સિડાન', 'Sedan', 4.45, 1.76, 1.55, 2.65, 1200, 51, 7.2, 0.82, 5, 'car', 'car', 12, { x: -0.38, y: 0.6, z: 0.08 }),
  V('suv', 'જીપડી', 'Rural 4x4', 4.2, 1.82, 2.05, 2.55, 1700, 46, 6.4, 0.72, 7, 'car', 'diesel', 8, { x: -0.4, y: 0.95, z: 0.15 }),
  V('scooter', 'સ્કૂટર', 'Scooter', 1.85, 0.72, 1.15, 1.3, 110, 27, 5.6, 0.66, 2, 'scooter', 'scooter', 14, { x: 0, y: 0.78, z: -0.22 }, { twoWheeler: true, open: true }),
  V('bike', 'દૂધવાળાની બાઇક', 'Milk-run motorcycle', 2.05, 1.0, 1.15, 1.35, 140, 40, 7.6, 0.68, 2, 'scooter', 'bike', 10, { x: 0, y: 0.82, z: -0.14 }, { twoWheeler: true, open: true }),
  V('chakdo', 'છકડો', 'Chakdo cargo three-wheeler', 3.5, 1.65, 1.35, 2.4, 650, 19, 4.2, 0.6, 6, 'scooter', 'diesel', 6, { x: 0, y: 0.98, z: 0.62 }, { open: true }),
  V('tempo', 'ટેમ્પો', 'Small cargo pickup', 3.9, 1.62, 2.0, 2.2, 1100, 33, 4.8, 0.68, 2, 'car', 'diesel', 8, { x: -0.36, y: 1.05, z: 1.15 }),
  V('truck', 'ટ્રક', 'Painted highway truck', 7.4, 2.6, 3.5, 4.15, 9000, 29, 3.2, 0.7, 3, 'truck', 'truck', 5, { x: -0.62, y: 1.72, z: 2.55 }),
  V('bus', 'એસ.ટી. બસ', 'Intercity state bus', 9.8, 2.55, 3.45, 5.4, 9500, 29, 3, 0.72, 50, 'bus', 'bus', 3, { x: -0.7, y: 1.55, z: 3.9 }),
  V('citybus', 'સિટી બસ', 'Regina city bus', 11.0, 2.6, 3.2, 6.0, 11000, 27, 3, 0.74, 40, 'bus', 'bus', 3, { x: 0.72, y: 1.3, z: 4.55 }),
  V('police', 'પોલીસ ગાડી', 'Police SUV', 4.9, 1.98, 2.0, 2.95, 2100, 57, 8.2, 0.86, 5, 'police', 'car', 1, { x: 0.45, y: 0.85, z: 0.2 }),
  V('plow', 'બરફ ગાડી', 'Snow plow', 8.0, 3.2, 3.4, 4.1, 11000, 22, 2.8, 0.9, 2, 'truck', 'truck', 1, { x: 0.6, y: 1.9, z: 0.75 }),
]);

// ---------------------------------------------------------------- materials
function patch(mat, key, fn) { mat.onBeforeCompile = fn; mat.customProgramCacheKey = () => key; return mat; }

const BODY_MAT = patch(new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: 1 }), 'veh-body', (s) => {
  s.vertexShader = 'attribute vec2 rm;\nvarying vec2 vRm;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRm = rm;');
  s.fragmentShader = 'varying vec2 vRm;\n' + s.fragmentShader
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRm.x;')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRm.y;');
});
const GLASS_MAT = new THREE.MeshStandardMaterial({
  vertexColors: true, transparent: true, depthWrite: false, roughness: 0.06, metalness: 0.35,
  side: THREE.DoubleSide, forceSinglePass: true, envMapIntensity: 1.5,
});

function lampMaterial(uniforms) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.2 });
  return patch(m, 'veh-lamp', (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = 'attribute float lamp;\nvarying float vLamp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLamp = lamp;');
    s.fragmentShader = 'varying float vLamp;\nuniform float uLamp[7];\n' + s.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\nint li = int(vLamp + 0.5);\nfloat lk = 0.0;\nfor (int i = 0; i < 7; i++) if (i == li) lk = uLamp[i];\ntotalEmissiveRadiance += vColor.rgb * lk;');
  });
}
const HEAD = 0, TAIL = 1, INDL = 2, INDR = 3, BEACA = 4, BEACB = 5, MARK = 6;

// ---------------------------------------------------------------- geometry helpers
const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const noise = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); };
const lerp = (a, b, t) => a + (b - a) * t;
const interp = (pts, z) => {
  if (z <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (z <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (z - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0] || 1));
  return pts[pts.length - 1][1];
};
const _c = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);

// finish styles: [roughness, metalness]
const PAINT = [0.32, 0.25], PLASTIC = [0.7, 0], CHROME = [0.18, 0.95], RUBBER = [0.92, 0], SNOW = [0.85, 0], CLOTH = [0.95, 0], STEEL = [0.45, 0.7], GLOSS = [0.25, 0.1];
const BLACK = 0x15171a, DARK = 0x24272c, CHR = 0xd8dde2, SNOWC = 0xf2f6fb, INTERIOR = 0x2a2c33, SEAT = 0x6b4a3a;

// cut triangles along horizontal planes so colour bands get straight edges
function splitAtHeights(geo, ys) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  const P = g.attributes.position.array, N = g.attributes.normal.array;
  let tris = [];
  for (let i = 0; i < P.length; i += 9) tris.push([0, 3, 6].map((k) => [P[i + k], P[i + k + 1], P[i + k + 2], N[i + k], N[i + k + 1], N[i + k + 2]]));
  for (const y of ys) {
    const next = [];
    for (const t of tris) {
      const up = [], down = [];
      for (let i = 0; i < 3; i++) {
        const a = t[i], c = t[(i + 1) % 3];
        (a[1] >= y ? up : down).push(a);
        if ((a[1] - y) * (c[1] - y) < 0) { const k = (y - a[1]) / (c[1] - a[1]); const m = a.map((v, j) => v + (c[j] - v) * k); up.push(m); down.push(m); }
      }
      for (const poly of [up, down]) for (let i = 1; i + 1 < poly.length; i++) next.push([poly[0], poly[i], poly[i + 1]]);
    }
    tris = next;
  }
  const pos = [], nor = [];
  for (const t of tris) for (const v of t) { pos.push(v[0], v[1], v[2]); nor.push(v[3], v[4], v[5]); }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return out;
}

class Atlas {
  constructor(size, scale = 1) {
    this.size = size;
    this.scale = scale;
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = size;
    this.g = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 8;
    this.mat = new THREE.MeshStandardMaterial({ map: this.tex, roughness: 0.45, metalness: 0.05, alphaTest: 0.5, side: THREE.DoubleSide });
    this.regions = new Map();
    this.x = 0; this.y = 0; this.row = 0;
  }
  region(key, wm, hm, ppm, draw) {
    let r = this.regions.get(key);
    if (r) return r;
    const w = Math.min(this.size - 8, Math.max(32, Math.round(wm * ppm * this.scale)));
    const h = Math.max(32, Math.round(w * hm / wm));
    if (this.x + w + 8 > this.size) { this.x = 0; this.y += this.row; this.row = 0; }
    if (this.y + h + 8 > this.size) throw new Error('vehicle atlas full: ' + key);
    const px = this.x + 4, py = this.y + 4;
    this.x += w + 8; this.row = Math.max(this.row, h + 8);
    const g = this.g;
    g.save(); g.translate(px, py); g.beginPath(); g.rect(0, 0, w, h); g.clip();
    draw(g, w, h);
    g.restore();
    r = { u0: px / this.size, u1: (px + w) / this.size, v0: 1 - (py + h) / this.size, v1: 1 - py / this.size };
    this.regions.set(key, r);
    this.tex.needsUpdate = true;
    return r;
  }
}

class Builder {
  constructor(atlas) { this.atlas = atlas; this.b = { body: [], art: [], glass: [], lamp: [], fork: [], forkLamp: [] }; }
  _push(bucket, g) { this.b[bucket].push(g); }
  // generic vertex-coloured part. color may be hex or (centroid)->hex
  add(geo, color, fin = PAINT, bucket = 'body') {
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count, p = g.attributes.position.array;
    const col = new Float32Array(n * 3), rm = new Float32Array(n * 2);
    if (typeof color !== 'function') _c.set(color);
    for (let i = 0; i < n; i++) {
      if (typeof color === 'function' && i % 3 === 0) {
        _c.set(color((p[i * 3] + p[i * 3 + 3] + p[i * 3 + 6]) / 3, (p[i * 3 + 1] + p[i * 3 + 4] + p[i * 3 + 7]) / 3, (p[i * 3 + 2] + p[i * 3 + 5] + p[i * 3 + 8]) / 3));
      }
      col.set([_c.r, _c.g, _c.b], i * 3); rm.set(fin, i * 2);
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', g.attributes.position);
    out.setAttribute('normal', g.attributes.normal);
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.setAttribute('rm', new THREE.BufferAttribute(rm, 2));
    this._push(bucket, out);
  }
  box(w, h, d, x, y, z, color, fin, o = {}) {
    const r = Math.min(o.r ?? 0.03, w / 2.05, h / 2.05, d / 2.05);
    const g = r > 0.004 ? new RoundedBoxGeometry(w, h, d, o.seg ?? 2, r) : new THREE.BoxGeometry(w, h, d);
    if (o.rx) g.rotateX(o.rx); if (o.ry) g.rotateY(o.ry); if (o.rz) g.rotateZ(o.rz);
    g.translate(x, y, z);
    this.add(g, color, fin, o.bucket);
  }
  cyl(r1, r2, h, x, y, z, color, fin, o = {}) {
    const g = new THREE.CylinderGeometry(r1, r2, h, o.seg ?? 14, 1, !!o.open);
    if (o.axis === 'x') g.rotateZ(Math.PI / 2);
    if (o.axis === 'z') g.rotateX(Math.PI / 2);
    g.translate(x, y, z);
    this.add(g, color, fin, o.bucket);
  }
  sphere(r, x, y, z, color, fin, o = {}) {
    const g = new THREE.SphereGeometry(r, o.seg ?? 10, o.h ?? 8);
    if (o.s) g.scale(...o.s);
    g.translate(x, y, z);
    this.add(g, color, fin, o.bucket);
  }
  // straight round bar between two points
  bar(a, b, r, color, fin, o = {}) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
    const g = new THREE.CylinderGeometry(r, o.r2 ?? r, len, o.seg ?? 8, 1, false);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
    g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
    this.add(g, color, fin, o.bucket);
  }
  // flat structural panel (pillar) through four side-view points, thickness along x
  plate3(corners, t, color, fin, o) {
    const pts = [];
    for (const [x, y, z] of corners) pts.push(new THREE.Vector3(x - t / 2, y, z), new THREE.Vector3(x + t / 2, y, z));
    this.add(new ConvexGeometry(pts), color, fin, o?.bucket);
  }
  tube(pts, r, color, fin, o = {}) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', o.tension ?? 0.2);
    this.add(new THREE.TubeGeometry(curve, o.n ?? Math.max(8, pts.length * 6), r, o.seg ?? 6, false), color, fin, o.bucket);
  }
  torus(R, r, x, y, z, color, fin, o = {}) {
    const g = new THREE.TorusGeometry(R, r, 8, o.seg ?? 24, o.arc ?? Math.PI * 2);
    if (o.axis === 'x') g.rotateY(-Math.PI / 2);
    if (o.axis === 'y') g.rotateX(Math.PI / 2);
    if (o.rx) g.rotateX(o.rx);
    g.translate(x, y, z);
    this.add(g, color, fin, o.bucket);
  }
  // Lofted rounded-section body running along z. top/bot/half are [[z,v]] keys.
  loft({ z0, z1, top, bot = 0.3, half, rt = 0.12, rb = 0.06, crown = 0.02, arches = [], color, fin = PAINT, ends = 0.1, step = 0.12, x = 0, tumble = 0.02, bucket, cuts }) {
    const f = (v) => (typeof v === 'number' ? () => v : (z) => interp(v, z));
    const T = f(top), B = f(bot), H = f(half);
    const zs = new Set();
    const n = Math.max(2, Math.ceil((z1 - z0) / step));
    for (let i = 0; i <= n; i++) zs.add(+lerp(z0, z1, i / n).toFixed(4));
    for (const e of [0.015, 0.04, 0.075]) if (ends > 0 && z1 - z0 > 0.3) { zs.add(+(z0 + e).toFixed(4)); zs.add(+(z1 - e).toFixed(4)); }
    for (const v of [top, bot, half]) if (typeof v !== 'number') for (const k of v) if (k[0] > z0 && k[0] < z1) zs.add(k[0]);
    for (const [az, ar] of arches) for (let i = 0; i <= 14; i++) { const z = az - Math.cos((i / 14) * Math.PI) * ar; if (z > z0 && z < z1) zs.add(+z.toFixed(4)); }
    const list = [...zs].sort((a, b) => a - b);
    const rings = list.map((z) => {
      const d = Math.min(z - z0, z1 - z);
      const k = ends > 0 && d < ends ? (1 - Math.sqrt(Math.max(0, 1 - (1 - d / ends) ** 2))) * ends * 0.6 : 0;
      const hw = H(z) - k, yt = T(z) - k;
      let yb = B(z) + k;
      for (const [az, ar, ay] of arches) { const q = ar * ar - (z - az) ** 2; if (q > 0) yb = Math.max(yb, ay + Math.sqrt(q)); }
      yb = Math.min(yb, yt - 0.03);
      const h = yt - yb, a = Math.min(rt, h * 0.6, hw * 0.8), b = Math.min(rb, h * 0.3, hw * 0.5);
      const p = [[0, yb]];
      for (let i = 0; i <= 3; i++) { const t = (i / 3) * Math.PI / 2; p.push([hw - b + Math.sin(t) * b, yb + b - Math.cos(t) * b]); }
      p.push([hw + tumble * 0.5, lerp(yb + b, yt - a, 0.4)]);
      p.push([hw + tumble * 0.35, lerp(yb + b, yt - a, 0.75)]);
      for (let i = 0; i <= 5; i++) { const t = (i / 5) * Math.PI / 2; p.push([hw - a + Math.cos(t) * a, yt - a + Math.sin(t) * a]); }
      p.push([(hw - a) * 0.55, yt + crown * 0.7]);
      p.push([0, yt + crown]);
      const ring = p.map(([px, py]) => [px + x, py, z]);
      for (let i = p.length - 2; i > 0; i--) ring.push([-p[i][0] + x, p[i][1], z]);
      return ring;
    });
    const m = rings[0].length, pos = [], idx = [];
    for (const r of rings) for (const v of r) pos.push(...v);
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < m; i++) {
      const a = j * m + i, b = j * m + ((i + 1) % m), c = a + m, d = b + m;
      idx.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    this.add(cuts ? splitAtHeights(g, cuts) : g, color, fin, bucket);
    const cap = [];
    for (const [r, flip] of [[rings[0], true], [rings[rings.length - 1], false]]) {
      const c = r.reduce((s, v) => [s[0] + v[0] / m, s[1] + v[1] / m, v[2]], [0, 0, 0]);
      for (let i = 0; i < m; i++) { const a = r[i], b = r[(i + 1) % m]; cap.push(...c, ...(flip ? b : a), ...(flip ? a : b)); }
    }
    const cg = new THREE.BufferGeometry();
    cg.setAttribute('position', new THREE.Float32BufferAttribute(cap, 3));
    cg.computeVertexNormals();
    this.add(cuts ? splitAtHeights(cg, cuts) : cg, color, fin, bucket);
  }
  // Extruded side-view silhouette [[z,y]] across width w, bevelled.
  slab(pts, w, color, fin = PAINT, o = {}) {
    const bev = o.bevel ?? Math.min(0.03, w * 0.3);
    const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.005, w - bev * 2), bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelOffset: -bev, bevelSegments: 2 });
    g.translate(0, 0, -(w - bev * 2) / 2);
    g.rotateY(-Math.PI / 2);
    g.translate(o.x ?? 0, 0, 0);
    this.add(g, color, fin, o.bucket);
  }
  // glass pane from corners bottom-left, bottom-right, top-right, top-left, with frost creeping in
  glass(c, o = {}) {
    const N = 6, pos = [], col = [];
    const P = c.map((v) => new THREE.Vector3(...v));
    const at = (u, v) => P[0].clone().lerp(P[1], u).lerp(P[3].clone().lerp(P[2], u), v);
    const tint = new THREE.Color(o.tint ?? 0x7fa3b8), frost = new THREE.Color(0xdfeaf2), alpha = o.alpha ?? 0.3, fr = o.frost ?? 1;
    const vert = (u, v) => {
      const p = at(u, v); pos.push(p.x, p.y, p.z);
      const edge = Math.min(u, 1 - u) * 1.6 + v * 0.9;
      const f = Math.max(0, Math.min(1, (0.3 - edge + (noise(p.x * 3, p.y * 3, p.z * 3) - 0.5) * 0.16) * 3.2)) * fr;
      const cc = tint.clone().lerp(frost, f);
      col.push(cc.r, cc.g, cc.b, lerp(alpha, 0.88, f));
    };
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const u0 = i / N, u1 = (i + 1) / N, v0 = j / N, v1 = (j + 1) / N;
      for (const [u, v] of [[u0, v0], [u1, v0], [u1, v1], [u0, v0], [u1, v1], [u0, v1]]) vert(u, v);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
    g.computeVertexNormals();
    this._push('glass', g);
  }
  // painted panel; rect = atlas region
  _art(g, r) {
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, lerp(r.u0, r.u1, uv.getX(i)), lerp(r.v0, r.v1, uv.getY(i)));
    const ng = g.toNonIndexed();
    this._push('art', ng);
  }
  art(key, w, h, draw, x, y, z, o = {}) {
    const r = this.atlas.region(key, w, h, o.ppm ?? 260, draw);
    const g = new THREE.PlaneGeometry(w, h);
    if (o.rz) g.rotateZ(o.rz);
    if (o.rx) g.rotateX(o.rx);
    if (o.ry) g.rotateY(o.ry);
    g.translate(x, y, z);
    this._art(g, r);
  }
  // same painting on both sides of the vehicle
  sides(key, w, h, draw, x, y, z, o = {}) {
    this.art(key, w, h, draw, x, y, z, { ...o, ry: Math.PI / 2 });
    this.art(key, w, h, draw, -x, y, z, { ...o, ry: -Math.PI / 2 });
  }
  lamp(channel, color, x, y, z, o = {}) {
    let g;
    if (o.box) g = new RoundedBoxGeometry(o.box[0], o.box[1], o.box[2], 2, Math.min(...o.box) * 0.35);
    else { g = new THREE.SphereGeometry(o.r ?? 0.08, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); g.rotateX(Math.PI / 2); g.scale(1, 1, o.flat ?? 0.45); if (o.back) g.rotateY(Math.PI); }
    if (o.ry) g.rotateY(o.ry);
    g.translate(x, y, z);
    if (g.index) g = g.toNonIndexed();
    const n = g.attributes.position.count, col = new Float32Array(n * 3);
    _c.set(color);
    for (let i = 0; i < n; i++) col.set([_c.r, _c.g, _c.b], i * 3);
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', g.attributes.position);
    out.setAttribute('normal', g.attributes.normal);
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.setAttribute('lamp', new THREE.BufferAttribute(new Float32Array(n).fill(channel), 1));
    this._push(o.bucket ?? 'lamp', out);
  }
  // round headlamp with chrome bezel
  headlamp(x, y, z, r, o = {}) {
    const bucket = o.fork ? 'fork' : 'body';
    this.cyl(r * 1.2, r * 0.9, r * 0.9, x, y, z - r * 0.4, o.shell ?? CHR, o.shell ? PAINT : CHROME, { axis: 'z', bucket });
    this.torus(r * 1.08, r * 0.16, x, y, z + r * 0.05, CHR, CHROME, { bucket, seg: 18 });
    this.lamp(HEAD, 0xfff1c9, x, y, z + r * 0.04, { r, bucket: o.fork ? 'forkLamp' : 'lamp' });
  }
  // lumpy snow lying on a surface y(x,z)
  snow(cx, cz, w, d, yf, thick = 0.07) {
    const NX = 14, NZ = 20, pos = [], idx = [];
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const u = i / NX * 2 - 1, v = j / NZ * 2 - 1;
      const q = Math.pow(u ** 4 + v ** 4, 0.25), s = q > 0 ? Math.max(Math.abs(u), Math.abs(v)) / q : 1;
      const wob = 1 - 0.1 * noise(i * 0.7, j * 0.9, w) * (Math.max(Math.abs(u), Math.abs(v)) > 0.85 ? 1 : 0);
      const x = cx + u * s * wob * w / 2, z = cz + v * s * wob * d / 2;
      const e = Math.max(0, 1 - Math.max(Math.abs(u), Math.abs(v)) ** 6);
      const lump = 0.75 + 0.35 * Math.sin(x * 7 + z * 3.1) * Math.sin(z * 5.3 - x * 2) + 0.15 * noise(x, 0, z);
      pos.push(x, yf(x, z) - 0.012 + thick * Math.sqrt(e) * lump, z);
    }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, dd = c + 1;
      idx.push(a, c, b, b, c, dd);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    this.add(g, SNOWC, SNOW);
  }
  // string of marigolds hanging between two points
  garland(a, b, sag, n = 26, r = 0.035) {
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * sag, lerp(a[2], b[2], t)];
      const g = new THREE.IcosahedronGeometry(r * (i % 2 ? 0.95 : 1.1), 0);
      g.translate(...p);
      this.add(g, i % 6 === 3 ? 0xfff2d8 : i % 2 ? 0xff8a00 : 0xffc400, CLOTH);
      if (i % 6 === 0) this.cyl(0.001, r * 0.8, r * 2.2, p[0], p[1] - r * 1.8, p[2], 0x2e7d32, CLOTH, { seg: 5 });
    }
  }
  tassel(x, y, z, len = 0.2, color = BLACK, bead = 0xd32f2f) {
    this.bar([x, y, z], [x, y - len * 0.45, z], 0.006, color, CLOTH, { seg: 4 });
    this.sphere(len * 0.11, x, y - len * 0.48, z, bead, GLOSS, { seg: 8, h: 6 });
    this.cyl(len * 0.07, len * 0.2, len * 0.55, x, y - len * 0.8, z, color, CLOTH, { seg: 9 });
  }
  nimbu(x, y, z, s = 1) {
    this.bar([x, y, z], [x, y - 0.3 * s, z], 0.005 * s, 0x222222, CLOTH, { seg: 4 });
    this.sphere(0.052 * s, x, y - 0.17 * s, z, 0xf2e21a, GLOSS, { s: [1, 1.15, 1] });
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1, yy = y - (0.245 + i * 0.018) * s;
      this.tube([[x, yy, z], [x + side * 0.045 * s, yy - 0.008 * s, z], [x + side * 0.085 * s, yy + 0.022 * s, z]], 0.011 * s, i % 5 === 0 ? 0xc62828 : 0x3f9b23, GLOSS, { n: 6, seg: 5 });
    }
    this.sphere(0.018 * s, x, y - 0.37 * s, z, BLACK, CLOTH);
  }
  mudflap(x, y, z, w = 0.3, h = 0.3) { this.box(w, h, 0.025, x, y, z, BLACK, RUBBER, { r: 0.008 }); this.box(w * 0.9, 0.05, 0.035, x, y - h * 0.4, z, 0x9aa3ab, SNOW, { r: 0.012 }); }
  mirror(x, y, z, s, color, o = {}) {
    const bucket = o.bucket;
    this.bar([x, y - 0.04, z], [x + s * 0.13, y, z - 0.02], 0.014, BLACK, PLASTIC, { bucket });
    this.box(0.14 * (o.k ?? 1), 0.13 * (o.tall ?? 1) * (o.k ?? 1), 0.075, x + s * 0.16, y + 0.03, z - 0.02, color, PAINT, { r: 0.035, bucket });
    this.box(0.11 * (o.k ?? 1), 0.1 * (o.tall ?? 1) * (o.k ?? 1), 0.012, x + s * 0.16, y + 0.03, z - 0.062, CHR, CHROME, { r: 0.006, bucket });
  }
  wiper(x, y, z, len, rake, o = {}) {
    const dx = len * 0.78, dy = len * 0.5;
    this.bar([x, y, z + 0.025], [x + dx, y + dy, z - dy * rake + 0.025], 0.008, BLACK, PLASTIC, o);
    this.bar([x + dx * 0.35, y + dy * 0.7, z - dy * 0.7 * rake + 0.03], [x + dx * 1.15, y + dy * 0.85, z - dy * 0.85 * rake + 0.03], 0.011, BLACK, RUBBER, o);
  }
  seat(x, y, z, w, color = SEAT, back = 0.6) {
    this.box(w, 0.14, 0.48, x, y, z, color, CLOTH, { r: 0.06 });
    this.box(w, back, 0.13, x, y + back / 2 + 0.02, z - 0.24, color, CLOTH, { r: 0.06, rx: -0.14 });
    this.box(w * 0.5, 0.17, 0.1, x, y + back + 0.13, z - 0.3, color, CLOTH, { r: 0.045 });
  }
  steering(x, y, z, r = 0.18) {
    this.torus(r, 0.022, x, y, z, BLACK, PLASTIC, { rx: -0.45 });
    this.bar([x - r, y, z], [x + r, y, z], 0.014, BLACK, PLASTIC);
    this.bar([x, y, z], [x, y - 0.18, z + 0.2], 0.03, BLACK, PLASTIC);
  }
}

// ---------------------------------------------------------------- wheels
const wheelCache = new Map();
function wheelGeometry(radius, width, style, side) {
  const key = [radius, width, style, side].join();
  if (wheelCache.has(key)) return wheelCache.get(key);
  const b = new Builder(null);
  const R = radius, w = width, bikeLike = style === 'spoke';
  const rimR = R * (bikeLike ? 0.73 : style === 'alloy' ? 0.66 : 0.58);
  const dual = style === 'dual';
  const tyre = (cx, tw) => {
    const prof = [[rimR, -tw * 0.36], [rimR + (R - rimR) * 0.3, -tw * 0.5], [R * 0.9, -tw * 0.49], [R * 0.962, -tw * 0.4], [R * 0.975, -tw * 0.2], [R * 0.975, tw * 0.2], [R * 0.962, tw * 0.4], [R * 0.9, tw * 0.49], [rimR + (R - rimR) * 0.3, tw * 0.5], [rimR, tw * 0.36]];
    const g = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 36);
    g.rotateZ(-Math.PI / 2); g.translate(cx, 0, 0);
    b.add(g, 0x17181a, RUBBER);
    b.torus(R * 0.82, R * 0.012, cx + tw * 0.502 * side, 0, 0, 0x2b2d30, RUBBER, { axis: 'x' });
    const n = Math.round(R * 70), circ = (2 * Math.PI * R) / n;
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
      const a = ((i + (s > 0 ? 0.5 : 0)) / n) * Math.PI * 2;
      const t = new THREE.BoxGeometry(tw * (bikeLike ? 0.26 : 0.36), R * 0.035, circ * 0.55);
      t.rotateY(s * 0.35); t.translate(0, R * 0.978, 0); t.rotateX(a); t.translate(cx + s * tw * 0.21, 0, 0);
      b.add(t, 0x101113, RUBBER);
    }
  };
  if (dual) { tyre(-side * width * 0.52, w); tyre(side * width * 0.52, w); } else tyre(0, w);
  const face = side * (dual ? width * 0.9 : width * 0.3);
  if (bikeLike) {
    b.torus(rimR * 0.97, R * 0.035, 0, 0, 0, CHR, CHROME, { axis: 'x', seg: 36 });
    b.cyl(R * 0.16, R * 0.16, w * 1.3, 0, 0, 0, STEELC, STEEL, { axis: 'x' });
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, s = i % 2 ? 1 : -1; b.bar([s * w * 0.4, Math.cos(a + 0.5) * R * 0.14, Math.sin(a + 0.5) * R * 0.14], [0, Math.cos(a) * rimR * 0.96, Math.sin(a) * rimR * 0.96], 0.0055, CHR, CHROME, { seg: 4 }); }
  } else {
    const barrel = new THREE.CylinderGeometry(rimR, rimR, w * (dual ? 2 : 0.76), 28, 1, true);
    barrel.rotateZ(Math.PI / 2); b.add(barrel, 0x8b9096, STEEL);
    b.cyl(rimR * 0.98, rimR * 0.98, 0.02, face - side * w * 0.14, 0, 0, style === 'alloy' ? 0x35383d : 0xb9bec4, STEEL, { axis: 'x', seg: 28 });
    b.torus(rimR * 0.95, rimR * 0.085, face, 0, 0, CHR, CHROME, { axis: 'x', seg: 30 });
    if (style === 'alloy') {
      for (let i = 0; i < 5; i++) {
        const a = i / 5 * Math.PI * 2;
        for (const off of [-0.13, 0.13]) b.bar([face, Math.cos(a) * rimR * 0.15, Math.sin(a) * rimR * 0.15], [face - side * 0.012, Math.cos(a + off) * rimR * 0.93, Math.sin(a + off) * rimR * 0.93], rimR * 0.072, CHR, [0.3, 0.85], { seg: 6 });
      }
    } else {
      const holes = style === 'hubcap' ? 8 : 6;
      for (let i = 0; i < holes; i++) { const a = i / holes * Math.PI * 2; b.cyl(rimR * 0.14, rimR * 0.14, 0.02, face - side * w * 0.11, Math.cos(a) * rimR * 0.63, Math.sin(a) * rimR * 0.63, BLACK, PLASTIC, { axis: 'x', seg: 10 }); }
    }
    b.cyl(rimR * 0.26, rimR * 0.26, w * 0.2, face - side * w * 0.04, 0, 0, style === 'dual' || style === 'steelRed' ? 0xc62828 : CHR, style === 'dual' || style === 'steelRed' ? PAINT : CHROME, { axis: 'x' });
    b.sphere(rimR * 0.17, face + side * w * 0.06, 0, 0, style === 'dual' ? 0xffc107 : CHR, CHROME, { s: [0.6, 1, 1] });
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.3; b.cyl(rimR * 0.04, rimR * 0.04, w * 0.14, face + side * 0.01, Math.cos(a) * rimR * 0.36, Math.sin(a) * rimR * 0.36, STEELC, STEEL, { axis: 'x', seg: 6 }); }
  }
  const geo = mergeGeometries(b.b.body);
  wheelCache.set(key, geo);
  return geo;
}
const STEELC = 0x9aa0a6;

// ---------------------------------------------------------------- folk-art painting (all original)
const FONT = '"Baloo Bhai 2", sans-serif';
function text(g, str, x, y, size, fill, o = {}) {
  g.font = `${o.w ?? 800} ${size}px ${FONT}`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const maxW = o.max ?? 1e5, m = g.measureText(str).width;
  g.save(); g.translate(x, y); if (m > maxW) g.scale(maxW / m, 1);
  if (o.stroke) { g.lineWidth = o.lw ?? size * 0.2; g.strokeStyle = o.stroke; g.lineJoin = 'round'; g.strokeText(str, 0, 0); }
  g.fillStyle = fill; g.fillText(str, 0, 0); g.restore();
}
const fill = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const dot = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
function petal(g, x, y, a, len, wid, c) {
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0);
  g.quadraticCurveTo(len * 0.5, -wid, len, 0); g.quadraticCurveTo(len * 0.5, wid, 0, 0); g.fill(); g.restore();
}
function flower(g, x, y, r, c1 = '#e91e63', c2 = '#ffeb3b') {
  for (let i = 0; i < 4; i++) petal(g, x, y, i * Math.PI / 2 + Math.PI / 4, r * 1.35, r * 0.42, '#1b8a3c');
  for (let i = 0; i < 8; i++) petal(g, x, y, i * Math.PI / 4, r, r * 0.45, c1);
  for (let i = 0; i < 8; i++) petal(g, x, y, i * Math.PI / 4 + 0.39, r * 0.62, r * 0.26, '#fff8e1');
  dot(g, c2, x, y, r * 0.3); dot(g, '#b71c1c', x, y, r * 0.12);
}
function lotus(g, x, y, r) {
  for (const [a, l] of [[-2.75, 0.75], [-0.39, 0.75], [-2.3, 0.95], [-0.84, 0.95], [-1.57, 1.15]]) petal(g, x, y, a, r * l, r * 0.34, '#ec407a');
  for (const a of [-2.0, -1.14, -1.57]) petal(g, x, y, a, r * 0.75, r * 0.2, '#f8bbd0');
  petal(g, x, y, 0.25, r, r * 0.25, '#2e7d32'); petal(g, x, y, Math.PI - 0.25, r, r * 0.25, '#2e7d32');
}
function peacock(g, x, y, s, flip = 1) {
  g.save(); g.translate(x, y); g.scale(flip * s / 100, s / 100);
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.99 + i * 0.205;
    petal(g, -8, 12, a, 92, 17, i % 2 ? '#00897b' : '#2e7d32');
    const ex = -8 + Math.cos(a) * 74, ey = 12 + Math.sin(a) * 74;
    dot(g, '#ffd54f', ex, ey, 9); dot(g, '#1565c0', ex, ey, 6); dot(g, '#0b1f4d', ex, ey, 2.8);
  }
  g.fillStyle = '#1558b0'; g.beginPath(); g.ellipse(6, 20, 27, 18, -0.35, 0, 7); g.fill();
  g.strokeStyle = '#1558b0'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(20, 14); g.bezierCurveTo(46, 0, 18, -22, 38, -36); g.stroke();
  dot(g, '#1558b0', 40, -38, 10); dot(g, '#fff', 43, -40, 3.4); dot(g, '#000', 44, -40, 1.7);
  petal(g, 48, -37, 0.25, 17, 5, '#ffb300');
  g.strokeStyle = '#ffd54f'; g.lineWidth = 2.5;
  for (const [a, b] of [[30, -62], [40, -64], [50, -60]]) { g.beginPath(); g.moveTo(39, -46); g.lineTo(a, b); g.stroke(); dot(g, '#1e88e5', a, b, 3.5); }
  for (let i = 0; i < 3; i++) petal(g, -6 + i * 7, 18 + i * 2, 2.6, 26, 7, ['#26c6da', '#ffca28', '#ef5350'][i]);
  g.strokeStyle = '#ff8f00'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(6, 36); g.lineTo(4, 54); g.moveTo(18, 34); g.lineTo(21, 54); g.stroke();
  g.restore();
}
function eye(g, x, y, w) {
  const h = w * 0.34;
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x, y - h * 1.5, x + w / 2, y); g.quadraticCurveTo(x, y + h * 1.2, x - w / 2, y); g.fill();
  g.lineWidth = w * 0.06; g.strokeStyle = '#111'; g.stroke();
  dot(g, '#1565c0', x, y - h * 0.05, h * 0.62); dot(g, '#000', x, y - h * 0.05, h * 0.34); dot(g, '#fff', x + h * 0.16, y - h * 0.22, h * 0.13);
  g.strokeStyle = '#111'; g.lineWidth = w * 0.07; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x - w * 0.55, y - h * 0.75); g.quadraticCurveTo(x, y - h * 2.1, x + w * 0.55, y - h * 0.75); g.stroke();
}
function border(g, w, h, t, a = '#ffca28', b = '#c62828') {
  for (const [x, y, ww, hh, vert] of [[0, 0, w, t, 0], [0, h - t, w, t, 0], [0, 0, t, h, 1], [w - t, 0, t, h, 1]]) {
    fill(g, b, x, y, ww, hh);
    const n = Math.max(1, Math.round((vert ? hh : ww) / t));
    for (let i = 0; i < n; i++) {
      const cx = vert ? x + t / 2 : x + (i + 0.5) * ww / n, cy = vert ? y + (i + 0.5) * hh / n : y + t / 2;
      g.fillStyle = a; g.beginPath(); g.moveTo(cx, cy - t * 0.38); g.lineTo(cx + t * 0.38, cy); g.lineTo(cx, cy + t * 0.38); g.lineTo(cx - t * 0.38, cy); g.fill();
      dot(g, i % 2 ? '#2e7d32' : '#1565c0', cx, cy, t * 0.13);
    }
  }
}
function scallop(g, w, y, r, c, down = 1) { g.fillStyle = c; for (let x = r; x < w + r; x += r * 2) { g.beginPath(); g.arc(x, y, r, 0, Math.PI, down < 0); g.fill(); } }
function plate(commercial, num) {
  return (g, w, h) => {
    fill(g, commercial ? '#ffd21f' : '#f4f4f0', 0, 0, w, h);
    g.strokeStyle = '#111'; g.lineWidth = h * 0.05; g.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88);
    text(g, 'GJ-06', w / 2, h * 0.32, h * 0.42, '#111', { max: w * 0.86 });
    text(g, num, w / 2, h * 0.73, h * 0.42, '#111', { max: w * 0.86 });
  };
}
const NUMS = ['AB 4207', 'CH 7007', 'DJ 1111', 'GH 0786', 'KT 5056', 'MN 9090'];
const SLOGANS = [
  ['ઠંડી ભલે, ચા ગરમ', 'ધીરે ચલાવો, ઘરે ફાફડા ઠરે છે'], ['બરફમાં પણ બરોડા', 'મમ્મીના આશીર્વાદ, હીટરનો સાથ'],
  ['ઉતાવળ ના કર, આગળ બરફ છે', 'જોજે ભાઈ, લપસી ના જતો'], ['સેવ ઉસળ મારી શક્તિ', 'હપ્તા ભરું છું, હૉર્ન ના મારો'],
];

// ---------------------------------------------------------------- shared vehicle parts
const lampsTail = (b, x, y, z, w, h) => {
  for (const s of [-1, 1]) {
    b.box(w + 0.03, h * 2.1 + 0.03, 0.05, s * x, y, z + 0.015, BLACK, PLASTIC, { r: 0.012 });
    b.lamp(TAIL, 0xe01818, s * x, y + h * 0.27, z - 0.01, { box: [w, h * 1.45, 0.045] });
    b.lamp(s > 0 ? INDL : INDR, 0xff8c00, s * x, y - h * 0.77, z - 0.01, { box: [w, h * 0.5, 0.045] });
  }
};
const indicatorsFront = (b, x, y, z, w = 0.1, h = 0.06, bucket) => { for (const s of [-1, 1]) b.lamp(s > 0 ? INDL : INDR, 0xff9a10, s * x, y, z, { box: [w, h, 0.05], bucket }); };
const plateBoth = (b, seed, commercial, fz, fy, rz, ry, w = 0.42) => {
  const num = NUMS[seed % NUMS.length], d = plate(commercial, num);
  b.art('plate', w, w * 0.42, d, 0, fy, fz, { ppm: 400 });
  b.art('plate', w, w * 0.42, d, 0, ry, rz, { ry: Math.PI, ppm: 400 });
};

// ---------------------------------------------------------------- cars
function car(b, o) {
  const { L, W, wr, fz, rz, belt, roof, hood, boot, zA, zR1, zR0, zC, color, seed } = o;
  const h = W / 2, clear = o.clear ?? 0.22;
  const roofColor = o.roofColor ?? color;
  const interiorTop = (x, y, z) => (y > belt - 0.02 && z < zA - 0.02 && z > zC + 0.02 && Math.abs(x) < h - 0.13 ? INTERIOR : y < clear + 0.1 ? DARK : o.paint ? o.paint(x, y, z) : color);
  b.loft({
    z0: -L / 2, z1: L / 2,
    top: [[-L / 2, boot - 0.1], [-L / 2 + 0.14, boot], [zC, belt], [zA, belt], [zA + 0.12, hood + 0.03], [L / 2 - 0.3, hood - 0.07], [L / 2, hood - 0.2]],
    bot: [[-L / 2, clear + 0.14], [-L / 2 + 0.35, clear], [L / 2 - 0.35, clear], [L / 2, clear + 0.1]],
    half: [[-L / 2, h * 0.86], [-L / 2 + 0.45, h * 0.99], [0, h], [L / 2 - 0.6, h * 0.98], [L / 2, h * 0.78]],
    rt: o.rt ?? 0.14, rb: 0.08, ends: 0.16, arches: [[fz, wr + 0.07, wr], [rz, wr + 0.07, wr]], color: interiorTop, tumble: 0.03,
  });
  // arch trims and dark inner wells
  for (const s of [-1, 1]) for (const z of [fz, rz]) {
    b.torus(wr + 0.085, 0.035, s * (h - 0.008), wr, z, BLACK, PLASTIC, { axis: 'x', arc: Math.PI, seg: 20 });
    b.box(0.05, wr * 0.9, wr * 1.9, s * (h - 0.42), wr * 1.45, z, BLACK, PLASTIC);
  }
  // sills
  for (const s of [-1, 1]) b.box(0.1, 0.13, fz - rz - 2 * (wr + 0.08), s * (h - 0.05), clear + 0.07, (fz + rz) / 2, DARK, PLASTIC, { r: 0.045 });
  // greenhouse
  const hr = h - (o.tumble ?? 0.2), hb = h - 0.07;
  b.loft({
    z0: zR0 - 0.1, z1: zR1 + 0.07, step: 0.14,
    top: [[zR0, roof - 0.04], [(zR0 + zR1) / 2, roof], [zR1, roof - 0.04]], bot: roof - 0.115, half: hr + 0.045, rt: 0.09, rb: 0.02, crown: 0.025, color: roofColor,
  });
  const ry = roof - 0.08, by = belt - 0.01;
  const bz = o.bz ?? (zA + zC) / 2;
  const bzR = lerp(zR0, zR1, (bz - zC) / (zA - zC));
  for (const s of [-1, 1]) {
    const pc = o.pillar ?? color, xb = s * (hb + 0.005), xr = s * hr, cw = o.cPillar ?? 0.17;
    b.plate3([[xb, by, zA + 0.03], [xb, by, zA - 0.055], [xr, ry, zR1 - 0.04], [xr, ry, zR1 + 0.035]], 0.05, pc, PAINT);
    b.plate3([[xb, by, zC - 0.02], [xb, by, zC + cw], [xr, ry, zR0 + cw * 0.8], [xr, ry, zR0 - 0.04]], 0.06, pc, PAINT);
    b.bar([s * hb, by, bz], [s * hr, ry, bzR], 0.04, BLACK, GLOSS);
    // belt trim, side glass
    b.bar([s * (hb + 0.015), by + 0.01, zC], [s * (hb + 0.015), by + 0.01, zA], 0.018, BLACK, PLASTIC);
    const x0 = s * (hb - 0.012), x1 = s * (hr - 0.012);
    b.glass([[x0, by, bz + 0.03], [x0, by, zA - 0.06], [x1, ry, zR1 - 0.04], [x1, ry, bzR + 0.03]], { frost: 0.8 });
    b.glass([[x0, by, zC + 0.07], [x0, by, bz - 0.03], [x1, ry, bzR - 0.03], [x1, ry, zR0 + 0.1]], { frost: 0.8 });
    // door seams, handles, side moulding
    const sx = s * (h + 0.022);
    for (const z of [zA - 0.02, bz, zC + 0.22]) b.bar([sx - s * 0.008, clear + 0.16, z], [sx - s * 0.02, belt - 0.09, z], 0.006, BLACK, PLASTIC, { seg: 4 });
    for (const z of [bz + 0.13, zC + 0.36]) b.box(0.03, 0.035, 0.15, sx, belt - 0.13, z, o.chromeHandles ? CHR : BLACK, o.chromeHandles ? CHROME : PLASTIC, { r: 0.012 });
    b.box(0.035, 0.06, fz - rz - 2 * wr - 0.3, sx - s * 0.004, clear + 0.3, (fz + rz) / 2, BLACK, PLASTIC, { r: 0.015 });
    b.mirror(s * (hb + 0.02), belt + 0.06, zA - 0.1, s, color);
  }
  // windscreen and rear window
  b.glass([[hb - 0.03, by, zA + 0.01], [-hb + 0.03, by, zA + 0.01], [-hr + 0.03, ry, zR1 + 0.01], [hr - 0.03, ry, zR1 + 0.01]], { frost: 1 });
  b.glass([[-hb + 0.06, by, zC - 0.01], [hb - 0.06, by, zC - 0.01], [hr - 0.04, ry, zR0 - 0.01], [-hr + 0.04, ry, zR0 - 0.01]], { frost: 1.25 });
  const rake = (zA - zR1) / (ry - by);
  b.wiper(0.04, by + 0.015, zA, 0.46, rake); b.wiper(-0.55, by + 0.015, zA, 0.46, rake);
  // interior
  b.box(2 * hb - 0.1, 0.13, 0.3, 0, belt + 0.01, zA - 0.2, INTERIOR, PLASTIC, { r: 0.05 });
  b.steering(-h * 0.42, belt + 0.09, zA - 0.4, 0.165);
  const seatZ = bz + 0.3;
  for (const s of [-1, 1]) b.seat(s * h * 0.42, belt - 0.28, seatZ, h * 0.62);
  b.seat(0, belt - 0.28, Math.max(zC + 0.45, seatZ - 0.82), W * 0.7, SEAT, 0.52);
  b.box(0.1, 0.05, 0.04, 0, ry - 0.08, zR1 - 0.02, BLACK, PLASTIC);
  b.tassel(0, ry - 0.1, zR1 - 0.02, 0.13, 0xff6f00, 0xffd600);
  // snow
  b.snow(0, (zR0 + zR1) / 2, hr * 1.95, zR1 - zR0 + 0.02, (x) => roof + 0.022 - 0.045 * (x / hr) ** 4, 0.09);
  if (zC + L / 2 > 0.45) b.snow(0, (-L / 2 + zC) / 2 - 0.01, o.bootSnowW ?? W * 0.6, zC + L / 2 - 0.2, () => boot + 0.005, 0.05);
  // mud flaps, exhaust
  for (const s of [-1, 1]) for (const z of [fz, rz]) b.mudflap(s * (h - 0.16), clear + 0.04, z - wr - 0.09, 0.24, 0.22);
  b.cyl(0.04, 0.04, 0.18, -h * 0.55, clear + 0.02, -L / 2 + 0.06, STEELC, STEEL, { axis: 'z' });
  b.bar([0.3, roof, zR0 + 0.25], [0.3, roof + 0.3, zR0 + 0.02], 0.006, BLACK, PLASTIC);
}

function frontEnd(b, o) {
  const { L, W, hood, clear } = o, h = W / 2, z = L / 2;
  // bumpers
  for (const s of [1, -1]) {
    b.box(W * (s > 0 ? 0.8 : 0.86), 0.2, 0.16, 0, clear + 0.19, s * (z - 0.06), o.bumper ?? DARK, PLASTIC, { r: 0.075, seg: 3 });
    b.box(W * 0.6, 0.035, 0.03, 0, clear + 0.22, s * (z + 0.022), CHR, CHROME, { r: 0.012 });
  }
  const gy = hood - 0.27, gw = o.gw ?? W * 0.4;
  b.box(gw, 0.17, 0.08, 0, gy, z - 0.035, BLACK, PLASTIC, { r: 0.035 });
  for (let i = 0; i < 3; i++) b.box(gw * 0.92, 0.014, 0.02, 0, gy - 0.045 + i * 0.045, z + 0.008, CHR, CHROME, { r: 0.006 });
  b.sphere(0.04, 0, gy, z + 0.018, 0xff9933, CHROME, { s: [1, 1, 0.4] });
  for (const s of [-1, 1]) {
    b.box(0.3, 0.17, 0.07, s * (h * 0.57), hood - 0.25, z - 0.055, BLACK, PLASTIC, { r: 0.05, ry: s * 0.22 });
    b.lamp(HEAD, 0xfff1c9, s * (h * 0.55), hood - 0.248, z - 0.012, { box: [0.21, 0.12, 0.05], ry: s * 0.22 });
    b.lamp(s > 0 ? INDL : INDR, 0xff9a10, s * (h * 0.72), hood - 0.248, z - 0.042, { box: [0.06, 0.11, 0.05], ry: s * 0.3 });
    b.lamp(HEAD, 0xd8e4ff, s * (h * 0.56), clear + 0.17, z + 0.016, { r: 0.045 });
  }
}

const CAR_COLORS = [0xc62828, 0xf5f5f0, 0x1e4fa8, 0x8f979e, 0x6d1b3a, 0x00695c, 0xd98e04, 0x2d3138];

function hatch(b, c, seed) {
  const o = { L: 3.7, W: 1.66, wr: 0.31, fz: 1.2, rz: -1.2, belt: 0.99, roof: 1.55, hood: 0.92, boot: 1.0, zA: 0.78, zR1: 0.22, zR0: -1.42, zC: -1.7, color: c, bz: -0.34, clear: 0.2, bootSnowW: 1 };
  car(b, o); frontEnd(b, o);
  lampsTail(b, 0.63, 0.82, -1.85, 0.15, 0.13);
  plateBoth(b, seed, false, 1.91, 0.4, -1.874, 0.64);
  b.art('slogan', 0.8, 0.14, (g, w, h) => { text(g, SLOGANS[seed % 4][0], w / 2, h / 2, h * 0.75, '#fff', { stroke: '#b71c1c', max: w * 0.96 }); }, 0, 0.82, -1.865, { ry: Math.PI });
  return { wheels: [o.fz, o.rz, o.wr, 0.19, 'hubcap', 0.71] };
}
function sedan(b, c, seed) {
  const o = { L: 4.45, W: 1.76, wr: 0.32, fz: 1.4, rz: -1.25, belt: 0.96, roof: 1.5, hood: 0.88, boot: 1.0, zA: 0.82, zR1: 0.16, zR0: -0.9, zC: -1.45, color: c, clear: 0.19, chromeHandles: true, bootSnowW: 1.2 };
  car(b, o); frontEnd(b, o);
  lampsTail(b, 0.62, 0.79, -2.225, 0.24, 0.1);
  b.box(1.0, 0.035, 0.03, 0, 0.93, -2.245, CHR, CHROME, { r: 0.012 });
  plateBoth(b, seed, false, 2.285, 0.39, -2.248, 0.74);
  return { wheels: [o.fz, o.rz, o.wr, 0.2, 'alloy', 0.76] };
}
function suv(b, c, seed) {
  const h = 0.91, wr = 0.41, fz = 1.34, rz = -1.21;
  // boxy 4x4: separate bonnet, flared guards, upright cabin
  const o = { L: 4.0, W: 1.7, wr, fz, rz, belt: 1.3, roof: 1.98, hood: 1.18, boot: 1.3, zA: 0.6, zR1: 0.45, zR0: -1.85, zC: -1.9, color: c, roofColor: 0xede8dc, pillar: c, clear: 0.42, rt: 0.07, tumble: 0.13, bz: -0.55, cPillar: 0.07, bootSnowW: 1 };
  car(b, o);
  for (const s of [-1, 1]) {
    for (const z of [fz, rz]) {
      const path = [];
      for (let i = 0; i <= 6; i++) { const a = Math.PI * (0.06 + 0.88 * i / 6); path.push([s * (h - 0.06), wr + Math.sin(a) * (wr + 0.12), z + Math.cos(a) * (wr + 0.14)]); }
      b.tube(path, 0.075, c, PAINT, { seg: 8, n: 18 });
    }
    b.box(0.22, 0.05, 1.5, s * (h - 0.06), 0.45, 0.06, 0x555a60, STEEL, { r: 0.02 });
    b.headlamp(s * 0.56, 0.99, 2.02, 0.105);
    b.lamp(s > 0 ? INDL : INDR, 0xff9a10, s * 0.62, 0.8, 2.03, { box: [0.13, 0.06, 0.05] });
  }
  b.box(0.66, 0.36, 0.06, 0, 0.93, 1.99, BLACK, PLASTIC, { r: 0.02 });
  for (let i = -3; i <= 3; i++) b.box(0.04, 0.31, 0.04, i * 0.088, 0.93, 2.025, CHR, CHROME, { r: 0.015 });
  b.box(1.78, 0.17, 0.2, 0, 0.6, 2.03, DARK, STEEL, { r: 0.05 });
  b.box(1.72, 0.17, 0.16, 0, 0.6, -2.03, DARK, STEEL, { r: 0.05 });
  // bull bar
  b.tube([[-0.62, 0.55, 2.08], [-0.6, 1.0, 2.14], [0, 1.08, 2.16], [0.6, 1.0, 2.14], [0.62, 0.55, 2.08]], 0.028, CHR, CHROME);
  // spare wheel on the tail door
  b.torus(0.27, 0.1, 0.34, 1.08, -2.1, 0x17181a, RUBBER);
  b.cyl(0.19, 0.19, 0.11, 0.34, 1.08, -2.09, STEELC, STEEL, { axis: 'z' });
  lampsTail(b, 0.73, 0.96, -2.012, 0.12, 0.14);
  // roof rack with tied luggage
  for (const s of [-1, 1]) { b.bar([s * 0.68, 2.09, -1.75], [s * 0.68, 2.09, 0.25], 0.022, BLACK, STEEL); for (const z of [-1.7, -0.75, 0.2]) b.bar([s * 0.68, 1.97, z], [s * 0.68, 2.09, z], 0.018, BLACK, STEEL); }
  for (const z of [-1.7, -0.75, 0.2]) b.bar([-0.68, 2.09, z], [0.68, 2.09, z], 0.018, BLACK, STEEL);
  b.box(0.62, 0.26, 0.55, -0.22, 2.24, -1.25, 0x7b4b2a, CLOTH, { r: 0.08 });
  b.box(0.5, 0.2, 0.45, 0.33, 2.21, -0.75, 0x2e5d8f, CLOTH, { r: 0.08 });
  b.snow(-0.22, -1.25, 0.56, 0.5, () => 2.365, 0.06); b.snow(0.33, -0.75, 0.45, 0.4, () => 2.305, 0.05);
  b.art('door', 0.6, 0.34, (g, w, hh) => {
    lotus(g, w / 2, hh * 0.62, hh * 0.46);
    text(g, 'જય બરોડા', w / 2, hh * 0.82, hh * 0.24, '#fff', { stroke: '#8e1b1b', max: w * 0.95 });
  }, h - 0.014, 0.98, 0.06, { ry: Math.PI / 2 });
  b.art('door', 0.6, 0.34, () => {}, -h + 0.014, 0.98, 0.06, { ry: -Math.PI / 2 });
  b.art('rear', 0.66, 0.3, (g, w, hh) => {
    text(g, 'ગામ મારું,', w / 2, hh * 0.3, hh * 0.4, '#ffd54f', { stroke: '#4a1010', max: w * 0.96 });
    text(g, 'ગાડી મારી', w / 2, hh * 0.73, hh * 0.4, '#fff', { stroke: '#4a1010', max: w * 0.96 });
  }, -0.3, 1.04, -2.018, { ry: Math.PI });
  plateBoth(b, seed, false, 2.142, 0.6, -2.12, 0.6);
  return { wheels: [fz, rz, wr, 0.27, 'hubcap', 0.76] };
}
function police(b, c, seed) {
  const base = 0xf2f4f6, navy = 0x14213d;
  const o = {
    L: 4.9, W: 1.98, wr: 0.39, fz: 1.55, rz: -1.4, belt: 1.19, roof: 1.83, hood: 1.11, boot: 1.24, zA: 0.92, zR1: 0.32, zR0: -2.05, zC: -2.3, color: base, clear: 0.3, bz: -0.42, bootSnowW: 1.2, gw: 0.86,
    paint: () => navy, pillar: navy, roofColor: base,
  };
  car(b, o); frontEnd(b, o);
  // push bar
  for (const s of [-1, 1]) b.bar([s * 0.42, 0.5, 2.5], [s * 0.42, 1.0, 2.53], 0.035, BLACK, STEEL);
  for (const y of [0.72, 0.98]) b.bar([-0.55, y, 2.53], [0.55, y, 2.53], 0.03, BLACK, STEEL);
  // light bar
  b.box(1.3, 0.06, 0.34, 0, 1.92, -0.2, BLACK, PLASTIC, { r: 0.025 });
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) b.lamp(s > 0 ? BEACA : BEACB, s > 0 ? 0xd60000 : 0x0a30ff, s * (0.14 + i * 0.2), 1.995, -0.2, { box: [0.18, 0.1, 0.3] });
  b.box(0.08, 0.1, 0.31, 0, 1.99, -0.2, CHR, CHROME);
  b.cyl(0.07, 0.07, 0.1, 0.92, 1.33, 0.82, CHR, CHROME, { axis: 'z' });
  lampsTail(b, 0.72, 0.99, -2.447, 0.2, 0.13);
  const door = (g, w, h) => {
    fill(g, '#14213d', 0, h * 0.78, w, h * 0.1); fill(g, '#c9a227', 0, h * 0.89, w, h * 0.05);
    text(g, 'રેજાઈના પોલીસ', w / 2, h * 0.34, h * 0.38, '#14213d', { max: w * 0.95 });
    text(g, 'CALM · WARM · HONEST', w / 2, h * 0.66, h * 0.15, '#8a1c1c', { w: 700, max: w * 0.9 });
  };
  for (const s of [-1, 1]) b.box(0.035, 0.72, 1.82, s * 1.0, 0.8, -0.02, base, PAINT, { r: 0.015 });
  for (const s of [-1, 1]) for (const z of [0.55, -0.62]) b.box(0.03, 0.04, 0.16, s * 1.022, 1.08, z, BLACK, PLASTIC, { r: 0.012 });
  b.sides('door', 1.6, 0.5, door, 1.022, 0.78, -0.02);
  b.art('rear', 1.1, 0.2, (g, w, h) => text(g, 'રેજાઈના પોલીસ', w / 2, h / 2, h * 0.75, '#fff', { max: w * 0.96 }), 0, 1.14, -2.456, { ry: Math.PI });
  b.art('hoodt', 0.3, 0.09, (g, w, h) => { fill(g, '#14213d', 0, 0, w, h); text(g, '૧૧૨', w / 2, h / 2, h * 0.8, '#fff'); }, 0.55, 0.72, -2.458, { ry: Math.PI });
  plateBoth(b, seed, false, 2.575, 0.5, -2.474, 0.72);
  return { wheels: [o.fz, o.rz, o.wr, 0.26, 'steel', 0.84] };
}

// ---------------------------------------------------------------- auto rickshaw
function rickshaw(b, c, seed) {
  const green = c, yellow = 0xffc414, trim = 0xc62828;
  const wr = 0.23, fz = 1.08, rz = -0.94;
  const slog = SLOGANS[seed % 4];
  // rear tub with wheel arches
  b.loft({ z0: -1.38, z1: -0.56, top: 0.93, bot: 0.3, half: [[-1.38, 0.62], [-1.1, 0.68], [-0.56, 0.68]], rt: 0.09, rb: 0.08, arches: [[rz, 0.3, wr]], color: (x, y) => (y > 0.83 ? yellow : green), cuts: [0.83], ends: 0.1 });
  // floor pan and side sills
  b.box(1.22, 0.1, 1.55, 0, 0.32, 0.14, DARK, STEEL, { r: 0.03 });
  for (const s of [-1, 1]) {
    b.slab([[-0.58, 0.27], [0.72, 0.27], [0.84, 0.44], [0.55, 0.47], [0.2, 0.4], [-0.3, 0.42], [-0.45, 0.72], [-0.58, 0.74]], 0.06, green, PAINT, { x: s * 0.64 });
    b.torus(wr + 0.085, 0.035, s * 0.69, wr, rz, BLACK, PLASTIC, { axis: 'x', arc: Math.PI });
    b.box(0.04, 0.3, 0.6, s * 0.34, 0.42, rz, BLACK, PLASTIC);
    b.mudflap(s * 0.56, 0.2, rz - 0.34, 0.24, 0.24);
  }
  // front cowl: rounded nose narrowing to the single wheel
  b.loft({
    z0: 0.62, z1: 1.32, step: 0.07, ends: 0.14,
    top: [[0.62, 1.12], [0.95, 1.1], [1.15, 0.98], [1.32, 0.78]], bot: [[0.62, 0.36], [0.82, 0.5], [1.32, 0.56]],
    half: [[0.62, 0.64], [0.85, 0.57], [1.1, 0.4], [1.32, 0.2]], rt: 0.2, rb: 0.1, crown: 0.03, color: (x, y) => (y > 1.02 ? yellow : green), cuts: [1.02],
  });
  b.headlamp(0, 0.82, 1.345, 0.1, { shell: green });
  for (const s of [-1, 1]) {
    b.bar([s * 0.3, 0.74, 1.2], [s * 0.34, 0.74, 1.23], 0.045, CHR, CHROME);
    b.lamp(s > 0 ? INDL : INDR, 0xff9a10, s * 0.355, 0.74, 1.235, { r: 0.052 });
    b.mirror(s * 0.62, 1.18, 0.74, s, BLACK, { k: 0.95 });
  }
  b.tube([[-0.24, 0.6, 1.28], [0, 0.56, 1.36], [0.24, 0.6, 1.28]], 0.022, CHR, CHROME);
  // windscreen frame
  const wz0 = 0.86, wz1 = 0.76, y0 = 1.11, y1 = 1.66;
  for (const s of [-1, 1]) b.bar([s * 0.61, y0 - 0.1, wz0 - 0.08], [s * 0.6, y1, wz1], 0.035, BLACK, PAINT);
  b.bar([0, y0, wz0], [0, y1, wz1], 0.014, BLACK, PAINT);
  b.tube([[-0.61, y0, wz0 - 0.06], [0, y0 + 0.01, wz0 + 0.02], [0.61, y0, wz0 - 0.06]], 0.026, BLACK, PAINT);
  b.glass([[0.59, y0, wz0 - 0.03], [-0.59, y0, wz0 - 0.03], [-0.58, y1, wz1], [0.58, y1, wz1]], { alpha: 0.22 });
  b.wiper(-0.12, 1.14, 0.88, 0.36, 0.18);
  // canvas hood (yellow), rear wall, pillars
  b.loft({ z0: -1.34, z1: 0.9, top: [[-1.34, 1.7], [-1.15, 1.83], [-0.3, 1.87], [0.55, 1.82], [0.9, 1.72]], bot: 1.64, half: [[-1.34, 0.64], [-0.9, 0.69], [0.5, 0.67], [0.9, 0.62]], rt: 0.19, rb: 0.02, crown: 0.035, color: yellow, fin: [0.6, 0], ends: 0.09 });
  for (const s of [-1, 1]) {
    b.tube([[s * 0.695, 1.66, -1.28], [s * 0.705, 1.66, -0.2], [s * 0.675, 1.66, 0.84]], 0.018, trim, CLOTH);
    b.bar([s * 0.64, 0.9, -0.6], [s * 0.66, 1.66, -0.55], 0.03, BLACK, STEEL);
    b.bar([s * 0.64, 0.9, -1.27], [s * 0.64, 1.66, -1.22], 0.05, yellow, CLOTH);
    b.slab([[-1.28, 0.9], [-0.98, 0.9], [-1.1, 1.66], [-1.28, 1.66]], 0.05, yellow, [0.6, 0], { x: s * 0.645 });
    b.tube([[s * 0.66, 0.72, -0.56], [s * 0.67, 0.98, -0.5], [s * 0.66, 0.98, -0.2], [s * 0.64, 0.6, 0.02], [s * 0.63, 0.42, 0.04]], 0.018, CHR, CHROME);
  }
  b.box(1.24, 0.3, 0.05, 0, 1.06, -1.27, yellow, [0.6, 0], { r: 0.02 });
  b.box(1.24, 0.14, 0.05, 0, 1.6, -1.25, yellow, [0.6, 0], { r: 0.02 });
  for (const s of [-1, 1]) b.box(0.3, 0.34, 0.05, s * 0.47, 1.37, -1.26, yellow, [0.6, 0], { r: 0.02 });
  b.glass([[-0.32, 1.21, -1.275], [0.32, 1.21, -1.275], [0.32, 1.53, -1.262], [-0.32, 1.53, -1.262]], { frost: 1.3 });
  // benches, partition bar, meter, handlebar
  b.box(1.16, 0.16, 0.42, 0, 0.68, -0.84, 0x8c1f2b, CLOTH, { r: 0.07 });
  b.box(1.16, 0.5, 0.13, 0, 0.99, -1.12, 0x8c1f2b, CLOTH, { r: 0.06, rx: -0.1 });
  for (let i = -2; i <= 2; i++) b.box(0.025, 0.4, 0.02, i * 0.22, 1.0, -1.045, 0xd8a13a, CLOTH, { rx: -0.1 });
  b.box(0.66, 0.11, 0.36, 0, 0.7, 0.3, BLACK, CLOTH, { r: 0.05 });
  b.box(0.5, 0.36, 0.3, 0, 0.5, 0.26, DARK, PLASTIC, { r: 0.05 });
  b.bar([-0.6, 1.02, -0.04], [0.6, 1.02, -0.04], 0.02, CHR, CHROME);
  b.bar([0, 0.6, 0.82], [0, 1.02, 0.7], 0.035, BLACK, STEEL);
  b.tube([[-0.34, 1.06, 0.56], [-0.2, 1.05, 0.68], [0, 1.03, 0.7], [0.2, 1.05, 0.68], [0.34, 1.06, 0.56]], 0.022, CHR, CHROME);
  for (const s of [-1, 1]) b.bar([s * 0.36, 1.06, 0.54], [s * 0.3, 1.055, 0.6], 0.035, BLACK, RUBBER);
  b.box(0.16, 0.12, 0.09, 0.36, 1.08, 0.8, BLACK, PLASTIC); b.lamp(MARK, 0xff3030, 0.36, 1.09, 0.752, { box: [0.09, 0.04, 0.01] });
  // decorations
  b.garland([-0.55, 1.625, 0.815], [0, 1.625, 0.815], 0.11, 16, 0.027);
  b.garland([0, 1.625, 0.815], [0.55, 1.625, 0.815], 0.11, 16, 0.027);
  b.nimbu(0.3, 0.66, 1.35, 0.8);
  for (let i = 0; i < 9; i++) b.tassel(-0.52 + i * 0.13, 1.65, 0.9, 0.09, i % 2 ? 0xd81b60 : 0x1e88e5, 0xffd600);
  for (const s of [-1, 1]) { b.tassel(s * 0.79, 1.14, 0.72, 0.24); b.tassel(s * 0.66, 1.66, -1.3, 0.2, 0xd81b60, 0xffd600); }
  // roof snow
  b.snow(0, -0.25, 1.26, 1.9, (x, z) => interp([[-1.34, 1.74], [-1.15, 1.855], [-0.3, 1.9], [0.55, 1.852], [0.9, 1.75]], z) - 0.06 * Math.abs(x / 0.66) ** 3, 0.085);
  // ---- painted panels
  const side = (flip) => (g, w, h) => {
    fill(g, '#0b6b3a', 0, 0, w, h); border(g, w, h, h * 0.11);
    peacock(g, w * (flip > 0 ? 0.3 : 0.7), h * 0.62, h * 0.55, flip);
    flower(g, w * (flip > 0 ? 0.77 : 0.23), h * 0.38, h * 0.17); flower(g, w * (flip > 0 ? 0.9 : 0.1), h * 0.66, h * 0.11, '#ff7043');
    text(g, 'રાધિકા', w * (flip > 0 ? 0.68 : 0.32), h * 0.71, h * 0.2, '#ffeb3b', { stroke: '#7f0000', max: w * 0.42 });
  };
  b.art('sideL', 0.6, 0.34, side(1), 0.712, 0.695, -0.94 + 0.02, { ry: Math.PI / 2, ppm: 600 });
  b.art('sideR', 0.6, 0.34, side(-1), -0.712, 0.695, -0.94 + 0.02, { ry: -Math.PI / 2, ppm: 600 });
  b.art('back', 1.02, 0.46, (g, w, h) => {
    fill(g, '#0b6b3a', 0, 0, w, h); border(g, w, h, h * 0.09);
    eye(g, w * 0.3, h * 0.34, w * 0.19); eye(g, w * 0.7, h * 0.34, w * 0.19);
    lotus(g, w / 2, h * 0.44, h * 0.2);
    text(g, slog[0], w / 2, h * 0.63, h * 0.19, '#ffeb3b', { stroke: '#8e0000', max: w * 0.76 });
    text(g, slog[1], w / 2, h * 0.82, h * 0.11, '#fff', { max: w * 0.76 });
    flower(g, w * 0.1, h * 0.72, h * 0.13); flower(g, w * 0.9, h * 0.72, h * 0.13);
  }, 0, 0.66, -1.388, { ry: Math.PI, ppm: 600 });
  b.art('flapTop', 1.16, 0.24, (g, w, h) => {
    fill(g, '#b71c1c', 0, 0, w, h); border(g, w, h, h * 0.14, '#ffd54f', '#1b5e20');
    text(g, '★ હૉર્ન ધીમે વગાડો ★', w / 2, h * 0.52, h * 0.5, '#fff8e1', { max: w * 0.9 });
  }, 0, 1.07, -1.3, { ry: Math.PI });
  b.art('visor', 1.12, 0.13, (g, w, h) => {
    fill(g, '#c62828', 0, 0, w, h * 0.78); scallop(g, w, h * 0.78, h * 0.2, '#c62828');
    for (let i = 0; i < 2; i++) flower(g, i ? w * 0.93 : w * 0.07, h * 0.4, h * 0.27, '#ffb300');
    text(g, '॥ જય અંબે ॥', w / 2, h * 0.42, h * 0.62, '#ffeb3b', { max: w * 0.7 });
  }, 0, 1.69, 0.912, { ppm: 500 });
  b.art('noseEyes', 0.52, 0.16, (g, w, h) => { eye(g, w * 0.24, h * 0.62, w * 0.36); eye(g, w * 0.76, h * 0.62, w * 0.36); }, 0, 1.005, 1.262, { rx: -0.8, ppm: 500 });
  for (const s of [-1, 1]) b.art('noseSide', 0.34, 0.22, (g, w, h) => flower(g, w / 2, h / 2, h * 0.36, '#ff4081'), s * 0.578, 0.76, 0.82, { ry: s * (Math.PI / 2 + 0.24), ppm: 500 });
  const pd = plate(true, NUMS[seed % NUMS.length]);
  b.art('plate', 0.3, 0.13, pd, 0, 0.645, 1.358, { ppm: 500 });
  b.art('plate', 0.3, 0.13, pd, 0, 0.39, -1.392, { ry: Math.PI, ppm: 500 });
  lampsTail(b, 0.56, 0.4, -1.375, 0.1, 0.07);
  // front fork and mudguard steer with the wheel
  for (const s of [-1, 1]) b.bar([s * 0.085, wr, fz], [s * 0.085, 0.62, fz - 0.07], 0.028, STEELC, STEEL, { bucket: 'fork' });
  const guard = [];
  for (let i = 0; i <= 8; i++) { const a = 0.35 + 2.3 * i / 8; guard.push([fz + Math.cos(a) * (wr + 0.075), wr + Math.sin(a) * (wr + 0.075)]); }
  for (let i = 8; i >= 0; i--) { const a = 0.35 + 2.3 * i / 8; guard.push([fz + Math.cos(a) * (wr + 0.04), wr + Math.sin(a) * (wr + 0.04)]); }
  b.slab(guard, 0.19, green, PAINT, { bucket: 'fork', bevel: 0.015 });
  b.box(0.2, 0.06, 0.1, 0, 0.56, fz - 0.06, BLACK, PLASTIC, { bucket: 'fork' });
  return { wheels: [fz, rz, wr, 0.14, 'steelRed', 0.6], single: true, fork: [0, 0.62, fz - 0.07] };
}

// ---------------------------------------------------------------- two wheelers
function scooter(b, c, seed) {
  const wr = 0.23, fz = 0.66, rz = -0.64;
  // rounded rear body
  b.loft({ z0: -0.9, z1: -0.1, step: 0.06, top: [[-0.9, 0.6], [-0.66, 0.76], [-0.25, 0.73], [-0.1, 0.62]], bot: [[-0.9, 0.42], [-0.5, 0.3], [-0.1, 0.26]], half: [[-0.9, 0.1], [-0.66, 0.24], [-0.35, 0.25], [-0.1, 0.19]], rt: 0.17, rb: 0.1, arches: [[rz, 0.27, wr]], color: c, ends: 0.12 });
  b.box(0.3, 0.08, 0.6, 0, 0.27, 0.14, BLACK, RUBBER, { r: 0.03 });
  b.box(0.34, 0.05, 0.62, 0, 0.23, 0.14, c, PAINT, { r: 0.02 });
  for (let i = 0; i < 4; i++) b.box(0.22, 0.012, 0.025, 0, 0.315, -0.05 + i * 0.12, STEELC, STEEL);
  // front apron (leg shield)
  b.slab([[0.36, 0.22], [0.5, 0.26], [0.6, 0.62], [0.52, 0.93], [0.42, 0.93], [0.46, 0.62], [0.36, 0.34]], 0.44, c, PAINT, { bevel: 0.05 });
  b.box(0.1, 0.3, 0.04, 0, 0.62, 0.612, CHR, CHROME, { r: 0.018, rx: -0.22 });
  b.box(0.36, 0.07, 0.62, 0, 0.8, -0.34, BLACK, CLOTH, { r: 0.032, seg: 3 });
  b.snow(0, -0.56, 0.3, 0.2, () => 0.84, 0.035);
  b.tube([[-0.17, 0.72, -0.72], [-0.15, 0.83, -0.88], [0.15, 0.83, -0.88], [0.17, 0.72, -0.72]], 0.016, CHR, CHROME);
  b.cyl(0.055, 0.045, 0.5, -0.2, 0.27, -0.66, STEELC, STEEL, { axis: 'z' });
  b.box(0.2, 0.22, 0.34, 0, 0.3, -0.4, DARK, STEEL, { r: 0.07 });
  b.bar([0.14, 0.24, -0.1], [0.3, 0.03, -0.16], 0.016, BLACK, STEEL);
  b.lamp(TAIL, 0xe01818, 0, 0.62, -0.905, { box: [0.14, 0.08, 0.05] });
  for (const s of [-1, 1]) b.lamp(s > 0 ? INDL : INDR, 0xff9a10, s * 0.13, 0.62, -0.87, { box: [0.07, 0.05, 0.05], ry: -s * 0.5 });
  b.mudflap(0, 0.28, -0.9, 0.2, 0.18);
  b.sides('flower', 0.4, 0.17, (g, w, h) => { flower(g, w * 0.17, h * 0.5, h * 0.3); text(g, 'ફરફરિયું', w * 0.66, h * 0.52, h * 0.44, '#fff', { stroke: '#222', max: w * 0.6 }); }, 0.262, 0.54, -0.38, { ppm: 600 });
  b.art('plate', 0.22, 0.1, plate(false, NUMS[seed % NUMS.length]), 0, 0.5, -0.918, { ry: Math.PI, ppm: 600 });
  // steering column, fender, handlebar, lamp
  const f = { bucket: 'fork' };
  for (const s of [-1, 1]) b.bar([s * 0.08, wr, fz], [s * 0.05, 0.62, 0.57], 0.025, STEELC, STEEL, f);
  b.bar([0, 0.6, 0.57], [0, 1.02, 0.46], 0.04, DARK, STEEL, f);
  b.loft({ z0: 0.42, z1: 0.9, step: 0.06, top: [[0.42, 0.5], [0.58, 0.565], [0.74, 0.54], [0.9, 0.42]], bot: [[0.42, 0.42], [0.9, 0.36]], half: [[0.42, 0.08], [0.66, 0.115], [0.9, 0.06]], rt: 0.08, arches: [[fz, 0.27, wr]], color: c, bucket: 'fork' });
  b.box(0.28, 0.2, 0.18, 0, 1.03, 0.47, c, PAINT, { r: 0.08, seg: 3, bucket: 'fork' });
  b.headlamp(0, 1.03, 0.575, 0.072, { fork: true, shell: c });
  for (const s of [-1, 1]) {
    b.bar([s * 0.1, 1.04, 0.45], [s * 0.3, 1.04, 0.4], 0.018, CHR, CHROME, f);
    b.bar([s * 0.25, 1.04, 0.413], [s * 0.34, 1.04, 0.39], 0.028, BLACK, RUBBER, f);
    b.bar([s * 0.18, 1.06, 0.43], [s * 0.27, 1.2, 0.42], 0.008, CHR, CHROME, f);
    b.sphere(0.05, s * 0.28, 1.21, 0.42, CHR, CHROME, { s: [1, 0.75, 0.3], bucket: 'fork' });
    b.lamp(s > 0 ? INDL : INDR, 0xff9a10, s * 0.11, 0.92, 0.585, { r: 0.032, bucket: 'forkLamp' });
  }
  b.tassel(0.31, 1.02, 0.4, 0.13, 0xd81b60, 0xffd600); b.tassel(-0.31, 1.02, 0.4, 0.13);
  return { wheels: [fz, rz, wr, 0.11, 'steel', 0], fork: [0, 0.6, 0.57] };
}
function bike(b, c, seed) {
  const wr = 0.31, fz = 0.69, rz = -0.66;
  const tube = (a, d, r = 0.028, col = BLACK) => b.bar(a, d, r, col, STEEL);
  tube([0, 0.82, 0.38], [0, 0.34, 0.2], 0.035); tube([0, 0.82, 0.38], [0, 0.72, -0.2], 0.04);
  tube([0, 0.34, 0.2], [0, 0.34, -0.18]); tube([0, 0.72, -0.2], [0, 0.34, -0.18]);
  for (const s of [-1, 1]) {
    tube([s * 0.09, 0.34, -0.15], [s * 0.1, wr, rz], 0.025);
    tube([s * 0.12, wr, rz], [s * 0.12, 0.72, -0.55], 0.026, CHR);
    for (let i = 0; i < 7; i++) b.torus(0.034, 0.008, s * 0.12, 0.45 + i * 0.033, lerp(rz, -0.57, i / 8), 0xc62828, PAINT, { axis: 'y', seg: 10 });
    tube([s * 0.11, 0.72, -0.2], [s * 0.11, 0.74, -0.95], 0.018);
    tube([s * 0.04, 0.3, 0.02], [s * 0.26, 0.3, 0.02], 0.018, DARK);
  }
  // engine with cooling fins
  b.box(0.22, 0.2, 0.32, 0, 0.36, 0.04, STEELC, STEEL, { r: 0.07 });
  for (let i = 0; i < 6; i++) b.box(0.24, 0.014, 0.18, 0, 0.47 + i * 0.028, 0.12, CHR, [0.35, 0.8], { rx: 0.35 });
  for (const s of [-1, 1]) b.cyl(0.085, 0.085, 0.04, s * 0.13, 0.36, -0.03, CHR, CHROME, { axis: 'x' });
  b.tube([[-0.08, 0.5, 0.2], [-0.15, 0.34, 0.24], [-0.16, 0.26, -0.1], [-0.18, 0.3, -0.45]], 0.026, CHR, CHROME);
  b.cyl(0.055, 0.05, 0.48, -0.18, 0.31, -0.66, CHR, CHROME, { axis: 'z' });
  // tank, seat, side panels, tail
  b.loft({ z0: -0.04, z1: 0.46, step: 0.05, top: [[-0.04, 0.82], [0.15, 0.95], [0.34, 0.94], [0.46, 0.84]], bot: 0.69, half: [[-0.04, 0.09], [0.22, 0.165], [0.46, 0.09]], rt: 0.12, rb: 0.05, color: c });
  b.cyl(0.04, 0.04, 0.02, 0, 0.958, 0.24, CHR, CHROME);
  b.box(0.25, 0.11, 0.68, 0, 0.8, -0.36, BLACK, CLOTH, { r: 0.05, seg: 3 });
  b.slab([[-0.35, 0.5], [0.06, 0.55], [0.14, 0.72], [-0.4, 0.73]], 0.24, c, PAINT, { bevel: 0.035 });
  b.slab([[-0.98, 0.79], [-0.68, 0.7], [-0.55, 0.77], [-0.7, 0.82]], 0.2, c, PAINT, { bevel: 0.035 });
  b.tube([[0, 0.66, -0.34], [0, 0.69, -0.58], [0, 0.66, -0.8], [0, 0.55, -0.97]], 0.045, c, PAINT, { seg: 8 });
  b.tube([[-0.14, 0.8, -0.62], [-0.14, 0.86, -0.98], [0.14, 0.86, -0.98], [0.14, 0.8, -0.62]], 0.016, CHR, CHROME);
  b.snow(0, -0.82, 0.24, 0.28, () => 0.87, 0.04);
  b.lamp(TAIL, 0xe01818, 0, 0.77, -0.995, { box: [0.13, 0.08, 0.05] });
  for (const s of [-1, 1]) b.lamp(s > 0 ? INDL : INDR, 0xff9a10, s * 0.14, 0.74, -0.96, { box: [0.07, 0.05, 0.06] });
  b.mudflap(0, 0.44, -1.0, 0.16, 0.2);
  // milk cans slung on both sides
  const can = (x, y, z) => {
    const prof = [[0.001, 0], [0.105, 0], [0.12, 0.03], [0.12, 0.26], [0.07, 0.34], [0.068, 0.37], [0.09, 0.375], [0.09, 0.405], [0.001, 0.43]];
    const g = new THREE.LatheGeometry(prof.map(([a, d]) => new THREE.Vector2(a, d)), 18);
    g.translate(x, y, z); b.add(g, 0xc9d0d6, [0.28, 0.85]);
    for (const h of [0.07, 0.23]) b.torus(0.122, 0.007, x, y + h, z, STEELC, STEEL, { axis: 'y', seg: 18 });
    b.torus(0.05, 0.008, x, y + 0.43, z, STEELC, STEEL, { seg: 12 });
    b.tube([[x, y + 0.42, z], [x * 0.7, y + 0.5, z], [x * 0.4, 0.82, z]], 0.008, 0x8d6e63, CLOTH);
  };
  for (const s of [-1, 1]) { can(s * 0.32, 0.36, -0.44); can(s * 0.3, 0.38, -0.74); }
  b.sides('name', 0.34, 0.15, (g, w, h) => { text(g, 'ડેરી ડાર્લિંગ', w / 2, h * 0.5, h * 0.55, '#ffeb3b', { stroke: '#7f0000', max: w * 0.95 }); }, 0.125, 0.63, -0.16, { ppm: 600 });
  b.art('plate', 0.22, 0.1, plate(false, NUMS[seed % NUMS.length]), 0, 0.66, -1.005, { ry: Math.PI, ppm: 600 });
  const f = { bucket: 'fork' };
  for (const s of [-1, 1]) {
    b.bar([s * 0.085, wr, fz], [s * 0.085, 0.95, 0.42], 0.028, CHR, CHROME, f);
    b.bar([s * 0.085, 0.64, 0.55], [s * 0.085, 0.95, 0.42], 0.04, BLACK, PAINT, f);
    b.bar([s * 0.04, 1.0, 0.4], [s * 0.36, 1.07, 0.32], 0.016, CHR, CHROME, f);
    b.bar([s * 0.29, 1.055, 0.337], [s * 0.4, 1.078, 0.31], 0.027, BLACK, RUBBER, f);
    b.bar([s * 0.22, 1.05, 0.355], [s * 0.3, 1.2, 0.35], 0.008, CHR, CHROME, f);
    b.sphere(0.05, s * 0.31, 1.21, 0.35, BLACK, GLOSS, { s: [1.1, 0.75, 0.3], bucket: 'fork' });
    b.lamp(s > 0 ? INDL : INDR, 0xff9a10, s * 0.16, 0.9, 0.53, { r: 0.035, bucket: 'forkLamp' });
  }
  b.loft({ z0: 0.4, z1: 0.99, step: 0.07, top: [[0.4, 0.66], [0.62, 0.69], [0.85, 0.66], [0.99, 0.56]], bot: [[0.4, 0.55], [0.99, 0.48]], half: [[0.4, 0.06], [0.7, 0.085], [0.99, 0.05]], rt: 0.06, arches: [[fz, wr + 0.035, wr]], color: c, bucket: 'fork' });
  b.box(0.2, 0.19, 0.16, 0, 0.93, 0.5, c, PAINT, { r: 0.07, seg: 3, bucket: 'fork' });
  b.headlamp(0, 0.935, 0.595, 0.072, { fork: true });
  b.tassel(0.39, 1.06, 0.31, 0.16); b.tassel(-0.39, 1.06, 0.31, 0.16, 0xd81b60, 0xffd600);
  return { wheels: [fz, rz, wr, 0.095, 'spoke', 0], fork: [0, 0.9, 0.42] };
}

// ---------------------------------------------------------------- chakdo
function chakdo(b, c, seed) {
  const wr = 0.3, fz = 1.4, rz = -1.0;
  const slog = SLOGANS[seed % 4];
  // motorcycle front half
  b.loft({ z0: 0.66, z1: 1.18, step: 0.06, top: [[0.66, 1.0], [0.85, 1.12], [1.05, 1.1], [1.18, 0.98]], bot: 0.82, half: [[0.66, 0.12], [0.9, 0.22], [1.18, 0.13]], rt: 0.14, color: c });
  b.cyl(0.04, 0.04, 0.02, 0, 1.135, 0.95, CHR, CHROME);
  b.box(0.34, 0.13, 0.62, 0, 0.9, 0.56, BLACK, CLOTH, { r: 0.06, seg: 3 });
  b.box(0.36, 0.3, 0.46, 0, 0.55, 0.72, DARK, STEEL, { r: 0.09 });
  for (let i = 0; i < 6; i++) b.box(0.42, 0.018, 0.26, 0, 0.72 + i * 0.03, 0.9, CHR, [0.4, 0.8], { rx: 0.3 });
  b.cyl(0.14, 0.14, 0.44, 0, 0.5, 0.74, STEELC, STEEL, { axis: 'x' });
  b.tube([[-0.16, 0.7, 0.95], [-0.3, 0.5, 0.9], [-0.34, 0.34, 0.4], [-0.38, 0.34, -0.2]], 0.038, CHR, CHROME);
  b.tube([[0, 1.02, 1.14], [0, 0.55, 0.95], [0, 0.45, 0.4], [0, 0.55, -0.1]], 0.05, BLACK, STEEL);
  for (const s of [-1, 1]) {
    b.bar([s * 0.05, 0.4, 0.55], [s * 0.42, 0.4, 0.6], 0.025, DARK, STEEL);
    b.box(0.1, 0.03, 0.2, s * 0.42, 0.4, 0.6, BLACK, RUBBER);
  }
  // cargo bed with painted walls
  const bed = 0.66;
  b.box(1.5, 0.09, 1.95, 0, bed, -0.74, 0x6d4c2f, [0.75, 0], { r: 0.02 });
  for (let i = -4; i <= 4; i++) b.box(0.014, 0.012, 1.85, i * 0.16, bed + 0.05, -0.74, 0x3e2a18, CLOTH, { r: 0 });
  for (const s of [-1, 1]) {
    b.box(0.07, 0.34, 1.95, s * 0.76, bed + 0.2, -0.74, c, PAINT, { r: 0.025 });
    b.bar([s * 0.76, bed + 0.42, -1.72], [s * 0.76, bed + 0.42, 0.24], 0.032, CHR, CHROME);
    for (const z of [-1.69, 0.2]) b.box(0.11, 0.52, 0.09, s * 0.76, bed + 0.2, z, 0xc62828, PAINT, { r: 0.025 });
    for (const z of [-1.69, 0.2]) b.sphere(0.05, s * 0.76, bed + 0.5, z, 0xffc107, CHROME);
    b.slab([[rz - 0.42, 0.56], [rz - 0.3, 0.68], [rz + 0.3, 0.68], [rz + 0.42, 0.56], [rz + 0.34, 0.54], [rz, 0.64], [rz - 0.34, 0.54]], 0.2, c, PAINT, { x: s * 0.7, bevel: 0.015 });
    b.mudflap(s * 0.66, 0.34, rz - 0.42, 0.24, 0.3);
    b.bar([s * 0.45, 0.6, -1.65], [s * 0.45, 0.6, 0.2], 0.04, BLACK, STEEL);
    b.tassel(s * 0.8, bed + 0.42, -1.74, 0.2);
  }
  b.bar([-0.7, wr, rz], [0.7, wr, rz], 0.05, BLACK, STEEL);
  b.sphere(0.14, 0, wr, rz, DARK, STEEL, { s: [1.3, 1, 1] });
  b.box(1.5, 0.34, 0.07, 0, bed + 0.2, -1.72, c, PAINT, { r: 0.025 });
  b.box(1.5, 0.5, 0.07, 0, bed + 0.27, 0.24, c, PAINT, { r: 0.025 });
  b.bar([-0.76, bed + 0.54, 0.24], [0.76, bed + 0.54, 0.24], 0.03, CHR, CHROME);
  // load: jute sacks and a milk can
  const sack = (x, y, z, rot, col) => b.box(0.55, 0.3, 0.45, x, y, z, col, CLOTH, { r: 0.14, seg: 3, ry: rot });
  sack(-0.35, bed + 0.2, -1.35, 0.1, 0xb08a55); sack(0.34, bed + 0.2, -1.3, -0.15, 0xa37e4a); sack(0.02, bed + 0.44, -1.34, 0.4, 0xbd9a66);
  b.cyl(0.14, 0.15, 0.4, 0.45, bed + 0.25, -0.3, 0xc9d0d6, [0.3, 0.85]); b.cyl(0.09, 0.13, 0.1, 0.45, bed + 0.5, -0.3, 0xc9d0d6, [0.3, 0.85]);
  b.snow(0.0, -1.34, 0.55, 0.42, () => bed + 0.585, 0.05); b.snow(0, -0.6, 1.3, 0.9, () => bed + 0.05, 0.045);
  b.lamp(TAIL, 0xe01818, 0.6, 0.55, -1.75, { box: [0.14, 0.09, 0.05] }); b.lamp(TAIL, 0xe01818, -0.6, 0.55, -1.75, { box: [0.14, 0.09, 0.05] });
  for (const s of [-1, 1]) b.lamp(s > 0 ? INDL : INDR, 0xff9a10, s * 0.45, 0.55, -1.75, { box: [0.1, 0.07, 0.05] });
  const side = (flip) => (g, w, h) => {
    fill(g, '#12529e', 0, 0, w, h); border(g, w, h, h * 0.13);
    peacock(g, w * (flip > 0 ? 0.14 : 0.86), h * 0.62, h * 0.54, flip);
    flower(g, w * (flip > 0 ? 0.9 : 0.1), h * 0.5, h * 0.26);
    text(g, '॥ જય માતાજી ॥', w * 0.52, h * 0.53, h * 0.42, '#ffeb3b', { stroke: '#7f0000', max: w * 0.55 });
  };
  b.art('sideL', 1.82, 0.3, side(1), 0.8, bed + 0.19, -0.74, { ry: Math.PI / 2 });
  b.art('sideR', 1.82, 0.3, side(-1), -0.8, bed + 0.19, -0.74, { ry: -Math.PI / 2 });
  b.art('back', 1.36, 0.3, (g, w, h) => {
    fill(g, '#b71c1c', 0, 0, w, h); border(g, w, h, h * 0.12, '#ffd54f', '#0d47a1');
    flower(g, w * 0.09, h / 2, h * 0.27); flower(g, w * 0.91, h / 2, h * 0.27);
    text(g, slog[0], w / 2, h * 0.53, h * 0.42, '#fff', { stroke: '#1a0000', max: w * 0.66 });
  }, 0, bed + 0.2, -1.761, { ry: Math.PI });
  b.art('front', 1.36, 0.36, (g, w, h) => {
    fill(g, '#2e7d32', 0, 0, w, h); border(g, w, h, h * 0.11);
    eye(g, w * 0.22, h * 0.62, w * 0.2); eye(g, w * 0.78, h * 0.62, w * 0.2); lotus(g, w / 2, h * 0.7, h * 0.34);
  }, 0, bed + 0.28, 0.28);
  b.art('plate', 0.32, 0.13, plate(true, NUMS[seed % NUMS.length]), 0, 0.5, -1.762, { ry: Math.PI, ppm: 500 });
  b.box(0.36, 0.16, 0.02, 0, 0.5, -1.74, BLACK, PLASTIC);
  // front fork
  const f = { bucket: 'fork' };
  for (const s of [-1, 1]) {
    b.bar([s * 0.11, wr, fz], [s * 0.11, 1.12, 1.17], 0.035, CHR, CHROME, f);
    b.bar([s * 0.04, 1.2, 1.14], [s * 0.45, 1.3, 1.0], 0.02, CHR, CHROME, f);
    b.bar([s * 0.34, 1.273, 1.04], [s * 0.5, 1.312, 0.985], 0.033, BLACK, RUBBER, f);
    b.bar([s * 0.3, 1.26, 1.05], [s * 0.4, 1.42, 1.04], 0.01, CHR, CHROME, f);
    b.sphere(0.06, s * 0.41, 1.43, 1.04, CHR, CHROME, { s: [1.1, 0.8, 0.3], bucket: 'fork' });
    b.lamp(s > 0 ? INDL : INDR, 0xff9a10, s * 0.22, 1.02, 1.29, { r: 0.045, bucket: 'forkLamp' });
  }
  b.loft({ z0: 1.03, z1: 1.77, step: 0.07, top: [[1.03, 0.66], [1.3, 0.72], [1.55, 0.69], [1.77, 0.54]], bot: [[1.03, 0.55], [1.77, 0.46]], half: [[1.03, 0.1], [1.4, 0.135], [1.77, 0.08]], rt: 0.09, arches: [[fz, wr + 0.04, wr]], color: c, bucket: 'fork' });
  b.box(0.3, 0.24, 0.18, 0, 1.11, 1.25, c, PAINT, { r: 0.1, seg: 3, bucket: 'fork' });
  b.headlamp(0, 1.115, 1.37, 0.11, { fork: true });
  b.tassel(0.49, 1.28, 0.99, 0.2); b.tassel(-0.49, 1.28, 0.99, 0.2);
  b.nimbu(0.13, 0.99, 1.35, 0.7);
  return { wheels: [fz, rz, wr, 0.14, 'steelRed', 0.72], single: true, fork: [0, 1.12, 1.17] };
}

// ---------------------------------------------------------------- tempo (small cargo pickup)
function tempo(b, c, seed) {
  const wr = 0.3, fz = 1.38, rz = -0.82, h = 0.77;
  const slog = SLOGANS[seed % 4];
  b.box(0.9, 0.14, 3.6, 0, 0.45, 0, BLACK, STEEL);
  // cab
  b.loft({ z0: 0.6, z1: 1.95, top: [[0.6, 1.12], [1.7, 1.12], [1.95, 1.04]], bot: 0.38, half: [[0.6, h], [1.7, h], [1.95, h * 0.9]], rt: 0.1, arches: [[fz, wr + 0.07, wr]], color: (x, y, z) => (y > 1.08 && Math.abs(x) < h - 0.1 ? INTERIOR : c), ends: 0.14 });
  b.loft({ z0: 0.62, z1: 1.68, top: [[0.62, 1.92], [1.1, 1.96], [1.68, 1.88]], bot: 1.78, half: h - 0.06, rt: 0.13, rb: 0.02, crown: 0.03, color: c });
  for (const s of [-1, 1]) {
    b.bar([s * (h - 0.05), 1.1, 1.86], [s * (h - 0.1), 1.83, 1.63], 0.045, c, PAINT);
    b.bar([s * (h - 0.05), 1.1, 0.68], [s * (h - 0.09), 1.83, 0.68], 0.065, c, PAINT);
    b.glass([[s * (h - 0.04), 1.11, 0.74], [s * (h - 0.04), 1.11, 1.8], [s * (h - 0.09), 1.81, 1.59], [s * (h - 0.09), 1.81, 0.74]], { frost: 0.8 });
    for (const z of [0.78, 1.72]) b.bar([s * (h + 0.012), 0.55, z], [s * (h + 0.004), 1.04, z], 0.006, BLACK, PLASTIC, { seg: 4 });
    b.box(0.03, 0.035, 0.14, s * (h + 0.02), 0.98, 0.93, BLACK, PLASTIC);
    b.mirror(s * (h - 0.02), 1.28, 1.8, s, BLACK, { tall: 1.5 });
    b.torus(wr + 0.085, 0.035, s * (h - 0.008), wr, fz, BLACK, PLASTIC, { axis: 'x', arc: Math.PI });
    b.headlamp(s * 0.5, 0.82, 1.965, 0.085);
    b.lamp(s > 0 ? INDL : INDR, 0xff9a10, s * 0.66, 0.82, 1.93, { box: [0.08, 0.14, 0.05] });
    b.seat(s * 0.36, 0.98, 1.02, 0.5, BLACK, 0.5);
  }
  b.glass([[h - 0.08, 1.12, 1.88], [-h + 0.08, 1.12, 1.88], [-h + 0.13, 1.81, 1.66], [h - 0.13, 1.81, 1.66]]);
  b.box(2 * h - 0.14, 0.7, 0.07, 0, 1.46, 0.62, c, PAINT, { r: 0.02 });
  b.box(2 * h - 0.2, 0.14, 0.28, 0, 1.15, 1.68, INTERIOR, PLASTIC, { r: 0.05 });
  b.steering(-0.36, 1.27, 1.48, 0.17);
  b.wiper(0.05, 1.13, 1.88, 0.45, 0.32); b.wiper(-0.55, 1.13, 1.88, 0.45, 0.32);
  b.box(1.62, 0.17, 0.14, 0, 0.5, 1.95, DARK, STEEL, { r: 0.06 });
  b.garland([-0.62, 1.8, 1.69], [0.62, 1.8, 1.69], 0.14, 30, 0.028);
  b.nimbu(0, 0.56, 2.03, 0.8);
  b.snow(0, 1.15, 1.3, 1.0, (x) => 1.99 - 0.04 * (x / h) ** 4, 0.085);
  // cargo bed
  const bed = 0.72;
  b.box(1.56, 0.08, 2.4, 0, bed, -0.68, 0x5a4630, [0.8, 0]);
  for (const s of [-1, 1]) {
    b.box(0.06, 0.42, 2.4, s * 0.79, bed + 0.23, -0.68, c, PAINT, { r: 0.02 });
    b.bar([s * 0.79, bed + 0.46, -1.87], [s * 0.79, bed + 0.46, 0.5], 0.028, CHR, CHROME);
    for (let z = -1.82; z <= 0.5; z += 0.575) b.box(0.085, 0.5, 0.06, s * 0.79, bed + 0.23, z, 0xc62828, PAINT, { r: 0.02 });
    b.slab([[rz - 0.43, 0.5], [rz - 0.3, 0.68], [rz + 0.3, 0.68], [rz + 0.43, 0.5], [rz + 0.34, 0.5], [rz, 0.64], [rz - 0.34, 0.5]], 0.22, BLACK, PLASTIC, { x: s * 0.68, bevel: 0.015 });
    b.mudflap(s * 0.64, 0.34, rz - 0.44, 0.24, 0.28);
    b.tassel(s * 0.81, 0.66, -1.86, 0.2);
  }
  b.box(1.64, 0.42, 0.06, 0, bed + 0.23, -1.88, c, PAINT, { r: 0.02 });
  // onion sacks and gas cylinder-like drums
  const r = rng(seed + 9);
  for (let i = 0; i < 7; i++) {
    const x = (i % 2 ? 0.34 : -0.34), z = -1.5 + Math.floor(i / 2) * 0.48;
    b.box(0.6, 0.36, 0.44, x, bed + 0.23 + (i > 5 ? 0.3 : 0), i > 5 ? -1.1 : z, [0xb08a55, 0x9c6b4a, 0xc2a06a][Math.floor(r() * 3)], CLOTH, { r: 0.16, seg: 3, ry: (r() - 0.5) * 0.4 });
  }
  for (const x of [-0.4, 0, 0.4]) { b.cyl(0.17, 0.17, 0.62, x, bed + 0.35, 0.28, x ? 0xc62828 : 0x1e5fae, PAINT); b.torus(0.12, 0.018, x, bed + 0.68, 0.28, STEELC, STEEL, { axis: 'y', seg: 14 }); }
  b.snow(0, -0.95, 1.2, 1.1, (x, z) => bed + 0.4 - 0.08 * Math.abs(x), 0.06);
  lampsTail(b, 0.66, 0.58, -1.9, 0.14, 0.09);
  const side = (g, w, h2) => {
    fill(g, '#f4e2b8', 0, 0, w, h2); border(g, w, h2, h2 * 0.1);
    flower(g, w * 0.09, h2 / 2, h2 * 0.27); flower(g, w * 0.91, h2 / 2, h2 * 0.27);
    text(g, 'ભાવેશ ટ્રાન્સપોર્ટ', w / 2, h2 * 0.44, h2 * 0.36, '#b71c1c', { max: w * 0.66 });
    text(g, 'ગમે ત્યાં, ગમે ત્યારે (ચા પછી)', w / 2, h2 * 0.73, h2 * 0.18, '#1a237e', { max: w * 0.66 });
  };
  b.sides('side', 2.25, 0.38, side, 0.84, bed + 0.23, -0.68);
  b.art('back', 1.5, 0.38, (g, w, h2) => {
    fill(g, '#0d6b4f', 0, 0, w, h2); border(g, w, h2, h2 * 0.1);
    peacock(g, w * 0.11, h2 * 0.64, h2 * 0.47, 1); peacock(g, w * 0.89, h2 * 0.64, h2 * 0.47, -1);
    text(g, 'HORN OK PLEASE', w / 2, h2 * 0.34, h2 * 0.25, '#ffeb3b', { stroke: '#7f0000', max: w * 0.54 });
    text(g, slog[1], w / 2, h2 * 0.69, h2 * 0.2, '#fff', { max: w * 0.56 });
  }, 0, bed + 0.23, -1.915, { ry: Math.PI });
  b.sides('door', 0.6, 0.3, (g, w, h2) => { lotus(g, w / 2, h2 * 0.6, h2 * 0.45); text(g, 'મા ની કૃપા', w / 2, h2 * 0.82, h2 * 0.26, '#fff', { stroke: '#8e0000', max: w * 0.9 }); }, h + 0.028, 0.82, 0.96 - 0.02, { ppm: 420 });
  b.art('brow', 1.2, 0.13, (g, w, h2) => { fill(g, '#b71c1c', 0, 0, w, h2 * 0.8); scallop(g, w, h2 * 0.8, h2 * 0.18, '#b71c1c'); text(g, '॥ શ્રી ગણેશાય નમઃ ॥', w / 2, h2 * 0.42, h2 * 0.62, '#ffeb3b', { max: w * 0.9 }); }, 0, 1.86, 1.695, { rx: -0.1 });
  b.art('eyes', 0.55, 0.14, (g, w, h2) => { eye(g, w * 0.24, h2 * 0.65, w * 0.34); eye(g, w * 0.76, h2 * 0.65, w * 0.34); }, 0, 0.86, 1.962, { ppm: 420 });
  plateBoth(b, seed, true, 2.028, 0.5, -1.918, 0.55, 0.34);
  return { wheels: [fz, rz, wr, 0.18, 'steel', 0.67] };
}

// ---------------------------------------------------------------- the highway truck
function truck(b, c, seed) {
  const wr = 0.52, fz = 2.35, rz = -1.8, h = 1.22;
  const red = 0xc62828, gold = 0xf5b301, green = 0x1b7a3a, blue = 0x1457a8;
  const slog = SLOGANS[seed % 4];
  // chassis
  for (const s of [-1, 1]) b.box(0.14, 0.24, 6.6, s * 0.55, 0.82, -0.25, BLACK, STEEL);
  for (const z of [-3.2, -1.8, 0, 1.6, 3.0]) b.box(1.2, 0.12, 0.14, 0, 0.8, z, BLACK, STEEL);
  b.bar([-1.0, wr, fz], [1.0, wr, fz], 0.08, DARK, STEEL); b.bar([-0.9, wr, rz], [0.9, wr, rz], 0.1, DARK, STEEL);
  b.sphere(0.28, 0, wr, rz, DARK, STEEL);
  b.cyl(0.32, 0.32, 0.9, 0.92, 0.82, 0.35, red, PAINT, { axis: 'z', seg: 20 });
  for (const z of [0.05, 0.65]) b.torus(0.325, 0.02, 0.92, 0.82, z, CHR, CHROME);
  b.box(0.4, 0.5, 0.75, -0.9, 0.82, 0.35, green, PAINT, { r: 0.05 });
  // ---- cab
  b.loft({ z0: 1.68, z1: 3.55, top: 1.95, bot: 0.88, half: [[1.68, h], [3.35, h], [3.55, h * 0.95]], rt: 0.07, rb: 0.07, arches: [[fz, wr + 0.1, wr]], color: (x, y, z) => (y > 1.9 && z < 3.4 && Math.abs(x) < h - 0.12 ? INTERIOR : red), ends: 0.14 });
  b.loft({ z0: 1.68, z1: 3.58, top: [[1.68, 3.02], [2.8, 3.04], [3.58, 2.98]], bot: 2.82, half: h, rt: 0.14, rb: 0.03, crown: 0.03, color: gold });
  b.box(2 * h - 0.04, 0.92, 0.09, 0, 2.38, 1.72, red, PAINT);
  for (const s of [-1, 1]) {
    b.box(0.09, 0.92, 0.6, s * (h - 0.045), 2.38, 2.0, red, PAINT);
    b.bar([s * (h - 0.06), 1.93, 3.47], [s * (h - 0.06), 2.86, 3.47], 0.065, gold, PAINT);
    b.bar([s * (h - 0.05), 1.93, 2.32], [s * (h - 0.05), 2.86, 2.32], 0.045, gold, PAINT);
    b.bar([s * (h - 0.02), 1.96, 2.32], [s * (h - 0.02), 1.96, 3.47], 0.035, gold, PAINT);
    b.glass([[s * (h - 0.05), 1.94, 2.35], [s * (h - 0.05), 1.94, 3.44], [s * (h - 0.05), 2.84, 3.44], [s * (h - 0.05), 2.84, 2.35]], { frost: 0.8 });
    b.glass([[s * 0.05, 1.95, 3.5], [s * (h - 0.1), 1.95, 3.5], [s * (h - 0.1), 2.83, 3.5], [s * 0.05, 2.83, 3.5]], { alpha: 0.2 });
    b.wiper(s > 0 ? 0.18 : -0.95, 1.98, 3.52, 0.62, 0);
    // west-coast mirrors on tube brackets
    b.tube([[s * h, 2.72, 3.4], [s * (h + 0.22), 2.7, 3.62], [s * (h + 0.22), 2.1, 3.62], [s * h, 2.0, 3.45]], 0.022, CHR, CHROME, { n: 30 });
    b.box(0.16, 0.42, 0.08, s * (h + 0.24), 2.42, 3.62, red, PAINT, { r: 0.04 });
    b.box(0.12, 0.36, 0.015, s * (h + 0.24), 2.42, 3.572, CHR, CHROME);
    b.tassel(s * (h + 0.24), 2.2, 3.66, 0.34);
    // fenders, step, handle
    const arch = [];
    for (let i = 0; i <= 10; i++) { const a = 0.12 + 2.9 * i / 10; arch.push([s * (h - 0.02), wr + Math.sin(a) * (wr + 0.13), fz + Math.cos(a) * (wr + 0.13)]); }
    b.tube(arch, 0.07, gold, PAINT, { n: 30, seg: 8 });
    b.box(0.2, 0.06, 0.48, s * (h - 0.06), 0.72, 1.82, STEELC, STEEL);
    b.bar([s * (h + 0.04), 1.2, 1.78], [s * (h + 0.04), 2.3, 1.78], 0.022, CHR, CHROME);
    b.box(0.03, 0.04, 0.18, s * (h + 0.025), 1.86, 2.47, CHR, CHROME);
    b.bar([s * (h + 0.012), 1.05, 2.3], [s * (h + 0.012), 1.9, 2.3], 0.008, BLACK, PLASTIC);
    b.headlamp(s * 0.86, 1.18, 3.585, 0.13);
    b.headlamp(s * 0.57, 1.18, 3.57, 0.085);
    b.lamp(s > 0 ? INDL : INDR, 0xff9a10, s * 1.08, 1.18, 3.545, { box: [0.1, 0.2, 0.07] });
    b.seat(s * 0.62, 1.66, 2.3, 0.62, 0x1f5c8a, 0.66);
    b.mudflap(s * 0.95, 0.55, fz - wr - 0.16, 0.42, 0.45);
  }
  b.bar([0, 1.93, 3.5], [0, 2.86, 3.5], 0.04, gold, PAINT);
  b.bar([-h + 0.05, 1.93, 3.5], [h - 0.05, 1.93, 3.5], 0.04, gold, PAINT);
  // interior
  b.box(2.2, 0.2, 0.35, 0, 1.96, 3.24, 0x4a2c1d, PLASTIC, { r: 0.07 });
  b.steering(-0.62, 2.14, 2.95, 0.24);
  b.box(0.22, 0.26, 0.08, 0.1, 2.18, 3.28, gold, CHROME, { r: 0.04 }); b.sphere(0.07, 0.1, 2.23, 3.22, 0xff7043, GLOSS);
  b.lamp(MARK, 0xffb040, 0.24, 2.09, 3.3, { r: 0.035 });
  b.garland([0.1, 2.14, 3.34], [0.1, 2.38, 3.24], 0.18, 14, 0.028);
  // grille
  b.box(0.82, 0.55, 0.07, 0, 1.22, 3.56, BLACK, PLASTIC, { r: 0.03 });
  for (let i = -4; i <= 4; i++) b.box(0.045, 0.48, 0.04, i * 0.088, 1.22, 3.6, CHR, CHROME, { r: 0.018 });
  b.torus(0.42, 0.025, 0, 1.24, 3.615, gold, CHROME, { arc: Math.PI, seg: 20 });
  // bumper
  b.box(2.6, 0.32, 0.26, 0, 0.76, 3.6, red, PAINT, { r: 0.09 });
  for (let i = -5; i <= 5; i++) b.sphere(0.03, i * 0.23, 0.9, 3.72, CHR, CHROME);
  for (const s of [-1, 1]) {
    b.tassel(s * 1.18, 0.61, 3.71, 0.36); b.tassel(s * 0.92, 0.61, 3.71, 0.28);
    b.cyl(0.02, 0.02, 0.5, s * 1.22, 1.15, 3.66, CHR, CHROME); b.sphere(0.055, s * 1.22, 1.43, 3.66, gold, CHROME);
  }
  b.nimbu(0, 0.67, 3.76, 1.5);
  // toran across the windscreen
  for (let k = 0; k < 4; k++) b.garland([-h + 0.08 + k * 0.565, 2.82, 3.565], [-h + 0.08 + (k + 1) * 0.565, 2.82, 3.565], 0.14, 14, 0.042);
  for (let i = 0; i <= 14; i++) b.tassel(-h + 0.1 + i * 0.167, 3.02 - 0.1, 3.63, 0.15, [0xd81b60, 0x1e88e5, 0x2e7d32][i % 3], 0xffd600);
  // crown board
  const crownShape = [[-1.26, 2.98], [1.26, 2.98], [1.26, 3.22], [0.9, 3.3], [0.45, 3.3], [0, 3.5], [-0.45, 3.3], [-0.9, 3.3], [-1.26, 3.22]];
  const cs = new THREE.ExtrudeGeometry(new THREE.Shape(crownShape.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.02, bevelSegments: 2 });
  cs.translate(0, 0, 3.47); b.add(cs, gold, PAINT);
  for (const x of [-1.22, -0.7, 0.7, 1.22]) { b.sphere(0.065, x, 3.33, 3.52, red, CHROME); b.cyl(0.003, 0.028, 0.13, x, 3.44, 3.52, CHR, CHROME); }
  b.sphere(0.09, 0, 3.56, 3.52, CHR, CHROME); b.cyl(0.004, 0.035, 0.18, 0, 3.69, 3.52, gold, CHROME);
  for (let i = -5; i <= 5; i++) b.lamp(MARK, i % 2 ? 0x22dd66 : 0xff2255, i * 0.22, 3.0, 3.6, { r: 0.032 });
  b.art('crown', 2.4, 0.42, (g, w, hh) => {
    g.fillStyle = '#0d47a1'; g.beginPath();
    g.moveTo(0, hh); g.lineTo(0, hh * 0.45); g.lineTo(w * 0.14, hh * 0.32); g.lineTo(w * 0.33, hh * 0.32); g.lineTo(w / 2, 0); g.lineTo(w * 0.67, hh * 0.32); g.lineTo(w * 0.86, hh * 0.32); g.lineTo(w, hh * 0.45); g.lineTo(w, hh); g.fill();
    g.lineWidth = hh * 0.07; g.strokeStyle = '#ffca28'; g.stroke();
    lotus(g, w / 2, hh * 0.4, hh * 0.26);
    text(g, 'શ્રી ભૂપત રોડલાઇન્સ', w / 2, hh * 0.68, hh * 0.36, '#fff8e1', { stroke: '#b71c1c', max: w * 0.66 });
    peacock(g, w * 0.09, hh * 0.74, hh * 0.36, 1); peacock(g, w * 0.91, hh * 0.74, hh * 0.36, -1);
  }, 0, 3.2, 3.583, { ppm: 420 });
  b.art('visor', 2.3, 0.17, (g, w, hh) => {
    fill(g, '#1b5e20', 0, 0, w, hh); border(g, w, hh, hh * 0.16);
    text(g, 'મેરા બરોડા મહાન', w / 2, hh * 0.53, hh * 0.68, '#ffeb3b', { max: w * 0.6 });
    flower(g, w * 0.1, hh / 2, hh * 0.3); flower(g, w * 0.9, hh / 2, hh * 0.3);
  }, 0, 2.92, 3.605);
  // front face painting between windscreen and lamps
  b.art('face', 2.3, 0.42, (g, w, hh) => {
    fill(g, '#f7c51e', 0, 0, w, hh); border(g, w, hh, hh * 0.1);
    eye(g, w * 0.27, hh * 0.62, w * 0.2); eye(g, w * 0.73, hh * 0.62, w * 0.2);
    lotus(g, w / 2, hh * 0.7, hh * 0.38);
    flower(g, w * 0.08, hh * 0.52, hh * 0.24); flower(g, w * 0.92, hh * 0.52, hh * 0.24);
  }, 0, 1.69, 3.566);
  b.art('bump', 1.7, 0.2, (g, w, hh) => {
    for (let x = -hh; x < w; x += hh) { g.fillStyle = Math.round(x / hh) % 2 ? '#fff' : '#111'; g.beginPath(); g.moveTo(x, hh); g.lineTo(x + hh, 0); g.lineTo(x + hh * 2, 0); g.lineTo(x + hh, hh); g.fill(); }
    fill(g, '#fff8e1', w * 0.28, hh * 0.08, w * 0.44, hh * 0.84);
    text(g, 'ભગવાન ભરોસે', w / 2, hh * 0.54, hh * 0.68, '#b71c1c', { max: w * 0.42 });
  }, 0, 0.76, 3.734);
  // cab side paintings
  const door = (flip) => (g, w, hh) => {
    fill(g, '#1b7a3a', 0, 0, w, hh); border(g, w, hh, hh * 0.1);
    peacock(g, w * 0.5, hh * 0.54, hh * 0.45, flip);
    text(g, 'વડોદરા', w / 2, hh * 0.83, hh * 0.19, '#ffeb3b', { stroke: '#7f0000', max: w * 0.82 });
  };
  b.art('doorL', 0.98, 0.66, door(1), h + 0.026, 1.52, 2.94 + 0.02, { ry: Math.PI / 2 });
  b.art('doorR', 0.98, 0.66, door(-1), -h - 0.026, 1.52, 2.94 + 0.02, { ry: -Math.PI / 2 });
  b.sides('cabflower', 0.46, 0.8, (g, w, hh) => { fill(g, '#f7c51e', 0, 0, w, hh); border(g, w, hh, w * 0.11); flower(g, w / 2, hh * 0.3, w * 0.28); lotus(g, w / 2, hh * 0.72, w * 0.36); }, h + 0.012, 2.38, 2.0);
  // ---- cargo body
  const cz0 = -3.62, cz1 = 1.52, clen = cz1 - cz0, cmid = (cz0 + cz1) / 2, floor = 1.14, wall = 2.72;
  b.box(2.5, 0.14, clen, 0, floor, cmid, 0x4e3524, [0.8, 0]);
  for (const s of [-1, 1]) {
    b.box(0.1, wall - floor, clen, s * (h + 0.01), (wall + floor) / 2, cmid, green, PAINT, { r: 0.03 });
    b.bar([s * (h + 0.02), wall + 0.05, cz0], [s * (h + 0.02), wall + 0.05, cz1], 0.055, gold, PAINT);
    b.box(0.13, 0.16, clen, s * (h + 0.02), floor + 0.02, cmid, red, PAINT);
    for (let i = 0; i <= 3; i++) {
      const z = cz0 + 0.06 + i * (clen - 0.12) / 3;
      b.box(0.15, wall - floor + 0.1, 0.12, s * (h + 0.025), (wall + floor) / 2, z, red, PAINT, { r: 0.04 });
      for (let k = 0; k < 4; k++) b.sphere(0.028, s * (h + 0.105), floor + 0.25 + k * 0.38, z, CHR, CHROME, { seg: 8, h: 6 });
      b.sphere(0.07, s * (h + 0.025), wall + 0.13, z, gold, CHROME);
    }
    for (let z = cz0 + 0.25; z < cz1 - 0.2; z += 0.36) b.tassel(s * (h + 0.09), floor - 0.06, z, 0.18, Math.round(z * 3) % 2 ? BLACK : 0xc62828, 0xffd600);
    for (let z = cz0 + 0.3; z < cz1; z += 0.62) b.lamp(MARK, 0xff9a10, s * (h + 0.095), floor + 0.02, z, { box: [0.03, 0.06, 0.12] });
    // rear fenders + painted flaps
    b.box(0.5, 0.05, 1.35, s * 0.97, 1.09, rz, BLACK, STEEL);
    b.box(0.52, 0.55, 0.03, s * 0.94, 0.62, rz - wr - 0.2, BLACK, RUBBER);
    b.art('flap', 0.46, 0.44, (g, w, hh) => { fill(g, '#141414', 0, 0, w, hh); border(g, w, hh, w * 0.08); eye(g, w / 2, hh * 0.46, w * 0.62); text(g, 'આવજો, ફરી મળશું', w / 2, hh * 0.78, hh * 0.15, '#fff', { max: w * 0.76 }); }, s * 0.94, 0.63, rz - wr - 0.218, { ry: Math.PI });
    b.box(0.5, 0.06, 0.04, s * 0.94, 0.38, rz - wr - 0.22, 0x9aa3ab, SNOW);
    // reflective cycle guard
    for (const y of [0.62, 0.86]) b.bar([s * (h - 0.02), y, -1.0], [s * (h - 0.02), y, -0.1], 0.025, gold, PAINT);
  }
  // front wall and overhang above the cab
  b.box(2.52, 2.0, 0.1, 0, floor + 1.0, cz1, green, PAINT);
  b.box(2.5, 0.1, 0.55, 0, 3.12, cz1 + 0.24, red, PAINT);
  // tailgate
  b.box(2.56, wall - floor, 0.1, 0, (wall + floor) / 2, cz0, blue, PAINT, { r: 0.03 });
  b.bar([-h, wall + 0.05, cz0], [h, wall + 0.05, cz0], 0.055, gold, PAINT);
  for (const x of [-0.9, -0.3, 0.3, 0.9]) b.box(0.12, 0.1, 0.07, x, floor + 0.02, cz0 - 0.06, CHR, CHROME);
  lampsTail(b, 0.98, 0.93, cz0 - 0.03, 0.22, 0.11);
  b.box(2.45, 0.16, 0.1, 0, 0.82, cz0 + 0.02, red, PAINT);
  // side panels: three different scenes per side
  const panel = (kind, flip) => (g, w, hh) => {
    const bg = ['#f7c51e', '#b71c1c', '#0d5ea8'][kind];
    fill(g, bg, 0, 0, w, hh); border(g, w, hh, hh * 0.075, '#ffd54f', kind === 1 ? '#1b5e20' : '#c62828');
    g.strokeStyle = '#fff8e1'; g.lineWidth = hh * 0.018;
    g.beginPath(); g.moveTo(w * 0.1, hh * 0.9); g.lineTo(w * 0.1, hh * 0.38); g.quadraticCurveTo(w / 2, -hh * 0.08, w * 0.9, hh * 0.38); g.lineTo(w * 0.9, hh * 0.9); g.stroke();
    for (const [x, y] of [[0.14, 0.2], [0.86, 0.2], [0.14, 0.82], [0.86, 0.82]]) flower(g, w * x, hh * y, hh * 0.095, kind === 1 ? '#ffb300' : '#e91e63');
    if (kind === 0) { peacock(g, w * 0.38, hh * 0.55, hh * 0.4, 1); peacock(g, w * 0.62, hh * 0.55, hh * 0.4, -1); lotus(g, w / 2, hh * 0.85, hh * 0.17); }
    if (kind === 1) {
      // sunrise over the prairie with a steaming chai cup
      for (let i = 0; i < 13; i++) petal(g, w / 2, hh * 0.6, -Math.PI + i * Math.PI / 12, hh * 0.45, hh * 0.035, '#ffb300');
      dot(g, '#ffeb3b', w / 2, hh * 0.56, hh * 0.19);
      fill(g, '#fff8e1', w / 2 - hh * 0.13, hh * 0.5, hh * 0.26, hh * 0.2);
      g.lineWidth = hh * 0.035; g.beginPath(); g.arc(w / 2 + hh * 0.15, hh * 0.59, hh * 0.07, -1.5, 1.5); g.stroke();
      fill(g, '#8d5524', w / 2 - hh * 0.11, hh * 0.51, hh * 0.22, hh * 0.04);
      for (const d of [-0.06, 0.04]) { g.beginPath(); g.moveTo(w / 2 + hh * d, hh * 0.47); g.bezierCurveTo(w / 2 + hh * (d - 0.07), hh * 0.4, w / 2 + hh * (d + 0.07), hh * 0.36, w / 2 + hh * d, hh * 0.29); g.stroke(); }
      text(g, 'ગરમ ચા', w / 2, hh * 0.82, hh * 0.15, '#fff', { stroke: '#4a0000' });
    }
    if (kind === 2) {
      // mountains, moon, snow geese and a spruce
      g.fillStyle = '#e3f2fd'; g.beginPath(); g.moveTo(w * 0.14, hh * 0.7); g.lineTo(w * 0.36, hh * 0.36); g.lineTo(w * 0.5, hh * 0.56); g.lineTo(w * 0.68, hh * 0.3); g.lineTo(w * 0.86, hh * 0.7); g.fill();
      fill(g, '#2e7d32', w * 0.14, hh * 0.68, w * 0.72, hh * 0.08);
      dot(g, '#fff59d', w * 0.5, hh * 0.27, hh * 0.08);
      for (const [x, y] of [[0.24, 0.62], [0.76, 0.62]]) { g.fillStyle = '#14532d'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(w * x, hh * (y - 0.24 + k * 0.08)); g.lineTo(w * x - hh * (0.07 + k * 0.025), hh * (y - 0.1 + k * 0.08)); g.lineTo(w * x + hh * (0.07 + k * 0.025), hh * (y - 0.1 + k * 0.08)); g.fill(); } }
      text(g, flip > 0 ? 'ઘર ક્યારે આવશો?' : 'માની મમતા', w / 2, hh * 0.84, hh * 0.14, '#ffeb3b', { stroke: '#0a1f44', max: w * 0.55 });
    }
  };
  const pw = (clen - 0.12) / 3 - 0.14, ph = wall - floor - 0.22;
  for (let i = 0; i < 3; i++) {
    const z = cz0 + 0.06 + (i + 0.5) * (clen - 0.12) / 3;
    b.art('panel' + i + 'L', pw, ph, panel(i, 1), h + 0.066, (wall + floor) / 2 + 0.03, z, { ry: Math.PI / 2, ppm: 300 });
    b.art('panel' + i + 'R', pw, ph, panel((i + 1) % 3, -1), -h - 0.066, (wall + floor) / 2 + 0.03, z, { ry: -Math.PI / 2, ppm: 300 });
  }
  b.art('tail', 2.4, 1.46, (g, w, hh) => {
    fill(g, '#0d5ea8', 0, 0, w, hh); border(g, w, hh, hh * 0.065);
    fill(g, '#f7c51e', w * 0.05, hh * 0.09, w * 0.9, hh * 0.24);
    text(g, 'HORN OK PLEASE', w / 2, hh * 0.215, hh * 0.18, '#c62828', { stroke: '#fff', lw: hh * 0.035, max: w * 0.84 });
    peacock(g, w * 0.17, hh * 0.57, hh * 0.24, 1); peacock(g, w * 0.83, hh * 0.57, hh * 0.24, -1);
    eye(g, w * 0.39, hh * 0.47, w * 0.14); eye(g, w * 0.61, hh * 0.47, w * 0.14);
    lotus(g, w / 2, hh * 0.57, hh * 0.1);
    fill(g, '#b71c1c', w * 0.05, hh * 0.64, w * 0.9, hh * 0.27);
    text(g, slog[0], w / 2, hh * 0.72, hh * 0.12, '#ffeb3b', { stroke: '#3a0000', max: w * 0.86 });
    text(g, slog[1], w / 2, hh * 0.85, hh * 0.08, '#fff', { max: w * 0.86 });
    flower(g, w * 0.085, hh * 0.45, hh * 0.07); flower(g, w * 0.915, hh * 0.45, hh * 0.07);
  }, 0, (wall + floor) / 2 + 0.02, cz0 - 0.056, { ry: Math.PI, ppm: 340 });
  b.art('over', 2.4, 0.4, (g, w, hh) => {
    fill(g, '#b71c1c', 0, 0, w, hh); border(g, w, hh, hh * 0.1);
    text(g, 'જય રણછોડ', w / 2, hh * 0.52, hh * 0.55, '#fff8e1', { max: w * 0.6 });
    lotus(g, w * 0.12, hh * 0.66, hh * 0.33); lotus(g, w * 0.88, hh * 0.66, hh * 0.33);
  }, 0, 2.95, cz1 + 0.056);
  // tarpaulin-covered load, ropes, snow
  const tarpTop = [[cz0 + 0.1, 2.86], [-2.6, 3.08], [-1.4, 2.98], [-0.2, 3.1], [1.0, 3.06], [cz1 - 0.08, 2.92]];
  b.loft({ z0: cz0 + 0.1, z1: cz1 - 0.08, top: tarpTop, bot: 2.45, half: h - 0.06, rt: 0.42, rb: 0.02, crown: 0.04, color: 0x2f6690, fin: [0.75, 0], ends: 0.12, step: 0.2 });
  for (let z = cz0 + 0.7; z < cz1 - 0.3; z += 0.95) {
    const y = interp(tarpTop, z);
    b.tube([[h + 0.04, wall - 0.05, z], [h - 0.12, y - 0.1, z], [0.6, y + 0.04, z], [0, y + 0.055, z], [-0.6, y + 0.04, z], [-h + 0.12, y - 0.1, z], [-h - 0.04, wall - 0.05, z]], 0.018, 0xd9c28a, CLOTH, { n: 28, seg: 5 });
  }
  b.snow(0, cmid + 0.02, 1.9, clen - 0.55, (x, z) => interp(tarpTop, z) + 0.035 - 0.07 * (x / 1) ** 2, 0.1);
  b.snow(0, 2.42, 2.1, 1.35, (x) => 3.065 - 0.06 * (x / h) ** 4, 0.09);
  plateBoth(b, seed, true, 3.742, 0.56, cz0 - 0.07, 0.8, 0.44);
  return { wheels: [fz, rz, wr, 0.3, 'dual', 1.07], frontStyle: 'steelRed', frontX: 1.08 };
}

// ---------------------------------------------------------------- buses
function busShell(b, o) {
  const { z0, z1, h, wr, fz, rz, sill, win, roof, lower, upper, roofC, skirt } = o;
  b.loft({
    z0, z1, step: 0.3, cuts: o.cuts, top: sill, bot: skirt, half: h, rt: 0.05, rb: 0.08, ends: 0.2, arches: [[fz, wr + 0.1, wr], [rz, wr + 0.1, wr]],
    color: (x, y, z) => (y > sill - 0.04 && Math.abs(x) < h - 0.12 && z > z0 + 0.2 && z < z1 - 0.2 ? INTERIOR : lower(x, y, z)),
  });
  b.loft({ z0, z1, step: 0.5, top: roof, bot: win, half: h, rt: o.roofRt ?? 0.3, rb: 0.02, crown: 0.05, color: (x, y) => (y < win + 0.18 ? upper : roofC), cuts: [win + 0.18], ends: 0.2 });
  for (const s of [-1, 1]) for (const z of [fz, rz]) {
    b.torus(wr + 0.12, 0.05, s * (h - 0.005), wr, z, BLACK, PLASTIC, { axis: 'x', arc: Math.PI, seg: 22 });
    b.box(0.05, wr, wr * 2, s * (h - 0.55), wr * 1.5, z, BLACK, PLASTIC);
    b.mudflap(s * (h - 0.24), skirt + 0.02, z - wr - 0.16, 0.4, 0.42);
  }
  // window posts and glass
  const n = o.bays, a = z0 + 0.3, len = (o.winEnd - a) / n, x = h - 0.035;
  for (const s of [-1, 1]) {
    for (let i = 0; i <= n; i++) b.box(0.07, win - sill + 0.06, i === 0 || i === n ? 0.16 : 0.09, s * x, (sill + win) / 2, a + i * len, o.post, PAINT, { r: 0.02 });
    for (let i = 0; i < n; i++) {
      const za = a + i * len + 0.05, zb = a + (i + 1) * len - 0.05;
      b.glass([[s * (x + 0.005), sill, za], [s * (x + 0.005), sill, zb], [s * (x + 0.005), win, zb], [s * (x + 0.005), win, za]], { tint: o.tint, frost: 0.9 });
      b.bar([s * (x + 0.02), lerp(sill, win, 0.68), za], [s * (x + 0.02), lerp(sill, win, 0.68), zb], 0.012, BLACK, PLASTIC, { seg: 4 });
    }
  }
  // end walls, windscreen, rear window
  const gz = z1 - 0.07;
  for (const s of [-1, 1]) {
    b.bar([s * (h - 0.09), sill - 0.05, gz], [s * (h - 0.09), win + 0.05, gz], 0.075, o.post, PAINT);
    b.bar([s * (h - 0.09), sill - 0.05, z0 + 0.09], [s * (h - 0.09), win + 0.05, z0 + 0.09], 0.085, o.post, PAINT);
    b.glass([[s * 0.04, sill, gz + 0.03], [s * (h - 0.14), sill, gz + 0.03], [s * (h - 0.14), win, gz + 0.02], [s * 0.04, win, gz + 0.02]], { tint: o.tint, alpha: 0.24 });
    b.wiper(s > 0 ? 0.18 : -h + 0.3, sill + 0.05, gz + 0.04, 0.7, 0);
    // big mirrors
    b.tube([[s * (h - 0.05), win, z1 - 0.15], [s * (h + 0.14), win - 0.05, z1 + 0.14], [s * (h + 0.16), win - 0.45, z1 + 0.14]], 0.025, BLACK, STEEL);
    b.box(0.18, 0.4, 0.1, s * (h + 0.16), win - 0.6, z1 + 0.13, BLACK, PLASTIC, { r: 0.05 });
    b.box(0.14, 0.34, 0.015, s * (h + 0.16), win - 0.6, z1 + 0.072, CHR, CHROME);
  }
  b.bar([0, sill, gz + 0.02], [0, win, gz + 0.02], 0.03, BLACK, PLASTIC);
  b.glass([[h - 0.16, sill + 0.15, z0 + 0.04], [-h + 0.16, sill + 0.15, z0 + 0.04], [-h + 0.16, win, z0 + 0.04], [h - 0.16, win, z0 + 0.04]], { tint: o.tint, frost: 1.3 });
  b.box(2 * h - 0.2, 0.18, 0.08, 0, sill + 0.07, z0 + 0.06, o.post, PAINT);
  // interior seats and rails
  for (let z = a + 0.55; z < o.winEnd - 0.5; z += 0.85) for (const s of [-1, 1]) {
    b.box(0.82, 0.62, 0.13, s * (h - 0.55), sill + 0.14, z, o.seat, CLOTH, { r: 0.06, rx: -0.1 });
    b.bar([s * (h - 0.92), sill + 0.5, z - 0.04], [s * (h - 0.18), sill + 0.5, z - 0.04], 0.018, CHR, CHROME, { seg: 6 });
  }
  for (const s of [-1, 1]) b.bar([s * 0.45, win - 0.08, a], [s * 0.45, win - 0.08, o.winEnd], 0.018, o.rail ?? CHR, CHROME, { seg: 6 });
  const dx = o.driverX;
  b.seat(dx, sill - 0.04, z1 - 0.95, 0.55, BLACK, 0.6);
  b.steering(dx, sill + 0.28, z1 - 0.48, 0.24);
  b.box(2 * h - 0.25, 0.14, 0.3, 0, sill + 0.03, z1 - 0.24, INTERIOR, PLASTIC, { r: 0.05 });
  for (const y of [skirt + 0.14]) { b.box(2 * h - 0.02, 0.3, 0.2, 0, y, z1 - 0.02, DARK, PLASTIC, { r: 0.09 }); b.box(2 * h - 0.02, 0.3, 0.2, 0, y, z0 + 0.02, DARK, PLASTIC, { r: 0.09 }); }
}

function bus(b, c, seed) {
  const h = 1.25, wr = 0.52, fz = 3.3, rz = -2.1, z0 = -4.85, z1 = 4.85;
  const red = c, white = 0xf3efe2, yellow = 0xffc414;
  busShell(b, {
    z0, z1, h, wr, fz, rz, sill: 1.72, win: 2.62, roof: 3.04, skirt: 0.55, bays: 8, winEnd: 4.55, post: white, seat: 0x1f5c8a, driverX: -0.68,
    upper: white, roofC: white, cuts: [1.3, 1.5], lower: (x, y) => (y > 1.5 ? white : y > 1.3 ? yellow : red),
  });
  // passenger door on the left side
  for (const [za, zb] of [[3.95, 4.3], [4.32, 4.67]]) {
    b.box(0.03, 1.12, zb - za, h + 0.022, 1.22, (za + zb) / 2, red, PAINT, { r: 0.012 });
    b.glass([[h + 0.045, 1.2, zb - 0.05], [h + 0.045, 1.2, za + 0.05], [h + 0.045, 1.72, za + 0.05], [h + 0.045, 1.72, zb - 0.05]], { frost: 1 });
  }
  b.box(0.2, 0.06, 0.8, h - 0.02, 0.5, 4.3, STEELC, STEEL);
  // grille, lamps, destination board
  b.box(1.0, 0.42, 0.06, 0, 1.06, z1 + 0.012, BLACK, PLASTIC, { r: 0.04 });
  for (let i = 0; i < 4; i++) b.box(0.92, 0.035, 0.03, 0, 0.93 + i * 0.09, z1 + 0.045, CHR, CHROME, { r: 0.012 });
  for (const s of [-1, 1]) {
    b.headlamp(s * 0.86, 1.04, z1 + 0.04, 0.13);
    b.lamp(s > 0 ? INDL : INDR, 0xff9a10, s * 1.09, 1.04, z1 - 0.01, { box: [0.1, 0.18, 0.08] });
    for (const x of [0.5, 0.95]) b.lamp(MARK, 0xff9a10, s * x, 2.95, z1 - 0.01, { r: 0.04 });
  }
  b.box(1.7, 0.34, 0.1, 0, 2.82, z1 - 0.01, BLACK, PLASTIC, { r: 0.04 });
  b.art('dest', 1.58, 0.27, (g, w, hh) => { fill(g, '#111', 0, 0, w, hh); text(g, 'વડોદરા – રેજાઈના', w / 2, hh * 0.53, hh * 0.76, '#ffd21f', { max: w * 0.95 }); }, 0, 2.82, z1 + 0.046);
  b.art('brow', 2.0, 0.24, (g, w, hh) => { fill(g, '#b71c1c', 0, 0, w, hh); border(g, w, hh, hh * 0.13); text(g, 'ઝડપી સેવા (હવામાન મુજબ)', w / 2, hh * 0.53, hh * 0.56, '#fff', { max: w * 0.9 }); }, 0, 1.52, z1 + 0.012);
  b.garland([-1.0, 2.6, z1 + 0.01], [1.0, 2.6, z1 + 0.01], 0.17, 40, 0.035);
  b.nimbu(0, 0.84, z1 + 0.13, 1.1);
  const side = (flip) => (g, w, hh) => {
    g.clearRect(0, 0, w, hh);
    text(g, 'ગરવી ગુજરાત યાત્રા', w * 0.5, hh * 0.45, hh * 0.56, '#fff', { stroke: '#5a0c0c', max: w * 0.55 });
    text(g, 'સલામત મુસાફરી • ગરમ ફાફડા • ઠંડો બરફ', w * 0.5, hh * 0.83, hh * 0.21, '#ffe082', { max: w * 0.6 });
    peacock(g, w * (flip > 0 ? 0.11 : 0.89), hh * 0.66, hh * 0.48, flip);
    flower(g, w * (flip > 0 ? 0.89 : 0.11), hh * 0.5, hh * 0.3, '#ffb300');
  };
  b.art('sideL', 4.6, 0.6, side(1), h + 0.032, 0.95, 0.65, { ry: Math.PI / 2, ppm: 220 });
  b.art('sideR', 4.6, 0.6, side(-1), -h - 0.032, 0.95, 0.65, { ry: -Math.PI / 2, ppm: 220 });
  lampsTail(b, 0.95, 1.05, z0 - 0.005, 0.2, 0.16);
  b.art('rear', 1.55, 0.6, (g, w, hh) => {
    g.clearRect(0, 0, w, hh);
    text(g, 'મુસાફરી મોંઘી, યાદો મફત', w / 2, hh * 0.3, hh * 0.24, '#fff', { stroke: '#5a0c0c', max: w * 0.96 });
    text(g, 'હૉર્ન ઓકે પ્લીઝ', w / 2, hh * 0.72, hh * 0.3, '#ffe082', { stroke: '#5a0c0c', max: w * 0.96 });
  }, 0, 1.05, z0 - 0.012, { ry: Math.PI });
  // ladder, roof carrier, luggage
  for (const x of [0.84, 1.14]) b.bar([x, 0.9, z0 - 0.08], [x, 3.3, z0 - 0.06], 0.025, CHR, CHROME);
  for (let y = 1.0; y < 3.25; y += 0.3) b.bar([0.84, y, z0 - 0.075], [1.14, y, z0 - 0.075], 0.018, CHR, CHROME);
  for (const s of [-1, 1]) { b.bar([s * 0.95, 3.31, -4.2], [s * 0.95, 3.31, 2.4], 0.03, BLACK, STEEL); for (let z = -4.2; z <= 2.5; z += 1.1) b.bar([s * 0.95, 3.0, z], [s * 0.95, 3.31, z], 0.025, BLACK, STEEL); }
  for (let z = -4.2; z <= 2.5; z += 1.1) b.bar([-0.95, 3.1, z], [0.95, 3.1, z], 0.02, BLACK, STEEL);
  const r = rng(seed + 3), cols = [0x8d5524, 0x2e5d8f, 0x7a1f2b, 0x4f6b35, 0xb08a55];
  for (let z = -3.7; z < 2.0; z += 0.78) {
    const w = 0.7 + r() * 0.8, ht = 0.18 + r() * 0.2, x = (r() - 0.5) * 0.3;
    b.box(w, ht, 0.66, x, 3.12 + ht / 2, z, cols[Math.floor(r() * 5)], CLOTH, { r: 0.09, seg: 2, ry: (r() - 0.5) * 0.25 });
    b.snow(x, z, w * 0.88, 0.56, () => 3.12 + ht, 0.07);
  }
  b.snow(0, 3.6, 2.0, 1.9, (x) => 3.09 - 0.12 * (x / h) ** 4, 0.08);
  plateBoth(b, seed, true, z1 + 0.13, 0.72, z0 - 0.09, 0.72, 0.46);
  return { wheels: [fz, rz, wr, 0.29, 'dual', 0.98], frontStyle: 'steel', frontX: 1.08 };
}

function citybus(b, c, seed) {
  const h = 1.3, wr = 0.5, fz = 3.7, rz = -2.3, z0 = -5.5, z1 = 5.5;
  const white = 0xeef1f3, teal = c, gold = 0xf2b134;
  busShell(b, {
    z0, z1, h, wr, fz, rz, sill: 1.35, win: 2.55, roof: 3.0, skirt: 0.38, bays: 7, winEnd: 4.45, post: BLACK, seat: 0x23506b, driverX: 0.72, roofRt: 0.2, tint: 0x56788c, rail: gold,
    upper: BLACK, roofC: white, cuts: [0.62, 1.02, 1.12], lower: (x, y) => (y < 0.62 ? DARK : y < 1.02 ? teal : y < 1.12 ? gold : white),
  });
  b.box(1.9, 0.24, 6.6, 0, 3.12, -1.0, white, PAINT, { r: 0.09 });
  for (let z = -3.6; z < 1.8; z += 0.5) b.box(1.2, 0.02, 0.26, 0, 3.245, z, DARK, PLASTIC);
  b.snow(0, -1.0, 1.75, 6.3, () => 3.245, 0.075);
  b.snow(0, 3.75, 2.1, 2.6, (x) => 3.045 - 0.1 * (x / h) ** 4, 0.08);
  // two glazed doors on the right (-x) side
  for (const zc of [4.85, -0.4]) {
    for (const d of [-0.27, 0.27]) {
      b.box(0.025, 2.05, 0.52, -h - 0.02, 1.48, zc + d, BLACK, GLOSS, { r: 0.01 });
      b.glass([[-h - 0.04, 0.62, zc + d - 0.2], [-h - 0.04, 0.62, zc + d + 0.2], [-h - 0.04, 2.38, zc + d + 0.2], [-h - 0.04, 2.38, zc + d - 0.2]], { tint: 0x8fb4c8, frost: 0.5 });
    }
    b.bar([-h - 0.04, 0.9, zc], [-h - 0.04, 1.9, zc], 0.018, gold, CHROME);
  }
  for (const s of [-1, 1]) {
    b.box(0.46, 0.2, 0.08, s * 0.94, 0.82, z1 - 0.005, BLACK, PLASTIC, { r: 0.06 });
    b.lamp(HEAD, 0xfff1c9, s * 0.84, 0.82, z1 + 0.035, { r: 0.075 });
    b.lamp(HEAD, 0xfff1c9, s * 1.02, 0.82, z1 + 0.035, { r: 0.06 });
    b.lamp(s > 0 ? INDL : INDR, 0xff9a10, s * 1.18, 0.82, z1 - 0.01, { box: [0.07, 0.16, 0.08] });
    for (const x of [0.3, 1.0]) b.lamp(MARK, 0xff9a10, s * x, 2.94, z1 - 0.02, { r: 0.035 });
  }
  b.box(2.2, 0.36, 0.08, 0, 2.75, z1 - 0.015, BLACK, GLOSS, { r: 0.04 });
  b.art('dest', 2.05, 0.28, (g, w, hh) => { fill(g, '#0a0a0a', 0, 0, w, hh); text(g, '૭  બ્રોડવે · BROADWAY', w / 2, hh * 0.54, hh * 0.68, '#ffb020', { max: w * 0.94 }); }, 0, 2.75, z1 + 0.03);
  b.art('front', 1.5, 0.3, (g, w, hh) => { g.clearRect(0, 0, w, hh); text(g, 'QUEEN CITY LOOP', w / 2, hh * 0.5, hh * 0.52, '#0f5f63', { max: w * 0.96 }); }, 0, 1.2, z1 + 0.012);
  const side = (flip) => (g, w, hh) => {
    g.clearRect(0, 0, w, hh);
    text(g, 'રેજાઈના સિટી બસ', w * 0.5, hh * 0.38, hh * 0.6, '#fff', { max: w * 0.6 });
    text(g, 'QUEEN CITY LOOP', w * 0.5, hh * 0.82, hh * 0.3, '#ffd468', { max: w * 0.5 });
    // wheat sheaves
    for (const x of [0.12, 0.88]) for (let i = -3; i <= 3; i++) {
      g.strokeStyle = '#c98f1d'; g.lineWidth = hh * 0.03; g.beginPath(); g.moveTo(w * x, hh * 0.95); g.quadraticCurveTo(w * x + i * hh * 0.05, hh * 0.5, w * x + i * hh * 0.16, hh * 0.22); g.stroke();
      for (let k = 0; k < 4; k++) petal(g, w * x + i * hh * (0.16 - k * 0.022), hh * (0.2 + k * 0.08), -1.57 + i * 0.3 + (k % 2 ? 0.5 : -0.5), hh * 0.14, hh * 0.035, '#e0a82e');
    }
  };
  b.art('sideL', 3.8, 0.4, side(1), h + 0.032, 0.81, 0.7, { ry: Math.PI / 2, ppm: 260 });
  b.art('sideR', 3.8, 0.4, side(-1), -h - 0.032, 0.81, 2.0, { ry: -Math.PI / 2, ppm: 260 });
  lampsTail(b, 1.05, 1.0, z0 - 0.005, 0.16, 0.2);
  for (let i = 0; i < 5; i++) b.box(1.4, 0.035, 0.03, 0, 0.72 + i * 0.09, z0 - 0.01, DARK, PLASTIC);
  b.art('rear', 1.7, 0.32, (g, w, hh) => { g.clearRect(0, 0, w, hh); text(g, 'ટૂંકમાં પહોંચીશું. કદાચ.', w / 2, hh * 0.5, hh * 0.56, '#0f5f63', { max: w * 0.96 }); }, 0, 1.22, z0 - 0.012, { ry: Math.PI });
  plateBoth(b, seed, true, z1 + 0.13, 0.54, z0 - 0.09, 0.54, 0.42);
  return { wheels: [fz, rz, wr, 0.27, 'dual', 1.04], frontStyle: 'steel', frontX: 1.14 };
}

// ---------------------------------------------------------------- snow plow
function plow(b, c, seed) {
  const wr = 0.55, fz = 1.9, rz = -2.2;
  for (const s of [-1, 1]) b.box(0.16, 0.26, 6.2, s * 0.55, 0.88, -0.4, BLACK, STEEL);
  b.bar([-1.0, wr, fz], [1.0, wr, fz], 0.09, DARK, STEEL); b.bar([-0.9, wr, rz], [0.9, wr, rz], 0.11, DARK, STEEL);
  // long sloped hood and cab
  b.loft({ z0: 1.3, z1: 2.8, top: [[1.3, 2.02], [2.5, 1.82], [2.8, 1.66]], bot: 0.95, half: [[1.3, 0.82], [2.8, 0.7]], rt: 0.28, color: c, ends: 0.12 });
  for (const s of [-1, 1]) {
    const f = [[fz - 0.82, 0.92], [fz - 0.62, 1.22], [fz - 0.3, 1.38], [fz + 0.3, 1.38], [fz + 0.62, 1.22], [fz + 0.82, 0.92], [fz + 0.68, 0.92], [fz + 0.4, 1.2], [fz - 0.4, 1.2], [fz - 0.68, 0.92]];
    b.slab(f, 0.5, c, PAINT, { x: s * 0.98, bevel: 0.04 });
    b.headlamp(s * 0.98, 1.5, 2.3, 0.11, { shell: c });
    b.bar([s * 0.98, 1.34, 2.22], [s * 0.98, 1.5, 2.18], 0.05, c, PAINT);
    b.lamp(s > 0 ? INDL : INDR, 0xff9a10, s * 1.15, 1.38, 2.34, { box: [0.12, 0.1, 0.08] });
  }
  b.box(1.0, 0.56, 0.06, 0, 1.32, 2.8, BLACK, PLASTIC, { r: 0.03 });
  for (let i = -4; i <= 4; i++) b.box(0.035, 0.5, 0.04, i * 0.105, 1.32, 2.84, CHR, CHROME);
  b.loft({ z0: -0.15, z1: 1.35, top: 1.85, bot: 0.95, half: 1.15, rt: 0.08, color: (x, y, z) => (y > 1.8 && Math.abs(x) < 1.0 ? INTERIOR : c), ends: 0.1 });
  b.loft({ z0: -0.15, z1: 1.3, top: 2.95, bot: 2.72, half: 1.1, rt: 0.18, rb: 0.02, color: c });
  for (const s of [-1, 1]) {
    for (const [z, zt] of [[1.27, 1.14], [-0.08, -0.08]]) b.bar([s * 1.09, 1.82, z], [s * 1.04, 2.76, zt], 0.055, c, PAINT);
    b.glass([[s * 1.09, 1.84, -0.02], [s * 1.09, 1.84, 1.22], [s * 1.05, 2.74, 1.1], [s * 1.05, 2.74, -0.02]], { frost: 1 });
    b.tube([[s * 1.1, 2.5, 1.2], [s * 1.36, 2.45, 1.4], [s * 1.36, 1.95, 1.4], [s * 1.12, 1.85, 1.28]], 0.022, BLACK, STEEL, { n: 28 });
    b.box(0.17, 0.4, 0.09, s * 1.38, 2.2, 1.4, BLACK, PLASTIC, { r: 0.04 });
    b.box(0.13, 0.34, 0.015, s * 1.38, 2.2, 1.35, CHR, CHROME);
    b.box(0.3, 0.06, 0.6, s * 1.02, 0.72, 0.55, STEELC, STEEL);
    b.bar([s * 1.0, 2.9, 0.1], [s * 1.0, 3.12, 0.1], 0.03, BLACK, STEEL);
    b.mudflap(s * 1.0, 0.6, rz - wr - 0.2, 0.55, 0.6);
  }
  b.glass([[1.04, 1.86, 1.3], [-1.04, 1.86, 1.3], [-0.99, 2.74, 1.18], [0.99, 2.74, 1.18]], { frost: 1.2 });
  b.box(2.2, 0.95, 0.08, 0, 2.3, -0.12, c, PAINT);
  b.seat(0.6, 1.72, 0.45, 0.58, BLACK, 0.6); b.steering(0.6, 2.05, 1.0, 0.22);
  b.box(2.0, 0.16, 0.3, 0, 1.88, 1.16, INTERIOR, PLASTIC, { r: 0.05 });
  b.wiper(0.12, 1.88, 1.3, 0.6, 0.13); b.wiper(-0.85, 1.88, 1.3, 0.6, 0.13);
  // amber beacons
  b.box(2.1, 0.07, 0.2, 0, 3.14, 0.1, BLACK, STEEL);
  for (const s of [-1, 1]) {
    b.lamp(s > 0 ? BEACA : BEACB, 0xffa000, s * 0.82, 3.27, 0.1, { box: [0.22, 0.2, 0.22] });
    b.cyl(0.14, 0.14, 0.05, s * 0.82, 3.17, 0.1, CHR, CHROME);
  }
  b.snow(0, 0.75, 1.9, 1.0, (x) => 2.99 - 0.08 * (x / 1.1) ** 4, 0.1);
  b.snow(0, 1.7, 1.2, 0.6, (x, z) => interp([[1.3, 2.05], [2.5, 1.85]], z), 0.06);
  // salt hopper
  const hop = [[-3.55, 2.45], [-0.55, 2.45], [-0.85, 1.25], [-3.25, 1.25]];
  b.slab(hop, 2.3, c, PAINT, { bevel: 0.07 });
  for (const s of [-1, 1]) { for (let z = -3.1; z <= -0.9; z += 0.73) b.box(0.08, 1.1, 0.1, s * 1.16, 1.88, z, c, PAINT); b.bar([s * 1.14, 2.5, -3.55], [s * 1.14, 2.5, -0.55], 0.05, BLACK, STEEL); }
  b.loft({ z0: -3.45, z1: -0.65, top: [[-3.45, 2.5], [-2.6, 2.82], [-1.9, 2.7], [-1.3, 2.84], [-0.65, 2.5]], bot: 2.38, half: 1.05, rt: 0.4, color: 0xa9825a, fin: CLOTH });
  b.snow(0, -2.05, 1.5, 2.3, (x, z) => interp([[-3.45, 2.52], [-2.6, 2.86], [-1.9, 2.74], [-1.3, 2.88], [-0.65, 2.52]], z) - 0.1 * x * x, 0.06);
  b.box(1.9, 0.2, 2.6, 0, 1.12, -2.05, BLACK, STEEL);
  b.cyl(0.3, 0.3, 0.07, 0.4, 0.72, -3.65, STEELC, STEEL);
  b.bar([0.4, 1.2, -3.35], [0.4, 0.75, -3.65], 0.09, BLACK, STEEL);
  for (let i = 0; i < 24; i++) b.sphere(0.022, 0.4 + (noise(i, 1, 2) - 0.5) * 1.1, 0.15 + noise(i, 2, 3) * 0.5, -3.8 - noise(i, 3, 4) * 0.45, 0xb99a6a, CLOTH, { seg: 5, h: 4 });
  // fuel tank
  b.cyl(0.34, 0.34, 1.0, -0.95, 0.85, -0.45, STEELC, STEEL, { axis: 'z', seg: 18 });
  lampsTail(b, 0.95, 1.12, -3.62, 0.18, 0.12);
  // curved blade, angled
  const M = 22, K = 10, pos = [], idx = [];
  const bladeP = (u, v, off) => {
    const x = (u - 0.5) * 3.2, ht = lerp(1.25, 1.55, u);
    const y = 0.09 + v * ht;
    const curve = 0.34 * ((v - 0.45) ** 2) * 2.2;
    return [x, y, 3.62 + curve - (u - 0.5) * 0.55 + off];
  };
  for (const off of [0.035, -0.035]) {
    const base = pos.length / 3;
    for (let j = 0; j <= K; j++) for (let i = 0; i <= M; i++) pos.push(...bladeP(i / M, j / K, off));
    for (let j = 0; j < K; j++) for (let i = 0; i < M; i++) {
      const a = base + j * (M + 1) + i, d = a + M + 1;
      if (off > 0) idx.push(a, a + 1, d, a + 1, d + 1, d); else idx.push(a, d, a + 1, a + 1, d, d + 1);
    }
  }
  const bg = new THREE.BufferGeometry();
  bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setIndex(idx); bg.computeVertexNormals();
  b.add(bg, (x, y) => (y < 0.3 ? 0x50565c : 0xf07a12), [0.45, 0.35]);
  for (const v of [0, 1]) b.tube([0, 0.25, 0.5, 0.75, 1].map((u) => bladeP(u, v, 0)), v ? 0.055 : 0.05, v ? BLACK : STEELC, STEEL, { n: 24 });
  for (const u of [0, 1]) b.tube([0, 0.25, 0.5, 0.75, 1].map((v) => bladeP(u, v, 0)), 0.05, BLACK, STEEL);
  for (const s of [-1, 1]) {
    b.bar([s * 0.55, 0.85, 2.7], [s * 0.8, 0.55, 3.55], 0.08, BLACK, STEEL);
    b.bar([s * 0.45, 1.25, 2.85], [s * 0.8, 1.0, 3.55], 0.045, CHR, CHROME);
    const u = s > 0 ? 0.99 : 0.01, p = bladeP(u, 1, 0);
    b.bar(p, [p[0], p[1] + 0.55, p[2]], 0.018, 0xff5500, PAINT);
    b.sphere(0.055, p[0], p[1] + 0.57, p[2], 0xff5500, GLOSS);
  }
  b.box(1.4, 0.3, 0.3, 0, 0.82, 2.75, BLACK, STEEL);
  // thrown snow along the blade edge
  b.snow(0.3, 3.82, 2.6, 0.42, () => 0.04, 0.24);
  const side = (g, w, hh) => {
    g.clearRect(0, 0, w, hh);
    text(g, 'બરફ હટાવ ટુકડી', w / 2, hh * 0.34, hh * 0.45, '#111', { max: w * 0.95 });
    text(g, 'પાછળ રહો, ભાઈ — મીઠું ઊડે છે', w / 2, hh * 0.78, hh * 0.27, '#111', { max: w * 0.95 });
  };
  b.sides('side', 1.9, 0.56, side, 1.212, 1.87, -2.0);
  b.sides('door', 0.9, 0.34, (g, w, hh) => { g.clearRect(0, 0, w, hh); text(g, 'રેજાઈના', w / 2, hh * 0.5, hh * 0.72, '#111', { max: w * 0.95 }); }, 1.182, 1.43, 0.6);
  b.art('chev', 2.1, 0.34, (g, w, hh) => {
    fill(g, '#ffd21f', 0, 0, w, hh);
    for (let x = 0; x < w / 2 + hh; x += hh) for (const s of [-1, 1]) { g.fillStyle = '#111'; g.save(); g.translate(w / 2, 0); g.scale(s, 1); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + hh * 0.5, 0); g.lineTo(x + hh * 1.3, hh); g.lineTo(x + hh * 0.8, hh); g.fill(); g.restore(); }
  }, 0, 1.52, -3.56, { ry: Math.PI });
  plateBoth(b, seed, true, 2.91, 0.82, -3.66, 0.72, 0.4);
  return { wheels: [fz, rz, wr, 0.32, 'dual', 1.02], frontStyle: 'steel', frontX: 1.08 };
}

const BUILD = { rickshaw, hatch, sedan, suv, scooter, bike, chakdo, tempo, truck, bus, citybus, police, plow };
const DEFAULT_COLOR = {
  rickshaw: [0x0f8a45], hatch: CAR_COLORS, sedan: CAR_COLORS, suv: [0x7a1c1c, 0x3f5a3a, 0x2c4a78, 0x3a3d42],
  scooter: [0x1aa7a1, 0xc62828, 0x6a4c93, 0x2457b3, 0xe8e2d0], bike: [0x9b1c1c, 0x1c1f26, 0x1d4e89], chakdo: [0x1561b8, 0x0f7a4a, 0xc0392b],
  tempo: [0xf1f1ec, 0xf2b705, 0x1e6fb8], truck: [0xc62828], bus: [0xc22a22], citybus: [0x0f7f83], police: [0xffffff], plow: [0xf08a12],
};

// ---------------------------------------------------------------- assembly
const atlases = new Map(), templates = new Map();
const merge = (list) => (list.length ? mergeGeometries(list) : null);

// [canvas size, texel density factor]; kept small because traffic builds several variants
const ATLAS = { truck: [2048, 0.68], rickshaw: [1024, 0.7], bus: [1024, 0.8], citybus: [1024, 0.75], chakdo: [1024, 0.8], tempo: [1024, 0.75], plow: [1024, 0.8], police: [1024, 0.8], suv: [1024, 0.7], hatch: [512, 0.8], sedan: [512, 0.8], scooter: [512, 0.7], bike: [512, 0.7] };

function template(id, color, variant) {
  const key = `${id}|${color}|${variant}`;
  if (templates.has(key)) return templates.get(key);
  const akey = `${id}|${variant}`;
  let atlas = atlases.get(akey);
  if (!atlas) atlases.set(akey, (atlas = new Atlas(...ATLAS[id])));
  const b = new Builder(atlas);
  const info = BUILD[id](b, color, variant);
  const geo = {};
  for (const [k, v] of Object.entries(b.b)) geo[k] = merge(v);
  const t = { geo, info, atlas };
  templates.set(key, t);
  return t;
}

export function createVehicle(id, { color, seed = 0 } = {}) {
  const spec = VEHICLES[id];
  if (!spec) throw new Error('unknown vehicle ' + id);
  const s = Math.abs(Math.floor(seed));
  const palette = DEFAULT_COLOR[id];
  const col = color === undefined || color === null ? palette[s % palette.length] : new THREE.Color(color).getHex();
  const { geo, info, atlas } = template(id, col, id === 'truck' || id === 'bus' ? s % 2 : s % 3);

  const group = new THREE.Group();
  group.name = 'vehicle:' + id;
  const uLamp = { value: [0.12, 0.12, 0, 0, 0, 0, 0.25] };
  const lampMat = lampMaterial({ uLamp });
  const state = { head: false, brake: false, indicator: 0, beacon: false };
  const update = () => {
    const t = performance.now() / 1000;
    const blink = (t * 2.6) % 2 < 1.2;
    const l = uLamp.value, ind = state.indicator;
    l[HEAD] = state.head ? 2.6 : 0.12;
    l[TAIL] = state.brake ? 3.2 : state.head ? 0.9 : 0.12;
    l[INDL] = blink && (ind === -1 || ind === 2) ? 3 : 0.1;
    l[INDR] = blink && (ind === 1 || ind === 2) ? 3 : 0.1;
    const f = (t * 8) % 8, on = (a) => (a ? (Math.floor(f) % 2 === 0 ? 2.4 : 0.6) : 0.1);
    l[BEACA] = state.beacon ? on(f < 4) : 0.1;
    l[BEACB] = state.beacon ? on(f >= 4) : 0.1;
    l[MARK] = state.head ? 2 : 0.25;
  };

  const meshes = [];
  const mesh = (g, mat, parent, cast = true) => {
    const m = new THREE.Mesh(g, mat);
    m.castShadow = cast; m.receiveShadow = true;
    parent.add(m);
    meshes.push({ m, base: g });
    return m;
  };
  if (geo.body) mesh(geo.body, BODY_MAT, group);
  if (geo.art) mesh(geo.art, atlas.mat, group, false);
  if (geo.glass) mesh(geo.glass, GLASS_MAT, group, false).renderOrder = 2;
  if (geo.lamp) mesh(geo.lamp, lampMat, group, false).onBeforeRender = update;

  const [fz, rz, radius, width, style, trackHalf] = info.wheels;
  const wheels = [];
  let fork = null, axis = null;
  if (info.fork) {
    const p = new THREE.Vector3(...info.fork);
    fork = new THREE.Group(); fork.position.copy(p); group.add(fork);
    axis = new THREE.Vector3(0, p.y - radius, p.z - fz).normalize();
    for (const [k, mat] of [['fork', BODY_MAT], ['forkLamp', lampMat]]) if (geo[k]) {
      const m = mesh(geo[k], mat, fork, k === 'fork');
      m.position.copy(p).negate();
      if (k === 'forkLamp') m.onBeforeRender = update;
    }
  }
  const addWheel = (x, z, front) => {
    const side = x < 0 ? -1 : 1;
    const st = front && info.frontStyle ? info.frontStyle : style;
    const pivot = new THREE.Group();
    const host = front && fork ? fork : group;
    pivot.position.set(x, radius, z);
    if (host === fork) pivot.position.sub(fork.position);
    const m = new THREE.Mesh(wheelGeometry(radius, width, st, side), BODY_MAT);
    m.castShadow = true; m.receiveShadow = true;
    pivot.add(m); host.add(pivot);
    wheels.push({ obj: pivot, radius, front, mesh: m });
  };
  const fx = info.frontX ?? trackHalf;
  if (trackHalf === 0) { addWheel(0, fz, true); addWheel(0, rz, false); }
  else {
    if (info.single) addWheel(0, fz, true); else { addWheel(fx, fz, true); addWheel(-fx, fz, true); }
    addWheel(trackHalf, rz, false); addWheel(-trackHalf, rz, false);
  }

  let damaged = [];
  return {
    id, spec, group,
    wheels: wheels.map(({ obj, radius: r, front }) => ({ obj, radius: r, front })),
    setSteer(rad) {
      if (fork) fork.quaternion.setFromAxisAngle(axis, rad);
      else for (const w of wheels) if (w.front) w.obj.rotation.y = rad;
    },
    spin(distance) { for (const w of wheels) w.mesh.rotation.x = (w.mesh.rotation.x + distance / w.radius) % (Math.PI * 2); },
    setLights(o = {}) { Object.assign(state, o); update(); },
    setDamage(amount) {
      const d = Math.max(0, Math.min(1, amount));
      for (const g of damaged) g.dispose();
      damaged = [];
      const L = spec.length / 2, W = spec.width / 2;
      for (const { m, base } of meshes) {
        if (!d) { m.geometry = base; continue; }
        const g = base.clone(), p = g.attributes.position, off = m.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
          // position-only crumple so every layer (paint, art, glass, lamps) stays together
          const e = Math.max(0, Math.abs(z + off.z) / L - 0.55) * 2.2 + Math.max(0, Math.abs(x + off.x) / W - 0.75) * 1.2;
          const k = d * e * 0.16 * (0.5 + 0.5 * Math.sin(x * 9 + y * 7) * Math.sin(z * 8 - y * 5));
          p.setXYZ(i, x - Math.sign(x) * k * 0.7, y - k * 0.45, z - Math.sign(z) * k);
        }
        if (m.material === BODY_MAT) {
          const c = g.attributes.color, q = base.attributes.position;
          for (let i = 0; i < c.count; i++) {
            const x = q.getX(i), y = q.getY(i), z = q.getZ(i);
            const blot = Math.sin(x * 4.3 + y * 2.1) * Math.sin(z * 3.7 - y * 5.2) + 0.5 * Math.sin(x * 11 + z * 9);
            const k = 1 - d * 0.55 * Math.max(0, Math.min(1, blot * 1.4));
            c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
          }
        }
        g.computeBoundingSphere();
        damaged.push(g);
        m.geometry = g;
      }
    },
    dispose() {
      // templates, atlases and wheel geometry are shared and stay cached
      for (const g of damaged) g.dispose();
      lampMat.dispose();
      group.removeFromParent();
    },
  };
}
