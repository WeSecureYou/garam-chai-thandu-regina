// Crash debris: small pieces of glass, plastic and trim that fall, bounce once or twice and stay on the road a while.
import * as THREE from 'three';
const N = 150, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
const r = (a = 1, b = 0) => b + Math.random() * (a - b);
export class Wreck {
  constructor(G) {
    this.G = G; const g = new THREE.TetrahedronGeometry(.05); g.scale(1, .35, 1.3); const m = this.m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: .35, metalness: .15 }), N); m.count = 0; m.frustumCulled = false; m.castShadow = false;
    this.p = []; this.i = 0; for (let i = 0; i < N; i++) m.setColorAt(i, C.set('#fff')); G.scene.add(m);
  }
  // x, z: contact point; n: direction pushed out of the wall or other car; v: closing speed; ux, uz: velocity carried along
  crash(x, y, z, v, nx, nz, ux = 0, uz = 0) {
    const G = this.G, fx = G.fx, n = v < 4 ? 0 : Math.min(26, Math.round((v - 3) * 2.2));
    for (let i = 0; i < n; i++) { const k = i % 5, c = k < 2 ? '#c9dbe0' : k === 2 ? '#9c1f1a' : k === 3 ? '#1d1f22' : '#d98a24', q = { x: x + r(.4, -.4), y: y + r(.3, -.25), z: z + r(.4, -.4), vx: ux * r(.8, .3) + nx * r(2.6) + r(1.6, -1.6), vy: r(2.2, .3), vz: uz * r(.8, .3) + nz * r(2.6) + r(1.6, -1.6), a: r(6), b: r(6), w: r(14, -14), s: k < 2 ? r(.8, .35) : r(1.7, .6), t: 0 }; const j = this.i = (this.i + 1) % N; this.p[j] = q; this.m.setColorAt(j, C.set(c)); }
    if (n) { this.m.instanceColor.needsUpdate = true; this.m.count = Math.min(N, this.p.length); this.live = 9; }
    // a low puff of road snow, and a few short sparks only when metal really hits
    for (let i = 0; i < Math.min(9, 2 + v * .6); i++) fx.emit(x + r(1, -1), .12, z + r(1, -1), nx * r(1.4) + r(.8, -.8), r(.8, .2), nz * r(1.4) + r(.8, -.8), r(.7, .35), r(1.1, .6), .22, 0, 1.2);
    if (v > 9) for (let i = 0; i < 6; i++) fx.emit(x, y * .8, z, ux * .5 + r(3, -3), r(2), uz * .5 + r(3, -3), .035, .28, .9, 1, 9);
  }
  update(dt) {
    if (!(this.live > 0)) return; this.live -= dt; let moving = 0;
    for (let i = 0; i < this.p.length; i++) { const q = this.p[i]; if (!q) { M.makeScale(0, 0, 0); this.m.setMatrixAt(i, M); continue; } q.t += dt; if (q.y > .02 || Math.abs(q.vy) > .1) { q.vy -= 9.8 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.a += q.w * dt; q.b += q.w * .7 * dt; if (q.y < .02) { q.y = .02; q.vy = q.vy < -1.2 ? -q.vy * .28 : 0; q.vx *= .55; q.vz *= .55; q.w *= .4; if (!q.vy) { q.a = 0; } } moving = 1; } const s = q.s * Math.max(0, Math.min(1, (40 - q.t) / 4)); M.compose(V.set(q.x, q.y, q.z), Q.setFromEuler(E.set(q.a, q.b, 0)), S.setScalar(s)); this.m.setMatrixAt(i, M); }
    this.m.instanceMatrix.needsUpdate = true; if (moving) this.live = Math.max(this.live, 3);
  }
}
