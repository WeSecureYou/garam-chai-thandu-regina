// Crash debris: small dark plastic chips and tinted glass shards that fall, bounce lightly and rest flat on the road.
import * as THREE from 'three';
const N = 120, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
const r = (a = 1, b = 0) => b + Math.random() * (a - b);
export class Wreck {
  constructor(G) {
    this.G = G; const g = new THREE.BoxGeometry(.026, .009, .022);
    const m = this.m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: .24, metalness: .28 }), N);
    m.count = 0; m.frustumCulled = false; m.castShadow = false;
    this.p = []; this.i = 0; for (let i = 0; i < N; i++) m.setColorAt(i, C.set('#1d2024')); G.scene.add(m);
  }
  // x, z: contact point; n: direction pushed out of the wall or other car; v: closing speed; ux, uz: velocity carried along
  crash(x, y, z, v, nx, nz, ux = 0, uz = 0) {
    const G = this.G, fx = G.fx, n = v < 4.5 ? 0 : Math.min(12, Math.round((v - 3.5) * .85));
    for (let i = 0; i < n; i++) {
      const k = i % 6, c = k < 2 ? '#43525c' : k === 2 ? '#17191c' : k === 3 ? '#26292e' : k === 4 ? '#5a6a73' : '#4a1f1c';
      const q = {
        x: x + r(.35, -.35), y: y + r(.25, -.2), z: z + r(.35, -.35),
        vx: ux * r(.65, .25) + nx * r(2.2) + r(1.3, -1.3), vy: r(1.8, .25), vz: uz * r(.65, .25) + nz * r(2.2) + r(1.3, -1.3),
        a: r(6), b: r(6), w: r(12, -12),
        s: k < 2 || k === 4 ? r(.9, .45) : r(1.15, .55), t: 0,
      };
      const j = this.i = (this.i + 1) % N; this.p[j] = q; this.m.setColorAt(j, C.set(c));
    }
    if (n) { this.m.instanceColor.needsUpdate = true; this.m.count = Math.min(N, this.p.length); this.live = 9; }
    // a low puff of road snow/dust, and a few short sparks only when metal really hits
    for (let i = 0; i < Math.min(9, 2 + v * .6); i++) fx.emit(x + r(1, -1), .12, z + r(1, -1), nx * r(1.4) + r(.8, -.8), r(.8, .2), nz * r(1.4) + r(.8, -.8), r(.7, .35), r(1.1, .6), .22, 0, 1.2);
    if (v > 9) for (let i = 0; i < 6; i++) fx.emit(x, y * .8, z, ux * .5 + r(3, -3), r(2), uz * .5 + r(3, -3), .035, .28, .9, 1, 9);
  }
  update(dt) {
    if (!(this.live > 0)) return; this.live -= dt; let moving = 0;
    for (let i = 0; i < this.p.length; i++) {
      const q = this.p[i]; if (!q) { M.makeScale(0, 0, 0); this.m.setMatrixAt(i, M); continue; }
      q.t += dt;
      if (q.y > .008 || Math.abs(q.vy) > .08) {
        q.vy -= 9.8 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.a += q.w * dt; q.b += q.w * .7 * dt;
        if (q.y < .008) { q.y = .008; q.vy = q.vy < -1.1 ? -q.vy * .22 : 0; q.vx *= .5; q.vz *= .5; q.w *= .35; if (!q.vy) q.a = 0; }
        moving = 1;
      }
      const s = q.s * Math.max(0, Math.min(1, (22 - q.t) / 3));
      M.compose(V.set(q.x, q.y, q.z), Q.setFromEuler(E.set(q.a, q.b, 0)), S.setScalar(s));
      this.m.setMatrixAt(i, M);
    }
    this.m.instanceMatrix.needsUpdate = true; if (moving) this.live = Math.max(this.live, 3);
  }
}
