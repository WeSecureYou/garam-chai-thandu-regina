// Procedural vehicle geometry builder, automotive loft/arch/glass/lamp/wheel helpers, and folk-art canvas atlas.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  PAINT, PAINT_SOLID, PLASTIC, TRIM, CHROME, REFLECTOR, BRUSHED, RUBBER, SNOW, CLOTH,
  LEATHER, STEEL, UNDERBODY, GLOSS, BRAKE_DISC, CALIPER,
  BLACK, DARK, CHARCOAL, CHR, STEELC, ALUM, SNOWC, INTERIOR, INTERIOR_LT, SEAT,
  HEAD, TAIL, INDL, INDR, BEACA, BEACB, MARK,
} from './vehicles-mats.js';

export const rng = (s) => () => {
  s = (s + 0x6D2B79F5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const noise = (x, y, z) => {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return s - Math.floor(s);
};
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0 || 1), 0, 1);
  return t * t * (3 - 2 * t);
};
export const interp = (pts, z) => {
  if (z <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (z <= pts[i][0]) {
      const t = (z - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0] || 1);
      return lerp(pts[i - 1][1], pts[i][1], t);
    }
  }
  return pts[pts.length - 1][1];
};

// Smooth cosine interpolation for flowing automotive curves
export const interpSmooth = (pts, z) => {
  if (z <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (z <= pts[i][0]) {
      const t = (z - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0] || 1);
      const s = t * t * (3 - 2 * t);
      return lerp(pts[i - 1][1], pts[i][1], s);
    }
  }
  return pts[pts.length - 1][1];
};

const _c = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);

// Cut triangles along axis-aligned planes (axis 1 = Y height bands, axis 2 = Z front/rear bands)
export function splitAtPlanes(geo, vals, axis = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const P = g.attributes.position.array, N = g.attributes.normal.array;
  let tris = [];
  for (let i = 0; i < P.length; i += 9) {
    tris.push([0, 3, 6].map((k) => [P[i + k], P[i + k + 1], P[i + k + 2], N[i + k], N[i + k + 1], N[i + k + 2]]));
  }
  for (const val of vals) {
    const next = [];
    for (const t of tris) {
      const hi = [], lo = [];
      for (let i = 0; i < 3; i++) {
        const a = t[i], c = t[(i + 1) % 3];
        (a[axis] >= val ? hi : lo).push(a);
        if ((a[axis] - val) * (c[axis] - val) < 0) {
          const k = (val - a[axis]) / (c[axis] - a[axis]);
          const m = a.map((v, j) => v + (c[j] - v) * k);
          hi.push(m);
          lo.push(m);
        }
      }
      for (const poly of [hi, lo]) {
        for (let i = 1; i + 1 < poly.length; i++) next.push([poly[0], poly[i], poly[i + 1]]);
      }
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
export const splitAtHeights = (geo, ys) => splitAtPlanes(geo, ys, 1);

// Recompute smooth vertex normals while keeping edges sharper than creaseDeg crisp (non-indexed output)
export function computeCreaseNormals(geo, creaseDeg = 42) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const P = g.attributes.position.array;
  const n = P.length / 3;
  const cosThresh = Math.cos((creaseDeg * Math.PI) / 180);

  // Face normals (unnormalized = area-weighted)
  const fn = new Float32Array(n);
  const fnu = new Float32Array(n);
  for (let i = 0; i < n; i += 3) {
    const ax = P[i * 3], ay = P[i * 3 + 1], az = P[i * 3 + 2];
    const bx = P[i * 3 + 3] - ax, by = P[i * 3 + 4] - ay, bz = P[i * 3 + 5] - az;
    const cx = P[i * 3 + 6] - ax, cy = P[i * 3 + 7] - ay, cz = P[i * 3 + 8] - az;
    const nx = by * cz - bz * cy, ny = bz * cx - bx * cz, nz = bx * cy - by * cx;
    fn[i] = nx; fn[i + 1] = ny; fn[i + 2] = nz;
    const len = Math.hypot(nx, ny, nz) || 1;
    fnu[i] = nx / len; fnu[i + 1] = ny / len; fnu[i + 2] = nz / len;
  }

  // Group vertices by snapped position using numeric hash (zero per-vertex strings)
  const qx = new Int32Array(n), qy = new Int32Array(n), qz = new Int32Array(n);
  const head = new Map(), next = new Int32Array(n).fill(-1);
  const vHead = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const x = Math.round(P[i * 3] * 1000) | 0;
    const y = Math.round(P[i * 3 + 1] * 1000) | 0;
    const z = Math.round(P[i * 3 + 2] * 1000) | 0;
    qx[i] = x; qy[i] = y; qz[i] = z;
    const h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791);
    const prev = head.get(h);
    if (prev !== undefined) next[i] = prev;
    head.set(h, i);
    vHead[i] = h;
  }

  const outN = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const f = ((i / 3) | 0) * 3;
    const nux = fnu[f], nuy = fnu[f + 1], nuz = fnu[f + 2];
    const x = qx[i], y = qy[i], z = qz[i];
    let sx = 0, sy = 0, sz = 0;
    for (let j = head.get(vHead[i]); j !== -1; j = next[j]) {
      if (qx[j] !== x || qy[j] !== y || qz[j] !== z) continue;
      const ff = ((j / 3) | 0) * 3;
      const dot = nux * fnu[ff] + nuy * fnu[ff + 1] + nuz * fnu[ff + 2];
      if (dot >= cosThresh) {
        sx += fn[ff]; sy += fn[ff + 1]; sz += fn[ff + 2];
      }
    }
    const len = Math.hypot(sx, sy, sz) || 1;
    outN[i * 3] = sx / len;
    outN[i * 3 + 1] = sy / len;
    outN[i * 3 + 2] = sz / len;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(outN, 3));
  return g;
}

// ---------------------------------------------------------------- Atlas (canvas texture packer)
export class Atlas {
  constructor(size, scale = 1) {
    this.size = size;
    this.scale = scale;
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = size;
    this.g = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 8;
    this.mat = new THREE.MeshStandardMaterial({
      map: this.tex,
      roughness: 0.48,
      metalness: 0.08,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
    });
    this.regions = new Map();
    this.x = 0; this.y = 0; this.row = 0;
  }
  region(key, wm, hm, ppm, draw) {
    let r = this.regions.get(key);
    if (r) return r;
    const w = Math.min(this.size - 8, Math.max(32, Math.round(wm * ppm * this.scale)));
    const h = Math.max(32, Math.round((w * hm) / wm));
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

// ---------------------------------------------------------------- Builder
export class Builder {
  constructor(atlas, wearCfg = {}) {
    this.atlas = atlas;
    this.b = { body: [], art: [], glass: [], lamp: [], fork: [], forkLamp: [], bar: [] };
    this.saltBase = wearCfg.saltBase ?? 0.22;
    this.saltHeight = wearCfg.saltHeight ?? 0.62;
    this.saltAmount = wearCfg.saltAmount ?? 0.72;
    this.rustLevel = wearCfg.rustLevel ?? 0.08;
    this.snowLevel = wearCfg.snowLevel ?? 0.45;
    this.arches = wearCfg.arches ?? [];
    this.rearZ = wearCfg.rearZ ?? -99;
  }
  setWear(cfg) { Object.assign(this, cfg); }
  _push(bucket, g) { this.b[bucket].push(g); }

  // Generic vertex-coloured PBR part with rm (vec3: rough, metal, clearcoat) & wear (vec4: salt, snow, rust, ao)
  add(geo, color, fin = PAINT, bucketOrOpts = 'body') {
    const o = typeof bucketOrOpts === 'string' ? { bucket: bucketOrOpts } : (bucketOrOpts || {});
    const bucket = o.bucket ?? 'body';
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position.array;
    const nor = g.attributes.normal.array;
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 3);
    const rm = new Float32Array(n * 3);
    const wear = new Float32Array(n * 4);
    const f3 = fin.length >= 3 ? fin : [fin[0], fin[1], 0];
    const noWear = !!o.noWear;
    const isPaint = f3[2] > 0.1 || fin === PAINT || fin === PAINT_SOLID;
    const rustMul = o.rust ?? (noWear ? 0 : isPaint || f3[1] > 0.5 ? this.rustLevel : this.rustLevel * 0.3);
    const snowMul = o.snow ?? (noWear ? 0 : this.snowLevel);
    const saltMul = o.salt ?? (noWear ? 0 : this.saltAmount);
    const fixedAo = typeof o.ao === 'number' ? o.ao : null;

    if (typeof color !== 'function') _c.set(color);
    for (let i = 0; i < n; i++) {
      const ix = i * 3;
      if (typeof color === 'function' && i % 3 === 0) {
        _c.set(color(
          (p[ix] + p[ix + 3] + p[ix + 6]) / 3,
          (p[ix + 1] + p[ix + 4] + p[ix + 7]) / 3,
          (p[ix + 2] + p[ix + 5] + p[ix + 8]) / 3
        ));
      }
      col[ix] = _c.r; col[ix + 1] = _c.g; col[ix + 2] = _c.b;
      rm[ix] = f3[0]; rm[ix + 1] = f3[1]; rm[ix + 2] = f3[2];

      const vx = p[ix], vy = p[ix + 1], vz = p[ix + 2];
      const ny = nor[ix + 1];

      // Road salt rises from sill & splashes strongly around wheel arches and rear tail
      let sVal = 0;
      if (saltMul > 0) {
        const hT = 1 - smoothstep(this.saltBase, this.saltBase + this.saltHeight, vy);
        let archSplash = 0;
        for (let a = 0; a < this.arches.length; a++) {
          const [az, ar, ay] = this.arches[a];
          const dz = vz - az, dy = vy - ay;
          const dist = Math.hypot(dz, dy);
          // strongest behind the wheel and around the arch lip
          const behind = dz < 0 ? 1.25 : 0.72;
          archSplash = Math.max(archSplash, (1 - smoothstep(ar * 0.9, ar + 0.42, dist)) * behind);
        }
        const rearSpray = this.rearZ > -50 ? (1 - smoothstep(0, 0.75, Math.abs(vz - this.rearZ))) * (1 - smoothstep(this.saltBase, this.saltBase + this.saltHeight * 1.45, vy)) * 0.65 : 0;
        sVal = clamp((hT * 0.78 + archSplash * 0.68 + rearSpray) * saltMul, 0, 1);
      }

      // Light rust along lower seams, wheel lips, and exposed edges
      let rVal = 0;
      if (rustMul > 0) {
        const low = 1 - smoothstep(this.saltBase, this.saltBase + this.saltHeight * 1.5, vy);
        rVal = clamp((low * 0.75 + 0.25) * rustMul, 0, 1);
      }

      // Upward-facing snow dusting controlled by shader normal, masked by snowMul
      const snVal = clamp(snowMul * (vy > this.saltBase + 0.12 ? 1 : 0.3), 0, 1);

      // Baked subtle ambient occlusion: darken very low undersides & downward faces
      let aoVal = 1.0;
      if (typeof o.ao === 'function') aoVal = o.ao(vx, vy, vz);
      else if (fixedAo !== null) aoVal = fixedAo;
      else if (!noWear) {
        const lowAo = lerp(0.68, 1.0, smoothstep(this.saltBase - 0.08, this.saltBase + 0.36, vy));
        const downAo = ny < -0.35 ? lerp(0.62, 1.0, smoothstep(-1.0, -0.35, ny)) : 1.0;
        aoVal = lowAo * downAo;
      }

      const wix = i * 4;
      wear[wix] = sVal; wear[wix + 1] = snVal; wear[wix + 2] = rVal; wear[wix + 3] = aoVal;
    }

    const out = new THREE.BufferGeometry();
    out.setAttribute('position', g.attributes.position);
    out.setAttribute('normal', g.attributes.normal);
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.setAttribute('rm', new THREE.BufferAttribute(rm, 3));
    out.setAttribute('wear', new THREE.BufferAttribute(wear, 4));
    this._push(bucket, out);
  }

  box(w, h, d, x, y, z, color, fin, o = {}) {
    const minDim = Math.min(w, h, d);
    const reqR = o.r ?? (minDim > 0.14 ? 0.022 : 0);
    const r = Math.min(reqR, w / 2.05, h / 2.05, d / 2.05);
    const g = r > 0.008 && o.seg !== 0 ? new RoundedBoxGeometry(w, h, d, o.seg ?? 1, r) : new THREE.BoxGeometry(w, h, d);
    if (o.rx) g.rotateX(o.rx);
    if (o.ry) g.rotateY(o.ry);
    if (o.rz) g.rotateZ(o.rz);
    g.translate(x, y, z);
    this.add(g, color, fin, o);
  }
  cyl(r1, r2, h, x, y, z, color, fin, o = {}) {
    const g = new THREE.CylinderGeometry(r1, r2, h, o.seg ?? 12, 1, !!o.open);
    if (o.axis === 'x') g.rotateZ(Math.PI / 2);
    if (o.axis === 'z') g.rotateX(Math.PI / 2);
    if (o.rx) g.rotateX(o.rx);
    if (o.ry) g.rotateY(o.ry);
    if (o.rz) g.rotateZ(o.rz);
    g.translate(x, y, z);
    this.add(g, color, fin, o);
  }
  sphere(r, x, y, z, color, fin, o = {}) {
    const g = new THREE.SphereGeometry(r, o.seg ?? 9, o.h ?? 7);
    if (o.s) g.scale(...o.s);
    g.translate(x, y, z);
    this.add(g, color, fin, o);
  }
  bar(a, b, r, color, fin, o = {}) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
    if (len < 1e-4) return;
    const g = new THREE.CylinderGeometry(r, o.r2 ?? r, len, o.seg ?? 7, 1, false);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
    g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
    this.add(g, color, fin, o);
  }
  plate3(corners, t, color, fin, o = {}) {
    const pts = [];
    for (const [x, y, z] of corners) pts.push(new THREE.Vector3(x - t / 2, y, z), new THREE.Vector3(x + t / 2, y, z));
    const g = computeCreaseNormals(new ConvexGeometry(pts), 42);
    this.add(g, color, fin, o);
  }
  // Swept quad prism between 4 bottom corners and 4 top corners (clean tapered pillars with exact joins)
  strutQuad(bot, top, color, fin, o = {}) {
    const pts = [...bot, ...top].map((p) => new THREE.Vector3(...p));
    const g = computeCreaseNormals(new ConvexGeometry(pts), 38);
    this.add(g, color, fin, o);
  }
  tube(pts, r, color, fin, o = {}) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', o.tension ?? 0.25);
    this.add(new THREE.TubeGeometry(curve, o.n ?? Math.max(8, pts.length * 4), r, o.seg ?? 6, false), color, fin, o);
  }
  torus(R, r, x, y, z, color, fin, o = {}) {
    const g = new THREE.TorusGeometry(R, r, o.rseg ?? 7, o.seg ?? 20, o.arc ?? Math.PI * 2);
    if (o.axis === 'x') g.rotateY(-Math.PI / 2);
    if (o.axis === 'y') g.rotateX(Math.PI / 2);
    if (o.rx) g.rotateX(o.rx);
    if (o.ry) g.rotateY(o.ry);
    if (o.rz) g.rotateZ(o.rz);
    g.translate(x, y, z);
    this.add(g, color, fin, o);
  }

  // Lofted rounded-section body with crisp crease normals & optional smooth-curve interpolation
  loft({
    z0, z1, top, bot = 0.3, half, rt = 0.12, rb = 0.06, crown = 0.02, arches = [],
    color, fin = PAINT, ends = 0.1, step = 0.22, x = 0, tumble = 0.025, shoulder = 0,
    bucket, cuts, cutsZ, smooth = false, crease = 48, noWear = false, salt, snow, rust,
  }) {
    const fn = smooth ? interpSmooth : interp;
    const f = (v) => (typeof v === 'number' ? () => v : (z) => fn(v, z));
    const T = f(top), B = f(bot), H = f(half);
    const zs = new Set();
    const n = Math.max(2, Math.ceil((z1 - z0) / step));
    for (let i = 0; i <= n; i++) zs.add(+lerp(z0, z1, i / n).toFixed(4));
    for (const e of [0.025, 0.07]) if (ends > 0 && z1 - z0 > 0.3) { zs.add(+(z0 + e).toFixed(4)); zs.add(+(z1 - e).toFixed(4)); }
    for (const v of [top, bot, half]) if (typeof v !== 'number') for (const k of v) if (k[0] > z0 && k[0] < z1) zs.add(k[0]);
    for (const [az, ar] of arches) for (let i = 0; i <= 8; i++) { const z = az - Math.cos((i / 8) * Math.PI) * ar; if (z > z0 && z < z1) zs.add(+z.toFixed(4)); }
    if (cutsZ) for (const zc of cutsZ) if (zc > z0 && zc < z1) zs.add(+zc.toFixed(4));
    const list = [...zs].sort((a, b) => a - b);

    const rings = list.map((z) => {
      const d = Math.min(z - z0, z1 - z);
      const k = ends > 0 && d < ends ? (1 - Math.sqrt(Math.max(0, 1 - (1 - d / ends) ** 2))) * ends * 0.58 : 0;
      const hw = Math.max(0.03, H(z) - k);
      const yt = T(z) - k * 0.85;
      let yb = B(z) + k * 0.55;
      for (const [az, ar, ay] of arches) {
        const q = ar * ar - (z - az) ** 2;
        if (q > 0) yb = Math.max(yb, ay + Math.sqrt(q));
      }
      yb = Math.min(yb, yt - 0.03);
      const h = yt - yb;
      const a = Math.min(rt, h * 0.55, hw * 0.72);
      const br = Math.min(rb, h * 0.32, hw * 0.45);
      // Automotive profile: flat tuck underbody -> rocker -> flared mid flank -> shoulder -> crowned top
      const p = [[0, yb]];
      for (let i = 0; i <= 2; i++) {
        const t = (i / 2) * (Math.PI / 2);
        p.push([hw - br + Math.sin(t) * br, yb + br - Math.cos(t) * br]);
      }
      p.push([hw + tumble * 0.65, lerp(yb + br, yt - a, 0.36)]);
      p.push([hw + tumble * 0.42 + shoulder, lerp(yb + br, yt - a, 0.72)]);
      for (let i = 0; i <= 3; i++) {
        const t = (i / 3) * (Math.PI / 2);
        p.push([hw - a + Math.cos(t) * a, yt - a + Math.sin(t) * a]);
      }
      p.push([(hw - a) * 0.52, yt + crown * 0.72]);
      p.push([0, yt + crown]);
      const ring = p.map(([px, py]) => [px + x, py, z]);
      for (let i = p.length - 2; i > 0; i--) ring.push([-p[i][0] + x, p[i][1], z]);
      return ring;
    });

    const m = rings[0].length, pos = [], idx = [];
    for (const r of rings) for (const v of r) pos.push(...v);
    for (let j = 0; j < rings.length - 1; j++) {
      for (let i = 0; i < m; i++) {
        const a = j * m + i, b = j * m + ((i + 1) % m), c = a + m, d = b + m;
        idx.push(a, b, c, b, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    const cgMain = crease > 0 ? computeCreaseNormals(g, crease) : g;
    if (!cgMain.attributes.normal) cgMain.computeVertexNormals();
    const opts = { bucket, noWear, salt, snow, rust };
    let outMain = cgMain;
    if (cuts) outMain = splitAtHeights(outMain, cuts);
    if (cutsZ) outMain = splitAtPlanes(outMain, cutsZ, 2);
    this.add(outMain, color, fin, opts);

    const cap = [];
    for (const [r, flip] of [[rings[0], true], [rings[rings.length - 1], false]]) {
      const c = r.reduce((s, v) => [s[0] + v[0] / m, s[1] + v[1] / m, v[2]], [0, 0, 0]);
      for (let i = 0; i < m; i++) {
        const a = r[i], b = r[(i + 1) % m];
        cap.push(...c, ...(flip ? b : a), ...(flip ? a : b));
      }
    }
    const cg = new THREE.BufferGeometry();
    cg.setAttribute('position', new THREE.Float32BufferAttribute(cap, 3));
    cg.computeVertexNormals();
    let outCap = cg;
    if (cuts) outCap = splitAtHeights(outCap, cuts);
    if (cutsZ) outCap = splitAtPlanes(outCap, cutsZ, 2);
    this.add(outCap, color, fin, opts);
  }

  // Deep recessed wheel-well arch liner + contoured flare lip (replaces floating torus rings!)
  wheelArch(s, z, wr, bodyHalf, flareOut = 0.04, depth = 0.38, lipThick = 0.042, lipColor = BLACK, lipFin = TRIM, archR = null) {
    const R = archR ?? (wr + 0.078);
    const N = 10;
    const xOut = s * (bodyHalf + flareOut);
    const xIn = s * (bodyHalf - depth);
    // Curved dark inner liner shell (cylinder arc facing outward toward the wheel)
    const linerPos = [], linerIdx = [];
    for (let i = 0; i <= N; i++) {
      const a = Math.PI * (i / N);
      const y = wr + Math.sin(a) * R;
      const zz = z + Math.cos(a) * R;
      linerPos.push(xOut - s * 0.02, y, zz, xIn, y, zz);
    }
    for (let i = 0; i < N; i++) {
      const i0 = i * 2, i1 = i0 + 1, i2 = i0 + 2, i3 = i0 + 3;
      if (s > 0) linerIdx.push(i0, i2, i1, i1, i2, i3);
      else linerIdx.push(i0, i1, i2, i1, i3, i2);
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(linerPos, 3));
    lg.setIndex(linerIdx);
    lg.computeVertexNormals();
    this.add(lg, BLACK, UNDERBODY, { salt: 0.85, snow: 0, rust: 0, ao: 0.44 });

    // Back bulkhead wall of wheel well so you never see daylight through the car
    const backPos = [];
    const cx = xIn, cy = wr, cz = z;
    for (let i = 0; i < N; i++) {
      const a0 = Math.PI * (i / N), a1 = Math.PI * ((i + 1) / N);
      const p0 = [cx, cy + Math.sin(a0) * R, cz + Math.cos(a0) * R];
      const p1 = [cx, cy + Math.sin(a1) * R, cz + Math.cos(a1) * R];
      if (s > 0) backPos.push(cx, cy, cz, ...p1, ...p0);
      else backPos.push(cx, cy, cz, ...p0, ...p1);
    }
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute(backPos, 3));
    bg.computeVertexNormals();
    this.add(bg, BLACK, UNDERBODY, { salt: 0.55, snow: 0, rust: 0, ao: 0.38 });

    // Sculpted flush lip molding hugging the arch edge
    if (lipThick > 0) {
      const lipPts = [];
      for (let i = 0; i <= 8; i++) {
        const a = Math.PI * (0.04 + 0.92 * i / 8);
        lipPts.push([s * (bodyHalf + flareOut * 0.48), wr + Math.sin(a) * (R + lipThick * 0.3), z + Math.cos(a) * (R + lipThick * 0.3)]);
      }
      this.tube(lipPts, lipThick, lipColor, lipFin, { n: 9, seg: 5, salt: 0.95, snow: 0.1 });
    }
  }

  // Extruded side-view silhouette [[z,y]] across width w, bevelled
  slab(pts, w, color, fin = PAINT, o = {}) {
    const bev = o.bevel ?? Math.min(0.025, w * 0.25);
    const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
    const g = new THREE.ExtrudeGeometry(s, {
      depth: Math.max(0.005, w - bev * 2),
      bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelOffset: -bev, bevelSegments: o.bevSeg ?? 2,
    });
    g.translate(0, 0, -(w - bev * 2) / 2);
    g.rotateY(-Math.PI / 2);
    g.translate(o.x ?? 0, 0, 0);
    this.add(computeCreaseNormals(g, o.crease ?? 44), color, fin, o);
  }

  // Compound-curved glass pane from corners [BL, BR, TR, TL] with optional bulge (bow) & black rubber gasket
  glass(c, o = {}) {
    const N = o.seg ?? 6, bow = o.bow ?? 0, bowAxis = o.bowAxis ?? null;
    const pos = [], col = [];
    const P = c.map((v) => new THREE.Vector3(...v));
    const bowVec = bowAxis ? new THREE.Vector3(...bowAxis) : (() => {
      const e1 = P[1].clone().sub(P[0]), e2 = P[3].clone().sub(P[0]);
      return e1.cross(e2).normalize();
    })();
    const at = (u, v) => {
      const p = P[0].clone().lerp(P[1], u).lerp(P[3].clone().lerp(P[2], u), v);
      if (bow !== 0) p.addScaledVector(bowVec, Math.sin(u * Math.PI) * bow);
      return p;
    };
    const tint = new THREE.Color(o.tint ?? 0x0e1822);
    const frost = new THREE.Color(0xcad6e0);
    const frit = new THREE.Color(0x07090d);
    const alpha = o.alpha ?? 0.50;
    const fr = Math.min(o.frost ?? 0.14, 0.24);
    const useFrit = o.frit !== false;
    const vert = (u, v) => {
      const p = at(u, v); pos.push(p.x, p.y, p.z);
      const edgeU = Math.min(u, 1 - u), edgeV = Math.min(v, 1 - v);
      const edge = Math.min(edgeU, edgeV);
      const fritMask = useFrit && edge < 0.055 ? smoothstep(0.055, 0.015, edge) : 0;
      const fEdge = edgeU * 1.8 + v * 1.0;
      const f = clamp((0.22 - fEdge + (noise(p.x * 3.1, p.y * 2.9, p.z * 3.3) - 0.5) * 0.10) * 2.6, 0, 1) * fr;
      const cc = tint.clone().lerp(frost, f).lerp(frit, fritMask * 0.94);
      col.push(cc.r, cc.g, cc.b, clamp(lerp(alpha, 0.66, f) + fritMask * 0.44, 0, 0.94));
    };
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const u0 = i / N, u1 = (i + 1) / N, v0 = j / N, v1 = (j + 1) / N;
        for (const [u, v] of [[u0, v0], [u1, v0], [u1, v1], [u0, v0], [u1, v1], [u0, v1]]) vert(u, v);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
    g.computeVertexNormals();
    this._push('glass', g);

    // Optional black rubber perimeter gasket
    if (o.gasket) {
      const r = o.gasketR ?? 0.016;
      const steps = bow !== 0 ? 5 : 2;
      const edgePts = (fn) => Array.from({ length: steps + 1 }, (_, i) => at(...fn(i / steps)).toArray());
      this.tube(edgePts((t) => [t, 0]), r, BLACK, RUBBER, { n: steps, seg: 5, noWear: true });
      this.tube(edgePts((t) => [t, 1]), r, BLACK, RUBBER, { n: steps, seg: 5, noWear: true });
      this.tube(edgePts((t) => [0, t]), r, BLACK, RUBBER, { n: 2, seg: 5, noWear: true });
      this.tube(edgePts((t) => [1, t]), r, BLACK, RUBBER, { n: 2, seg: 5, noWear: true });
    }
  }

  // Painted folk-art / decal / plate panel
  _art(g, r) {
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, lerp(r.u0, r.u1, uv.getX(i)), lerp(r.v0, r.v1, uv.getY(i)));
    this._push('art', g.toNonIndexed());
  }
  art(key, w, h, draw, x, y, z, o = {}) {
    const r = this.atlas.region(key, w, h, o.ppm ?? 240, draw);
    const g = new THREE.PlaneGeometry(w, h);
    if (o.rz) g.rotateZ(o.rz);
    if (o.rx) g.rotateX(o.rx);
    if (o.ry) g.rotateY(o.ry);
    g.translate(x, y, z);
    this._art(g, r);
  }
  sides(key, w, h, draw, x, y, z, o = {}) {
    this.art(key, w, h, draw, x, y, z, { ...o, ry: Math.PI / 2 });
    this.art(key, w, h, draw, -x, y, z, { ...o, ry: -Math.PI / 2 });
  }

  lamp(channel, color, x, y, z, o = {}) {
    let g;
    if (o.box) {
      g = o.seg === 0
        ? new THREE.BoxGeometry(o.box[0], o.box[1], o.box[2])
        : new RoundedBoxGeometry(o.box[0], o.box[1], o.box[2], 1, Math.min(...o.box) * (o.round ?? 0.25));
    } else {
      g = new THREE.SphereGeometry(o.r ?? 0.08, o.seg ?? 9, o.h ?? 4, 0, Math.PI * 2, 0, Math.PI / 2);
      g.rotateX(Math.PI / 2);
      g.scale(o.sx ?? 1, o.sy ?? 1, o.flat ?? 0.42);
      if (o.back) g.rotateY(Math.PI);
    }
    if (o.rx) g.rotateX(o.rx);
    if (o.ry) g.rotateY(o.ry);
    if (o.rz) g.rotateZ(o.rz);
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

  // Round sealed-beam headlamp with parabolic chrome reflector bowl, bulb cap & fluted lens
  headlamp(x, y, z, r, o = {}) {
    const bucket = o.fork ? 'fork' : 'body';
    const lBucket = o.fork ? 'forkLamp' : 'lamp';
    // Outer shell
    this.cyl(r * 1.18, r * 0.92, r * 0.85, x, y, z - r * 0.38, o.shell ?? DARK, o.shell ? PAINT_SOLID : CHROME, { axis: 'z', seg: 14, bucket, noWear: true });
    // Parabolic chrome reflector dish behind lens
    this.cyl(r * 1.0, r * 0.42, r * 0.25, x, y, z - r * 0.08, CHR, REFLECTOR, { axis: 'z', seg: 14, bucket, noWear: true });
    // Chrome bezel ring
    this.torus(r * 1.06, r * 0.13, x, y, z + r * 0.03, CHR, CHROME, { bucket, seg: 16, rseg: 6, noWear: true });
    // Central bulb cap hint
    this.sphere(r * 0.2, x, y, z - r * 0.02, 0xe8edf2, REFLECTOR, { seg: 6, h: 4, bucket, noWear: true });
    // Outer emissive headlamp lens
    this.lamp(HEAD, 0xfff0cc, x, y, z + r * 0.025, { r: r * 0.96, seg: 12, h: 5, flat: 0.35, bucket: lBucket });
  }

  // Modern multi-element car headlamp unit (dark bezel, reflector dish, projector bulb, corner amber signal)
  modernHeadlamp(s, x, y, z, w, h, ry = 0) {
    this.box(w + 0.036, h + 0.032, 0.08, x, y, z - 0.03, BLACK, GLOSS, { r: 0, ry, seg: 0, noWear: true });
    this.box(w - 0.02, h - 0.02, 0.022, x - s * 0.015 * Math.cos(ry), y, z - 0.008, ALUM, REFLECTOR, { r: 0, ry, seg: 0, noWear: true });
    const px = x - s * (w * 0.16) * Math.cos(ry), pz = z + Math.sin(ry) * (w * 0.16) * s * 0.4;
    this.torus(h * 0.35, 0.011, px, y, pz, CHR, REFLECTOR, { ry, seg: 10, rseg: 4, noWear: true });
    this.lamp(HEAD, 0xfff1cf, x - s * (w * 0.13) * Math.cos(ry), y, z + 0.012, { box: [w * 0.68, h * 0.78, 0.034], ry, seg: 0 });
    this.lamp(MARK, 0xeef5ff, x - s * (w * 0.06) * Math.cos(ry), y - h * 0.34, z + 0.018, { box: [w * 0.72, h * 0.14, 0.022], ry, seg: 0 });
    this.lamp(s > 0 ? INDL : INDR, 0xff9510, x + s * (w * 0.34) * Math.cos(ry), y, z - 0.006, { box: [w * 0.24, h * 0.72, 0.038], ry: ry + s * 0.14, seg: 0 });
  }

  // Sculpted wrap-around taillight unit
  modernTaillamp(s, x, y, z, w, h, ry = 0) {
    this.box(w + 0.032, h + 0.028, 0.056, x, y, z + 0.018, BLACK, GLOSS, { r: 0, ry, seg: 0, noWear: true });
    this.lamp(TAIL, 0xc81618, x, y + h * 0.16, z - 0.008, { box: [w, h * 0.56, 0.036], ry, seg: 0 });
    this.lamp(s > 0 ? INDL : INDR, 0xff8c0a, x + s * w * 0.14, y - h * 0.28, z - 0.008, { box: [w * 0.62, h * 0.26, 0.034], ry, seg: 0 });
    this.box(w * 0.32, h * 0.24, 0.030, x - s * w * 0.3, y - h * 0.28, z - 0.008, 0xd8dee4, REFLECTOR, { r: 0, ry, seg: 0, noWear: true });
  }

  // Lumpy packed snow drift resting on roof / hood / cargo surfaces
  snow(cx, cz, w, d, yf, thick = 0.065) {
    const NX = 5, NZ = 6, pos = [], idx = [];
    for (let j = 0; j <= NZ; j++) {
      for (let i = 0; i <= NX; i++) {
        const u = (i / NX) * 2 - 1, v = (j / NZ) * 2 - 1;
        const q = Math.pow(u ** 4 + v ** 4, 0.25);
        const s = q > 0 ? Math.max(Math.abs(u), Math.abs(v)) / q : 1;
        const edgeFade = Math.max(Math.abs(u), Math.abs(v));
        const wob = 1 - 0.1 * noise(i * 0.7, j * 0.9, w) * (edgeFade > 0.82 ? 1 : 0);
        const x = cx + u * s * wob * w / 2, z = cz + v * s * wob * d / 2;
        const e = Math.max(0, 1 - edgeFade ** 6);
        const lump = 0.76 + 0.32 * Math.sin(x * 6.5 + z * 2.9) * Math.sin(z * 5.0 - x * 2.1) + 0.14 * noise(x, 0, z);
        pos.push(x, yf(x, z) - 0.012 + thick * Math.sqrt(e) * lump, z);
      }
    }
    for (let j = 0; j < NZ; j++) {
      for (let i = 0; i < NX; i++) {
        const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, dd = c + 1;
        idx.push(a, c, b, b, c, dd);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    this.add(g, SNOWC, SNOW, { salt: 0, snow: 0, rust: 0, ao: 1.0 });
  }

  // Lightweight marigold garland (rich charm, ~5x fewer tris than icosahedron loops)
  garland(a, b, sag, n = 16, r = 0.032) {
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * sag, lerp(a[2], b[2], t)];
      const g = new THREE.OctahedronGeometry(r * (i % 2 ? 0.92 : 1.08), 0);
      g.scale(1.05, 0.92, 1.05);
      g.translate(...p);
      this.add(g, i % 5 === 3 ? 0xefe3c2 : i % 2 ? 0xd97316 : 0xe0a81e, CLOTH, { noWear: true });
      if (i % 5 === 0) {
        this.cyl(0.002, r * 0.72, r * 2.0, p[0], p[1] - r * 1.65, p[2], 0x2a6130, CLOTH, { seg: 4, noWear: true });
      }
    }
  }
  tassel(x, y, z, len = 0.2, color = BLACK, bead = 0xb82e28) {
    this.bar([x, y, z], [x, y - len * 0.44, z], 0.006, color, CLOTH, { seg: 4, noWear: true });
    this.sphere(len * 0.1, x, y - len * 0.46, z, bead, GLOSS, { seg: 5, h: 4, noWear: true });
    this.cyl(len * 0.06, len * 0.18, len * 0.52, x, y - len * 0.78, z, color, CLOTH, { seg: 6, noWear: true });
  }
  nimbu(x, y, z, s = 1) {
    this.bar([x, y, z], [x, y - 0.28 * s, z], 0.005 * s, BLACK, CLOTH, { seg: 4, noWear: true });
    this.sphere(0.048 * s, x, y - 0.16 * s, z, 0xd9c226, GLOSS, { s: [1, 1.15, 1], seg: 6, h: 5, noWear: true });
    for (let i = 0; i < 4; i++) {
      const side = i % 2 ? 1 : -1, yy = y - (0.23 + i * 0.024) * s;
      this.bar([x, yy, z], [x + side * 0.075 * s, yy + 0.01 * s, z], 0.011 * s, i === 0 ? 0xa82824 : 0x357824, GLOSS, { seg: 4, r2: 0.004 * s, noWear: true });
    }
  }
  mudflap(x, y, z, w = 0.28, h = 0.26) {
    this.box(w, h, 0.024, x, y, z, BLACK, RUBBER, { r: 0.006, seg: 1, salt: 1.0, snow: 0.05 });
    this.box(w * 0.88, 0.045, 0.032, x, y - h * 0.39, z, 0xc8cdd2, SNOW, { r: 0.01, seg: 1, noWear: true });
  }
  mirror(x, y, z, s, color, o = {}) {
    const k = o.k ?? 1, tall = o.tall ?? 1;
    const bucket = o.bucket;
    this.bar([x, y - 0.03, z], [x + s * 0.135 * k, y, z - 0.015], 0.013 * k, BLACK, TRIM, { bucket, seg: 5, noWear: true });
    this.box(0.145 * k, 0.115 * tall * k, 0.08 * k, x + s * 0.16 * k, y + 0.02, z - 0.018, color, PAINT, { r: 0.032 * k, bucket, seg: 2, snow: 0.7 });
    // Two-tone lower plastic cap & indicator strip on modern mirrors
    if (o.modern) {
      this.box(0.14 * k, 0.028 * k, 0.076 * k, x + s * 0.16 * k, y - 0.03 * k, z - 0.018, BLACK, TRIM, { r: 0.01, bucket, seg: 1, noWear: true });
    }
    this.box(0.118 * k, 0.088 * tall * k, 0.012, x + s * 0.16 * k, y + 0.02, z - 0.06 * k, CHR, REFLECTOR, { r: 0.005, bucket, seg: 1, noWear: true });
  }
  wiper(x, y, z, len, rake, o = {}) {
    const dx = len * 0.82, dy = len * 0.42;
    this.bar([x, y, z + 0.022], [x + dx * 0.6, y + dy * 0.65, z - dy * 0.65 * rake + 0.024], 0.009, BLACK, TRIM, { seg: 4, noWear: true, ...o });
    this.bar([x + dx * 0.18, y + dy * 0.6, z - dy * 0.6 * rake + 0.028], [x + dx * 1.08, y + dy * 0.78, z - dy * 0.78 * rake + 0.028], 0.011, BLACK, RUBBER, { seg: 4, noWear: true, ...o });
  }
  handle(x, y, z, s, chrome = false) {
    // Recessed pocket + raised pull bar
    this.box(0.014, 0.05, 0.15, x - s * 0.004, y, z, BLACK, TRIM, { r: 0.006, seg: 1, noWear: true });
    this.box(0.026, 0.026, 0.135, x + s * 0.014, y, z, chrome ? CHR : CHARCOAL, chrome ? CHROME : GLOSS, { r: 0.01, seg: 1, noWear: true });
  }
  exhaust(x, y, z, r = 0.036, len = 0.22, dual = false) {
    const list = dual ? [x - 0.065, x + 0.065] : [x];
    for (const ex of list) {
      this.cyl(r * 1.06, r, len, ex, y, z, STEELC, BRUSHED, { axis: 'z', seg: 10, noWear: true });
      this.cyl(r * 0.78, r * 0.78, 0.03, ex, y, z - len * 0.49, BLACK, UNDERBODY, { axis: 'z', seg: 8, noWear: true });
    }
  }
  seat(x, y, z, w, color = SEAT, back = 0.58) {
    const opts = { noWear: true };
    // Cushion + bolsters
    this.box(w, 0.13, 0.46, x, y, z, color, LEATHER, { r: 0.05, seg: 1, ...opts });
    this.box(w * 0.96, back, 0.12, x, y + back / 2 + 0.02, z - 0.22, color, LEATHER, { r: 0.05, rx: -0.16, seg: 1, ...opts });
    // Headrest posts + pillow
    this.box(w * 0.46, 0.16, 0.095, x, y + back + 0.12, z - 0.28, color, LEATHER, { r: 0.038, seg: 1, ...opts });
  }
  steering(x, y, z, r = 0.175, rake = -0.45) {
    const opts = { noWear: true };
    this.torus(r, 0.02, x, y, z, BLACK, LEATHER, { rx: rake, seg: 14, rseg: 5, ...opts });
    this.bar([x - r * 0.95, y, z], [x + r * 0.95, y, z], 0.013, CHARCOAL, PLASTIC, { seg: 4, ...opts });
    this.cyl(0.055, 0.05, 0.04, x, y, z, BLACK, PLASTIC, { axis: 'z', rx: rake, seg: 8, ...opts });
    this.bar([x, y, z], [x, y - 0.15, z + 0.18], 0.028, BLACK, PLASTIC, { seg: 5, ...opts });
  }
  // Helical coil spring (for real motorcycle / scooter / chakdo shock absorbers)
  coilSpring(a, b, R = 0.03, wireR = 0.007, turns = 5, color = 0x8f2622, fin = PAINT_SOLID, o = {}) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const axis = B.clone().sub(A), len = axis.length();
    if (len < 1e-4) return;
    axis.normalize();
    const u = Math.abs(axis.x) < 0.8 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
    u.cross(axis).normalize();
    const v = axis.clone().cross(u).normalize();
    const steps = Math.max(12, Math.round(turns * 6));
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, ang = t * turns * Math.PI * 2;
      const p = A.clone().lerp(B, t).addScaledVector(u, Math.cos(ang) * R).addScaledVector(v, Math.sin(ang) * R);
      pts.push(p);
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    this.add(new THREE.TubeGeometry(curve, steps, wireR, o.seg ?? 4, false), color, fin, { noWear: true, ...o });
  }
  // Ribbed soft canvas canopy with internal steel bows & realistic fabric sag between ribs
  ribbedCanopy({
    z0, z1, nz = 18, nx = 14, ribZs = [], sag = 0.018, half, top, sideDrop = 0.08,
    color, trimColor, fin = CANVAS, edgeColor, seamFin = TRIM, bucket = 'body',
  }) {
    const H = typeof half === 'number' ? () => half : (z) => interpSmooth(half, z);
    const T = typeof top === 'number' ? () => top : (z) => interpSmooth(top, z);
    const ribDip = (z) => {
      if (!ribZs.length) return 0;
      let d = 1e9;
      for (let i = 0; i < ribZs.length; i++) d = Math.min(d, Math.abs(z - ribZs[i]));
      const span = ribZs.length > 1 ? Math.abs(ribZs[1] - ribZs[0]) * 0.5 : 0.4;
      const t = clamp(d / (span || 0.4), 0, 1);
      return -Math.sin(t * Math.PI * 0.5) * sag + (d < 0.03 ? 0.008 * (1 - d / 0.03) : 0);
    };
    const pos = [], idx = [];
    for (let j = 0; j <= nz; j++) {
      const vz = j / nz, z = lerp(z0, z1, vz);
      const hw = H(z), yt = T(z) + ribDip(z);
      const endDrop = Math.min(vz, 1 - vz) < 0.08 ? (1 - Math.min(vz, 1 - vz) / 0.08) ** 2 * 0.055 : 0;
      for (let i = 0; i <= nx; i++) {
        const u = (i / nx) * 2 - 1;
        const au = Math.abs(u);
        const x = u * hw;
        const arch = (1 - Math.pow(au, 2.35)) * 0.14 + (au > 0.88 ? -Math.pow((au - 0.88) / 0.12, 1.5) * sideDrop : 0);
        pos.push(x, yt + arch - endDrop, z);
      }
    }
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, dd = c + 1;
        idx.push(a, c, b, b, c, dd);
      }
    }
    // Outer shell
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    this.add(g, color, fin, { bucket, salt: 0.08, snow: 0.78, rust: 0 });
    // Underside lining (dark cloth/canvas so looking up from inside looks real)
    const ipos = pos.slice(), iidx = [];
    for (let k = 1; k < ipos.length; k += 3) ipos[k] -= 0.016;
    for (let k = 0; k < idx.length; k += 3) iidx.push(idx[k], idx[k + 2], idx[k + 1]);
    const ig = new THREE.BufferGeometry();
    ig.setAttribute('position', new THREE.Float32BufferAttribute(ipos, 3));
    ig.setIndex(iidx);
    ig.computeVertexNormals();
    this.add(ig, trimColor ?? 0x1c1d20, CLOTH, { bucket, noWear: true, ao: 0.55 });
    // Stitched side edge welt beading
    if (edgeColor !== null) {
      for (const s of [-1, 1]) {
        const pts = [];
        for (let j = 0; j <= 8; j++) {
          const vz = j / 8, z = lerp(z0, z1, vz);
          const endDrop = Math.min(vz, 1 - vz) < 0.08 ? (1 - Math.min(vz, 1 - vz) / 0.08) ** 2 * 0.055 : 0;
          pts.push([s * (H(z) + 0.004), T(z) - sideDrop - endDrop, z]);
        }
        this.tube(pts, 0.012, edgeColor ?? BLACK, seamFin, { n: 10, seg: 4, bucket, noWear: true });
      }
    }
  }
}

// ---------------------------------------------------------------- Realistic low-poly-budget wheels
const wheelCache = new Map();
export function wheelGeometry(radius, width, style, side) {
  const key = [radius, width, style, side].join();
  if (wheelCache.has(key)) return wheelCache.get(key);
  const b = new Builder(null, { saltBase: -0.1, saltHeight: radius * 1.15, saltAmount: 0.45, rustLevel: 0.08, snowLevel: 0 });
  const R = radius, w = width, bikeLike = style === 'spoke';
  const sport = style === 'sport', rimR = R * (bikeLike ? 0.72 : sport ? 0.76 : style === 'alloy' ? 0.65 : 0.57);
  const dual = style === 'dual';

  const tyre = (cx, tw) => {
    // Max radius = R * 1.000 so wheelMin sits dead-on 0.000 on the ground!
    const prof = [
      [rimR, -tw * 0.36],
      [rimR + (R - rimR) * 0.34, -tw * 0.50],
      [R * 0.895, -tw * 0.50],
      [R * 0.972, -tw * 0.39],
      [R * 1.000, -tw * 0.25],
      [R * 0.974, -tw * 0.13],
      [R * 1.000, -tw * 0.04],
      [R * 1.000, tw * 0.04],
      [R * 0.974, tw * 0.13],
      [R * 1.000, tw * 0.25],
      [R * 0.972, tw * 0.39],
      [R * 0.895, tw * 0.50],
      [rimR + (R - rimR) * 0.34, tw * 0.50],
      [rimR, tw * 0.36],
    ];
    const segs = sport ? 34 : dual ? 12 : bikeLike ? 16 : 14;
    const g = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), segs);
    g.rotateZ(-Math.PI / 2);
    g.translate(cx, 0, 0);
    b.add(g, (px, py, pz) => {
      const rr = Math.hypot(py, pz);
      return rr > R * 0.955 ? 0x121417 : 0x1d1f24;
    }, RUBBER, { salt: 0.45, rust: 0, snow: 0, ao: 0.92 });
  };

  if (dual) {
    tyre(-side * width * 0.52, w);
    tyre(side * width * 0.52, w);
  } else {
    tyre(0, w);
  }

  const face = side * (dual ? width * 0.92 : width * 0.32);
  if (bikeLike) {
    b.torus(rimR * 0.97, R * 0.032, 0, 0, 0, CHR, CHROME, { axis: 'x', seg: 16, rseg: 3, noWear: true });
    b.cyl(R * 0.16, R * 0.16, w * 1.25, 0, 0, 0, STEELC, BRUSHED, { axis: 'x', seg: 8, noWear: true });
    b.cyl(rimR * 0.52, rimR * 0.52, 0.012, side * w * 0.42, 0, 0, ALUM, BRAKE_DISC, { axis: 'x', seg: 10, noWear: true });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2, s = i % 2 ? 1 : -1;
      b.bar(
        [s * w * 0.36, Math.cos(a + 0.45) * R * 0.13, Math.sin(a + 0.45) * R * 0.13],
        [0, Math.cos(a) * rimR * 0.95, Math.sin(a) * rimR * 0.95],
        0.0055, CHR, CHROME, { seg: 3, noWear: true }
      );
    }
  } else {
    const barrel = new THREE.CylinderGeometry(rimR, rimR, w * (dual ? 2.0 : 0.78), sport ? 34 : 12, 1, true);
    barrel.rotateZ(Math.PI / 2);
    b.add(barrel, 0x62676e, STEEL, { noWear: true, ao: 0.72 });

    if (style === 'alloy' || style === 'steel') {
      b.cyl(rimR * 0.74, rimR * 0.74, 0.024, face - side * w * 0.24, 0, 0, 0x9aa0a6, BRAKE_DISC, { axis: 'x', seg: 10, noWear: true });
      b.box(0.042, rimR * 0.34, rimR * 0.20, face - side * w * 0.2, rimR * 0.56, rimR * 0.16, style === 'alloy' ? 0x3b4048 : 0x565b62, CALIPER, { r: 0, seg: 0, noWear: true });
    }

    if (sport) { // forged ten-spoke rim over a big drilled disc and a coloured six-pot caliper
      const C = 0x202327, F = [0.26, 0.75, 0.6];
      b.torus(rimR * 0.965, rimR * 0.05, face, 0, 0, C, F, { axis: 'x', seg: 36, rseg: 6, noWear: true });
      b.cyl(rimR * 0.78, rimR * 0.78, 0.028, face - side * w * 0.34, 0, 0, 0x8d9298, BRAKE_DISC, { axis: 'x', seg: 28, noWear: true });
      b.cyl(rimR * 0.40, rimR * 0.40, 0.034, face - side * w * 0.33, 0, 0, 0x2a2d31, STEEL, { axis: 'x', seg: 20, noWear: true });
      for (let i = 0; i < 4; i++) { const a = -0.45 + i * 0.24; b.box(0.075, rimR * 0.26, rimR * 0.24, face - side * w * 0.31, Math.sin(a) * rimR * 0.70, Math.cos(a) * rimR * 0.70, 0xb8201a, CALIPER, { r: 0.012, seg: 1, rx: -a, noWear: true }); }
      for (let i = 0; i < 10; i++) for (const o of [-0.075, 0.075]) {
        const a = i / 10 * Math.PI * 2, q = (r, d) => [face - side * d, Math.cos(a + (r > 0.5 ? o : o * 1.6)) * rimR * r, Math.sin(a + (r > 0.5 ? o : o * 1.6)) * rimR * r];
        b.bar(q(0.20, 0.034), q(0.95, 0.006), rimR * 0.034, C, F, { seg: 5, r2: rimR * 0.026, noWear: true });
      }
      b.cyl(rimR * 0.24, rimR * 0.26, w * 0.14, face - side * w * 0.13, 0, 0, C, F, { axis: 'x', seg: 18, noWear: true });
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; b.cyl(rimR * 0.03, rimR * 0.03, 0.012, face - side * 0.008, Math.cos(a) * rimR * 0.15, Math.sin(a) * rimR * 0.15, CHR, CHROME, { axis: 'x', seg: 6, noWear: true }); }
      b.cyl(rimR * 0.085, rimR * 0.085, 0.014, face - side * 0.004, 0, 0, CHR, CHROME, { axis: 'x', seg: 14, noWear: true });
      const out = mergeGeometries(b.b.body); wheelCache.set(key, out); return out;
    }
    b.torus(rimR * 0.95, rimR * 0.08, face, 0, 0, style === 'alloy' ? ALUM : CHR, style === 'alloy' ? BRUSHED : CHROME, { axis: 'x', seg: 14, rseg: 3, noWear: true });

    if (style === 'alloy') {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        for (const off of [-0.14, 0.14]) {
          b.bar(
            [face - side * 0.015, Math.cos(a) * rimR * 0.16, Math.sin(a) * rimR * 0.16],
            [face - side * 0.004, Math.cos(a + off) * rimR * 0.92, Math.sin(a + off) * rimR * 0.92],
            rimR * 0.068, ALUM, BRUSHED, { seg: 4, noWear: true }
          );
        }
      }
    } else {
      const dishCol = style === 'steelRed' ? 0x8a2c26 : style === 'dual' ? 0x9aa0a6 : 0xb2b8be;
      const dishFin = style === 'steelRed' ? PAINT_SOLID : BRUSHED;
      // Deeper stamped dish disc
      b.cyl(rimR * 0.94, rimR * 0.82, 0.036, face - side * w * 0.14, 0, 0, dishCol, dishFin, { axis: 'x', seg: 12, salt: 0.32, snow: 0 });
      const holes = style === 'dual' ? 6 : 5;
      for (let i = 0; i < holes; i++) {
        const a = (i / holes) * Math.PI * 2;
        b.cyl(rimR * 0.11, rimR * 0.11, 0.04, face - side * w * 0.125, Math.cos(a) * rimR * 0.64, Math.sin(a) * rimR * 0.64, BLACK, UNDERBODY, { axis: 'x', seg: 4, noWear: true });
        // Lug nut ring
        const la = a + Math.PI / holes;
        b.cyl(rimR * 0.048, rimR * 0.048, 0.022, face - side * w * 0.04, Math.cos(la) * rimR * 0.36, Math.sin(la) * rimR * 0.36, CHR, CHROME, { axis: 'x', seg: 4, noWear: true });
      }
    }
    b.cyl(rimR * 0.25, rimR * 0.24, w * 0.18, face - side * w * 0.03, 0, 0, style === 'dual' || style === 'steelRed' ? 0x3b3e44 : CHARCOAL, STEEL, { axis: 'x', seg: 8, noWear: true });
    b.sphere(rimR * 0.14, face + side * w * 0.055, 0, 0, style === 'dual' ? 0x8e959c : CHR, CHROME, { s: [0.55, 1, 1], seg: 5, h: 3, noWear: true });
  }

  const geo = mergeGeometries(b.b.body);
  wheelCache.set(key, geo);
  return geo;
}

// ---------------------------------------------------------------- Folk-art canvas painters (all original Gujarati art)
export const FONT = '"Baloo Bhai 2", sans-serif';
export function text(g, str, x, y, size, fill, o = {}) {
  g.font = `${o.w ?? 800} ${size}px ${FONT}`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const maxW = o.max ?? 1e5, m = g.measureText(str).width;
  g.save(); g.translate(x, y); if (m > maxW) g.scale(maxW / m, 1);
  if (o.stroke) { g.lineWidth = o.lw ?? size * 0.2; g.strokeStyle = o.stroke; g.lineJoin = 'round'; g.strokeText(str, 0, 0); }
  g.fillStyle = fill; g.fillText(str, 0, 0); g.restore();
}
export const fill = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
export const dot = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
export function petal(g, x, y, a, len, wid, c) {
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0);
  g.quadraticCurveTo(len * 0.5, -wid, len, 0); g.quadraticCurveTo(len * 0.5, wid, 0, 0); g.fill(); g.restore();
}
// Subtle aged patina + bottom road-salt haze on painted folk-art panels
export function weatherPanel(g, w, h, amt = 0.22) {
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, `rgba(20,16,12,${(amt * 0.25).toFixed(3)})`);
  grad.addColorStop(0.55, 'rgba(0,0,0,0)');
  grad.addColorStop(1, `rgba(182,178,166,${(amt * 0.8).toFixed(3)})`);
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  // subtle dark inset frame shadow
  g.strokeStyle = `rgba(0,0,0,${(amt * 0.6).toFixed(3)})`;
  g.lineWidth = Math.max(2, h * 0.03);
  g.strokeRect(0, 0, w, h);
}
export function flower(g, x, y, r, c1 = '#c2325a', c2 = '#e0be3a') {
  for (let i = 0; i < 4; i++) petal(g, x, y, i * Math.PI / 2 + Math.PI / 4, r * 1.35, r * 0.42, '#236b38');
  for (let i = 0; i < 8; i++) petal(g, x, y, i * Math.PI / 4, r, r * 0.45, c1);
  for (let i = 0; i < 8; i++) petal(g, x, y, i * Math.PI / 4 + 0.39, r * 0.62, r * 0.26, '#f2e8d0');
  dot(g, c2, x, y, r * 0.3); dot(g, '#8a221c', x, y, r * 0.12);
}
export function lotus(g, x, y, r) {
  for (const [a, l] of [[-2.75, 0.75], [-0.39, 0.75], [-2.3, 0.95], [-0.84, 0.95], [-1.57, 1.15]]) petal(g, x, y, a, r * l, r * 0.34, '#c74c74');
  for (const a of [-2.0, -1.14, -1.57]) petal(g, x, y, a, r * 0.75, r * 0.2, '#e6bccb');
  petal(g, x, y, 0.25, r, r * 0.25, '#2b6b32'); petal(g, x, y, Math.PI - 0.25, r, r * 0.25, '#2b6b32');
}
export function peacock(g, x, y, s, flip = 1) {
  g.save(); g.translate(x, y); g.scale((flip * s) / 100, s / 100);
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.99 + i * 0.205;
    petal(g, -8, 12, a, 92, 17, i % 2 ? '#146e63' : '#2a6930');
    const ex = -8 + Math.cos(a) * 74, ey = 12 + Math.sin(a) * 74;
    dot(g, '#d9b34a', ex, ey, 9); dot(g, '#184e8c', ex, ey, 6); dot(g, '#0b1938', ex, ey, 2.8);
  }
  g.fillStyle = '#194a88'; g.beginPath(); g.ellipse(6, 20, 27, 18, -0.35, 0, 7); g.fill();
  g.strokeStyle = '#194a88'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(20, 14); g.bezierCurveTo(46, 0, 18, -22, 38, -36); g.stroke();
  dot(g, '#194a88', 40, -38, 10); dot(g, '#f0eee8', 43, -40, 3.4); dot(g, '#111', 44, -40, 1.7);
  petal(g, 48, -37, 0.25, 17, 5, '#d49a22');
  g.strokeStyle = '#d9b34a'; g.lineWidth = 2.5;
  for (const [a, b] of [[30, -62], [40, -64], [50, -60]]) { g.beginPath(); g.moveTo(39, -46); g.lineTo(a, b); g.stroke(); dot(g, '#286aa8', a, b, 3.5); }
  for (let i = 0; i < 3; i++) petal(g, -6 + i * 7, 18 + i * 2, 2.6, 26, 7, ['#2a9eab', '#d9a82b', '#c44642'][i]);
  g.strokeStyle = '#cf7a1e'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(6, 36); g.lineTo(4, 54); g.moveTo(18, 34); g.lineTo(21, 54); g.stroke();
  g.restore();
}
export function eye(g, x, y, w) {
  const h = w * 0.34;
  g.fillStyle = '#eceae2'; g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x, y - h * 1.5, x + w / 2, y); g.quadraticCurveTo(x, y + h * 1.2, x - w / 2, y); g.fill();
  g.lineWidth = w * 0.06; g.strokeStyle = '#181818'; g.stroke();
  dot(g, '#1d528c', x, y - h * 0.05, h * 0.62); dot(g, '#111', x, y - h * 0.05, h * 0.34); dot(g, '#f2f2ee', x + h * 0.16, y - h * 0.22, h * 0.13);
  g.strokeStyle = '#181818'; g.lineWidth = w * 0.07; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x - w * 0.55, y - h * 0.75); g.quadraticCurveTo(x, y - h * 2.1, x + w * 0.55, y - h * 0.75); g.stroke();
}
export function border(g, w, h, t, a = '#d9ae30', b = '#8e2822') {
  for (const [x, y, ww, hh, vert] of [[0, 0, w, t, 0], [0, h - t, w, t, 0], [0, 0, t, h, 1], [w - t, 0, t, h, 1]]) {
    fill(g, b, x, y, ww, hh);
    const n = Math.max(1, Math.round((vert ? hh : ww) / t));
    for (let i = 0; i < n; i++) {
      const cx = vert ? x + t / 2 : x + (i + 0.5) * ww / n, cy = vert ? y + (i + 0.5) * hh / n : y + t / 2;
      g.fillStyle = a; g.beginPath(); g.moveTo(cx, cy - t * 0.38); g.lineTo(cx + t * 0.38, cy); g.lineTo(cx, cy + t * 0.38); g.lineTo(cx - t * 0.38, cy); g.fill();
      dot(g, i % 2 ? '#246634' : '#1b4a82', cx, cy, t * 0.13);
    }
  }
}
export function scallop(g, w, y, r, c, down = 1) {
  g.fillStyle = c;
  for (let x = r; x < w + r; x += r * 2) { g.beginPath(); g.arc(x, y, r, 0, Math.PI, down < 0); g.fill(); }
}
export function plate(commercial, num) {
  return (g, w, h) => {
    fill(g, commercial ? '#d9b526' : '#e4e3dc', 0, 0, w, h);
    // slight grime gradient from bottom road spray
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(0,0,0,0.03)');
    grad.addColorStop(1, 'rgba(95,90,78,0.22)');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#181818'; g.lineWidth = h * 0.05; g.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88);
    // mounting bolt dots
    dot(g, '#555', w * 0.14, h * 0.18, h * 0.045); dot(g, '#555', w * 0.86, h * 0.18, h * 0.045);
    text(g, 'GJ-06', w / 2, h * 0.33, h * 0.42, '#141414', { max: w * 0.82 });
    text(g, num, w / 2, h * 0.74, h * 0.41, '#141414', { max: w * 0.86 });
  };
}
export const NUMS = ['AB 4207', 'CH 7007', 'DJ 1111', 'GH 0786', 'KT 5056', 'MN 9090'];
export const SLOGANS = [
  ['ઠંડી ભલે, ચા ગરમ', 'ધીરે ચલાવો, ઘરે ફાફડા ઠરે છે'],
  ['બરફમાં પણ બરોડા', 'મમ્મીના આશીર્વાદ, હીટરનો સાથ'],
  ['ઉતાવળ ના કર, આગળ બરફ છે', 'જોજે ભાઈ, લપસી ના જતો'],
  ['સેવ ઉસળ મારી શક્તિ', 'હપ્તા ભરું છું, હૉર્ન ના મારો'],
];
export const plateArt = seed => plate(false, NUMS[seed % NUMS.length]);
export const plateBoth = (b, seed, commercial, fz, fy, rz, ry, w = 0.42) => {
  const num = NUMS[seed % NUMS.length], d = plate(commercial, num);
  // Dark thin backing frames behind plates
  b.box(w + 0.024, w * 0.42 + 0.024, 0.016, 0, fy, fz - 0.009, BLACK, TRIM, { r: 0.005, seg: 1, noWear: true });
  b.box(w + 0.024, w * 0.42 + 0.024, 0.016, 0, ry, rz + 0.009, BLACK, TRIM, { r: 0.005, seg: 1, noWear: true });
  b.art('plate', w, w * 0.42, d, 0, fy, fz, { ppm: 400 });
  b.art('plate', w, w * 0.42, d, 0, ry, rz, { ry: Math.PI, ppm: 400 });
};
export const lampsTail = (b, x, y, z, w, h) => {
  for (const s of [-1, 1]) {
    b.box(w + 0.032, h * 2.1 + 0.03, 0.055, s * x, y, z + 0.016, BLACK, GLOSS, { r: 0, seg: 0, noWear: true });
    b.lamp(TAIL, 0xc81818, s * x, y + h * 0.28, z - 0.012, { box: [w, h * 1.4, 0.042], seg: 0 });
    b.lamp(s > 0 ? INDL : INDR, 0xff8c0a, s * x, y - h * 0.74, z - 0.012, { box: [w, h * 0.5, 0.042], seg: 0 });
  }
};
