// Getting into a car turns the view round in one picture, and everything on that side of the street that was never
// drawn before (43 to 85 shapes, 11 to 31 pictures) went to the graphics chip in that one frame: 50 ms and more in Safari.
// So while the player walks up to a car or stands beside it, those things are sent a few at a time. A shape goes along by
// being drawn once out of sight, with its own material, so nothing is built that the street would not have needed anyway.
// Nothing is copied or held on to: a shape still leaves the chip when its street does. `?ahead=off` turns it off.
import { Frustum, Matrix4, Mesh, BufferGeometry, BufferAttribute, MeshBasicMaterial, PerspectiveCamera, Scene, WebGLRenderTarget } from 'three';

const { abs, sin, cos, hypot, sign } = Math;
const OFF = new URLSearchParams(location.search).get('ahead') === 'off';
const NEAR = 9, SLICE = .8, BYTES = 256e3; // metres; ms of looking a frame; about 1 ms of sending a frame
const size = g => { let n = g.index?.array.byteLength || 0; for (const k in g.attributes) n += g.attributes[k].array?.byteLength || 0; return n; };

export class Ahead {
  constructor(G) { this.G = G; this.t = 0; this.car = null; this.look = null; this.pics = []; this.shapes = []; this.shown = []; this.cam = new PerspectiveCamera(); this.sent = null; }
  // three.js hangs one listener on every shape it has sent: with that in hand it can be asked which ones are there
  known() {
    const r = this.G.r, g = new BufferGeometry(), S = new Scene(), rt = new WebGLRenderTarget(1, 1), was = r.getRenderTarget(), add = g.addEventListener; let f = null;
    g.setAttribute('position', new BufferAttribute(new Float32Array(9), 3)); g.addEventListener = function (k, q) { if (k === 'dispose') f = q; add.call(this, k, q); };
    const m = new Mesh(g, new MeshBasicMaterial({ visible: false })); m.frustumCulled = false; S.add(m); r.setRenderTarget(rt); r.render(S, this.cam); r.setRenderTarget(was); g.dispose(); m.material.dispose(); rt.dispose(); return f || (() => {});
  }
  // the car the player is going for: beside it, or walking up to it; running past one does not count
  goal() {
    const G = this.G, P = G.player, v = hypot(P.vx || 0, P.vz || 0); let b = null, bd = NEAR;
    for (const c of G.traffic.cars) {
      if (c.gone || c.wet || c.mode === 'net' || c.mode === 'flee' || !c.v || abs(c.speed) > 3) continue; const x = c.x - P.x, z = c.z - P.z, d = hypot(x, z); if (d > bd) continue;
      if (v > .5 && (P.vx * x + P.vz * z) / (v * d || 1) < (v > 4 ? .97 : .3) && (v > 4 || d > c.spec.length / 2 + 2.5)) continue; bd = d; b = c;
    }
    return b;
  }
  drop() { this.car = this.look = null; this.pics.length = this.shapes.length = 0; }
  // what the view from behind the car will hold: straight along it first, then from the side the door is on
  *seek(c) {
    const G = this.G, C = this.cam, F = new Frustum(), M = new Matrix4(), had = new Set(), P = G.r.properties, D = c.spec.driver, R = c.spec.length * .85 + 4, y = c.spec.height * .78 + 1.4;
    C.aspect = G.cam.aspect; C.near = G.cam.near; C.far = G.cam.far; C.fov = 68; C.updateProjectionMatrix();
    for (const turn of [0, -(sign(D.x) || 1) * 1.15]) {
      const a = c.yaw + turn, s = sin(a), k = cos(a); C.position.set(c.x - s * R, y, c.z - k * R); C.lookAt(c.x, y - .6, c.z); C.updateMatrixWorld(); F.setFromProjectionMatrix(M.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse));
      const S = [...G.scene.children];
      while (S.length) {
        const o = S.pop(); yield; if (!o.visible) continue; for (const q of o.children) S.push(q);
        if (!(o.isMesh || o.isLine || o.isPoints) || o.isSkinnedMesh || o.isBatchedMesh || !o.frustumCulled || !o.layers.test(G.cam.layers) || o.count === 0 || had.has(o)) continue;
        if (!F.intersectsObject(o)) continue; const L = [].concat(o.material), fresh = !o.geometry.hasEventListener('dispose', this.sent), T = [];
        for (const m of L) if (m?.visible) for (const k in m) { const t = m[k]; if (t?.isTexture && !t.isRenderTargetTexture && t.version > 0 && t.image && !P.get(t).__webglInit) T.push(t); }
        if (!fresh && !T.length) continue;
        had.add(o); for (const t of T) if (!had.has(t)) { had.add(t); this.pics.push(t); } if (fresh && !had.has(o.geometry)) { had.add(o.geometry); this.shapes.push(o); }
      }
    }
  }
  update(dt) {
    for (const o of this.shown) o.frustumCulled = true; this.shown.length = 0;
    const G = this.G, P = G.player; if (OFF) return;
    if (P.car || P.ride || G.inside || G.demo || G.paused || G.talk || G.entry.mine || G.plane.on) { if (this.car) this.drop(); return; }
    if ((this.t -= dt) < 0) { this.t = .25; const c = this.goal(); if (c !== this.car) { this.drop(); this.car = c; this.rest = 0; } }
    const c = this.car; if (!c) return; if (c.gone) return this.drop();
    if (this.pics.length) { const t = this.pics.shift(); if (t.image) G.r.initTexture(t); return; } // one picture a frame
    if (this.shapes.length) { let n = 0; while (this.shapes.length && this.shown.length < 4) { const o = this.shapes[0], b = size(o.geometry); if (n && n + b > BYTES) break; this.shapes.shift(); if (!o.parent || !o.frustumCulled) continue; n += b; o.frustumCulled = false; this.shown.push(o); } return; }
    if (!this.look) { if ((this.rest -= dt) > 0) return; this.sent ||= this.known(); this.look = this.seek(c); }
    const end = performance.now() + SLICE; for (let i = 0; ; i++) { if (this.look.next().done) { this.look = null; this.rest = 1.5; break; } if ((i & 15) === 15 && performance.now() >= end) break; }
  }
}
