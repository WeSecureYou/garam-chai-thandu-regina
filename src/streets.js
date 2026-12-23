// Streamed street furniture, trees, signal lights, food stalls, set pieces and particles.
import { SZ } from './season.js';
import * as THREE from 'three';
import { treeParts } from './nature.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { propParts, createStall, STALLS } from './stalls.js';
import { createSetpiece, SETPIECES } from './setpieces.js';
import { hash, sampleEdge, TILE, pip } from './world.js';
import { lod } from './lod.js';
import { green } from './actors.js';
import { Clutter } from './clutter.js';
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3();
const HARD = { elm: .28, spruce: .4, streetlight: .16, billboard: .3, sig: .2, cow: .8 };
// Width, length and sky occlusion at the base of each prop in local space.
const FOOTPRINT = {
  spruce: [6.4, 6.4, .53], elm: [1.85, 1.85, .52], streetlight: [1.03, 1.03, .58],
  hydrant: [.95, .95, .53], bench: [2.8, 1.35, .45], garbagebin: [1.4, 1.4, .58],
  busstop: [4.2, 2.4, .42], blockheater: [.82, .82, .48],
};
const CONTACT_RANGE = 42, PROP_REFRESH = 24;
// Soft ground contacts share a draw call. Direct shadows still follow the sun or moon.
class GroundContacts extends THREE.InstancedMesh {
  constructor() {
    const geometry = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: `
        varying vec2 offset;
        varying float opacity;
        void main(){
          offset = uv * 2. - 1.;
          opacity = instanceMatrix[1].y;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec2 offset;
        varying float opacity;
        void main(){
          float r2 = dot(offset,offset);
          float weight = max(0., 1.-r2);
          gl_FragColor = vec4(0.,0.,0.,opacity*weight*weight);
        }`,
    });
    super(geometry, material, 128);
    this.frustumCulled = false;
    this.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.renderOrder = 3;
    this.nearby = [];
    this.count = 0;
  }

  addContact(x, z, yaw, width, length, strength) {
    const distance = Math.hypot(x - this.cx, z - this.cz);
    if (distance >= CONTACT_RANGE || this.count >= this.instanceMatrix.count) return;
    const fade = 1 - THREE.MathUtils.smoothstep(distance, 20, CONTACT_RANGE);
    // The plane is flat, so its unused Y scale can carry per-instance attenuation.
    M4.compose(V.set(x, .012, z), Q.setFromAxisAngle(UP, yaw), S.set(width, strength * fade, length));
    this.setMatrixAt(this.count++, M4);
  }

  update(G) {
    this.count = 0;
    this.cx = G.focus.x;
    this.cz = G.focus.z;
    const p = G.player;
    if (!p.car && p.y < 1) this.addContact(p.x, p.z, p.yaw, 1.24, .94, .52 * (1 - p.y));
    for (const ped of G.peds.list) {
      if (ped.y < 1) this.addContact(ped.x, ped.z, ped.yaw, 1.16, .88, .45 * (1 - ped.y));
    }
    for (const car of G.traffic.cars) {
      this.addContact(car.x, car.z, car.yaw, car.spec.width * 1.65, car.spec.length * 1.44, .85);
    }
    for (const s of G.stalls.list) {
      if (!s.o || s.d > 42) continue;
      if (s.id !== 'dhaba') this.addContact(s.x, s.z, s.yaw, 3.35, 2.2, .59);
      for (const c of s.cust || []) {
        const v = c.group.position;
        this.addContact(v.x, v.z, c.group.rotation.y, 1.18, .91, .47);
      }
    }
    for (const prop of this.nearby) {
      const [width, length, strength] = FOOTPRINT[prop.id];
      this.addContact(prop.x, prop.z, prop.ry, width * prop.s, length * prop.s, strength);
    }
    this.instanceMatrix.needsUpdate = true;
  }
}

export class Props {
  constructor(G) { this.G = G; this.tiles = new Map(); this.types = {}; this.posts = new Map(); this.lx = 1e9; this.group = new THREE.Group(); G.scene.add(this.group);
    this.streetLights = [];
    this.contacts = new GroundContacts();
    this.group.add(this.contacts);
    const cap = G.q.props; for (const [id, near, far, nc] of [['elm', 90, 420, 120], ['spruce', 90, 520, 120], ['streetlight', 110, 330, 60], ['hydrant', 70, 0, 20], ['bench', 70, 0, 26], ['garbagebin', 70, 0, 30], ['blockheater', 45, 0, 30], ['busstop', 180, 0, 12], ['billboard', 330, 0, 10], ['cow', 160, 0, 8], ['toran', 200, 0, 12]]) { let parts, fp; try { parts = treeParts(id) || propParts(id); fp = treeParts(id, true); } catch (e) { console.warn('prop', id, e.message); continue; } if (!parts?.length) continue;
      if (id === 'streetlight') {
        // The stall bulbs share this atlas. Only the street fixtures follow the clock.
        const lamp = parts.find(p => p.material.emissiveMap);
        if (lamp) this.bulb = lamp.material = lamp.material.clone();
      }
      const mk = (g, m, n, sh) => { const im = new THREE.InstancedMesh(g, m, n); im.count = 0; im.frustumCulled = false; im.castShadow = sh; im.receiveShadow = sh; this.group.add(im); return im; }; this.types[id] = { near: near * cap, far: far * cap, nm: parts.map(p => mk(p.geometry, p.material, nc, true)), fm: far ? fp ? fp.map(p => mk(p.geometry, p.material, 1400, false)) : parts.map(p => mk(lod(p.geometry, id === 'streetlight' ? .16 : .3), p.material, 1400, false)) : [], nc }; }
    // signals
    const dark = new THREE.MeshStandardMaterial({ color: '#4b5358', metalness: .5, roughness: .5 }), yel = new THREE.MeshStandardMaterial({ color: '#d9a520', roughness: .6 }); const cy = (r, h, x, y, z, rz = 0) => new THREE.CylinderGeometry(r * .8, r, h, 10).rotateZ(rz).translate(x, y, z), bx = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z); const pole = mergeGeometries([cy(.13, 6.2, 0, 3.1, 0), cy(.09, 6, -3, 6, 0, Math.PI / 2), cy(.24, .3, 0, .15, 0), bx(.5, .7, .3, .28, 1.2, 0)]), head = mergeGeometries([-5.4, -2.9].flatMap(x => [bx(.4, 1.12, .28, x, 5.75, .12), ...[.36, 0, -.36].map(y => new THREE.CylinderGeometry(.15, .15, .2, 12, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).translate(x, 5.75 + y + .02, .36))]).map(g => g.index ? g.toNonIndexed() : g)); yel.side = THREE.DoubleSide; const lamp = new THREE.CircleGeometry(.125, 14); this.sig = [new THREE.InstancedMesh(pole, dark, 160), new THREE.InstancedMesh(head, yel, 160)]; this.lamp = new THREE.InstancedMesh(lamp, new THREE.MeshBasicMaterial({ toneMapped: false }), 960); for (const m of [...this.sig, this.lamp]) { m.frustumCulled = false; m.count = 0; this.group.add(m); } this.sig[0].castShadow = true; this.sigs = []; this.st = 0; const pc = document.createElement('canvas'); pc.width = pc.height = 128; const px = pc.getContext('2d'), gr = px.createRadialGradient(64, 64, 1, 64, 64, 63); gr.addColorStop(0, 'rgba(255,226,172,.92)'); gr.addColorStop(.24, 'rgba(255,204,132,.48)'); gr.addColorStop(.58, 'rgba(255,176,94,.16)'); gr.addColorStop(1, 'rgba(255,160,80,0)'); px.fillStyle = gr; px.fillRect(0, 0, 128, 128); const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace; this.pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(23, 23).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: pt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }), 420); this.pool.frustumCulled = false; this.pool.count = 0; this.pool.renderOrder = 2; this.group.add(this.pool);
    this.clutter = new Clutter(G, this); }
  gen(k) { const G = this.G, d = G.city.T.get(k), out = [], q = {}; if (!d) return out; const ok = (x, z, r, e) => { if (G.occupied(x, z, r + 1)) return false; const t = { x, z }; if (G.walls.push(t, r)) return false; if (G.walls.inside(G.M, x, z)) return false; const n = G.roads.near(x, z, null); return !n || n.d > n.e.w / 2 + (n.e === e ? .3 : 2.8); };
    for (const [e, s] of d.e) { const i = Math.round(s / 4), r0 = (G.M.nr[e.a] || 3) + 5, r1 = (G.M.nr[e.b] || 3) + 5; if (s < r0 || s > e.len - r1) continue; for (const sd of [-1, 1]) { const h = hash(e.id * 3.1 + sd, i), h2 = hash(i, e.id * 1.3 + sd); let id = null, o = 0, face = 0; if (e.c <= 2 && i % 9 === (sd > 0 ? 0 : 4)) { id = 'streetlight'; o = .95; } else if (e.c === 3 && i % 14 === (sd > 0 ? 2 : 9)) { id = 'streetlight'; o = .95; } else if (h < (e.c === 3 ? .5 : .24) && i % 2) { id = h2 < .24 ? 'spruce' : 'elm'; o = (e.c === 3 ? 4.4 : 4.6) + h2 * 1.4; } else if (h > .985) { id = 'hydrant'; o = 2; } else if (h > .972) { id = 'garbagebin'; o = 2.1; } else if (h > .962 && e.c < 3) { id = 'bench'; o = 2.2; } else if (h > .945 && e.c === 3) { id = 'blockheater'; o = 3.1; } else if (h > .94 && e.c < 3 && e.c > 0) { id = 'busstop'; o = 3.1; } else if (h > .936 && e.c < 2) { id = 'billboard'; o = 8; } else if (h > .9345) { id = 'cow'; o = -1.1; } if (!id) continue; sampleEdge(e, s, q); const nx = -q.dz * sd, nz = q.dx * sd, x = q.x + nx * (e.w / 2 + o), z = q.z + nz * (e.w / 2 + o); if (id !== 'cow' && !ok(x, z, id === 'busstop' ? 1.6 : id === 'billboard' ? 3 : id === 'elm' || id === 'spruce' ? 1.8 : .4, e)) continue; out.push({ id, x, z, ry: id === 'elm' || id === 'spruce' || id === 'cow' ? h2 * 6.28 : Math.atan2(-nx, -nz) + (id === 'billboard' ? .5 * sd : 0), s: id === 'elm' ? .8 + h2 * .5 : id === 'spruce' ? .7 + h2 * .8 : 1 }); } }
    const [i, j] = k.split(',').map(Number), x0 = i * TILE, z0 = j * TILE; for (const a of G.M.areas) { if (a.k !== 'p') continue; a.bb ||= a.p.reduce((b, v, n) => (n % 2 ? (b[1] = Math.min(b[1], v), b[3] = Math.max(b[3], v)) : (b[0] = Math.min(b[0], v), b[2] = Math.max(b[2], v)), b), [1e9, 1e9, -1e9, -1e9]); const b = a.bb; if (b[0] > x0 + TILE || b[2] < x0 || b[1] > z0 + TILE || b[3] < z0) continue; for (let x = x0; x < x0 + TILE; x += 15) for (let z = z0; z < z0 + TILE; z += 15) { const h = hash(x, z, 5); if (h > .4) continue; const X = x + h * 30, Z = z + hash(z, x, 6) * 13; if (X < b[0] || X > b[2] || Z < b[1] || Z > b[3] || !pip(X, Z, a.p) || G.onIce(X, Z) || !ok(X, Z, 3.6)) continue; out.push({ id: h < .17 ? 'spruce' : 'elm', x: X, z: Z, ry: h * 40, s: .75 + hash(X, Z) * .7 }); } }
    out.posts = []; for (const p of out) if (HARD[p.id]) out.posts.push(this.post(p.x, p.z, HARD[p.id] * (p.s || 1))); return out; }
  // streets far behind us are forgotten and built again on the way back
  forget(cx, cz) { for (const [k, t] of this.tiles) { const [i, j] = k.split(',').map(Number); if (Math.abs(i - cx) < 5 && Math.abs(j - cz) < 5) continue; this.tiles.delete(k); for (const q of t.posts || []) { const n = q.home.indexOf(q); if (n >= 0) q.home.splice(n, 1); const c = Math.floor(q[0] / 8) + ',' + Math.floor(q[1] / 8); if (!q.home.length && this.posts.get(c) === q.home) this.posts.delete(c); } } }
  post(x, z, r) { const k = Math.floor(x / 8) + ',' + Math.floor(z / 8); let a = this.posts.get(k); if (!a) this.posts.set(k, a = []); const q = [x, z, r]; q.home = a; a.push(q); return q; }
  hit(p, r) { const i = Math.floor(p.x / 8), j = Math.floor(p.z / 8); let n = null; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of this.posts.get((i + a) + ',' + (j + b)) || []) { const dx = p.x - q[0], dz = p.z - q[1], R = r + q[2], d = Math.hypot(dx, dz); if (d < R && d > 1e-4) { n = { x: dx / d, z: dz / d }; p.x += n.x * (R - d); p.z += n.z * (R - d); } } return n; }
  update(x, z, dt) {
    this.clutter?.update(x, z, dt);
    const night = this.G.sky.U.night.value;
    if (this.bulb) this.bulb.emissiveIntensity = night * 6;
    this.pool.material.opacity = night * .18; this.pool.visible = this.pool.material.opacity > .01; this.st -= dt; if (this.st < 0) { this.st = .25; this.lampUpdate(); }
    if (Math.hypot(x - this.lx, z - this.lz) < PROP_REFRESH) return this.contacts.update(this.G);
    this.lx = x; this.lz = z;
    this.streetLights.length = 0;
    this.contacts.nearby.length = 0;
    let pn = 0;
    const c = {}, all = Object.entries(this.types);
    for (const [k] of all) c[k] = [0, 0];
    const cx = Math.floor(x / TILE), cz = Math.floor(z / TILE); this.forget(cx, cz);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const k = (cx + i) + ',' + (cz + j);
      let t = this.tiles.get(k);
      if (!t) this.tiles.set(k, t = this.gen(k));
      for (const p of t) {
        const T = this.types[p.id];
        if (!T) continue;
        if (p.id === 'streetlight' && pn < 420) {
          const lx = p.x + Math.sin(p.ry) * 1.75, lz = p.z + Math.cos(p.ry) * 1.75;
          if (Math.hypot(lx - x, lz - z) < 55) this.streetLights.push([lx, lz]);
          M4.makeTranslation(lx, .06, lz);
          this.pool.setMatrixAt(pn++, M4);
        }
        const d = Math.hypot(p.x - x, p.z - z), near = d < T.near && c[p.id][0] < T.nc;
        if (!near && d > (T.far || 0)) continue;
        const a = near ? T.nm : T.fm, q = near ? 0 : 1;
        if (!a.length || (q && c[p.id][1] >= 1400)) continue;
        Q.setFromAxisAngle(UP, p.ry);
        M4.compose(V.set(p.x, 0, p.z), Q, S.setScalar(p.s));
        const ix = c[p.id][q]++;
        for (const m of a) m.setMatrixAt(ix, M4);
        // Include the distance the player can move before we refresh the prop list.
        if (d < CONTACT_RANGE + PROP_REFRESH && FOOTPRINT[p.id]) this.contacts.nearby.push(p);
      }
    }
    this.contacts.update(this.G);
    for (const [k, T] of all) { for (const m of T.nm) { m.count = c[k][0]; m.instanceMatrix.needsUpdate = true; } for (const m of T.fm) { m.count = c[k][1]; m.instanceMatrix.needsUpdate = true; } }
    this.pool.count = pn; this.pool.instanceMatrix.needsUpdate = true; this.sigs = []; const G = this.G, q = {}; for (const n of G.M.signals) { const nx = G.M.nodes[n * 2], nz = G.M.nodes[n * 2 + 1]; if (Math.hypot(nx - x, nz - z) > 280) continue; for (const e of G.M.adj[n]) { const into = e.b === n; if (e.one && !into) continue; if (e.len < 14 || e.c > 2 || this.sigs.length >= 158) continue; sampleEdge(e, into ? e.len - 2 : 2, q); const s = into ? 1 : -1, dx = q.dx * s, dz = q.dz * s, R = G.M.nr[n] + 1.2, rx = -dz, rz = dx, X = nx + dx * R + rx * (e.w / 2 + 1.6), Z = nz + dz * R + rz * (e.w / 2 + 1.6); Q.setFromAxisAngle(UP, Math.atan2(-dx, -dz)); M4.compose(V.set(X, 0, Z), Q, S.setScalar(1)); const i = this.sigs.length; this.sig[0].setMatrixAt(i, M4); this.sig[1].setMatrixAt(i, M4); for (let h = 0; h < 2; h++) for (let l = 0; l < 3; l++) { const L = new THREE.Matrix4().makeTranslation([-5.4, -2.9][h], 5.75 + .36 - l * .36, .275); this.lamp.setMatrixAt(i * 6 + h * 3 + l, L.premultiply(M4)); } this.sigs.push({ node: n, ns: Math.abs(dz) > Math.abs(dx) }); } } for (const m of this.sig) { m.count = this.sigs.length; m.instanceMatrix.needsUpdate = true; } this.lamp.count = this.sigs.length * 6; this.lamp.instanceMatrix.needsUpdate = true; this.lampUpdate(); }
  lampUpdate() { const c = new THREE.Color(); this.sigs.forEach((s, i) => { const g = green(this.G, s), y = !g && (this.G.time - 3.2, green({ ...this.G, time: this.G.time - 3, M: this.G.M }, s)); for (let h = 0; h < 2; h++) for (let l = 0; l < 3; l++) { const on = l === (g ? 2 : y ? 1 : 0); c.set(['#ff2a1c', '#ffb31c', '#24ff8c'][l]).multiplyScalar(on ? 2.4 : .07); this.lamp.setColorAt(i * 6 + h * 3 + l, c); } }); if (this.lamp.instanceColor) this.lamp.instanceColor.needsUpdate = true; }
}
export class Stalls { // food carts placed along real streets near real eateries
  constructor(G) { this.G = G; this.list = []; const M = G.M, ids = ['sevusal', 'dabeli', 'khaman', 'panipuri', 'vadapav', 'paan', 'kulfi', 'undhiyu', 'chai', 'chai']; const chai = G.places.chaistall; this.add('chai', chai.x, chai.z, chai.yaw, true); this.placeDhaba(); let n = 0; for (const s of M.signs) { if (this.list.length > 58) break; const x = s[0] / 10, z = s[1] / 10; if (hash(x, z) > .62 || this.list.some(q => Math.hypot(q.x - x, q.z - z) < 85)) continue; const r = G.roads.near(x, z, e => e.main); if (!r || r.d > 55 || r.s < 16 || r.s > r.e.len - 16) continue; const q = sampleEdge(r.e, r.s, {}); for (const sd of [-1, 1]) { const nx = -q.dz * sd, nz = q.dx * sd, o = r.e.w / 2 + 3.1, X = q.x + nx * o, Z = q.z + nz * o; if (!G.clear(X, Z, 2.5)) continue; this.add(ids[n++ % ids.length], X, Z, Math.atan2(-nx, -nz)); break; } } }
  placeDhaba() { const G = this.G, p = G.places.dhaba; for (let r = 14; r < 260; r += 9) for (let a = 0; a < 6.28; a += .35) { const x = p.rx + Math.sin(a) * r, z = p.rz + Math.cos(a) * r; if (!G.clear(x, z, 11, 1.5)) continue; const q = G.roads.near(x, z, e => e.main); if (!q || q.d > 32) continue; const yaw = Math.atan2(q.x - x, q.z - z); this.add('dhaba', x, z, yaw, true); p.x = x + Math.sin(yaw) * 9; p.z = z + Math.cos(yaw) * 9; p.rx = q.x; p.rz = q.z; p.yaw = yaw; const c = Math.cos(yaw), s = Math.sin(yaw), w = (a, b) => [x + a * c + b * s, z - a * s + b * c]; const P = [w(-7, -4.5), w(7, -4.5), w(7, 0), w(-7, 0)]; for (let i = 0; i < 4; i++) if (i !== 2) G.walls.add(...P[i], ...P[(i + 1) % 4], 4); return; } }
  add(id, x, z, yaw, main) { const s = { id, spec: STALLS[id], x, z, yaw, main }; const c = Math.cos(yaw), n = Math.sin(yaw), v = s.spec.vendor || { x: 0, z: -1, rotY: 0 }, k = s.spec.counter || { x: 0, z: 1.5 }; s.vx = x + v.x * c + v.z * n; s.vz = z - v.x * n + v.z * c; s.vyaw = yaw + (v.rotY || 0); s.vy = v.y || 0; s.cx = x + k.x * c + k.z * n; s.cz = z - k.x * n + k.z * c; this.list.push(s); if (id !== 'dhaba') { const w = (a, b) => [x + a * c + b * n, z - a * n + b * c], P = [w(-1.1, -.6), w(1.1, -.6), w(1.1, .7), w(-1.1, .7)]; for (let i = 0; i < 4; i++) this.G.walls.add(...P[i], ...P[(i + 1) % 4], 2.4); } this.G.zones.push([x, z, id === 'dhaba' ? 10 : 3.4]); return s; }
  update(dt, t) { const G = this.G, F = G.focus; let made = 0; for (const s of this.list) { const d = s.d = Math.hypot(s.x - F.x, s.z - F.z); if (d < 170 && !s.o && !made) { made = 1; s.o = createStall(s.id, Math.floor(hash(s.x, s.z) * 1e4)); s.o.group.position.set(s.x, 0, s.z); s.o.group.rotation.y = s.yaw; G.scene.add(s.o.group); } else if (d > 230 && s.o) { G.scene.remove(s.o.group); s.o.dispose(); s.o = null; if (s.v) { G.scene.remove(s.v.group); G.giveChar(s.v); s.v = null; } for (const c of s.cust || []) { G.scene.remove(c.group); G.giveChar(c); } s.cust = null; }
      if (s.o && d < 80) { s.o.update(t); if (!s.v && d < 65) { s.v = G.takeChar(s.main && s.id === 'chai' ? 'champakmasi' : null, Math.floor(hash(s.z, s.x) * 1e5), s.main && s.id === 'chai' ? null : l => (l.gender === 'f') === (s.id === 'chai')); s.v.group.position.set(s.vx, s.vy, s.vz); s.v.group.rotation.y = s.vyaw; G.scene.add(s.v.group); s.cust = []; const n = G.q.peds > 10 ? (s.main ? 3 : hash(s.x, s.z, 4) * 2.6 | 0) : 0; for (let i = 0; i < n; i++) { const a = s.yaw + (i - (n - 1) / 2) * .75 + (i ? 0 : .5), r = s.id === 'dhaba' ? 6.5 : 2.7, c = G.takeChar(null, Math.floor(hash(s.x, i, 9) * 1e5)); c.group.position.set(s.x + Math.sin(a) * r, 0, s.z + Math.cos(a) * r); c.group.rotation.y = a + Math.PI; c.ph = i % 2 ? 'talk' : 'drinkchai'; G.scene.add(c.group); s.cust.push(c); } }
        if (s.v) { s.v.talk = Math.max(0, (s.v.talk || 0) - dt); s.v.update(dt, { speed: 0, state: s.v.talk > 0 ? 'talk' : 'idle', talking: s.v.talk > 0, look: d < 7 ? G.headPos : undefined }); for (const c of s.cust) c.update(dt, { speed: 0, state: c.ph, talking: c.ph === 'talk' }); } } } }
  nearest(x, z) { let b = null, d = 1e9; for (const s of this.list) { const q = Math.min(Math.hypot(s.cx - x, s.cz - z), Math.hypot(s.x - x, s.z - z) - (s.id === 'dhaba' ? 6 : 1.4)); if (q < d) { d = q; b = s; } } return { s: b, d }; }
}
export class Pieces {
  constructor(G) { this.G = G; this.list = []; const pl = G.places, put = (id, p, r0, r1, onIce) => { const R = SETPIECES[id].radius; for (let r = r0; r <= r1; r += 6) for (let a = 0; a < 6.28; a += .3) { const x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (onIce) { let ok = true; for (let i = 0; i < 8; i++) if (!G.onIce(x + Math.sin(i * .785) * R, z + Math.cos(i * .785) * R)) ok = false; if (!ok) continue; } else if (!G.clear(x, z, R, .6)) continue; const q = G.roads.near(x, z, e => e.main, 3); this.add(id, x, z, q ? Math.atan2(q.x - x, q.z - z) : 0); if (onIce) { const p = this.list.at(-1); p.ice = 1; for (const s of p.cols) s[6] = s[4]; } return; } console.warn('no room for', id); };
    put('garbaground', { x: 1, z: 1 }, 0, 160); const c = pl.cathedral, e = G.roads.near(c.rx, c.rz, e => e.main && !e.one && e.len > 60); if (e) { const q = sampleEdge(e.e, e.e.len / 2, {}); this.add('tornagate', q.x, q.z, Math.atan2(q.dx, q.dz)); } put('skatingrink', { x: pl.wascanalake.rx + 60, z: pl.wascanalake.rz + 90 }, 0, 420, true); put('icefishing', { x: pl.legislature.rx + 120, z: pl.legislature.rz - 120 }, 0, 520, true); put('market', { x: pl.warehouse.rx, z: pl.warehouse.rz }, 20, 400); put('haveli', { x: pl.museum.rx, z: pl.museum.rz }, 20, 400); put('grainelevator', { x: pl.warehouse.rx + 260, z: pl.warehouse.rz + 100 }, 0, 600); put('truckstop', { x: pl.dhaba.rx, z: pl.dhaba.rz }, 30, 500); }
  add(id, x, z, yaw) { const c = Math.cos(yaw), s = Math.sin(yaw), sp = SETPIECES[id]; const cols = []; for (const [a, b, d, e, h] of sp.colliders || []) cols.push(this.G.walls.add(x + a * c + b * s, z - a * s + b * c, x + d * c + e * s, z - d * s + e * c, h)); this.list.push({ id, sp, x, z, yaw, cols }); if (id !== 'tornagate') this.G.zones.push([x, z, sp.radius]); }
  update(dt, t, night) { const G = this.G, F = G.focus; for (const p of this.list) { let d = p.d = Math.hypot(p.x - F.x, p.z - F.z); if (p.ice) { const off = SZ.sno.value < .5; if (off !== p.off) { p.off = off; for (const s of p.cols) s[4] = off ? -1 : s[6]; } if (off) p.d = d = 1e6; } if (d < 380 && !p.o) { p.o = createSetpiece(p.id, 7); p.o.group.position.set(p.x, 0, p.z); p.o.group.rotation.y = p.yaw; G.scene.add(p.o.group); } else if (d > 480 && p.o) { G.scene.remove(p.o.group); p.o.dispose(); p.o = null; } if (p.o && d < 260) p.o.update(t, night); if (p.id === 'garbaground') { if (d < 95 && !p.dan && p.o) { p.dan = (p.sp.danceSpots || []).slice(0, G.q.dancers).map((q, i) => { const ch = G.takeChar(i % 4 ? null : i ? 'hetal' : null, 900 + i * 17); G.scene.add(ch.group); return { ch, a: Math.atan2(q.x, q.z), r: Math.hypot(q.x, q.z) }; }); } else if (d > 130 && p.dan) { for (const q of p.dan) { G.scene.remove(q.ch.group); G.giveChar(q.ch); } p.dan = null; } if (p.dan) for (const q of p.dan) { q.a += dt * .11; const x = p.x + Math.sin(q.a + p.yaw) * q.r, z = p.z + Math.cos(q.a + p.yaw) * q.r; q.ch.group.position.set(x, 0, z); q.ch.group.rotation.y = q.a + p.yaw + Math.PI * .5 + Math.sin(t * 1.4) * .8; q.ch.update(dt, { speed: 0, state: 'garba' }); } } } }
}
export class Fx { // puffs, sparks, breath, exhaust and glow lights
  constructor(G) { this.G = G; const N = this.N = 420; this.i = 0; this.p = new Float32Array(N * 3); this.a = new Float32Array(N * 4); this.d = Array.from({ length: N }, () => ({ t: 1, l: 1, v: [0, 0, 0], g: 0, s: 1, k: 0, al: 1 })); const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('a', new THREE.BufferAttribute(this.a, 4)); this.u = { uPx: { value: 500 }, uL: { value: 1 } }; const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: 'attribute vec4 a;uniform float uPx;varying vec4 vA;void main(){vA=a;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(240.,uPx*a.x/-v.z);}', fragmentShader: 'varying vec4 vA;uniform float uL;void main(){float d=length(gl_PointCoord-.5)*2.;float s=smoothstep(1.,.1,d);if(vA.y*s<.01)discard;vec3 c=vA.z>.5?vec3(3.,1.5,.4):vec3(.9,.94,1.)*uL;gl_FragColor=vec4(c,vA.y*s);\n#include <colorspace_fragment>\n}' })); m.frustumCulled = false; m.renderOrder = 19; G.scene.add(m); }
  emit(x, y, z, vx, vy, vz, s, l, al, k = 0, g = 0) { const d = this.d[this.i = (this.i + 1) % this.N], o = this.i * 3; this.p[o] = x; this.p[o + 1] = y; this.p[o + 2] = z; d.v[0] = vx; d.v[1] = vy; d.v[2] = vz; d.t = 0; d.l = l; d.s = s; d.al = al; d.k = k; d.g = g; }
  burst(x, y, z, v) { const n = Math.min(26, 4 + v * 1.6), r = () => Math.random() - .5; for (let i = 0; i < n; i++) this.emit(x + r() * 2, y + r(), z + r() * 2, r() * 5, Math.random() * 3.4, r() * 5, .5 + Math.random(), .9, .4, 0, 3); if (v > 5) for (let i = 0; i < 14; i++) this.emit(x + r(), y, z + r(), r() * 9, Math.random() * 5, r() * 9, .07, .5, 1, 1, 9); }
  update(dt) { this.u.uPx.value = this.G.r.domElement.height * .9; this.u.uL.value = .25 + this.G.sky.day * .75; for (let i = 0; i < this.N; i++) { const d = this.d[i], o = i * 3; if (d.t >= d.l) { this.a[i * 4 + 1] = 0; continue; } d.t += dt; const f = d.t / d.l; d.v[1] -= d.g * dt; this.p[o] += d.v[0] * dt; this.p[o + 1] = Math.max(.02, this.p[o + 1] + d.v[1] * dt); this.p[o + 2] += d.v[2] * dt; this.a[i * 4] = d.k ? d.s : d.s * (1 + f * 2.2); this.a[i * 4 + 1] = d.al * (1 - f) * Math.min(1, f * 8 + .2); this.a[i * 4 + 2] = d.k; } this.g.attributes.position.needsUpdate = this.g.attributes.a.needsUpdate = true; }
}
