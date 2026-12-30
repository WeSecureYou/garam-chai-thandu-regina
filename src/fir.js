// Procedural spruce trees ported from DeerRT (MIT License, https://github.com/threert/DeerRT, src/fir.ts and src/random.ts).
// Builds a curved bark-relieved trunk with root flare, dead lower twigs, whorls of drooping branches that turn up at
// the tips, and individual 3D needle sprays with sky-and-outward normals and baked crown ambient occlusion.
// Variants mix Regina's two classic spruces: white spruce (Picea glauca) and Colorado blue spruce (Picea pungens).
import * as THREE from 'three';

const PAD = 0.02;     // matches twigAtlas outer cell padding in src/nature.js
const SUB_PAD = 0.03; // inner padding inside each 2x2 spruce spray sub-cell
const UP = new THREE.Vector3(0, 1, 0);

// Deterministic PRNG (Mulberry32) and smooth 3D lattice noise — ported from DeerRT src/random.ts (MIT).
function random(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function lattice(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 - 61);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1;
}
const ease = t => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a, b, t) => a + (b - a) * t;
function noise(x, y, z = 0) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const u = ease(x - i), v = ease(y - j), w = ease(z - k);
  const plane = n => lerp(
    lerp(lattice(i, j, n), lattice(i + 1, j, n), u),
    lerp(lattice(i, j + 1, n), lattice(i + 1, j + 1, n), u),
    v
  );
  return w === 0 ? plane(k) : lerp(plane(k), plane(k + 1), w);
}
const clamp = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);
const swayOf = y => clamp((y - 1.6) / 8.0, 0, 1);

// Subtle bark furrow relief function for trunk vertex displacement.
const barkRelief = (u, v) => 0.5 + 0.34 * noise(u * 8.5, v * 3.1) + 0.16 * noise(u * 20.0, v * 7.4);

// Centerline bend — thin trees grow nearly straight up, thick trunks curve gently.
function bend(stem, y) {
  const free = clamp(y / 3.0, 0, 1) * Math.min(1, 0.25 + 2.2 * stem.radius);
  return [0.14 * noise(y * 0.15, stem.seed) * free, 0.14 * noise(y * 0.15, stem.seed + 9) * free];
}
function thickness(tall, radius, y) {
  const hy = Math.max(0, y);
  return radius * (1 - 0.87 * Math.min(1, hy / tall)) * (1 + 0.55 * Math.exp(-hy * 2.4));
}
function reachOf(stem, c, d, y) {
  const hy = Math.max(0, y);
  const roots = 0.68 * Math.exp(-hy * 3.1) * Math.max(-0.28, noise(c * 1.9 + stem.seed * 3, d * 1.9 + stem.seed));
  return thickness(stem.tall, stem.radius, y) * (1 + roots + 0.065 * noise(c * 1.3 + stem.seed, d * 1.3, y * 0.55));
}

// Geometry builder matching src/nature.js attributes: position, normal, uv, aBark, aTree.
class Shape {
  constructor() {
    this.position = [];
    this.normal = [];
    this.uv = [];
    this.bark = [];
    this.tree = [];
    this.index = [];
  }
  get count() { return this.position.length / 3; }
  point(p, n, u, v, bu, bv, kind, snow, shade, sway) {
    this.position.push(p.x, p.y, p.z);
    this.normal.push(n.x, n.y, n.z);
    this.uv.push(u, v);
    this.bark.push(bu, bv);
    this.tree.push(kind, snow, shade, sway);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.normal, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('aBark', new THREE.Float32BufferAttribute(this.bark, 2));
    g.setAttribute('aTree', new THREE.Float32BufferAttribute(this.tree, 4));
    g.setIndex(this.index);
    g.userData.row = 0; // spruce bark row is 0 in bark.webp (3 - SPECIES.indexOf('spruce'))
    return g;
  }
}

// Sub-cell UV rectangle inside cell 3 (bottom-right quadrant of twigAtlas: u in [0.5..1], v in [0..0.5]).
// cell(3) translates to (0.5, 0.5) in canvas and maps local [0..512] directly to u in [0.5..1.0], v in [0.5..0.0]
// (with an outer clip margin of PAD=0.02 inside the 512x512 cell).
// cx: 0 = white spruce, 1 = Colorado blue spruce.
// cy: 0 = bare needles (underside / inner / hanging), 1 = needles with upper-side snow clumps in winter (bare in summer).
function subUv(cx, cy) {
  const inner = 0.25;
  const uBase = 0.5 + cx * inner;
  const vBase = (1 - cy) * inner;
  const m = SUB_PAD * inner; // 0.0075 UV (~30 px on 2048 atlas), well clear of cell PAD clip and sub-cell seams
  return [uBase + m + (cx === 0 ? PAD * 0.5 : 0), uBase + inner - m - (cx === 1 ? PAD * 0.5 : 0),
          vBase + m + (cy === 1 ? PAD * 0.5 : 0), vBase + inner - m - (cy === 0 ? PAD * 0.5 : 0)];
}

// 4 Regina spruce variants: 2 white spruce, 2 Colorado blue spruce.
// Heights (~9.5–10.4 m) and broad base widths (~3.0–3.5 m) tapering to a thin pointed leader match today's trees.bin spruce cone.
export const FIR_SPECS = [
  // Classic broad prairie white spruce, graceful sweeping lower boughs
  { seed: 11, blue: false, tall: 10.0, radius: 0.22, live: 0.58, reach: 3.10, rise: 0.35, whorl: 6, twig: 0.58, gap: 0.34, dead: 14 },
  // Dense narrow conical Colorado blue spruce (iconic Regina front-yard evergreen)
  { seed: 23, blue: true,  tall:  9.8, radius: 0.21, live: 0.52, reach: 2.90, rise: 0.34, whorl: 6, twig: 0.56, gap: 0.33, dead: 10 },
  // Slightly taller older white spruce with more visible bark and dead lower twigs
  { seed: 37, blue: false, tall: 10.4, radius: 0.24, live: 0.90, reach: 3.20, rise: 0.37, whorl: 5, twig: 0.60, gap: 0.36, dead: 20 },
  // Compact narrow conical Colorado blue spruce
  { seed: 49, blue: true,  tall:  9.5, radius: 0.20, live: 0.54, reach: 2.75, rise: 0.33, whorl: 6, twig: 0.54, gap: 0.32, dead: 12 },
];

// Build one spruce LOD (lv: 0 = near <45 m, 1 = mid 45–85 m, 2 = far 85–160 m).
// Every vertex carries attributes compatible with treeMaterial() in src/nature.js (zero new shaders).
export function buildFir(fir, lv = 0) {
  const { seed, blue, tall, radius, live, reach, rise, whorl, twig, gap, dead } = fir;
  const next = random(seed * 7919 + 13);
  const vary = amount => (next() * 2 - 1) * amount;
  const shape = new Shape();
  const dot = PAD * 0.35 / 2; // opaque corner pixel in twigAtlas for bark

  // ---- Trunk with root flare and bark relief (seam normals welded) ----
  const around = lv === 0 ? 10 : lv === 1 ? 6 : 5;
  const rows = lv === 0 ? 13 : lv === 1 ? 7 : 5;
  const depth = lv === 0 ? 0.026 : lv === 1 ? 0.01 : 0;
  const turns = Math.max(1, Math.round(radius * 6));
  const trunkStart = shape.count;
  const p = new THREE.Vector3(), n = new THREE.Vector3();

  for (let j = 0; j <= rows; j++) {
    const s = j / rows;
    const y = tall * (0.28 * s + 0.72 * s * s * s) - 0.25;
    const [bx, bz] = bend(fir, y);
    const thick = thickness(tall, radius, y);
    const downFrac = clamp((tall - y) / Math.max(0.5, tall - live), 0, 1);
    const barkShade = clamp(0.46 + 0.30 * (1 - downFrac * 0.55) + 0.14 * clamp(1 - y / 2.2, 0, 1), 0.34, 0.85);
    const sw = swayOf(y);
    for (let i = 0; i <= around; i++) {
      const a = (i / around) * Math.PI * 2;
      const u = (i / around) * turns, v = y * 0.62;
      const c = Math.cos(a), d = Math.sin(a);
      const r = reachOf(fir, c, d, y) + depth * Math.min(1, thick / 0.18) * (barkRelief(u, v) - 0.5);
      p.set(bx + r * c, y, bz + r * d);
      n.set(c, 0, d);
      const snowRoot = y < 0.28 ? clamp(0.45 * (1 - Math.max(0, y) / 0.28), 0, 0.45) : 0;
      shape.point(p, n, dot, 1 - dot, u, v, 0, snowRoot, barkShade, sw);
      if (i && j) {
        const w = around + 1, q = trunkStart + j * w + i;
        shape.index.push(q, q - w, q - w - 1, q, q - w - 1, q - 1);
      }
    }
  }
  // Compute smooth outward normals for trunk vertices and weld the seam.
  const tPos = shape.position, tNor = shape.normal, tIdx = shape.index;
  const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), fn = new THREE.Vector3();
  const trunkEnd = shape.count;
  for (let i = trunkStart * 3; i < trunkEnd * 3; i++) tNor[i] = 0;
  for (let i = 0; i < tIdx.length; i += 3) {
    const ia = tIdx[i], ib = tIdx[i + 1], ic = tIdx[i + 2];
    v0.set(tPos[ia * 3], tPos[ia * 3 + 1], tPos[ia * 3 + 2]);
    v1.set(tPos[ib * 3], tPos[ib * 3 + 1], tPos[ib * 3 + 2]);
    v2.set(tPos[ic * 3], tPos[ic * 3 + 1], tPos[ic * 3 + 2]);
    e1.subVectors(v1, v0); e2.subVectors(v2, v0); fn.crossVectors(e1, e2);
    for (const k of [ia, ib, ic]) { tNor[k * 3] += fn.x; tNor[k * 3 + 1] += fn.y; tNor[k * 3 + 2] += fn.z; }
  }
  const stride = around + 1;
  for (let j = 0; j <= rows; j++) {
    const a = trunkStart + j * stride, b = a + around;
    const nx = tNor[a * 3] + tNor[b * 3], ny = tNor[a * 3 + 1] + tNor[b * 3 + 1], nz = tNor[a * 3 + 2] + tNor[b * 3 + 2];
    tNor[a * 3] = tNor[b * 3] = nx; tNor[a * 3 + 1] = tNor[b * 3 + 1] = ny; tNor[a * 3 + 2] = tNor[b * 3 + 2] = nz;
  }
  for (let i = trunkStart; i < trunkEnd; i++) {
    const lx = tNor[i * 3], ly = tNor[i * 3 + 1], lz = tNor[i * 3 + 2];
    const len = Math.hypot(lx, ly, lz) || 1;
    tNor[i * 3] = lx / len; tNor[i * 3 + 1] = ly / len; tNor[i * 3 + 2] = lz / len;
  }

  // ---- Helper: 3-sided tapered wood stick (dead twigs & living branches) ----
  const along = new THREE.Vector3(), side = new THREE.Vector3(), other = new THREE.Vector3();
  const stick = (points, thick, thin, shade0, shade1, snowScale = 1) => {
    const first = shape.count;
    for (let j = 0; j < points.length; j++) {
      const pt = points[j];
      const frac = j / (points.length - 1);
      along.subVectors(points[Math.min(points.length - 1, j + 1)], points[Math.max(0, j - 1)]).normalize();
      side.crossVectors(along, Math.abs(along.y) > 0.9 ? p.set(1, 0, 0) : UP).normalize();
      other.crossVectors(side, along).normalize();
      const r = thick + (thin - thick) * frac;
      const sh = lerp(shade0, shade1, frac);
      const sw = swayOf(pt.y);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        n.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a)).normalize();
        p.copy(pt).addScaledVector(n, r);
        const snow = clamp((n.y * 1.15 - 0.12) * (0.35 + 0.65 * frac) * snowScale, 0, 1);
        shape.point(p, n, dot, 1 - dot, i / 3, j * 0.35, 0, snow, sh, sw);
        if (j) {
          const q = first + 3 * j + i, k = first + 3 * j + (i + 1) % 3;
          shape.index.push(q - 3, q, k - 3, q, k, k - 3);
        }
      }
    }
  };

  // ---- Helper: points of a branch that sags under its weight and lifts at its tip ----
  const limb = (y, turn, long, lift, sag, joints) => {
    const [bx, bz] = bend(fir, y);
    const pts = [];
    const cur = new THREE.Vector3(bx, y, bz);
    const step = long / joints;
    for (let j = 0; j <= joints; j++) {
      pts.push(cur.clone());
      const s = (j + 0.5) / joints;
      const tilt = lift - sag * s + 0.52 * sag * s * s;
      const a = turn + vary(0.08);
      cur.x += Math.cos(a) * Math.cos(tilt) * step;
      cur.y += Math.sin(tilt) * step;
      cur.z += Math.sin(a) * Math.cos(tilt) * step;
      if (cur.y < 0.08) cur.y = 0.08;
    }
    return pts;
  };
  const atPts = (points, s, out) => {
    const f = Math.min(0.9999, Math.max(0, s)) * (points.length - 1);
    const i = Math.floor(f);
    return out.copy(points[i]).lerp(points[i + 1], f - i);
  };

  // ---- Helper: individual needle spray (arched 6-vert quad on lv=0, flat 4-vert quad on lv=1/2) ----
  const sSide = new THREE.Vector3(), sFace = new THREE.Vector3(), sN = new THREE.Vector3(), sP = new THREE.Vector3();
  const cx = blue ? 1 : 0;
  const uvBare = subUv(cx, 0);
  const uvSnow = subUv(cx, 1);
  const spray = (from, way, flat, out, long, wideScale, shade, snowyCell, swayBonus = 0, arch = lv === 0) => {
    sSide.crossVectors(flat, way);
    if (sSide.lengthSq() < 1e-6) sSide.crossVectors(UP, way);
    sSide.normalize();
    sFace.crossVectors(way, sSide).normalize();
    if (sFace.y < 0) sFace.negate(); // keep normal pointing generally skyward
    const wide = long * wideScale;
    const [u0, u1, v0, v1] = snowyCell ? uvSnow : uvBare;
    // DeerRT volumetric normal: blended toward sky and away from trunk so the crown reads as one soft volume.
    sN.copy(sFace).multiplyScalar(snowyCell ? 0.36 : 0.44)
      .addScaledVector(UP, snowyCell ? 0.56 : 0.42)
      .addScaledVector(out, 0.46)
      .normalize();
    const first = shape.count;
    if (arch) {
      // Gently arched & drooping 2-segment spray (6 verts, 4 tris) so sprays never look razor-flat from 3 m.
      const um = (u0 + u1) * 0.5;
      const vm = (v0 + v1) * 0.5;
      const rowsT = [
        [0.0, 0.78, 0.0, 0.0],
        [0.52, 1.0, 0.045 * long, -0.028 * long],
        [1.0, 0.90, 0.01 * long, -0.085 * long],
      ];
      for (let r = 0; r < 3; r++) {
        const [t, ws, lift, droop] = rowsT[r];
        const v = r === 0 ? v0 : r === 1 ? vm : v1;
        for (let k = -1; k <= 1; k++) {
          const u = k < 0 ? u0 : k > 0 ? u1 : um;
          const cup = k === 0 ? lift : -Math.abs(lift) * 0.65;
          sP.copy(from)
            .addScaledVector(way, long * t)
            .addScaledVector(sSide, wide * ws * k)
            .addScaledVector(sFace, cup)
            .addScaledVector(UP, droop);
          if (sP.y < 0.04) sP.y = 0.04;
          const edgeShade = shade * (k === 0 ? 1.0 : 0.94) * (0.90 + 0.14 * t);
          shape.point(sP, sN, u, v, 0, 0, 1, 0, clamp(edgeShade, 0.24, 1.0), clamp(swayOf(sP.y) + swayBonus, 0, 1));
        }
      }
      shape.index.push(
        first, first + 1, first + 4, first, first + 4, first + 3,
        first + 1, first + 2, first + 5, first + 1, first + 5, first + 4,
        first + 3, first + 4, first + 7, first + 3, first + 7, first + 6,
        first + 4, first + 5, first + 8, first + 4, first + 8, first + 7
      );
      return;
    }
    const pts4 = [[-1, 0], [1, 0], [-1, 1], [1, 1]];
    for (let i = 0; i < 4; i++) {
      const [s, t] = pts4[i];
      sP.copy(from).addScaledVector(way, long * t).addScaledVector(sSide, wide * s);
      if (t > 0.5) sP.y -= 0.05 * long;
      if (sP.y < 0.04) sP.y = 0.04;
      shape.point(sP, sN, s < 0 ? u0 : u1, t < 0.5 ? v0 : v1, 0, 0, 1, 0, clamp(shade * (0.90 + 0.14 * t), 0.24, 1.0), clamp(swayOf(sP.y) + swayBonus, 0, 1));
    }
    shape.index.push(first, first + 1, first + 2, first + 1, first + 3, first + 2);
  };

  // ---- Dead lower twigs (near LOD only — adds unmistakable spruce realism at 3 m) ----
  if (lv === 0) {
    const deadEnd = Math.max(live + 0.8, 2.0);
    for (let i = 0; i < dead; i++) {
      const y = 0.55 + (deadEnd - 0.55) * Math.pow(next(), 0.7);
      const turn = next() * Math.PI * 2;
      const long = (0.35 + 1.05 * Math.pow(next(), 1.4)) * (y < live ? 0.85 : 0.65);
      const pts = limb(y, turn, long, vary(0.22) - 0.12, 0.42, 2);
      const thick = 0.008 + 0.007 * long;
      stick(pts, thick, 0.003, 0.44, 0.60, 0.35);
      if (long > 0.65 && next() < 0.65) {
        const s = 0.38 + 0.45 * next();
        const from = atPts(pts, s, new THREE.Vector3());
        const sideAng = turn + (next() < 0.5 ? 1 : -1) * (0.55 + 0.45 * next());
        const sl = long * (1 - s) * 0.6 + 0.12;
        stick([from, from.clone().add(new THREE.Vector3(Math.cos(sideAng) * sl, vary(0.2) * sl - 0.08 * sl, Math.sin(sideAng) * sl))], thick * 0.55, 0.002, 0.46, 0.60, 0.2);
      }
    }
  }

  // ---- Living whorls of branches forming a true conical spruce with a narrow pointed leader ----
  // Mid LOD drops branch sticks so its triangle budget goes into more, smaller drooping sprays (never big countable fans).
  const flat = new THREE.Vector3(), way = new THREE.Vector3(), here = new THREE.Vector3();
  const out = new THREE.Vector3(), ahead = new THREE.Vector3(), beside = new THREE.Vector3(), prev = new THREE.Vector3();
  const riseScale = lv === 0 ? 0.84 : lv === 1 ? 1.01 : 2.50;
  const gapScale = lv === 0 ? 0.88 : lv === 1 ? 1.38 : 3.05;
  // Mid/far LODs (desktop Low draws lv=1/2): enlarge & droop sprays so the cone reads full at the same or fewer triangles.
  const twigScale = lv === 0 ? 1.12 : lv === 1 ? 1.62 : 2.52;
  const useArch = false;

  let turn = next() * Math.PI * 2;
  const topStop = tall - 0.55;
  for (let y = live; y < topStop; y += rise * riseScale * (0.84 + 0.32 * next()) * (0.58 + 0.42 * (tall - y) / Math.max(0.5, tall - live))) {
    const down = clamp((tall - y) / Math.max(0.5, tall - live), 0, 1);
    const heightFrac = 1 - down;
    turn += 1.15;
    // Scale spray size sharply down near the top so upper whorls narrow into a crisp pointed cone instead of a blunt dome.
    const heightSpray = 0.28 + 0.78 * Math.pow(down, 0.74);
    const count = lv === 2
      ? Math.max(3, Math.round(whorl * (0.45 + 0.32 * down)))
      : lv === 1
        ? Math.max(3, Math.round(whorl * (0.55 + 0.32 * down)))
        : Math.max(4, Math.round(whorl * (0.65 + 0.35 * down)));
    for (let k = 0; k < count; k++) {
      // Occasional missing lower branch so the trunk peeks through organically without looking empty.
      if (lv === 0 && next() < 0.05 + 0.08 * down) continue;
      if (lv === 1 && next() < 0.05 + 0.08 * down) continue;
      const a = turn + ((k + vary(0.28)) / count) * Math.PI * 2;
      // Straight-to-slightly-concave cone profile falling smoothly to ~0 at the leader tip (matches today's trees.bin outline).
      const profile = Math.pow(down, 1.08);
      const long = reach * profile * (0.82 + 0.28 * next()) * (lv === 2 ? 0.80 : 1.0) + 0.05;
      // Lower branches droop under weight; upper branches angle steeply upward toward the spire.
      const lift = 0.74 - 0.92 * Math.min(1, down * 1.18) + vary(0.08);
      const sag = (lv === 2 ? 0.30 : 0.44 + 0.16 * down) * Math.min(1, down * 1.6);
      const joints = lv === 0 ? 3 : lv === 1 ? 2 : 1;
      const pts = limb(y + vary(rise * 0.20), a, long, lift, sag, joints);
      out.set(Math.cos(a), 0, Math.sin(a));

      if (lv === 0) {
        const thick = 0.010 + 0.011 * long;
        stick(pts, thick, 0.004, 0.38 + 0.14 * heightFrac, 0.64 + 0.20 * heightFrac, 0.95);
      }

      const stepD = gap * 0.58 * gapScale * (0.55 + 0.45 * heightSpray);
      const dStart = Math.min(0.24 * long, twig * 0.42 * heightSpray);
      let nSide = 0;
      for (let d = dStart; d < long; d += stepD * (0.84 + 0.32 * next()), nSide++) {
        const s = d / long;
        atPts(pts, s, here);
        atPts(pts, Math.min(0.999, s + 0.12), ahead);
        atPts(pts, Math.max(0, s - 0.12), prev);
        ahead.sub(prev).normalize();
        beside.crossVectors(ahead, UP);
        if (beside.lengthSq() < 1e-6) beside.set(-out.z, 0, out.x);
        beside.normalize();

        // Side hanging sprays — on lv=1/2 pitch steeper downward & turn broader faces toward the horizon to curtain whorl gaps.
        const sideSign = nSide % 2 ? 1 : -1;
        flat.crossVectors(beside, ahead).normalize().applyAxisAngle(ahead, vary(0.42) + sideSign * (lv === 0 ? (0.20 + 0.20 * next()) : (0.34 + 0.24 * next())));
        if (flat.y < 0) flat.negate();
        way.copy(ahead).multiplyScalar(lv === 0 ? (0.56 + vary(0.16)) : (0.48 + vary(0.14))).addScaledVector(beside, sideSign * (lv === 0 ? (0.72 + vary(0.12)) : (0.64 + vary(0.12))));
        way.y -= lv === 0 ? (0.22 + 0.28 * next()) : lv === 1 ? (0.68 + 0.34 * next()) : (0.82 + 0.36 * next());
        way.normalize();

        const coneFill = lv === 0 ? 1.0 : (0.76 + 0.40 * down);
        const sprayLen = twig * twigScale * coneFill * heightSpray * (0.78 + 0.32 * next()) * (1.0 - 0.22 * s);
        const ao = lv === 0
          ? clamp(0.42 + 0.42 * s + 0.18 * heightFrac + vary(0.05), 0.40, 1.0)
          : clamp(0.24 + 0.56 * s + 0.16 * heightFrac + vary(0.05), 0.22, 1.0);
        // Upward, outer, sky-exposed sprays carry snow pillows + tip dusting in winter; inner/lower stay mostly bare with light frost.
        const snowEligible = lv === 2
          ? (s > 0.18 && next() < 0.68)
          : (flat.y > 0.42 && (s > 0.20 || heightFrac > 0.42) && next() < (0.52 + 0.34 * s * (0.45 + 0.55 * heightFrac)));
        const wideScale = lv === 2 ? 1.08 : lv === 1 ? 0.90 : 0.60;
        spray(here, way, flat, out, sprayLen, wideScale, ao, snowEligible, 0.08 * s, useArch);

        // On near LOD, add a flatter upper-crown snow pillow spray resting ON TOP of outer/mid branches.
        if (lv === 0 && nSide % 2 === 0 && s > 0.28 && s < 0.94 && down > 0.16 && next() < 0.58) {
          flat.copy(UP).addScaledVector(out, 0.22).addScaledVector(beside, vary(0.20)).normalize();
          way.copy(ahead).multiplyScalar(0.84).addScaledVector(beside, vary(0.32));
          way.y = Math.max(-0.06, way.y + 0.10);
          way.normalize();
          here.y += 0.055;
          const capLen = sprayLen * 0.90;
          spray(here, way, flat, out, capLen, 0.62, clamp(ao + 0.14, 0.52, 1.0), true, 0.08 * s, false);
        }
      }

      // Tip spray continuing off the branch end — scaled sharply down toward the pointed spire.
      atPts(pts, 0.94, here).addScaledVector(ahead, -twig * heightSpray * 0.18);
      flat.crossVectors(beside, ahead).normalize().applyAxisAngle(ahead, vary(0.35));
      if (flat.y < 0) flat.negate();
      const tipAo = clamp(0.82 + 0.18 * heightFrac + vary(0.05), 0.72, 1.0);
      const tipSnow = flat.y > 0.28 && next() < 0.78;
      spray(here, ahead.clone().normalize(), flat, out, twig * twigScale * (lv === 0 ? 1.0 : (0.76 + 0.38 * down)) * heightSpray * 0.82, lv === 2 ? 0.92 : lv === 1 ? 0.80 : 0.56, tipAo, tipSnow, 0.12, false);
    }
  }

  // ---- Thin pointed leader spire (matches real spruce silhouette — narrow taper, never a blunt dome) ----
  const [tx, tz] = bend(fir, tall);
  for (let tier = 0; tier < 3; tier++) {
    const ty = tall - 0.95 + tier * 0.28;
    const tLen = twig * (0.72 - tier * 0.16);
    const tWide = 0.34 - tier * 0.07;
    const ang0 = tier * 0.52;
    const nPair = tier === 2 ? 2 : (lv === 2 ? 2 : 3);
    for (let i = 0; i < nPair; i++) {
      const ang = ang0 + (i / nPair) * Math.PI;
      flat.set(Math.cos(ang), 0.15, Math.sin(ang)).normalize();
      spray(new THREE.Vector3(tx, ty, tz), UP, flat, new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang)), tLen, tWide, 0.95, i % 2 === 0 || tier === 2, 0.14, false);
    }
  }

  return shape.geometry();
}
