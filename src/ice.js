// The lake in winter. The ice carries anybody on foot nearly everywhere and a car nearly everywhere, but not all of it is
// as thick: near the bank, where the ground lets warmth in, there are thin patches. Stand a load on ice that is too thin
// and it cracks, first a sound, then a star of white lines, and if you stay it goes: a hole with dark water and broken
// slabs, that freezes over once you are gone. The hole is opaque from above, so the lake itself stays undrawn in winter.
import * as THREE from 'three';
import { SZ } from './season.js';

const { sin, cos, PI, min, max, hypot, atan2, random } = Math, sat = v => v < 0 ? 0 : v > 1 ? 1 : v, rnd = (a, b) => a + random() * (b - a), sm = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const h2 = (x, z, s) => { const v = sin(x * 127.1 + z * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
const noise = (x, z, s) => { const i = Math.floor(x), j = Math.floor(z), u = sm(0, 1, x - i), v = sm(0, 1, z - j), a = h2(i, j, s), b = h2(i + 1, j, s), c = h2(i, j + 1, s), d = h2(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const HOLES = 5, SLABS = 16;
export const HOLE_Y = -.05; // the water stands a hand below the top of the ice

// white lines running out from where the load stands, with rings between them
function crackTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.translate(256, 256); g.lineCap = 'round'; const R = i => h2(i, 3, 9), ends = [];
  for (let i = 0; i < 13; i++) { let a = i / 13 * 2 * PI + R(i) * .4, x = 0, y = 0; const n = 7 + (R(i + 40) * 5 | 0), P = [[0, 0]]; for (let k = 0; k < n; k++) { a += (R(i * 17 + k) - .5) * .55; const l = 14 + R(i * 7 + k) * 17; x += cos(a) * l; y += sin(a) * l; P.push([x, y]); } ends.push(P);
    for (let k = 1; k < P.length; k++) { const w = 1 - k / P.length; for (const [lw, al] of [[7 * w + 2, .12], [2.4 * w + .7, .85]]) { g.strokeStyle = `rgba(240,248,252,${al * (.35 + .65 * w)})`; g.lineWidth = lw; g.beginPath(); g.moveTo(...P[k - 1]); g.lineTo(...P[k]); g.stroke(); } } }
  for (const k of [2, 4, 5]) for (let i = 0; i < 13; i++) { const p = ends[i][k], q = ends[(i + 1) % 13][k]; if (!p || !q || R(i * 5 + k) < .3) continue; g.strokeStyle = 'rgba(235,245,250,.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(...p); g.quadraticCurveTo((p[0] + q[0]) * .5 + R(k + i) * 9, (p[1] + q[1]) * .5, ...q); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// The outline of a hole r metres wide: ice breaks in straight pieces with corners, never in a smooth ring. [x, z] all round
function outline(r, s) {
  const n = 8 + Math.round(r * 2.4), C = [], out = []; for (let i = 0; i < n; i++) { const a = (i + (h2(i, 1, s) - .5) * .7) / n * 2 * PI, q = r * (.9 + h2(i, 2, s) * .22); C.push([sin(a) * q, cos(a) * q]); }
  for (let i = 0; i < n; i++) { const [x0, z0] = C[i], [x1, z1] = C[(i + 1) % n], m = max(2, Math.round(hypot(x1 - x0, z1 - z0) / .22)); for (let k = 0; k < m; k++) { const t = k / m, j = k ? .035 : 0; out.push([x0 + (x1 - x0) * t + (h2(i, k, s + 3) - .5) * j, z0 + (z1 - z0) * t + (h2(k, i, s + 5) - .5) * j]); } }
  return out;
}
function waterGeo(P) { const p = [0, 0, 0], ix = [], n = P.length; P.forEach(([x, z], i) => { p.push(x, 0, z); ix.push(0, i + 1, (i + 1) % n + 1); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }
// round it, in metres whatever the size of the hole: the broken edge, dark and wet; crumbs and slush thrown out; then nothing
function rimGeo(P, s) {
  const p = [], col = [], ix = [], n = P.length, L = [[-.05, -.01, .14, 1], [.015, .014, .30, 1], [.09, .016, .42, .95], [.22, .010, .54, .75], [.42, .006, .68, .4], [.75, .003, .80, 0]];
  P.forEach(([x, z], i) => { const l = hypot(x, z) || 1, ux = x / l, uz = z / l, wide = .55 + .9 * noise(x * 1.7, z * 1.7, s); L.forEach(([d, y, k, al], j) => { const q = h2(i, j, s), w = d * (j > 1 ? wide : 1) + (j ? (q - .5) * .05 : 0), c = k * (.82 + q * .3), wet = 1 - k; p.push(x + ux * w, y * (.3 + q * 1.4), z + uz * w); col.push(c * (.95 - wet * .28), c, c * (1 + wet * .1), al * (j > 2 ? .6 + .4 * q : 1)); }); });
  for (let i = 0; i < n; i++) for (let j = 0; j < L.length - 1; j++) { const a = i * L.length + j, b = (i + 1) % n * L.length + j; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(ix); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i < N.count; i++) if (i % L.length > 1) { const x = N.getX(i) * .3, z = N.getZ(i) * .3; N.setXYZ(i, x, Math.sqrt(max(.01, 1 - x * x - z * z)), z); } // flat ice, not a cushion
  return g;
}
// one broken slab about a metre across: bare grey-blue ice with old snow left on part of it, a wet green edge
function slabGeo() {
  const V = [[-.52, -.18], [-.31, -.47], [.12, -.39], [.55, -.22], [.40, .16], [.16, .44], [-.20, .33]], n = V.length, p = [], c = [], ice = [.50, .64, .71], snow = [.80, .85, .89], side = [.23, .42, .47], low = [.09, .20, .23], put = (x, y, z, q) => { p.push(x, y, z); c.push(...q); };
  const mid = [.06, -.05], half = V.map(([x, z]) => [mid[0] + (x - mid[0]) * .55 + (h2(x * 9, z, 1) - .5) * .12, mid[1] + (z - mid[1]) * .55 + (h2(z * 9, x, 2) - .5) * .12]), tint = i => i % 7 > 3 ? snow : ice;
  for (let i = 0; i < n; i++) { const k = (i + 1) % n, [x, z] = V[i], [X, Z] = V[k], [hx, hz] = half[i], [HX, HZ] = half[k], A = tint(i), B = tint(k);
    for (const v of [[mid[0], .062, mid[1], snow], [HX, .058, HZ, snow], [hx, .058, hz, snow], [hx, .056, hz, snow], [HX, .056, HZ, snow], [x, .05, z, A], [x, .05, z, A], [HX, .056, HZ, snow], [X, .05, Z, B], [x, .05, z, side], [X, .05, Z, side], [x * .93, -.06, z * .93, low], [X, .05, Z, side], [X * .93, -.06, Z * .93, low], [x * .93, -.06, z * .93, low]]) put(...v); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}

export class Ice {
  constructor(G, lake) {
    this.G = G; this.lake = lake; this.t = 0; this.load = 0; this.at0 = { x: 0, z: 0 }; this.said = 0; this.holes = []; this.n = 0;
    const lift = k => ({ polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k * 2 });
    const water = new THREE.MeshStandardMaterial({ color: 0x04100f, roughness: .06, metalness: 0, envMapIntensity: .8, ...lift(3) }), rim = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: .8, ...lift(4) }), slab = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: THREE.DoubleSide }), sg = slabGeo();
    const star = new THREE.MeshStandardMaterial({ map: crackTex(), transparent: true, depthWrite: false, roughness: .5, ...lift(2) }), pg = new THREE.PlaneGeometry(2, 2); pg.rotateX(-PI / 2);
    this.star = new THREE.Mesh(pg, star); this.star.position.y = .012; this.star.renderOrder = 2; this.star.visible = false; this.star.name = 'ice-crack'; G.scene.add(this.star);
    this.pool = Array.from({ length: HOLES }, (_, i) => {
      const g = new THREE.Group(), P = outline(1.2, i), w = new THREE.Mesh(waterGeo(P), water), r = new THREE.Mesh(rimGeo(P, i), rim), s = new THREE.InstancedMesh(sg, slab, SLABS); w.position.y = .014; r.position.y = .016; r.renderOrder = 2; s.castShadow = r.receiveShadow = s.receiveShadow = w.receiveShadow = true; s.frustumCulled = false; g.name = 'ice-hole'; g.add(w, r, s); g.visible = false; G.scene.add(g);
      return { on: 0, x: 0, z: 0, r: 1, g, w, rim: r, s, bits: Array.from({ length: SLABS }, () => ({ a: 0, d: 0, y: 0, yaw: 0, k: 1, t: 0, tx: 0, tz: 0, sit: 0 })), t: 0 };
    });
    this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ';
  }
  get frozen() { return SZ.sno.value > .5; }

  // metres of ice at a place that far from the bank: mostly 20 to 50 cm, in some patches near the bank a few
  thick(x, z, s) { const t = .2 + .32 * noise(x / 23, z / 23, 1), p = sm(.62, .74, noise(x / 17 + 9, z / 17, 2)) * sm(4.5, 6, s) * (1 - sm(11, 15, s)); return t * (1 - .82 * p) * (.8 + .2 * noise(x / 3, z / 3, 3)); }
  hole(x, z, out = 0) { for (const h of this.holes) if ((h.x - x) ** 2 + (h.z - z) ** 2 < (h.r + out) ** 2) return h; return null; }
  // the water in a hole is over your head, wherever it opened
  depth(x, z) { return this.holes.length && this.hole(x, z) ? max(2.2, this.deep(x, z)) : 0; }
  deep(x, z) { const s = this.lake.shore.dist(x, z, 16); return s <= 0 ? 0 : min(5, .4 + max(0, s - 2) * .354); }

  shape(h, r) { h.r = r; const s = random() * 90, P = outline(r, s); h.w.geometry.dispose(); h.rim.geometry.dispose(); h.w.geometry = waterGeo(P); h.rim.geometry = rimGeo(P, s); }
  // it gives way here
  open(x, z, r, quiet) {
    const G = this.G, near = this.hole(x, z, r * .4); if (near) { if (r > near.r + .3) this.shape(near, min(4.6, r)); near.t = 0; return near; }
    const h = this.pool.find(q => !q.on) || this.holes.reduce((a, b) => b.t > a.t ? b : a); if (h.on && h.t < 1) return null; /* every hole has somebody in it (they keep its t at 0): none is taken away from them */ if (this.holes.includes(h)) this.holes.splice(this.holes.indexOf(h), 1);
    Object.assign(h, { on: 1, x, z, t: 0 }); this.shape(h, r); this.holes.push(h); h.g.position.set(x, 0, z); h.g.rotation.y = random() * 6.28; h.g.visible = true;
    const S = min(1.5, .55 + r * .26); h.bits.forEach((b, i) => { b.sit = i < 6 ? 1 : 0; b.a = b.sit ? (i + random() * .6) / 6 * 6.28 : random() * 6.28; b.d = b.sit ? r * rnd(1.02, 1.12) : r * Math.sqrt(random()) * .8; b.yaw = random() * 6.28; b.k = S * (b.sit ? rnd(.35, .7) : rnd(.22, .95)); b.w = rnd(.6, 1.25); b.t = random() * 6; b.tx = b.sit ? rnd(-.12, -.5) : 0; b.tz = rnd(-.12, .12); b.v = rnd(-.12, .12); });
    this.star.visible = false; this.load = 0; if (!quiet && !G.demo) { G.sfx('ice_break', { x, z, vx: 0, vz: 0 }); G.water.spray(x, z, 26, 2.6 + r * .4, 1.1 + r * .3, 0, 0, .06); }
    return h;
  }

  // someone or something rests on the ice: kg, and how fast it is going
  press(dt, x, z, kg, v, r) {
    const G = this.G, s = this.lake.shore.dist(x, z, 16); let q = 0;
    if (s > 3 && !this.hole(x, z) && !G.occupied(x, z, 7) && !this.lake.shore.roads.some(e => hypot((e[0] + e[2]) / 2 - x, (e[1] + e[3]) / 2 - z) < hypot(e[2] - e[0], e[3] - e[1]) / 2 + 9)) {
      const t = this.thick(x, z, s) * 100, by = this.hole(x, z, r + 1.1) ? .5 : 1; q = kg / (4 * t * t * by); // what ice carries goes with its thickness squared: 4 kg for 1 cm
    }
    if (q > 1) { if (this.load === 0) { this.at0.x = x; this.at0.z = z; } this.load += dt * min(1.1, (q - 1) * .8 + .12) * (v > 9 ? .55 : 1); } else this.load = max(0, this.load - dt * .25);
    const k = this.load > .3 ? 1 : this.load > .05 ? 0 : -1;
    if (k >= 0 && (this.cr = (this.cr || 0) - dt) < 0) { this.cr = rnd(.7, 1.5) * (1.3 - .6 * sat(this.load)); G.sfx('ice_crack', { x, z, vx: 0, vz: 0 }); if (!this.told) { this.told = 1; G.hud.note?.({ gu: 'બરફ તડકે છે. ઊભો ના રહેતો!', en: 'The ice is cracking. Keep moving!' }, 'warn'); } }
    const S = this.star; if (this.load > .22) { if (!S.visible || hypot(S.position.x - x, S.position.z - z) > r * 1.6) { S.position.x = x; S.position.z = z; S.rotation.y = random() * 6.28; } const g = r * (.9 + 1.7 * sat(this.load)); S.scale.set(g, 1, g); S.material.opacity = sm(.2, .6, this.load); S.visible = true; } else S.visible = false;
    if (this.load > 1) { this.told = 0; return this.open(x, z, r); }
    return null;
  }

  update(dt, x, z) {
    this.t += dt; if (!this.frozen) { if (this.holes.length) { for (const h of this.holes) { h.on = 0; h.g.visible = false; } this.holes.length = 0; } this.star.visible = false; this.load = 0; return; }
    for (let i = this.holes.length; i--;) {
      const h = this.holes[i], d = hypot(h.x - x, h.z - z); h.t += dt;
      if (d > 130 || h.t > 150 && d > 60) { h.on = 0; h.g.visible = false; this.holes.splice(i, 1); continue; }
      // the slabs rock and drift, and get out of the way of whatever is in the water
      const o = this.o; for (let k = 0; k < SLABS; k++) { const b = h.bits[k]; if (!b.sit) { b.a += b.v * dt / max(.6, b.d); const bx = h.x + sin(b.a) * b.d, bz = h.z + cos(b.a) * b.d, q = hypot(bx - x, bz - z); if (q < .75) b.d = min(h.r * .86, b.d + dt * .9); }
        const w = b.sit ? 0 : sin(this.t * 1.3 + b.t), ey = h.g.rotation.y; o.position.set(sin(b.a - ey) * b.d, b.sit ? .03 + b.k * .07 : .012 + w * .012, cos(b.a - ey) * b.d); o.rotation.set(b.sit ? b.tx : w * .05, b.sit ? b.a - ey : b.yaw + this.t * b.v * .3, b.sit ? b.tz : sin(this.t * 1.1 + b.t * 2) * .06); o.scale.set(b.k, .55 + b.k * .5, b.k * b.w); o.updateMatrix(); h.s.setMatrixAt(k, o.matrix); }
      h.s.instanceMatrix.needsUpdate = true;
    }
  }
}
