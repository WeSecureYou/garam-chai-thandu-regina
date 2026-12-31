// Streamed street furniture, trees, signal lights, food stalls, set pieces and particles.
import { cellKey, streetKey, inZone } from './streetgrid.js';
import { SZ } from './season.js';
import * as THREE from 'three';
import { treesReady, TreeField, FarWood } from './nature.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { propParts, createStall, STALLS } from './stalls.js';
import { createSetpiece, SETPIECES } from './setpieces.js';
import { paved, hash, sampleEdge, TILE, pip } from './world.js';
import { lod } from './lod.js';
import { LEAN, leanLoad } from './lean.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { sigState, signalMap, mastPlan, stopSpot, cowSpots, isExpressway } from './actors.js';
import { Clutter } from './clutter.js';
import { inYard, yardsOn } from './freight.js';
import { bare, grove } from './wascana.js';
import { dressParts, dressMaterial } from './dressing.js';
const M4 = new THREE.Matrix4(), TM = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3();
const LAMP = ['#ff2a1c', '#ffb31c', '#24ff8c'];
const HARD = { elm: .28, spruce: .4, streetlight: .16, billboard: .3, sig: .2, cow: .8 };
// Width, length and sky occlusion at the base of each prop in local space.
const FOOTPRINT = {
  spruce: [6.4, 6.4, .53], elm: [1.85, 1.85, .52], streetlight: [1.03, 1.03, .58],
  hydrant: [.95, .95, .53], bench: [2.8, 1.35, .45], garbagebin: [1.4, 1.4, .58],
  busstop: [4.2, 2.4, .42], blockheater: [.82, .82, .48], cow: [1.3, 2.4, .5],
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
    this.matrixAutoUpdate = false;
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
    if ((this._f = ((this._f || 0) + 1) & 1) && this._did) return;
    this._did = 1;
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
    if (this.count > 0) { this.instanceMatrix.clearUpdateRanges(); this.instanceMatrix.addUpdateRange(0, this.count * 16); this.instanceMatrix.needsUpdate = true; }
  }
}

// The zebu scan replaces the blocky cow once it has arrived; the blocky one stays if it never does.
const COAT = ['#ffffff', '#e8ddd0', '#cbbba8', '#f4ece0', '#b9a595'], sway = { value: 0 };
const breathe = sh => { sh.uniforms.uSway = sway; sh.vertexShader = 'uniform float uSway;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  float ph = instanceMatrix[3].x + instanceMatrix[3].z;
  transformed.x += sin(uSway * .9 + ph) * .022 * max(0., transformed.y - .4);
  transformed.y *= 1. + sin(uSway * 1.7 + ph) * .006;`); };
// the file stores packed integers, which cannot be moved in place
const unpack = a => { const n = a.itemSize, out = new Float32Array(a.count * n), get = ['getX', 'getY', 'getZ', 'getW']; for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) out[i * n + k] = a[get[k]](i); return new THREE.BufferAttribute(out, n); };
export class Props {
  constructor(G) { this.G = G; this.yards = yardsOn(G); this.tiles = new Map(); this.types = {}; this.posts = new Map(); this.lx = 1e9; this.group = new THREE.Group(); this.group.userData.still = true; G.scene.add(this.group);
    this.streetLights = [];
    this.contacts = new GroundContacts();
    this.group.add(this.contacts);
    const cap = G.q.props; this.trees = treesReady() ? new TreeField(this.group) : null; this.wood = this.trees && new FarWood(this.group, this); for (const [id, near, far, nc] of [['streetlight', 110, 330, 60], ['hydrant', 70, 0, 20], ['bench', 70, 0, 26], ['garbagebin', 70, 0, 30], ['blockheater', 45, 0, 30], ['busstop', 180, 0, 12], ['billboard', 330, 0, 10], ['cow', 160, 0, 8], ['toran', 200, 0, 12]]) { let parts; try { parts = !LEAN && (id === 'hydrant' || id === 'bench' || id === 'garbagebin') ? [{ geometry: dressParts(id), material: this.dressed ||= dressMaterial(G.sky.U.night) }] : propParts(id); } catch (e) { console.warn('prop', id, e.message); continue; } if (!parts?.length) continue;
      if (id === 'streetlight') {
        // The stall bulbs share this atlas. Only the street fixtures follow the clock.
        const lamp = parts.find(p => p.material.emissiveMap);
        if (lamp) this.bulb = lamp.material = lamp.material.clone();
      }
      const tiny = id === 'hydrant' || id === 'garbagebin' || id === 'blockheater' || id === 'toran';
      const mk = (g, m, n, sh) => { const im = new THREE.InstancedMesh(g, m, n); im.count = 0; im.frustumCulled = true; im.matrixAutoUpdate = false; im.castShadow = sh && !tiny; im.receiveShadow = sh; this.group.add(im); return im; }; this.types[id] = { near: near * cap, far: far * cap, nm: parts.map(p => mk(p.geometry, p.material, nc, true)), fm: far ? parts.map(p => mk(lod(p.geometry, id === 'streetlight' ? .16 : .3), p.material, 1400, false)) : [], nc }; }
    // signals: pole, arm and heads are separate so every arm can be as long as its own road needs
    const dark = new THREE.MeshStandardMaterial({ color: '#4b5358', metalness: .5, roughness: .5 }), yel = new THREE.MeshStandardMaterial({ color: '#d9a520', roughness: .6, side: THREE.DoubleSide }); const cy = (r, h, x, y, z, rz = 0) => new THREE.CylinderGeometry(r * .8, r, h, 10).rotateZ(rz).translate(x, y, z), bx = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    const pole = mergeGeometries([cy(.13, 6.3, 0, 3.15, 0), cy(.24, .3, 0, .15, 0), bx(.16, .24, .12, 0, 1.15, .13), bx(.34, .36, .22, 0, 2.7, .18)]), arm = new THREE.CylinderGeometry(.07, .09, 1, 8).rotateZ(Math.PI / 2).translate(-.5, 6, 0);
    const head = mergeGeometries([bx(.08, .3, .08, 0, 6, .06), bx(.4, 1.12, .28, 0, 5.5, .12), ...[.36, 0, -.36].map(y => new THREE.CylinderGeometry(.15, .15, .2, 12, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).translate(0, 5.52 + y, .36))].map(g => g.index ? g.toNonIndexed() : g));
    const sc = document.createElement('canvas'); sc.width = sc.height = 128; const sx = sc.getContext('2d'); sx.fillStyle = '#b3171f'; sx.fillRect(0, 0, 128, 128); sx.strokeStyle = '#fff'; sx.lineWidth = 5; sx.beginPath(); for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4; sx[i ? 'lineTo' : 'moveTo'](64 + Math.cos(a) * 62, 64 + Math.sin(a) * 62); } sx.closePath(); sx.stroke(); sx.fillStyle = '#fff'; sx.font = 'bold 40px sans-serif'; sx.textAlign = 'center'; sx.textBaseline = 'middle'; sx.fillText('STOP', 64, 66); const stex = new THREE.CanvasTexture(sc); stex.colorSpace = THREE.SRGBColorSpace;
    const inst = (g, m, n) => { const im = new THREE.InstancedMesh(g, m, n); im.frustumCulled = false; im.matrixAutoUpdate = false; im.count = 0; this.group.add(im); return im; };
    this.sig = { pole: inst(pole, dark, 96), arm: inst(arm, dark, 96), head: inst(head, yel, 192), lamp: inst(new THREE.CircleGeometry(.125, 14), new THREE.MeshBasicMaterial({ toneMapped: false }), 576), ped: inst(new THREE.PlaneGeometry(.24, .26), new THREE.MeshBasicMaterial({ toneMapped: false }), 96), post: inst(cy(.045, 2.3, 0, 1.15, 0), dark, 64), stop: inst(new THREE.CircleGeometry(.4, 8, Math.PI / 8).translate(0, 2.55, .05), new THREE.MeshStandardMaterial({ map: stex, roughness: .5 }), 64) }; this.sig.pole.castShadow = true; this.sigs = []; this.st = 0; const pc = document.createElement('canvas'); pc.width = pc.height = 128; const px = pc.getContext('2d'), gr = px.createRadialGradient(64, 64, 1, 64, 64, 63); gr.addColorStop(0, 'rgba(255,226,172,.92)'); gr.addColorStop(.24, 'rgba(255,204,132,.48)'); gr.addColorStop(.58, 'rgba(255,176,94,.16)'); gr.addColorStop(1, 'rgba(255,160,80,0)'); px.fillStyle = gr; px.fillRect(0, 0, 128, 128); const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace; this.pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(23, 23).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: pt, color: "#c9d4ff", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }), 420); this.pool.frustumCulled = false; this.pool.matrixAutoUpdate = false; this.pool.count = 0; this.pool.renderOrder = 2; this.group.add(this.pool);
    this.clutter = new Clutter(G, this); }
  loadCow() {
    this.cowAsked = true;
    leanLoad(new GLTFLoader()).setMeshoptDecoder(MeshoptDecoder).load(import.meta.env.BASE_URL + 'models/animals/cow.glb', gltf => {
      const T = this.types.cow, parts = []; if (!T) return; gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse(o => { if (!o.isMesh) return; const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) if (o.geometry.attributes[k]) g.setAttribute(k, unpack(o.geometry.attributes[k])); g.setIndex(o.geometry.index); g.applyMatrix4(o.matrixWorld); g.computeBoundingSphere(); const m = o.material, img = m.map?.image;
        if (LEAN && img?.width > 512) { const c = document.createElement('canvas'); c.width = c.height = 512; c.getContext('2d').drawImage(img, 0, 0, 512, 512); m.map.image = c; img.close?.(); }
        m.onBeforeCompile = breathe; m.customProgramCacheKey = () => 'cow_sway'; const im = new THREE.InstancedMesh(g, m, T.nc); im.count = 0; im.frustumCulled = false; im.castShadow = im.receiveShadow = true; for (let i = 0; i < T.nc; i++) im.setColorAt(i, new THREE.Color(1, 1, 1)); parts.push(im); });
      if (!parts.length) return; for (const m of T.nm) { this.group.remove(m); m.dispose(); } for (const m of parts) { m.matrixAutoUpdate = false; this.group.add(m); } this.group.userData.setDirty = true; T.nm = parts; T.coat = true; this.lx = 1e9;
    }, undefined, e => console.warn('cow model', e.message));
  }
  // one square of street furniture, in small steps: the caller decides how many of them fit in a frame
  *gen(k, far = false) { let step = 0; const G = this.G, d = far ? G.city.peek(k) : G.city.T.get(k), out = [], q = {}; if (!d) return out;
    const ok = (x, z, r, e, id) => { if ((id === 'elm' || id === 'spruce' || !id) && this.yards && inYard(G.M, x, z)) return false; if (G.occupied(x, z, r + 1)) return false; if (id !== 'streetlight' && (G.onIce(x, z) || (id === 'billboard' && (G.onIce(x + 2.5, z) || G.onIce(x - 2.5, z) || G.onIce(x, z + 2.5) || G.onIce(x, z - 2.5))))) return false; const t = { x, z }; if (G.walls.push(t, r)) return false; if (G.walls.inside(G.M, x, z)) return false; const n = G.roads.near(x, z, null); return !n || n.d > n.e.w / 2 + (n.e === e ? .3 : 2.8); };
    for (const [e, s] of d.e) { if (++step % 5 === 0) yield; const hwy = isExpressway(G.M, e), i = Math.round(s / 4), r0 = (G.M.nr[e.a] || 3) + 5, r1 = (G.M.nr[e.b] || 3) + 5; if (s < r0 || s > e.len - r1) continue; for (const sd of [-1, 1]) { const h = hash(e.id * 3.1 + sd, i), h2 = hash(i, e.id * 1.3 + sd); let id = null, o = 0, face = 0; if (e.c <= 2 && i % 9 === (sd > 0 ? 0 : 4)) { id = 'streetlight'; o = .95; } else if (hwy) continue; else if (e.c === 3 && i % 14 === (sd > 0 ? 2 : 9)) { id = 'streetlight'; o = .95; } else if (h < (e.c === 3 ? .82 : .62) && i % 2) { id = h2 < .18 ? 'spruce' : 'elm'; o = (e.c === 3 ? 4.4 : 4.6) + h2 * 1.4; sampleEdge(e, s, q); const ox = q.x - q.dz * sd * (e.w / 2 + 3.4), oz = q.z + q.dx * sd * (e.w / 2 + 3.4); if (paved(ox, oz)) { if (!LEAN && e.c <= 3) id = null; else if (i % 4 !== 1 || h > .5) id = null; else { id = 'elm'; o = .62; } } } else if (h > .985) { id = 'hydrant'; o = 2; } else if (h > .972) { id = 'garbagebin'; o = 2.1; } else if (h > .962 && e.c < 3) { id = 'bench'; o = 2.2; } else if (h > .945 && e.c === 3) { id = 'blockheater'; o = 3.1; } else if (h > .94 && e.c < 3 && e.c > 0) { id = 'busstop'; o = 3.1; } else if (h > .936 && e.c < 2) { id = 'billboard'; o = 8; } if (!id) continue; sampleEdge(e, s, q); const nx = -q.dz * sd, nz = q.dx * sd, x = q.x + nx * (e.w / 2 + o), z = q.z + nz * (e.w / 2 + o); if (far && id !== 'elm' && id !== 'spruce') continue; if (!ok(x, z, id === 'busstop' ? 1.6 : id === 'billboard' ? 3 : id === 'elm' || id === 'spruce' ? 1.8 : .4, e, id)) continue; out.push({ id, x, z, ry: id === 'elm' || id === 'spruce' ? h2 * 6.28 : Math.atan2(-nx, -nz) + (id === 'billboard' ? .5 * sd : 0), s: id === 'elm' ? .8 + h2 * .5 : id === 'spruce' ? .7 + h2 * .8 : 1 }); } }
    // Downtown main street trees: bare winter elms/ashes/aspens in the furnishing strip (0.8-1.2 m from kerb)
    // every 9-14 m with natural gaps, dark iron grate + snow pit, slight lean, and warm string lights on some.
    const dress = [];
    if (!LEAN && !far) {
      const doneE = new Set(), shops = d.b.filter(b => b.k !== 0);
      for (const [e] of d.e) {
        if (doneE.has(e) || e.c > 3 || isExpressway(G.M, e) || !e.main || e.len < 26) continue;
        doneE.add(e);
        const r0 = Math.max(12, G.M.nr[e.a] || 0), r1 = Math.max(12, G.M.nr[e.b] || 0);
        if (e.len - r0 - r1 < 2) continue;
        for (const sd of [-1, 1]) {
          let s = r0 + hash(e.id, sd, 73) * 3.0;
          for (let n = 0; s <= e.len - r1 && n < 80; n++, s += 9.0 + hash(e.id * 3.7 + sd, n, 53) * 4.8) {
            if (++step % 3 === 0) yield; // small steps, so a new block never costs a frame
            if (hash(e.id * 2.3 + sd, n, 61) < .15) continue; // occasional natural gap
            // nudge off the dressSpot kerb-furniture marks (i % 4 == 1 meter, i % 4 == 3 props)
            let ss = s;
            const mod = ((ss / 4) % 2 + 2) % 2;
            if (Math.abs(mod - 1) < .28) ss += mod < 1 ? -1.1 : 1.1;
            if (ss < r0 || ss > e.len - r1) continue;
            sampleEdge(e, ss, q);
            const nx = -q.dz * sd, nz = q.dx * sd;
            const ox = q.x + nx * (e.w / 2 + 3.4), oz = q.z + nz * (e.w / 2 + 3.4);
            const sx = q.x + nx * (e.w / 2 + 7), sz = q.z + nz * (e.w / 2 + 7);
            if (!paved(ox, oz) && !shops.some(b => Math.hypot(b.x - sx, b.z - sz) < b.r + 5)) continue;
            const o = .85 + hash(e.id * 7.1 + sd, n, 47) * .35;
            const x = q.x + nx * (e.w / 2 + o), z = q.z + nz * (e.w / 2 + o);
            // keep out of buildings, stalls/carts/doors/zones, crossings and other roads
            if (inZone(G.zones, x, z, 1)) continue;
            if (G.walls.push({ x, z }, .55) || G.walls.inside(G.M, x, z)) continue;
            const nr = G.roads.near(x, z, null);
            if (nr && nr.d < nr.e.w / 2 + (nr.e === e ? .65 : 3.2)) continue;
            // keep clear of bus stops, signs, streetlights, hydrants, benches, bins and other trees
            let blocked = false;
            for (const p of out) {
              const dist = Math.hypot(p.x - x, p.z - z);
              const minD = p.id === 'busstop' ? 3.8 : p.id === 'elm' || p.id === 'spruce' ? 7.5 : 1.75;
              if (dist < minD) { blocked = true; break; }
            }
            if (blocked) continue;
            const ry = hash(x, z, 13) * 6.28;
            const sc = .66 + hash(z, x, 17) * .26;
            const leanX = (hash(x, z, 23) - .5) * .085;
            const leanZ = (hash(z, x, 29) - .5) * .085;
            out.push({ id: 'elm', x, z, ry, s: sc, leanX, leanZ, pit: true });
            const along = Math.atan2(q.dx, q.dz);
            dress.push({ id: 'treeGrate', x, z, ry: along, sx: 1 });
            if (hash(x, z, 37) < .38) dress.push({ id: 'treeLights', x, z, ry, sx: 1 });
          }
        }
      }
    }
    if (dress.length) out.dress = dress;
    const [i, j] = k.split(',').map(Number), x0 = i * TILE, z0 = j * TILE; for (const a of G.M.areasIn ? G.M.areasIn(k) : G.M.areas) { if (a.k !== 'p') continue; a.bb ||= a.p.reduce((b, v, n) => (n % 2 ? (b[1] = Math.min(b[1], v), b[3] = Math.max(b[3], v)) : (b[0] = Math.min(b[0], v), b[2] = Math.max(b[2], v)), b), [1e9, 1e9, -1e9, -1e9]); const b = a.bb; if (b[0] > x0 + TILE || b[2] < x0 || b[1] > z0 + TILE || b[3] < z0) continue; yield; for (let x = x0; x < x0 + TILE; x += 13, yield) for (let z = z0; z < z0 + TILE; z += 13) { const h = hash(x, z, 5); if (h > .64) continue; const X = x + hash(x, z, 9) * 13, Z = z + hash(z, x, 6) * 13; if (bare(X, Z) || X < b[0] || X > b[2] || Z < b[1] || Z > b[3] || !pip(X, Z, a.p) || G.onIce(X, Z) || !ok(X, Z, 3.6)) continue; out.push({ id: h < .19 ? 'spruce' : 'elm', x: X, z: Z, ry: h * 40, s: .75 + hash(X, Z) * .7 }); } }
    for (const t of grove(G.M, k)) if (ok(t.x, t.z, 1.5)) out.push(t);
    // a tree in front of most houses and one behind
    for (const b of d.b) { if (++step % 5 === 0) yield; if (b.k !== 0) continue; const h = hash(b.x, b.z, 21), h2 = hash(b.z, b.x, 22), p = b.p, f = b.f * 2, g = (f + 2) % p.length, dx = p[g] - p[f], dz = p[g + 1] - p[f + 1], l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l, t = hash(b.x, b.z) < .5 ? .84 : .16;
      if (h < .74) { const X = p[f] + dx * t + nx * (4 + h2 * 2), Z = p[f + 1] + dz * t + nz * (4 + h2 * 2); if (ok(X, Z, 1.3)) out.push({ id: h < .1 ? 'spruce' : 'elm', x: X, z: Z, ry: h * 40, s: .55 + h2 * .4 }); }
      if (h2 < .78) { const X = b.x - nx * (b.r + 3) + dx / l * (h - .5) * 9, Z = b.z - nz * (b.r + 3) + dz / l * (h - .5) * 9; if (ok(X, Z, 1.4)) out.push({ id: h2 < .12 ? 'spruce' : 'elm', x: X, z: Z, ry: h2 * 40, s: .7 + h * .5 }); } }
    if (far) return out;
    for (let a = Math.floor(x0 / 600); a <= Math.floor((x0 + TILE) / 600); a++) for (let b = Math.floor(z0 / 600); b <= Math.floor((z0 + TILE) / 600); b++) for (const c of (yield, cowSpots(G.M, G.roads, a, b))) if (c.x >= x0 && c.x < x0 + TILE && c.z >= z0 && c.z < z0 + TILE && ok(c.x, c.z, .9, c.kerb || null)) out.push({ id: 'cow', x: c.x, z: c.z, ry: c.ry, s: 1 });
    out.posts = []; for (const p of out) if (HARD[p.id]) out.posts.push(this.post(p.x, p.z, HARD[p.id] * (p.s || 1))); return out; }
  // streets far behind us are forgotten and built again on the way back
  forget(cx, cz) { for (const [k, t] of this.tiles) { const [i, j] = k.split(',').map(Number); if (Math.abs(i - cx) < 5 && Math.abs(j - cz) < 5) continue; this.tiles.delete(k); if (t.dress?.length) this.clutter?.dress?.remove(t.dress); for (const q of t.posts || []) { const n = q.home.indexOf(q); if (n >= 0) q.home.splice(n, 1); const c = streetKey(q[0], q[1]); if (!q.home.length && this.posts.get(c) === q.home) this.posts.delete(c); } } }
  post(x, z, r) { const k = streetKey(x, z); let a = this.posts.get(k); if (!a) this.posts.set(k, a = []); const q = [x, z, r]; q.home = a; a.push(q); return q; }
  hit(p, r) {
    const i = Math.floor(p.x / 8), j = Math.floor(p.z / 8);
    let n = null;
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) {
      const posts = this.posts.get(cellKey(a, b));
      if (!posts) continue;
      for (const q of posts) {
        const dx = p.x - q[0], dz = p.z - q[1], R = r + q[2];
        if (Math.abs(dx) >= R || Math.abs(dz) >= R) continue;
        const d = Math.hypot(dx, dz);
        if (d < R && d > 1e-4) {
          n = { x: dx / d, z: dz / d };
          p.x += n.x * (R - d); p.z += n.z * (R - d);
        }
      }
    }
    return n;
  }
  update(x, z, dt) {
    this.clutter?.update(x, z, dt); this.wood?.update(x, z, !dt);
    sway.value += dt;
    const night = this.G.sky.U.night.value;
    if (this.bulb && night !== this._lastNight) { this._lastNight = night; this.bulb.emissiveIntensity = night * 6; }
    if (this.pool.visible) { this.pool.material.opacity = 0; this.pool.visible = false; }
    this.st -= dt; if (this.st < 0) { this.st = .25; this.lampUpdate(); }
    if (this.job) { if (Math.hypot(x - this.job.x, z - this.job.z) > 140) this.job = null; else { const end = performance.now() + 1.6; while (this.job && performance.now() < end) if (this.job.it.next().done) this.job = null; return this.contacts.update(this.G); } }
    const moved = Math.hypot(x - this.lx, z - this.lz); if (moved < PROP_REFRESH) return this.contacts.update(this.G);
    this.lx = x; this.lz = z; const it = this.relist(x, z); this.job = { it, x, z };
    const end = performance.now() + 1.6; while (this.job && performance.now() < end) if (this.job.it.next().done) this.job = null;
    return this.contacts.update(this.G);
  }
  *relist(x, z) {
    const lights = [], nearby = []; let pn = 0;
    const c = {}, all = Object.entries(this.types);
    for (const [k] of all) c[k] = [0, 0];
    this.trees?.begin();
    const cx = Math.floor(x / TILE), cz = Math.floor(z / TILE); this.forget(cx, cz);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const k = (cx + i) + ',' + (cz + j);
      let t = this.tiles.get(k);
      yield; if (!t) { t = yield* this.gen(k); this.tiles.set(k, t); if (t.dress?.length) this.clutter?.dress?.add(t.dress); yield; }
      for (const p of t) {
        const tree = p.id === 'elm' || p.id === 'spruce', T = this.types[p.id];
        if (!T && !(tree && this.trees)) continue;
        if (p.id === 'streetlight' && pn < 420) {
          const lx = p.x + Math.sin(p.ry) * 1.75, lz = p.z + Math.cos(p.ry) * 1.75;
          if (Math.hypot(lx - x, lz - z) < 215) lights.push([lx, lz]);
          M4.makeTranslation(lx, .06, lz);
          this.pool.setMatrixAt(pn++, M4);
        }
        const d = Math.hypot(p.x - x, p.z - z);
        if (tree) {
          if (d > (p.id === 'elm' ? 520 : 600) * this.G.q.props) continue; // from here on FarWood draws them
          if (p.leanX || p.leanZ) Q.setFromEuler(E.set(p.leanX || 0, p.ry, p.leanZ || 0)); else Q.setFromAxisAngle(UP, p.ry);
          if (p.id === 'elm') { const w = hash(p.x, p.z, 31); S.set(p.s * (.92 + w * .34), p.s * (1.08 - w * .2), p.s * (.92 + w * .34)); } else S.setScalar(p.s);
          this.trees.add(p.id, p.x, p.z, M4.compose(V.set(p.x, 0, p.z), Q, S), p.pit ? Math.max(d, 29) : d, this.G.q.props);
          if (d < CONTACT_RANGE + PROP_REFRESH) nearby.push(p);
          continue;
        }
        const near = d < T.near && c[p.id][0] < T.nc;
        if (!near && d > (T.far || 0)) continue;
        const a = near ? T.nm : T.fm, q = near ? 0 : 1;
        if (!a.length || (q && c[p.id][1] >= 1400)) continue;
        Q.setFromAxisAngle(UP, p.ry);
        S.setScalar(p.s);
        M4.compose(V.set(p.x, 0, p.z), Q, S);
        const ix = c[p.id][q]++;
        for (const m of a) m.setMatrixAt(ix, M4);
        if (p.id === 'cow') { if (!this.cowAsked) this.loadCow(); if (T.coat && !q) { const tint = this.tint ||= new THREE.Color(); tint.set(COAT[Math.floor(hash(p.x, p.z, 11) * COAT.length) % COAT.length]); for (const m of a) { m.setColorAt(ix, tint); m.instanceColor.needsUpdate = true; } } }
        // Include the distance the player can move before we refresh the prop list.
        if (d < CONTACT_RANGE + PROP_REFRESH && FOOTPRINT[p.id]) nearby.push(p);
      }
    }
    yield; this.streetLights.length = 0; for (const q of lights) this.streetLights.push(q); this.contacts.nearby.length = 0; for (const q of nearby) this.contacts.nearby.push(q);
    this.contacts.update(this.G);
    this.trees?.end(); this.wood?.near(x, z, this.G.q.props);
    for (const [k, T] of all) { for (const m of T.nm) { m.count = c[k][0]; if (m.count > 0) { m.instanceMatrix.needsUpdate = true; if (m.frustumCulled) m.computeBoundingSphere(); } m.visible = m.count > 0; } for (const m of T.fm) { m.count = c[k][1]; if (m.count > 0) { m.instanceMatrix.needsUpdate = true; if (m.frustumCulled) m.computeBoundingSphere(); } m.visible = m.count > 0; } }
    this.pool.count = pn; if (pn > 0) this.pool.instanceMatrix.needsUpdate = true; yield; this.signalUpdate(x, z); }
  signalUpdate(x, z) {
    const G = this.G, M = G.M, S0 = this.sig, T = TM, put = (im, m) => { if (im.count < im.instanceMatrix.count) im.setMatrixAt(im.count++, m); }; for (const k in S0) S0[k].count = 0; this.sigs = [];
    for (const cl of signalMap(M).list) { if (Math.hypot(cl.x - x, cl.z - z) > 280) continue; for (const m of mastPlan(M, G.roads, cl)) { if (S0.pole.count >= 96 || S0.head.count + m.heads.length > 192) break; Q.setFromAxisAngle(UP, m.yaw); M4.compose(V.set(m.x, 0, m.z), Q, S.setScalar(1)); put(S0.pole, M4); put(S0.arm, T.makeScale(m.arm + .25, 1, 1).premultiply(M4)); const first = S0.head.count; for (const h of m.heads) { const i = S0.head.count; put(S0.head, T.makeTranslation(-h, 0, 0).premultiply(M4)); for (let l = 0; l < 3; l++) this.sig.lamp.setMatrixAt(i * 3 + l, T.makeTranslation(-h, 5.52 + .36 - l * .36, .28).premultiply(M4)); } put(S0.ped, T.makeTranslation(0, 2.7, .3).premultiply(M4)); this.sigs.push({ node: m.node, ph: m.ph, first, n: m.heads.length }); } }
    S0.lamp.count = S0.head.count * 3;
    for (const cl of signalMap(M).list) { if (Math.hypot(cl.x - x, cl.z - z) > 210) continue; for (const n of cl.nodes) for (const e of M.adj[n]) { if (e.c !== 3 || S0.post.count >= 64) continue; const q = stopSpot(M, G.roads, e, n); if (!q) continue; Q.setFromAxisAngle(UP, q.yaw); M4.compose(V.set(q.x, 0, q.z), Q, S.setScalar(1)); put(S0.post, M4); put(S0.stop, M4); } }
    for (const k in S0) S0[k].instanceMatrix.needsUpdate = true; this.lampUpdate(true);
  }
  lampUpdate(force) { const S0 = this.sig, c = this.lc ||= new THREE.Color(); let ch = !!force; for (let i = 0; i < this.sigs.length; i++) { const s = this.sigs[i], v = sigState(this.G, s.node, s.ph), on = v === 'g' ? 2 : v === 'y' ? 1 : 0; if (!force && s.on === on) continue; s.on = on; ch = true; for (let h = 0; h < s.n; h++) for (let l = 0; l < 3; l++) S0.lamp.setColorAt((s.first + h) * 3 + l, c.set(LAMP[l]).multiplyScalar(l === on ? 2.4 : .07)); S0.ped.setColorAt(i, c.set(v === 'g' ? '#f4f6ff' : '#ff7a1a').multiplyScalar(1.3)); } if (ch) { if (S0.lamp.instanceColor) S0.lamp.instanceColor.needsUpdate = true; if (S0.ped.instanceColor) S0.ped.instanceColor.needsUpdate = true; } }
}
export class Stalls { // food carts placed along real streets near real eateries
  constructor(G) { this.G = G; this.list = []; const M = G.M, ids = ['sevusal', 'dabeli', 'khaman', 'panipuri', 'vadapav', 'paan', 'kulfi', 'undhiyu', 'chai', 'chai']; const chai = G.places.chaistall; this.add('chai', chai.x, chai.z, chai.yaw, true); this.placeDhaba(); let n = 0; for (const s of M.signs) { if (this.list.length > 58) break; const x = s[0] / 10, z = s[1] / 10; if (hash(x, z) > .62 || this.list.some(q => Math.hypot(q.x - x, q.z - z) < 85)) continue; const r = G.roads.near(x, z, e => e.main); if (!r || r.d > 55 || r.s < 16 || r.s > r.e.len - 16) continue; const q = sampleEdge(r.e, r.s, {}); for (const sd of [-1, 1]) { const nx = -q.dz * sd, nz = q.dx * sd, o = r.e.w / 2 + 3.1, X = q.x + nx * o, Z = q.z + nz * o; if (!G.clear(X, Z, 2.5)) continue; this.add(ids[n++ % ids.length], X, Z, Math.atan2(-nx, -nz)); break; } } }
  placeDhaba() { const G = this.G, p = G.places.dhaba; for (let r = 14; r < 260; r += 9) for (let a = 0; a < 6.28; a += .35) { const x = p.rx + Math.sin(a) * r, z = p.rz + Math.cos(a) * r; if (!G.clear(x, z, 11, 1.5)) continue; const q = G.roads.near(x, z, e => e.main); if (!q || q.d > 32) continue; const yaw = Math.atan2(q.x - x, q.z - z); this.add('dhaba', x, z, yaw, true); p.x = x + Math.sin(yaw) * 9; p.z = z + Math.cos(yaw) * 9; p.rx = q.x; p.rz = q.z; p.yaw = yaw; const c = Math.cos(yaw), s = Math.sin(yaw), w = (a, b) => [x + a * c + b * s, z - a * s + b * c]; const P = [w(-7, -4.5), w(7, -4.5), w(7, 0), w(-7, 0)]; for (let i = 0; i < 4; i++) if (i !== 2) G.walls.add(...P[i], ...P[(i + 1) % 4], 4); return; } }
  add(id, x, z, yaw, main) { const s = { id, spec: STALLS[id], x, z, yaw, main }; const c = Math.cos(yaw), n = Math.sin(yaw), v = s.spec.vendor || { x: 0, z: -1, rotY: 0 }, k = s.spec.counter || { x: 0, z: 1.5 }; s.vx = x + v.x * c + v.z * n; s.vz = z - v.x * n + v.z * c; s.vyaw = yaw + (v.rotY || 0); s.vy = v.y || 0; s.cx = x + k.x * c + k.z * n; s.cz = z - k.x * n + k.z * c; this.list.push(s); if (id !== 'dhaba') { const w = (a, b) => [x + a * c + b * n, z - a * n + b * c], P = [w(-1.1, -.6), w(1.1, -.6), w(1.1, .7), w(-1.1, .7)]; for (let i = 0; i < 4; i++) this.G.walls.add(...P[i], ...P[(i + 1) % 4], 2.4); } this.G.zones.push([x, z, id === 'dhaba' ? 10 : 3.4]); return s; }
  update(dt, t) { const G = this.G, F = G.focus; let made = 0; for (const s of this.list) { const d = s.d = Math.hypot(s.x - F.x, s.z - F.z); if (d < 170 && !s.o && !made) { made = 1; s.o = createStall(s.id, Math.floor(hash(s.x, s.z) * 1e4)); s.o.group.position.set(s.x, 0, s.z); s.o.group.rotation.y = s.yaw; G.scene.add(s.o.group); } else if (d > 230 && s.o) { G.scene.remove(s.o.group); s.o.dispose(); s.o = null; if (s.v) { G.scene.remove(s.v.group); G.giveChar(s.v); s.v = null; } for (const c of s.cust || []) { G.scene.remove(c.group); G.giveChar(c); } s.cust = null; }
      if (s.o && d < 80) { s.o.update(t); if (!s.v && d < 65) { s.v = G.takeChar(s.main && s.id === 'chai' ? 'champakmasi' : null, Math.floor(hash(s.z, s.x) * 1e5), s.main && s.id === 'chai' ? null : l => (l.gender === 'f') === (s.id === 'chai')); s.v.group.position.set(s.vx, s.vy, s.vz); s.v.group.rotation.y = s.vyaw; G.scene.add(s.v.group); s.cust = []; const n = G.q.peds > 10 ? (s.main ? 3 : hash(s.x, s.z, 4) * 2.6 | 0) : 0; for (let i = 0; i < n; i++) { const a = s.yaw + (i - (n - 1) / 2) * .75 + (i ? 0 : .5), r = s.id === 'dhaba' ? 6.5 : 2.7, c = G.takeChar(null, Math.floor(hash(s.x, i, 9) * 1e5)); c.group.position.set(s.x + Math.sin(a) * r, 0, s.z + Math.cos(a) * r); c.group.rotation.y = a + Math.PI; c.ph = i % 2 ? 'talk' : 'drinkchai'; G.scene.add(c.group); s.cust.push(c); } }
        if (s.v) { s.v.talk = Math.max(0, (s.v.talk || 0) - dt); const lv = d < 13 ? 0 : d < 32 ? 1 : 2, av = s.v._avatar; if (av && av.lodLevel !== lv) av.applyLod(lv); const fr = (this._sf = ((this._sf || 0) + 1) & 3); const go = d < 14 || (d < 32 ? (fr & 1) === 0 : fr === 0); if (go) { s.v.update((s.v._acc || 0) + dt, { speed: 0, state: s.v.talk > 0 ? 'talk' : 'idle', talking: s.v.talk > 0, look: d < 7 ? G.headPos : undefined }); s.v._acc = 0; if (av) av.root.userData.skipBones = 0; } else { s.v._acc = (s.v._acc || 0) + dt; if (av) av.root.userData.skipBones = 1; } for (const c of s.cust) { const cav = c._avatar; if (cav && cav.lodLevel !== lv) cav.applyLod(lv); if (go) { c.update((c._acc || 0) + dt, { speed: 0, state: c.ph, talking: c.ph === 'talk' }); c._acc = 0; if (cav) cav.root.userData.skipBones = 0; } else { c._acc = (c._acc || 0) + dt; if (cav) cav.root.userData.skipBones = 1; } } } } } }
  nearest(x, z) { let b = null, d = 1e9; for (const s of this.list) { const q = Math.min(Math.hypot(s.cx - x, s.cz - z), Math.hypot(s.x - x, s.z - z) - (s.id === 'dhaba' ? 6 : 1.4)); if (q < d) { d = q; b = s; } } return { s: b, d }; }
}
export class Pieces {
  constructor(G) { this.G = G; this.list = []; const pl = G.places, put = (id, p, r0, r1, onIce) => { const R = SETPIECES[id].radius; for (let r = r0; r <= r1; r += 6) for (let a = 0; a < 6.28; a += .3) { const x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (onIce) { let ok = true; for (let i = 0; i < 8; i++) if (!G.onIce(x + Math.sin(i * .785) * R, z + Math.cos(i * .785) * R)) ok = false; if (!ok) continue; } else if (!G.clear(x, z, R, .6)) continue; const q = G.roads.near(x, z, e => e.main, 3); this.add(id, x, z, q ? Math.atan2(q.x - x, q.z - z) : 0); if (onIce) { const p = this.list.at(-1); p.ice = 1; for (const s of p.cols) s[6] = s[4]; } return; } console.warn('no room for', id); };
    put('garbaground', { x: 1, z: 1 }, 0, 160); const c = pl.cathedral, e = G.roads.near(c.rx, c.rz, e => e.main && !e.one && e.len > 60); if (e) { const q = sampleEdge(e.e, e.e.len / 2, {}); this.add('tornagate', q.x, q.z, Math.atan2(q.dx, q.dz)); } put('skatingrink', { x: pl.wascanalake.rx + 60, z: pl.wascanalake.rz + 90 }, 0, 420, true); put('icefishing', { x: pl.legislature.rx + 120, z: pl.legislature.rz - 120 }, 0, 520, true); put('market', { x: pl.warehouse.rx, z: pl.warehouse.rz }, 20, 400); put('haveli', { x: pl.museum.rx, z: pl.museum.rz }, 20, 400); put('grainelevator', { x: pl.warehouse.rx + 260, z: pl.warehouse.rz + 100 }, 0, 600); put('truckstop', { x: pl.dhaba.rx, z: pl.dhaba.rz }, 30, 500); }
  add(id, x, z, yaw) { const c = Math.cos(yaw), s = Math.sin(yaw), sp = SETPIECES[id]; const cols = []; for (const [a, b, d, e, h] of sp.colliders || []) cols.push(this.G.walls.add(x + a * c + b * s, z - a * s + b * c, x + d * c + e * s, z - d * s + e * c, h)); this.list.push({ id, sp, x, z, yaw, cols }); if (id !== 'tornagate') this.G.zones.push([x, z, sp.radius]); if (id === 'garbaground' && this.G.U) (this.G.U.garba ||= { value: new THREE.Vector3(1e6, 1e6, 0) }).value.set(x, z, yaw); if (id === 'truckstop' && this.G.U) (this.G.U.truck ||= { value: new THREE.Vector3(1e6, 1e6, 0) }).value.set(x, z, yaw); }
  update(dt, t, night) {
    const G = this.G, F = G.focus; let builtPiece = false, builtDan = false;
    for (const p of this.list) {
      let d = p.d = Math.hypot(p.x - F.x, p.z - F.z);
      if (p.ice) { const off = SZ.sno.value < .5; if (off !== p.off) { p.off = off; for (const s of p.cols) s[4] = off ? -1 : s[6]; } if (off) p.d = d = 1e6; }
      if (d < 380 && !p.o && !builtPiece) { builtPiece = true; p.o = createSetpiece(p.id, 7); p.o.group.position.set(p.x, 0, p.z); p.o.group.rotation.y = p.yaw; G.scene.add(p.o.group); }
      else if (d > 480 && p.o) { G.scene.remove(p.o.group); p.o.dispose(); p.o = null; }
      if (p.o && d < 260) p.o.update(t, night);
      if (p.id === 'garbaground') {
        const spots = (p.sp.danceSpots || []).slice(0, G.q.dancers);
        if (d < 95 && p.o && (!p.dan || p.dan.length < spots.length) && !builtDan) {
          builtDan = true; p.dan ||= [];
          const i = p.dan.length, q = spots[i], ch = G.takeChar(i % 4 ? null : i ? 'hetal' : null, 900 + i * 17);
          G.scene.add(ch.group); p.dan.push({ ch, a: Math.atan2(q.x, q.z), r: Math.hypot(q.x, q.z) });
        } else if (d > 130 && p.dan) { for (const q of p.dan) { G.scene.remove(q.ch.group); G.giveChar(q.ch); } p.dan = null; }
        if (p.dan) for (const q of p.dan) { q.a += dt * .11; const x = p.x + Math.sin(q.a + p.yaw) * q.r, z = p.z + Math.cos(q.a + p.yaw) * q.r; q.ch.group.position.set(x, 0, z); q.ch.group.rotation.y = q.a + p.yaw + Math.PI * .5 + Math.sin(t * 1.4) * .8; q.ch.update(dt, { speed: 0, state: 'garba' }); }
      }
    }
  }
}
// puffs and sparks. k: 0 snow and vapour, 1 spark, 2 dry dust, 3 engine smoke, 4 water spray, 5 white smoke from burning tyres,
// 6 the torn sheet of water off a moving rear tyre, 7 the same in snow dust (their fraction is their age)
export class Fx {
  constructor(G) { this.G = G; const N = this.N = LEAN ? 480 : 1700; this.i = 0; this.p = new Float32Array(N * 3); this.a = new Float32Array(N * 4); this.vd = new Float32Array(N * 2); this.d = Array.from({ length: N }, () => ({ t: 1, l: 1, v: [0, 0, 0], g: 0, s: 1, k: 0, al: 1 })); const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('a', new THREE.BufferAttribute(this.a, 4)); g.setAttribute('d', new THREE.BufferAttribute(this.vd, 2)); this.u = { uPx: { value: 500 }, uL: { value: 1 }, uNight: { value: 0 }, uFogC: { value: new THREE.Color('#8090a0') }, uFogD: { value: 0 }, uH: { value: [new THREE.Vector4(), new THREE.Vector4()] } }; const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: `attribute vec4 a;attribute vec2 d;uniform float uPx,uNight;uniform vec4 uH[2];varying vec4 vA;varying vec2 vG,vLit,vDir;varying float vSpd,vZ;
void main(){vA=a;vLit=vec2(0.);if(a.y<.004){gl_Position=vec4(0.,0.,2.,1.);gl_PointSize=0.;return;} // gone, or too faint to pass the last test below: not drawn
// a sheet is red near the tail lamps it left, and white inside the beam of a headlight (yours, or the car behind)
if(a.z>5.5){float g=1.-fract(a.z);vLit.x=g*uNight;for(int i=0;i<2;i++){vec2 r=position.xz-uH[i].xy;float al=dot(r,uH[i].zw),ac=abs(r.x*uH[i].w-r.y*uH[i].z);vLit.y+=step(.5,al)*smoothstep(28.,6.,al)*smoothstep(1.6+al*.22,.4,ac);}vLit.y=min(1.,vLit.y)*uNight;}
vec4 v=modelViewMatrix*vec4(position,1.);vZ=-v.z;gl_Position=projectionMatrix*v;float spd=length(d);vSpd=clamp(spd/22.,0.,1.);vec2 dd=vec2(1.,0.);
if((a.z>5.5||(a.z>3.5&&a.z<4.5))&&spd>.2){vec4 p2=projectionMatrix*(modelViewMatrix*vec4(position+vec3(d.x,a.z<4.5?1.1:0.,d.y)*.12,1.));vec2 sc=(p2.xy/max(p2.w,1e-4))-(gl_Position.xy/max(gl_Position.w,1e-4));float sl=length(sc);if(sl>1e-4&&p2.w>.2)dd=vec2(sc.x,-sc.y)/sl;}
vDir=dd;gl_PointSize=min(a.z>5.5?260.:a.z>3.5&&a.z<4.5?190.:340.,uPx*a.x/max(-v.z,.25));vG=vec2(position.y,gl_PointSize*max(-v.z,.25)*1.8/(uPx*projectionMatrix[1][1]));}`, fragmentShader: `varying vec4 vA;varying vec2 vG,vLit,vDir;varying float vSpd,vZ;uniform float uL,uFogD;uniform vec3 uFogC;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
// Spots that come out empty whatever the noise says leave first: up to 340 pixels wide and mostly empty, the puffs were a twelfth of a snowy frame.
void main(){vec2 q=gl_PointCoord-.5;float d=length(q)*2.,s,ll;vec3 c;bool spark=vA.z>.5&&vA.z<1.5;if(!spark&&vG.x-q.y*vG.y<=0.)discard;
if(spark){if(d>=1.)discard;s=smoothstep(1.,.1,d);c=vec3(3.,1.5,.4);}
else if(vA.z>3.5&&vA.z<4.5){ // thin torn water droplets like road spray (not round puffs)
vec2 qp=vec2(dot(q,vDir),dot(q,vec2(-vDir.y,vDir.x)));
ll=length(vec2(qp.x*2.1,qp.y*5.6));if(ll>1.476&&d>.961)discard;
vec2 wuv=vec2(qp.x*4.8,qp.y*12.5);float w=n(wuv+vA.w*19.)*.60+n(wuv*vec2(2.4,2.1)+vec2(vA.w*37.,4.1))*.40;
float streak=smoothstep(1.,.08,ll+(w-.5)*.95)*smoothstep(.26,.80,w);
float speck=smoothstep(.68,.88,n(vec2(qp.x*9.5,qp.y*15.5)+vA.w*43.))*smoothstep(.96,.20,d);
s=max(streak*.72,speck*.95)*smoothstep(0.,vG.y*.16+.02,vG.x-q.y*vG.y);
vec3 base=mix(uFogC*.96,vec3(.74,.80,.87)*uL,.34);
c=base*(.86+.58*speck+.22*w);}
else if(vA.z>5.5){ // thin, low, speed-stretched torn mist lit like the scene
vec2 qp=vec2(dot(q,vDir),dot(q,vec2(-vDir.y,vDir.x)));float thin=mix(4.8,7.6,vSpd);
ll=length(vec2(qp.x*2.02,qp.y*thin));if(ll>1.361||abs(qp.x)>.5)discard;
vec2 wuv=vec2(qp.x*2.6,qp.y*(thin*1.55));float w=n(wuv+vA.w*17.)*.62+n(wuv*vec2(2.3,2.)+vec2(vA.w*31.,5.3))*.38;
float tail=smoothstep(-.5,-.08,qp.x)*smoothstep(.5,.24,qp.x);
s=smoothstep(1.,.06,ll+(w-.5)*.72)*(.30+.70*smoothstep(.24,.82,w))*tail;
s*=smoothstep(0.,vG.y*.20+.025,vG.x-q.y*vG.y);
vec3 base=vA.z<6.95?mix(uFogC*.98,vec3(.70,.75,.81)*uL,.26):mix(uFogC*1.08,vec3(.86,.90,.95)*uL,.40);
c=base*(.94+.32*w)+vec3(1.15,.07,.025)*vLit.x+vec3(.58,.50,.39)*vLit.y;}
else{if(d>=1.)discard;float r=vA.w*6.283,cs=cos(r),sn=sin(r);vec2 p=mat2(cs,sn,-sn,cs)*q*4.+vA.w*37.;float w=n(p)*.62+n(p*2.3+7.)*.38;s=smoothstep(1.,0.,d+(w-.5)*.9)*smoothstep(1.,.75,d)*(.35+w);
s*=smoothstep(0.,vG.y*.4+.04,vG.x-q.y*vG.y);c=(vA.z<.5?vec3(.74,.78,.84):vA.z<2.5?vec3(.42,.35,.26):vA.z<3.5?vec3(.5,.5,.52):vA.z<4.5?mix(uFogC*.92,vec3(.64,.70,.76)*uL,.28):vec3(.80,.80,.82))*(vA.z>4.5?max(uL,.42):vA.z>3.5&&vA.z<4.5?1.:uL)*(.8+.35*w);}
if(vA.y*s<.006)discard;c=mix(c,uFogC,1.-exp(-vZ*vZ*uFogD*uFogD));gl_FragColor=vec4(c,vA.y*s);
#include <colorspace_fragment>
}` })); m.frustumCulled = false; m.renderOrder = 19; G.scene.add(m); }
  emit(x, y, z, vx, vy, vz, s, l, al, k = 0, g = 0) { const d = this.d[this.i = (this.i + 1) % this.N], o = this.i * 3; this.p[o] = x; this.p[o + 1] = y; this.p[o + 2] = z; d.v[0] = vx; d.v[1] = vy; d.v[2] = vz; d.t = 0; d.l = l; d.s = s; d.al = al; d.k = k; d.g = g; this.a[this.i * 4 + 3] = Math.random(); const sd = k >= 6 || k === 4; this.vd[this.i * 2] = sd ? vx : 0; this.vd[this.i * 2 + 1] = sd ? vz : 0; this.dirty = true; }
  // the two headlights that can light a sheet: your own, and those of the nearest car coming up behind you
  lamps() {
    const G = this.G, me = G.player.car, [mine, back] = this.u.uH.value; mine.set(0, 0, 0, 0); back.set(0, 0, 0, 0); this.u.uNight.value = G.inside ? 0 : G.U.night.value;
    if (!me || this.u.uNight.value < .1) return; const lamp = (v, c) => { const s = Math.sin(c.yaw), k = Math.cos(c.yaw), l = c.spec.length / 2; v.set(c.x + s * l, c.z + k * l, s, k); };
    lamp(mine, me); const s = Math.sin(me.yaw), k = Math.cos(me.yaw); let best = 30, near;
    for (const c of G.multi.driven(G.traffic.cars)) { if (c === me || Math.hypot(c.vx || 0, c.vz || 0) < 2) continue; const dx = c.x - me.x, dz = c.z - me.z, f = -(dx * s + dz * k); if (f > 2 && f < best && Math.abs(dx * k - dz * s) < 6) { best = f; near = c; } }
    if (near) lamp(back, near);
  }
  // above 30 km/h or so the rear tyres tear a low sheet off a wet road, or dust off a snowy one, that trails behind and beside
  // the car for under a second; now and then one hits standing water and throws it to the side
  spray(dt) {
    const G = this.G, S = G.sky; if (G.inside) return; this.lamps();
    const snow = SZ.sno.value > .4, wet = SZ.sno.value > .3 ? 0 : Math.min(1, S.w.rain * 1.5 + Math.max(0, S.damp - .55)), much = snow ? .8 : wet; if (much < .12) return;
    const rr = (a, b) => a + Math.random() * (b - a), me = G.player.car, all = G.multi.driven(G.traffic.cars.includes(me) || !me ? G.traffic.cars : [...G.traffic.cars, me]);
    for (const c of all) {
      const f = Math.hypot(c.vx || 0, c.vz || 0); if (f < 8) continue; const d = Math.hypot(c.x - G.focus.x, c.z - G.focus.z); if (d > 60) continue;
      const sx = Math.sin(c.yaw), cz = Math.cos(c.yaw), L = (c.spec.length || 4.5) * .36, w = c.r * .78, k = Math.min(1, f / 24);
      // it is left behind the car as a low, thin, translucent torn mist
      const go = Math.min(1, (f - 8) / 6), keep = Math.max(.08, 1 - (8.5 + f * .24) / f), n = dt * (14 + 38 * k) * go * much * (d < 28 ? 1 : .45) * (LEAN ? c === me ? .65 : .3 : 1);
      for (let i = Math.floor(n + Math.random()); i > 0; i--) { const s = Math.random() < .5 ? 1 : -1, b = -L - rr(0, .5), side = w + rr(0, .28), out = rr(.12, 1.55); this.emit(c.x + sx * b + cz * side * s, rr(.06, .18), c.z + cz * b - sx * side * s, c.vx * keep + cz * s * out, rr(.08, .38) * (.45 + .55 * k), c.vz * keep - sx * s * out, rr(.62, .94) + .68 * k, rr(.46, .64) + .2 * k, (snow ? .48 : .38) * Math.min(1, much + .15), snow ? 7 : 6, 2.6); }
      if (snow) continue;
      if ((c.pudT = (c.pudT ?? rr(.5, 2)) - dt * k) < 0) { c.pudT = rr(.7, 2.6) / (.4 + wet); const s = Math.random() < .5 ? 1 : -1; if (d < 45) for (let i = LEAN ? 5 : 16; i > 0; i--) { const u = Math.random(); this.emit(c.x + sx * (L + rr(-.5, .5)) + cz * w * s, .08, c.z + cz * (L + rr(-.5, .5)) - sx * w * s, c.vx * .55 + cz * s * (1.2 + u * 4.2) * (.4 + k), (.8 + (1 - u) * 2.4) * (.45 + k * .75), c.vz * .55 - sx * s * (1.2 + u * 4.2) * (.4 + k), rr(.18, .44), rr(.38, .62), .18, 4, 8.5); } if (c === me) G.wetHit = Math.max(G.wetHit || 0, k * .55); }
      // a car that passes close throws it on our glass
      if (me && c !== me && d < 13 && f > 8) { const ax = c.x - me.x, az = c.z - me.z, ah = ax * Math.sin(me.yaw) + az * Math.cos(me.yaw); if (ah > -2 && Math.random() < dt * 1.6 * wet) G.wetHit = 1; }
    }
  }
  // what lies on the ground right now
  get dirt() { return SZ.sno.value > .3 ? 0 : this.G.sky.w.rain > .15 ? 4 : 2; }
  burst(x, y, z, v) { const n = Math.min(26, 4 + v * 1.6), r = () => Math.random() - .5; for (let i = 0; i < n; i++) this.emit(x + r() * 2, y + r(), z + r() * 2, r() * 5, Math.random() * 3.4, r() * 5, .35 + Math.random() * .6, .8, .22, this.dirt, 3); if (v > 5) for (let i = 0; i < 14; i++) this.emit(x + r(), y, z + r(), r() * 9, Math.random() * 5, r() * 9, .07, .5, 1, 1, 9); }
  update(dt) { this.spray(dt); if (!this.dirty && !this.live) return; this.u.uPx.value = this.G.r.inner * .9; this.u.uL.value = .25 + this.G.sky.day * .75; this.u.uFogC.value.copy(this.G.scene.fog.color); this.u.uFogD.value = this.G.scene.fog.density; let alive = 0; for (let i = 0; i < this.N; i++) { const d = this.d[i], o = i * 3; if (d.t >= d.l) { this.a[i * 4 + 1] = 0; continue; } alive++; d.t += dt; const f = d.t / d.l; if (d.k !== 1 && d.k < 6) { const q = 1 - Math.min(.5, dt * 1.7); d.v[0] *= q; d.v[2] *= q; } d.v[1] -= d.g * dt; this.p[o] += d.v[0] * dt; this.p[o + 1] = Math.max(.02, this.p[o + 1] + d.v[1] * dt); this.p[o + 2] += d.v[2] * dt; this.a[i * 4] = d.k === 1 ? d.s : d.s * (1 + f * (d.k >= 6 ? 1.45 : 1.7)); this.a[i * 4 + 1] = d.al * (1 - f) * Math.min(1, f * 8 + .2); this.a[i * 4 + 2] = d.k < 6 ? d.k : d.k + f * .9; } this.live = alive; this.dirty = false; this.g.attributes.position.needsUpdate = this.g.attributes.a.needsUpdate = this.g.attributes.d.needsUpdate = true; }
}
