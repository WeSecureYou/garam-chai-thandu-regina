// Getting into a car turns the view round in one picture, and everything on that side of the street that was never
// drawn before (54 to 79 shapes, 15 to 66 MB, and 7 to 30 pictures) went to the graphics chip in that one frame.
// So while the player walks up to a car or stands beside it, those things are sent a little each frame. The house walls are
// single shapes of 5 MB and more, so a shape goes list by list (places, directions, colours...) and is then drawn once out of
// sight, three corners of it, with its own material: nothing is built that the street would not have needed anyway.
// Nothing is copied or held on to: a shape still leaves the chip when its street does. `?ahead=off` turns it off.
import { Frustum, Matrix4, Mesh, BufferGeometry, MeshBasicMaterial, PerspectiveCamera, Scene, Sphere, WebGLRenderTarget } from 'three';

const { abs, sin, cos, hypot, sign } = Math;
const OFF = new URLSearchParams(location.search).get('ahead') === 'off';
const NEAR = 9, SLICE = .8, BYTES = 1e6; // metres; ms of looking a frame; bytes of shapes a frame (one list larger than this goes alone)
const VIEW = new Frustum(), PV = new Matrix4();
const bytes = a => (a?.data || a)?.array?.byteLength || 0;
const lists = o => [...Object.values(o.geometry.attributes), o.instanceMatrix, o.instanceColor].filter(a => a && !a.isGLBufferAttribute);
const size = o => lists(o).reduce((n, a) => n + bytes(a), bytes(o.geometry.index));

export class Ahead {
  constructor(G) { this.G = G; this.t = 0; this.car = null; this.look = null; this.pics = []; this.shapes = []; this.shown = []; this.part = null; this.gap = 0; this.cam = new PerspectiveCamera(); }
  // sends lists on their own, on the back of a shape that is never drawn; the first time it also catches the one listener
  // three.js hangs on every shape it has sent, so that a shape can be asked whether it is there already
  post(L) {
    const r = this.G.r; let T = this.tiny;
    if (!T) { T = this.tiny = { S: new Scene(), rt: new WebGLRenderTarget(1, 1), g: new BufferGeometry() }; T.g.boundingSphere = new Sphere(); const add = T.g.addEventListener, me = this; me.sent = () => {}; T.g.addEventListener = function (k, q) { if (k === 'dispose') me.sent = q; add.call(this, k, q); }; const m = new Mesh(T.g, new MeshBasicMaterial({ visible: false })); m.frustumCulled = false; T.S.add(m); }
    T.g.attributes = {}; L.forEach((a, i) => { T.g.attributes['a' + i] = a; }); const was = r.getRenderTarget(); r.setRenderTarget(T.rt); r.render(T.S, this.cam); r.setRenderTarget(was); T.g.attributes = {};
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
  drop() { this.car = this.look = this.part = null; this.pics.length = this.shapes.length = 0; }
  // one picture long this shape is drawn though it is out of sight, only its first corners: that takes the rest of it along
  // (one that has come into view meanwhile is left alone, or a wall would blink)
  show(o) {
    if (!o.parent || !o.frustumCulled || o.geometry.hasEventListener('dispose', this.sent)) return; const C = this.G.cam; C.updateMatrixWorld(); if (VIEW.setFromProjectionMatrix(PV.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse)).intersectsObject(o)) return;
    const R = o.geometry.drawRange; this.shown.push([o, R.start, R.count]); this.G.r.husks = false; o.frustumCulled = false; o.geometry.setDrawRange(R.start, 3);
  }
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
      this.shapes.sort((p, q) => size(q) - size(p)); yield 1; // the heaviest first: whoever is quick to get in has most of it behind them
    }
  }
  update(dt) {
    if (this.shown.length) this.G.r.husks = true;
    for (const [o, a, n] of this.shown) { o.frustumCulled = true; o.geometry.setDrawRange(a, n); } this.shown.length = 0;
    const G = this.G, P = G.player; if (OFF) return;
    if (P.car || P.ride || G.inside || G.demo || G.paused || G.talk || G.entry.mine || G.plane.on) { if (this.car) this.drop(); return; }
    if ((this.t -= dt) < 0) { this.t = .25; const c = this.goal(); if (c !== this.car) { this.drop(); this.car = c; this.rest = 0; this.mid = false; } }
    const c = this.car; if (!c) return; if (c.gone) return this.drop(); if (this.gap-- > 0) return; this.gap = 0; const t0 = performance.now();
    if (!this.mid && (this.pics.length || this.part || this.shapes.length)) { this.send(); if (performance.now() - t0 > 2) this.gap = 2; return; } // that one was heavy: the next frames are left alone
    if (!this.look) { if ((this.rest -= dt) > 0) return; if (!this.tiny) this.post([]); this.look = this.seek(c); }
    this.mid = true; for (let i = 0; ; i++) { const q = this.look.next(); if (q.done) { this.look = null; this.rest = 1.5; } if (q.done || q.value) { this.mid = false; return; } if ((i & 15) === 15 && performance.now() - t0 >= SLICE) return; }
  }
  send() {
    if (this.pics.length) { const t = this.pics.shift(); if (t.image) this.G.r.initTexture(t); return; } // one picture a frame
    const go = []; let n = 0;
    while (this.shown.length < 4) {
      if (!this.part) { const o = this.shapes.shift(); if (!o) break; if (!o.parent) continue; this.part = { o, L: lists(o) }; }
      const { o, L } = this.part; let full = false;
      while (L.length) { const b = bytes(L[0]); if (n && n + b > BYTES) { full = true; break; } n += b; go.push(L.shift()); }
      if (full) break; const b = bytes(o.geometry.index); if (n && n + b > BYTES) break; n += b; this.part = null; this.show(o);
    }
    if (go.length) this.post(go);
  }
}
