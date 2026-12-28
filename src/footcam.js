// First person on foot. The eye sits where the eyes of the player's own animated body are, so chest, arms and legs are
// always in the right place below it. How much of the body's bobbing the view takes over is a setting (Head motion).
import * as THREE from 'three';

const { sin, cos, exp, abs, max, min, hypot, atan2, PI } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), angd = (a, b) => atan2(sin(b - a), cos(b - a));
const UPE = .088, FWE = .092; // from the top of the neck to the eyes, for a body of scale 1
export const SHARE = { on: .7, less: .3, off: 0 };
const J = new THREE.Vector3(), E = new THREE.Vector3(), T = new THREE.Vector3(), S = new THREE.Vector3(), U = new THREE.Vector3(), Q = new THREE.Quaternion();
const own = new WeakMap(); // the shape of a mesh, to the same shape with the head's triangles last

// The head is left out of the player's own view only: it still throws its shadow and shows in mirrors and windows.
// Same vertices and same material, just a shorter list of triangles for one camera: nothing new for the graphics chip.
function beheaded(m) {
  let g = own.get(m.geometry); if (g) return g;
  const o = m.geometry, I = o.index, W = o.attributes.skinWeight, K = o.attributes.skinIndex, n = I ? I.count : o.attributes.position.count, head = new Set();
  m.skeleton.bones.forEach((b, i) => { for (let q = b; q; q = q.parent) if (q.name === 'Bip01_Head') { head.add(i); break; } });
  const on = i => { let s = 0; for (let k = 0; k < 4; k++) if (head.has(K.getComponent(i, k))) s += W.getComponent(i, k); return s > .35; };
  const body = [], top = []; for (let t = 0; t < n; t += 3) { const a = I ? I.getX(t) : t, b = I ? I.getX(t + 1) : t + 1, c = I ? I.getX(t + 2) : t + 2; (on(a) || on(b) || on(c) ? top : body).push(a, b, c); }
  g = new THREE.BufferGeometry(); for (const k in o.attributes) g.setAttribute(k, o.attributes[k]); for (const k in o.morphAttributes) g.morphAttributes[k] = o.morphAttributes[k];
  g.setIndex(body.concat(top)); g.boundingSphere = o.boundingSphere; g.boundingBox = o.boundingBox; g.userData = { ...o.userData, body: body.length }; own.set(o, g); own.set(g, g); return g;
}

export class FootCam {
  constructor(ck) { this.ck = ck; this.base = new THREE.Vector3(); this.fresh = true; this.turning = false; this.roll = 0; this.arm = 0; }
  // is this the player's own eye, on foot?
  mine(camera) { const G = this.ck.G, P = G.player; return this.ck._on && camera === G.cam && !P.car && !P.ride; }
  hide(av) {
    for (const L of [av.lod0, av.lod1]) for (const m of L) {
      if (!m.visible || !m.isSkinnedMesh) continue; const g = beheaded(m); if (m.geometry !== g) m.geometry = g; if (m.userData.fp) continue; m.userData.fp = 1;
      const full = () => { m.geometry.drawRange.count = Infinity; };
      m.onBeforeRender = (r, s, c) => { const n = m.geometry.userData.body; if (n !== undefined) m.geometry.drawRange.count = this.mine(c) ? n : Infinity; }; m.onBeforeShadow = full; m.onAfterRender = full;
    }
    const h = av.bones.get('Bip01_Head'); if (h.userData.fp !== h.children.length) { h.userData.fp = h.children.length; h.traverse(o => { // hats and glasses hang on the head itself
      if (!o.isMesh || o.userData.fp) return; o.userData.fp = 1; o.geometry = o.geometry.clone(); const full = () => { o.geometry.drawRange.count = Infinity; };
      o.onBeforeRender = (r, s, c) => { o.geometry.drawRange.count = this.mine(c) ? 0 : Infinity; }; o.onBeforeShadow = full; o.onAfterRender = full; }); }
  }
  // the camera for this frame; false when there is no animated body to look out of
  update(dt, P, C) {
    const G = this.ck.G, me = G.me, av = me?._avatar, head = av?.bones.get('Bip01_Head'); if (!head) return false;
    this.hide(av); const speed = hypot(P.vx || 0, P.vz || 0), down = !!P.rag || G.dying, k = av.scale;
    // standing, the head turns first and the body follows once the neck would have to twist too far
    if (speed < .4 && !down && !G.dial?.fly && !G.talk && G.anim !== 'fight') {
      const d = angd(P.yaw || 0, G.cy || 0); if (abs(d) > .96) this.turning = true; else if (abs(d) < .12) this.turning = false;
      if (this.turning) P.yaw += clamp(d * 5, -4.2, 4.2) * dt;
    } else this.turning = false;
    this.arms(av, dt, speed, down);
    // where the top of the neck is, in the body's own frame, so that a turn never reads as a bob
    const g = me.group, yaw = g.rotation.y, sn = sin(yaw), cs = cos(yaw); head.getWorldPosition(J); J.x -= g.position.x; J.y -= g.position.y; J.z -= g.position.z; J.set(J.x * cs - J.z * sn, J.y, J.x * sn + J.z * cs);
    const B = this.base; if (this.fresh || B.distanceToSquared(J) > 1) { B.copy(J); this.fresh = false; }
    const K = down ? 1 : SHARE[G.set?.bob] ?? SHARE.on, slow = .6 - .43 * K, e = 1 - exp(-dt / (down ? .05 : slow)), ey = 1 - exp(-dt / (down ? .05 : P.landT > 0 || P.jumpT > 0 ? .1 : slow)); B.x += (J.x - B.x) * e; B.z += (J.z - B.z) * e; B.y += (J.y - B.y) * ey;
    const bx = (J.x - B.x) * K * (down ? 1 : .45), by = (J.y - B.y) * K, bz = (J.z - B.z) * K * (down ? 1 : .4); // eyes stay steadier sideways than shoulders do
    const x = B.x + bx, y = B.y + by, z = B.z + bz, cy = G.cy || 0, cp = clamp(G.cp || 0, -1.3, 1.3), up = UPE * k, fw = FWE * k, fx = sin(cy), fz = cos(cy), co = cos(cp), si = sin(cp);
    // the eyes go round the top of the neck as the head nods
    const out = fw * co + up * si + .09 * k * max(0, si) * si; // and looking at your feet bends the neck and back too
    E.set(P.x + x * cs + z * sn + fx * out, g.position.y + y + up * co - fw * si, P.z - x * sn + z * cs + fz * out);
    E.y = max(E.y, (P.fy || 0) + .16); if (G.inside) E.y = min(E.y, G.inside.h - .22);
    if (G.walls) { const p = this.p ||= {}; p.x = E.x; p.z = E.z; G.walls.push(p, .2, E.y - .5); E.x = p.x; E.z = p.z; }
    C.position.copy(E); const pt = cp - by * .22; T.set(E.x + fx * cos(pt) * 10, E.y - sin(pt) * 10, E.z + fz * cos(pt) * 10); C.lookAt(T);
    // a little roll: from foot to foot, into a bend, and with the head itself when knocked over
    let roll = -bx * .55 + (av.root.rotation.z || 0) * .3 * K; if (down) { head.getWorldQuaternion(Q); av.headRest ||= av.restWorldQ.get('Bip01_Head').clone().invert(); U.set(0, 1, 0).applyQuaternion(av.headRest).applyQuaternion(Q); S.set(-fz, 0, fx); roll = clamp(atan2(U.dot(S), max(.2, U.y)) * -.6, -.7, .7); }
    this.roll += (roll - this.roll) * (1 - exp(-dt * (down ? 9 : 16))); C.rotateZ(this.roll);
    G.headPos?.set(P.x, g.position.y + av.headY, P.z); return true;
  }
  // seen from the eyes, running fists only just stay out of sight: they are carried a little higher, for this view alone
  arms(av, dt, speed, down) {
    const G = this.ck.G, want = !down && (G.anim === 'run' || G.anim === 'walk') && !G.player.food ? clamp((speed - 3.2) / 2.4, 0, 1) : 0; this.arm += (want - this.arm) * (1 - exp(-dt * 6)); if (this.arm < .02) return;
    const yaw = G.me.group.rotation.y, fx = sin(yaw), fz = cos(yaw), a = this.arm * av.scale; av.bones.get('Bip01_Head').getWorldPosition(J);
    for (const [s, k] of [['L', 1], ['R', -1]]) { const h = av.bones.get(`Bip01_${s}_Hand`), f = av.bones.get(`Bip01_${s}_Forearm`); if (!h || !f) continue; h.getWorldPosition(E); f.getWorldPosition(T);
      // the hand that swings forward goes out most, and never up in front of the eyes
      const w = clamp(((E.x - T.x) * fx + (E.z - T.z) * fz) / (.2 * av.scale), 0, 1) * a; E.y = min(E.y + .04 * a + .12 * w, max(E.y - .22, J.y - .08 * av.scale)); E.x += fx * .25 * w; E.z += fz * .25 * w; S.set(cos(yaw) * k * .5 - fx * .5, -1, -sin(yaw) * k * .5 - fz * .5); av.ik(s, E, S); }
  }
}
