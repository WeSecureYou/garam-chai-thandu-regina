// Birds that belong to a place. A flock lives at a spot that suits it (geese and mallards on the lake and its lawns,
// gulls on the shore, crows and magpies on grass, pigeons downtown). It is there before you can see the spot, or it
// comes flying in from so far off that it is a dot; it never appears near the camera and never moves along with you.
// Come too close and it goes up, looks for another spot or leaves until it is a dot again. Winter leaves the magpies
// and the pigeons. The flocks high up are in skylife.js.
import * as THREE from 'three';
import { SZ, now } from './season.js';

const { sin, cos, PI, min, max, hypot, atan2, random } = Math, clamp = (v, a, b) => max(a, min(b, v)), rnd = (a, b) => a + random() * (b - a), turn = (a, b) => atan2(sin(b - a), cos(b - a));
// len, span: metres. flee: how near you may come. v: speed in the air. n: flock. at: where it settles, best first. all: stays in winter
const KINDS = {
  goose: { len: .95, span: 1.62, flee: 4.5, v: 15, n: 6, at: ['bank', 'water'], call: 'goose', col: { body: '#8a7a66', back: '#5d5042', chest: '#c3b59c', neck: '#14120f', ring: '#d9d4c8', head: '#14120f', beak: '#0e0d0c', wingIn: '#6a5c4c', wingOut: '#4a4036', tip: '#26211c', tail: '#1b1815', leg: '#17150f' } },
  duck: { len: .55, span: .90, flee: 6, v: 16, n: 5, at: ['water'], col: { body: '#a6a8a2', back: '#6d7068', chest: '#5d3221', neck: '#1c5a37', ring: '#f2f2ec', head: '#165232', beak: '#d6b428', wingIn: '#5a5f58', wingOut: '#3f4b52', tip: '#1d2638', tail: '#282a26', leg: '#d96c24' } },
  gull: { len: .48, span: 1.20, flee: 7, v: 11, n: 5, at: ['bank'], call: 'gull', col: { body: '#eef2f6', back: '#9aa6b4', chest: '#f4f7fa', neck: '#f2f5f8', ring: '#f2f5f8', head: '#f5f8fb', beak: '#e5b920', wingIn: '#8e9ba8', wingOut: '#7e8c9a', tip: '#1a1d22', tail: '#edf1f5', leg: '#d98f76' } },
  crow: { len: .45, span: .95, flee: 9, v: 11, n: 4, at: ['lawn'], tail: .16, call: 'crow', col: { body: '#141822', back: '#1d2536', chest: '#12151e', neck: '#161c28', ring: '#161c28', head: '#11151d', beak: '#0f1116', wingIn: '#182030', wingOut: '#10141c', tip: '#0c0f15', tail: '#121620', leg: '#1a1c20' } },
  magpie: { len: .34, span: .58, flee: 8, v: 9, n: 3, at: ['lawn'], all: 1, tail: .42, col: { body: '#e9ebec', back: '#0f1418', chest: '#101317', neck: '#0f1216', ring: '#0f1216', head: '#0e1115', beak: '#0c0d0f', wingIn: '#16262e', wingOut: '#dfe3e6', tip: '#10161b', tail: '#12262c', leg: '#121315' } },
  pigeon: { len: .32, span: .66, flee: 3, v: 13, n: 6, at: ['paved'], all: 1, col: { body: '#7d858f', back: '#8f98a3', chest: '#6b6f7e', neck: '#3f5a55', ring: '#5b4a68', head: '#4d5661', beak: '#2b2c30', wingIn: '#9aa2ac', wingOut: '#6c747e', tip: '#33373d', tail: '#474d55', leg: '#a8493f' } },
};
const LAKE = ['goose', 'duck', 'gull', 'goose', 'gull'], TOWN = ['pigeon', 'pigeon', 'magpie', 'crow', 'pigeon'], GREEN = ['crow', 'magpie', 'crow', 'magpie', 'crow'];
const NEAR = 60, SEEN = 135, KEEP = 270; // m: hidden from the eye beyond NEAR, too small to notice beyond SEEN (large birds: 210 wingspans), forgotten beyond KEEP

// About 300 triangles, vertex colours, real sizes: folded wings, or two-joint wings that the vertex shader beats.
function birdGeo(kind, flying) {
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
  const K = KINDS[kind], L = K.len, goose = kind === 'goose';
  const span = K.span;
  const s = L / 0.48;
  const legH = kind === 'duck' ? (flying ? 0.02 : 0.0) : (goose ? .11 : .14) * s;
  const bodyY = flying ? 0 : kind === 'duck' ? -0.035 : legH + 0.07 * s;

  const palette = K.col;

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
  const headBase = flying ? { z: (goose ? .33 : .18) * s, y: (goose ? .055 : .03) * s } : { z: (goose ? .17 : .155) * s, y: (goose ? .24 : .088) * s }, hd = goose ? .62 : kind === 'pigeon' ? .85 : 1; // a goose has a long neck and a small head
  const nRings = [
    { z: 0.13 * s, y: 0.042 * s, rx: 0.042 * s, ry: 0.042 * s, c: palette.neck },
    { z: headBase.z - 0.008 * s, y: headBase.y - 0.018 * s, rx: 0.038 * s * hd, ry: 0.038 * s * hd, c: palette.ring },
    { z: headBase.z, y: headBase.y + 0.012 * s, rx: 0.044 * s * hd, ry: 0.042 * s * hd, c: palette.head },
    { z: headBase.z + 0.025 * s, y: headBase.y + 0.022 * s, rx: 0.036 * s * hd, ry: 0.035 * s * hd, c: palette.head },
    { z: headBase.z + 0.044 * s, y: headBase.y + 0.016 * s, rx: 0.016 * s * hd, ry: 0.016 * s * hd, c: palette.head },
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
  const tz0 = -0.19 * s, ty0 = bodyY + 0.036 * s, tLen = (K.tail || .12) * s;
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
      const fingers = kind === 'crow' || kind === 'magpie' ? 4 : 2;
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

export class Birds {
  constructor(G, parent, tier) {
    this.G = G; this.t = 0; this.u = { value: 0 }; this.callT = 4; this.flocks = []; this.turn = 0; this.shore = 999; this.shoreT = 0;
    // Low: where each bird is goes in as uniforms. A buffer sent again in the middle of every frame costs WebKit long frames.
    // (Low has no bird shadows, so nothing but this shader reads the places.)
    const N = tier === 2 ? 5 : tier === 1 ? 4 : 3, per = tier === 2 ? 1 : .8, cap = Math.ceil(N * 6), lean = this.lean = !tier;
    const mat = (flying, at) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .04, side: THREE.DoubleSide });
      if (flying || at) m.onBeforeCompile = sh => { if (at) { sh.uniforms.uAt = at; sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nuniform mat4 uAt[${cap}];\n#define instanceMatrix uAt[gl_InstanceID]`); }
        if (!flying) return; sh.uniforms.uT = this.u; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;\nattribute float aWing;').replace('#include <begin_vertex>', `#include <begin_vertex>
        if (aWing > 0.5) { float ph = float(gl_InstanceID) * 2.1, cyc = mod(uT * 1.15 + ph * .3, 4.6), amp = cyc < 3.4 ? 1. : .12, flap = sin(uT * 10.5 + ph), fold = max(0., flap) * .14 * (aWing - .5);
          transformed.x *= 1. - fold * amp; transformed.y += abs(transformed.x) * (flap * .48 * amp + (aWing > 1.5 ? flap * .22 * amp : 0.)); }`); };
      m.customProgramCacheKey = () => (flying ? 'bird-fly-2j' : 'bird-stand-v1') + (at ? '-u' + cap : ''); return m; }, stand = !lean && mat(false), fly = !lean && mat(true);
    this.cap = cap; this.mesh = {};
    for (const k in KINDS) { const mk = (g, m, up) => { const at = lean && { value: null }, q = new THREE.InstancedMesh(g, m || mat(up, at), cap); if (at) at.value = q.instanceMatrix.array; q.name = 'bird-' + k; q.frustumCulled = false; q.castShadow = tier > 0; q.receiveShadow = true; q.count = 1; q.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, -60, 0)); q.visible = false; parent.add(q); return q; }; this.mesh[k] = { down: mk(birdGeo(k, false), stand, false), up: mk(birdGeo(k, true), fly, true), a: 0, b: 0 }; }
    for (let i = 0; i < N; i++) this.flocks.push({ i, per, st: 'none', kind: '', x: 0, z: 0, wait: i * .4, birds: Array.from({ length: 6 }, (_, k) => ({ k, on: 0, x: 0, y: 0, z: 0, yaw: 0, v: 0, vy: 0, st: 0, t: random() * 3, d: 0, mode: k % 4, tx: 0, tz: 0, roll: 0, high: 0 })) });
    this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.m = new THREE.Matrix4(); this.p = new THREE.Vector3(); this.s = new THREE.Vector3(1, 1, 1);
  }

  // can the player's eye rest on this place just now: in the picture, and no house in between
  sees(x, z) { const c = this.G.cam, e = c.matrixWorld.elements, dx = x - c.position.x, dz = z - c.position.z, d = hypot(dx, dz) || 1, f = hypot(e[8], e[10]) || 1; if ((dx * -e[8] + dz * -e[10]) / d / f < .42) return false; return this.G.walls.ray(c.position.x, c.position.z, dx / d, dz / d, d) > d - 1; }

  // a spot of this sort at about (x, z), or null
  spot(at, x, z) {
    const G = this.G, lake = G.water?.lake;
    if (at === 'water' || at === 'bank') {
      if (!lake || this.shore > 400 || SZ.sno.value > .3) return null; const b = G.water._bankNear(x, z); if (!b || hypot(b.x - x, b.z - z) > 70) return null;
      for (let i = 0; i < 5; i++) { const a = random() * 2 * PI, r = at === 'water' ? rnd(6, 22) : rnd(3, 11), px = b.x + sin(a) * r, pz = b.z + cos(a) * r, d = lake.shore.dist(px, pz, 24); if (at === 'water' ? d > 4 && lake.depth(px, pz) > .5 : d < -2 && this.open(px, pz)) return { x: px, z: pz, wet: at === 'water' }; }
      return null;
    }
    if (at === 'lawn') return this.open(x, z) && !this.G.paved(x, z) ? { x, z } : null;
    const q = G.roads.near(x, z, e => e.main); if (!q || q.d > 40) return null; // a pavement or a car park
    return this.free(x, z) && (q.d > q.e.w / 2 + 1.6 && q.d < q.e.w / 2 + 4.5 || G.paved(x, z)) ? { x, z } : null;
  }
  free(x, z) { const G = this.G; return !G.walls.push({ x, z }, 1.6) && !G.walls.inside(G.M, x, z) && G.surface(x, z).k !== 'road' && !G.occupied(x, z, 1.5); }
  open(x, z) { const k = this.G.surface(x, z).k; return (k === 'grass' || k === 'snow') && this.free(x, z); }

  // which bird would be here at this time of the year
  sort(i, x, z) { const L = this.shore < 150 ? LAKE : (p => p && hypot(p.x - x, p.z - z) < 900)(this.G.places?.victoriapark) ? TOWN : GREEN, k = L[(i + (random() * 2 | 0)) % L.length]; return this.may(k) ? k : TOWN[i % 3]; }
  may(k) { return KINDS[k].all || SZ.sno.value < .3 && now.id !== 'winter'; }

  // Looks for a home for a flock, one try a frame at most. Far enough off, or out of sight: it has been there all along.
  settle(f, x, z, vx, vz) {
    const v = hypot(vx, vz), k = this.sort(f.i, x, z), K = KINDS[k], ahead = v > 5 && random() < .75, a = ahead ? atan2(vx, vz) + rnd(-.5, .5) : random() * 2 * PI, r = ahead ? rnd(SEEN + 10, 235) : rnd(35, 200), s = this.spot(K.at[random() * K.at.length | 0], x + sin(a) * r, z + cos(a) * r); if (!s) return;
    const d = hypot(s.x - x, s.z - z); if (d < 28 || this.flocks.some(o => o !== f && o.st !== 'none' && hypot(o.x - s.x, o.z - s.z) < 25)) return;
    const there = d > max(SEEN, K.span * 210) || d > NEAR && !this.sees(s.x, s.z); f.kind = k; f.x = s.x; f.z = s.z; f.wet = !!s.wet; f.st = there ? 'down' : 'in';
    const n = max(2, Math.round(K.n * f.per * rnd(.7, 1.05))), from = random() * 2 * PI, far = max(230, K.span * 210), sx = x + sin(from) * far, sz = z + cos(from) * far, w = atan2(s.x - sx, s.z - sz);
    for (const b of f.birds) {
      b.on = b.k < n ? 1 : 0; if (!b.on) continue; const c = b.k / n * 6.28 + random() * .7, g = (.8 + random() * 2.6) * (K.len > .5 ? 1.5 : 1); b.tx = s.x + sin(c) * g; b.tz = s.z + cos(c) * g; b.t = random() * 3; b.vy = 0; b.roll = 0;
      if (there) { b.st = 0; b.x = b.tx; b.z = b.tz; b.y = 0; b.yaw = random() * 6.28; b.v = 0; continue; }
      const row = Math.ceil(b.k / 2), side = b.k % 2 ? 1 : -1; b.st = 1; b.high = rnd(24, 34); b.x = sx + cos(w) * side * row * 2.2 - sin(w) * row * 2.4; b.z = sz - sin(w) * side * row * 2.2 - cos(w) * row * 2.4; b.y = b.high + random() * 2; b.yaw = w; b.v = K.v; b.air = 9;
    }
  }
  // up and away: to another spot a good way from the player, or out of sight
  flush(f, x, z) {
    const K = KINDS[f.kind], a0 = atan2(f.x - x, f.z - z); let s = null; for (let i = 0; i < 6 && !s; i++) { const a = a0 + rnd(-.9, .9), r = rnd(55, 120), q = this.spot(K.at[i % K.at.length], f.x + sin(a) * r, f.z + cos(a) * r); if (q && hypot(q.x - x, q.z - z) > 45 && this.G.walls.ray(f.x, f.z, sin(a), cos(a), 30) > 29) s = q; }
    if (s && random() < .7 && this.may(f.kind)) { f.st = 'in'; f.x = s.x; f.z = s.z; f.wet = !!s.wet; } else { f.st = 'away'; f.x += sin(a0) * 420; f.z += cos(a0) * 420; }
    for (const b of f.birds) if (b.on && b.st === 0) { b.st = 2; b.d = b.k * .09 + random() * .1; b.tx = f.x + rnd(-2.5, 2.5); b.tz = f.z + rnd(-2.5, 2.5); b.high = rnd(12, 24); }
    if (K.call) this.G.audio?.birdCall?.(K.call, x + sin(a0) * 8, z + cos(a0) * 8);
  }

  update(dt, x, z) {
    this.t += dt; this.u.value = this.t; const G = this.G, car = G.player?.car, V = car || G.player || { vx: 0, vz: 0 }, vx = V.vx || 0, vz = V.vz || 0, fast = hypot(vx, vz) > 6, F = this.flocks, up = G.plane?.on;
    if (hypot(x - (this.lx ?? x), z - (this.lz ?? z)) > 40) this.shoreT = 0; this.lx = x; this.lz = z; // carried across town
    if ((this.shoreT -= dt) <= 0) { this.shoreT = 1.5; const b = SZ.sno.value > .3 ? null : G.water?._bankNear(x, z); this.shore = b ? hypot(b.x - x, b.z - z) : 999; }
    this.turn = (this.turn + 1) % F.length;
    for (const f of F) {
      if (f.st === 'none') { if ((f.wait -= dt) < 0 && f.i === this.turn && !up && !G.demo) this.settle(f, x, z, vx, vz); continue; }
      const K = KINDS[f.kind], d = hypot(f.x - x, f.z - z);
      if (f.st === 'down') {
        // at the lake the first three flocks are lake birds: crows that were here before make room once nobody looks
        const swap = f.i < 3 && this.shore < 120 && SZ.sno.value < .3 && now.id !== 'winter' && !LAKE.includes(f.kind) && d > 45 && !this.sees(f.x, f.z);
        if (swap || d > KEEP || d > 170 && !this.sees(f.x, f.z)) { f.st = 'none'; f.wait = 0; continue; }
        const R = K.flee * (fast ? 1.8 : hypot(vx, vz) > 3.5 ? 1.3 : 1); let near = !this.may(f.kind) && random() < dt * .3; for (const b of f.birds) if (b.on && (b.x - x) ** 2 + (b.z - z) ** 2 < R * R) near = true; if (near) this.flush(f, x, z);
      } else {
        let all = true, gone = true; for (const b of f.birds) { if (!b.on) continue; if (b.st) all = false; if (hypot(b.x - x, b.z - z) < max(230, K.span * 200)) gone = false; }
        if (f.st === 'in' && all) f.st = 'down'; else if (gone && (f.st === 'away' || d > KEEP + 60)) { f.st = 'none'; f.wait = rnd(6, 20); continue; }
      }
    }
    for (const k in this.mesh) this.mesh[k].a = this.mesh[k].b = 0;
    for (const f of F) if (f.st !== 'none') { const K = KINDS[f.kind], M = this.mesh[f.kind]; for (const b of f.birds) if (b.on) { this.bird(b, f, K, dt, x, z); this.q.setFromEuler(this.e); this.m.compose(this.p.set(b.x, b.y + b.dy, b.z), this.q, this.s); if (b.st === 1) { if (M.b < this.cap) M.up.setMatrixAt(M.b++, this.m); } else if (M.a < this.cap) M.down.setMatrixAt(M.a++, this.m); } }
    for (const k in this.mesh) { const M = this.mesh[k]; for (const [q, n] of [[M.down, M.a], [M.up, M.b]]) { q.count = max(1, n); /* never 0: while loading each kind is really drawn once, or its first flight builds it in play */ q.visible = n > 0; if (n && !this.lean) q.instanceMatrix.needsUpdate = true; } }
    if ((this.callT -= dt) < 0) { const S = SZ.sno.value > .3, h = G.sky?.time ?? 12, f = F[random() * F.length | 0], K = f.st !== 'none' && KINDS[f.kind]; this.callT = (S ? 14 : 8) + random() * 9; if (!S && h > 4.5 && h < 10.5 && random() < .5) G.audio?.birdCall?.('song', x + rnd(-30, 30), z + rnd(-30, 30)); else if (K?.call) { const b = f.birds[0]; G.audio?.birdCall?.(K.call, b.x, b.z); } }
  }

  bird(b, f, K, dt, x, z) {
    let pitch = 0, roll = 0; b.dy = 0;
    if (b.st === 2 && (b.d -= dt) < 0) { b.st = 1; b.air = 0; b.v = 3; b.vy = 2.6; if (!f.wet) b.y = .1; }
    if (b.st === 1) {
      b.air += dt; const dx = b.tx - b.x, dz = b.tz - b.z, d = hypot(dx, dz), land = f.st === 'in', slow = land ? clamp(d / 22, .22, 1) : 1, scare = b.air < 1.1 && hypot(b.x - x, b.z - z) < 25, w = scare ? atan2(b.x - x, b.z - z) : atan2(dx, dz), r = (scare ? 7 : d < 25 ? 3.4 : 1.1) * dt, /* first of all away from you */ e = turn(b.yaw, w);
      b.yaw += clamp(e, -r, r); b.roll += (clamp(e * -1.2, -.6, .6) - b.roll) * min(1, dt * 3); b.v += (K.v * slow - b.v) * min(1, dt * 1.8);
      // a house in the way: over it
      if ((b.look = (b.look || random()) - dt) < 0) { b.look = .6; const h = this.G.walls.ray(b.x, b.z, sin(b.yaw), cos(b.yaw), 34) < 33; if (h && b.y < 60) b.over = 1.4; } b.over = max(0, (b.over || 0) - dt);
      const want = land ? min(b.high, max(0, d - 3) * .30) : b.high + 14, vy = clamp((want - b.y) * .9, -4.2, 3.6) + (b.over > 0 ? 4.5 : 0); b.vy += (vy - b.vy) * min(1, dt * 2.6);
      b.x += sin(b.yaw) * b.v * dt; b.z += cos(b.yaw) * b.v * dt; b.y = max(.02, b.y + b.vy * dt); pitch = clamp(-b.vy * .07, -.5, .3) - (land && d < 7 ? .45 * (1 - d / 7) : 0); roll = b.roll;
      if (land && d < 1.6 && b.y < .5) { b.st = 0; b.y = 0; b.t = 0; b.mode = 0; b.v = 0; b.roll = 0; }
    } else {
      b.t += dt; if (b.t > 2.2 + b.k % 5 * .65) { b.t = 0; b.mode = random() * 4 | 0; b.turn = rnd(-.9, .9); }
      const near = hypot(b.x - x, b.z - z), shy = near < K.flee * 2.2 && b.st === 0;
      if (b.mode === 0 || shy) b.yaw += clamp(shy ? turn(b.yaw, atan2(b.x - x, b.z - z)) : (b.turn || 0), -1, 1) * dt * 1.6;
      const go = shy ? .5 : b.mode === 1 ? f.wet ? .22 : .28 : 0; b.x += sin(b.yaw) * go * dt; b.z += cos(b.yaw) * go * dt; if (go && !shy && hypot(b.x - b.tx, b.z - b.tz) > 5) b.yaw = atan2(b.tx - b.x, b.tz - b.z);
      if (f.wet) { const L = this.G.water.lake, D = L.shore.dist(b.x, b.z, 12); if (D < 2) { b.yaw = atan2(b.tx - b.x, b.tz - b.z); } b.y = 0; b.dy = L.sample(b.x, b.z).y + (f.kind === 'duck' ? .045 : -(.11 + .02) * K.len / .48); roll = sin(this.t * 1.7 + b.k) * .03; }
      else if (go) pitch = sin(this.t * 8 + b.k) * .05; else if (b.mode === 2) pitch = max(0, sin(this.t * 5 + b.k)) * (f.kind === 'goose' ? .5 : .42);
    }
    this.e.set(pitch, b.yaw, roll, 'YXZ');
  }
}
