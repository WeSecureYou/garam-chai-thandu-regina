// The lake in winter. The ice carries anybody on foot nearly everywhere and a car nearly everywhere, but not all of it is
// as thick: near the bank, where the ground lets warmth in, there are thin patches. Stand a load on ice that is too thin
// and it cracks, first a sound, then a star of white lines, and if you stay it goes: a hole with dark water and broken
// slabs, that freezes over once you are gone. The hole is opaque from above, so the lake itself stays undrawn in winter.
import * as THREE from 'three';
import { SZ } from './season.js';

const { sin, cos, PI, min, max, hypot, atan2, random } = Math, sat = v => v < 0 ? 0 : v > 1 ? 1 : v, rnd = (a, b) => a + random() * (b - a), sm = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const h2 = (x, z, s) => { const v = sin(x * 127.1 + z * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
const noise = (x, z, s) => { const i = Math.floor(x), j = Math.floor(z), u = sm(0, 1, x - i), v = sm(0, 1, z - j), a = h2(i, j, s), b = h2(i + 1, j, s), c = h2(i, j + 1, s), d = h2(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const HOLES = 3, SLABS = 16;
export const HOLE_Y = -.05; // the water stands a hand below the top of the ice

// white lines running out from where the load stands, with rings between them
function crackTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.translate(256, 256); g.lineCap = 'round'; const R = i => h2(i, 3, 9), ends = [];
  for (let i = 0; i < 13; i++) { let a = i / 13 * 2 * PI + R(i) * .4, x = 0, y = 0; const n = 7 + (R(i + 40) * 5 | 0), P = [[0, 0]]; for (let k = 0; k < n; k++) { a += (R(i * 17 + k) - .5) * .55; const l = 14 + R(i * 7 + k) * 17; x += cos(a) * l; y += sin(a) * l; P.push([x, y]); } ends.push(P);
    for (let k = 1; k < P.length; k++) { const w = 1 - k / P.length; for (const [lw, al] of [[7 * w + 2, .12], [2.4 * w + .7, .85]]) { g.strokeStyle = `rgba(240,248,252,${al * (.35 + .65 * w)})`; g.lineWidth = lw; g.beginPath(); g.moveTo(...P[k - 1]); g.lineTo(...P[k]); g.stroke(); } } }
  for (const k of [2, 4, 5]) for (let i = 0; i < 13; i++) { const p = ends[i][k], q = ends[(i + 1) % 13][k]; if (!p || !q || R(i * 5 + k) < .3) continue; g.strokeStyle = 'rgba(235,245,250,.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(...p); g.quadraticCurveTo((p[0] + q[0]) * .5 + R(k + i) * 9, (p[1] + q[1]) * .5, ...q); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// a torn edge of radius 1: the water, and round it a rim of slush and wet snow with a height of its own
const edgeAt = (a, s) => 1 + .13 * sin(a * 3 + s) + .09 * sin(a * 7 + s * 2.3) + .05 * sin(a * 13 + s * 5.1);
function waterGeo(s) { const p = [0, 0, 0], ix = [], n = 44; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, r = edgeAt(a, s); p.push(sin(a) * r, 0, cos(a) * r); ix.push(0, i + 1, (i + 1) % n + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }
function rimGeo(s) {
  const p = [], col = [], ix = [], n = 66, L = [[.93, .004, .16], [.99, .05, .62], [1.07, .075, .86], [1.2, .03, .8], [1.42, .006, .74]];
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, e = edgeAt(a, s); L.forEach(([r, y, k], j) => { const q = h2(i, j, s), w = e * r + (q - .5) * .06, c = k * (.86 + q * .2); p.push(sin(a) * w, y * (.4 + q * 1.1), cos(a) * w); col.push(c * .86, c * .95, c); }); }
  for (let i = 0; i < n; i++) for (let j = 0; j < L.length - 1; j++) { const a = i * L.length + j, b = (i + 1) % n * L.length + j; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// one broken slab about a metre across, snow on top and blue-green on the broken side
function slabGeo() {
  const n = 7, R = i => .42 + h2(i % n, 5, 2) * .22, A = i => (i % n + (h2(i % n, 8, 4) - .5) * .5) / n * 2 * PI, p = [], c = [], put = (x, y, z, q) => { p.push(x, y, z); c.push(...q); }, top = [.84, .92, .97], side = [.30, .55, .62], low = [.16, .34, .40];
  for (let i = 0; i < n; i++) { const a = A(i), b = A(i + 1) + (i === n - 1 ? 2 * PI : 0), r = R(i), s = R(i + 1), x = sin(a) * r, z = cos(a) * r, X = sin(b) * s, Z = cos(b) * s; for (const v of [[0, .06, 0, top], [x, .05, z, top], [X, .05, Z, top], [x, .05, z, side], [x * .94, -.06, z * .94, low], [X, .05, Z, side], [X, .05, Z, side], [x * .94, -.06, z * .94, low], [X * .94, -.06, Z * .94, low]]) put(...v); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}

export class Ice {
  constructor(G, lake) {
    this.G = G; this.lake = lake; this.t = 0; this.load = 0; this.at0 = { x: 0, z: 0 }; this.said = 0; this.holes = []; this.n = 0;
    const lift = k => ({ polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k * 2 });
    const water = new THREE.MeshStandardMaterial({ color: 0x04100f, roughness: .06, metalness: 0, envMapIntensity: .8, ...lift(3) }), rim = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, ...lift(4) }), slab = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38 }), sg = slabGeo();
    const star = new THREE.MeshStandardMaterial({ map: crackTex(), transparent: true, depthWrite: false, roughness: .5, ...lift(2) }), pg = new THREE.PlaneGeometry(2, 2); pg.rotateX(-PI / 2);
    this.star = new THREE.Mesh(pg, star); this.star.position.y = .012; this.star.renderOrder = 2; this.star.visible = false; this.star.name = 'ice-crack'; G.scene.add(this.star);
    this.pool = Array.from({ length: HOLES }, (_, i) => {
      const g = new THREE.Group(), w = new THREE.Mesh(waterGeo(i * 2.1), water), r = new THREE.Mesh(rimGeo(i * 2.1), rim), s = new THREE.InstancedMesh(sg, slab, SLABS); w.position.y = .014; r.position.y = .006; s.castShadow = r.receiveShadow = s.receiveShadow = w.receiveShadow = true; s.frustumCulled = false; g.name = 'ice-hole'; g.add(w, r, s); g.visible = false; G.scene.add(g);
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

  // it gives way here
  open(x, z, r, quiet) {
    const G = this.G, near = this.hole(x, z, r * .4); if (near) { near.r = max(near.r, min(4.6, r)); near.t = 0; return near; }
    const h = this.pool.find(q => !q.on) || this.holes[0]; if (this.holes.includes(h)) this.holes.splice(this.holes.indexOf(h), 1);
    Object.assign(h, { on: 1, x, z, r, t: 0, age: 0 }); this.holes.push(h); h.g.position.set(x, 0, z); h.g.rotation.y = random() * 6.28; h.w.scale.set(r, 1, r); h.rim.scale.set(r, min(2.2, .7 + r * .4), r); h.g.visible = true;
    const S = min(1.5, .55 + r * .26); h.bits.forEach((b, i) => { b.sit = i < 6 ? 1 : 0; b.a = b.sit ? (i + random() * .6) / 6 * 6.28 : random() * 6.28; b.d = b.sit ? r * rnd(1.02, 1.12) : r * Math.sqrt(random()) * .8; b.yaw = random() * 6.28; b.k = S * (b.sit ? rnd(.5, .9) : rnd(.35, .95)); b.t = random() * 6; b.tx = b.sit ? rnd(-.12, -.5) : 0; b.tz = rnd(-.12, .12); b.v = rnd(-.12, .12); });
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
      const h = this.holes[i], d = hypot(h.x - x, h.z - z); h.t += dt; h.age += dt;
      if (d > 130 || h.t > 150 && d > 60) { h.on = 0; h.g.visible = false; this.holes.splice(i, 1); continue; }
      // the slabs rock and drift, and get out of the way of whatever is in the water
      const o = this.o; for (let k = 0; k < SLABS; k++) { const b = h.bits[k]; if (!b.sit) { b.a += b.v * dt / max(.6, b.d); const bx = h.x + sin(b.a) * b.d, bz = h.z + cos(b.a) * b.d, q = hypot(bx - x, bz - z); if (q < .75) b.d = min(h.r * .86, b.d + dt * .9); }
        const w = b.sit ? 0 : sin(this.t * 1.3 + b.t), ey = h.g.rotation.y; o.position.set(sin(b.a - ey) * b.d, b.sit ? .07 + b.k * .1 : .02 + w * .012, cos(b.a - ey) * b.d); o.rotation.set(b.sit ? b.tx : w * .05, b.sit ? b.a - ey : b.yaw + this.t * b.v * .3, b.sit ? b.tz : sin(this.t * 1.1 + b.t * 2) * .06); o.scale.set(b.k, max(.7, b.k), b.k); o.updateMatrix(); h.s.setMatrixAt(k, o.matrix); }
      h.s.instanceMatrix.needsUpdate = true;
    }
  }
}
