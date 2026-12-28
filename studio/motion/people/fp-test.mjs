// First person on foot, in plain node: the game's own steering, body and eye. Prints per move how far the view bobs,
// how much of the picture the player's own body fills, how near it comes, and how far standing feet slide; draws a strip.
// usage: node studio/motion/people/fp-test.mjs [out.png|-]; env OLD=1 the view before this one, BOB=on|less|off
import { THREE, person, Still } from './still.mjs';
const { FootCam } = await import('../../../src/footcam.js'), { steer, steerEyes, motion, hop, jump, RUN } = await import('../../../src/moves.js'), { knock, tumble } = await import('../../../src/ragdoll.js');
const out = process.argv[2], OLD = !!process.env.OLD, DT = +(process.env.DT || 1 / 60), CW = 288, CH = 162, N = 6, V = () => new THREE.Vector3(), angd = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
// name, stick x, stick y, top speed, look pitch, what else happens
const W = [['stand', 0, 0, 0, .05], ['stand, look down', 0, 0, 0, 1.15], ['walk', 0, 1, 2.6, .05], ['walk, look down', 0, 1, 2.6, .9], ['run', 0, 1, RUN, .05], ['run, look down', 0, 1, RUN, .8], ['backwards', 0, -1, 2.6, .7], ['sideways', 1, 0, 2.6, .7], ['turn round', 0, 0, 0, .8, 'turn'], ['jump', 0, 1, 2.6, .5, 'jump'], ['knocked over', 0, 1, 2.6, .05, 'knock']];
const S = out && out !== '-' ? new Still(CW * N, CH * (W.length + 3), 222) : null;
function shoot(cell, C, meshes, near = .05) {
  const [x0, y0, w, h] = cell, inv = new THREE.Matrix4().copy(C.matrixWorld).invert(), f = h / 2 / Math.tan(C.fov * Math.PI / 360); let own = 0, close = 9; const v = V(), g = V();
  if (S) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { g.set((x - w / 2) / f, (h / 2 - y) / f, -1).transformDirection(C.matrixWorld); const q = ((y0 + y) * S.w + x0 + x) * 3; let c = 205 + g.y * 40; if (g.y < -.01) { const t = C.position.y / -g.y, a = C.position.x + g.x * t, b = C.position.z + g.z * t; c = 170 - (Math.abs(a - Math.round(a)) < .02 + t * .004 || Math.abs(b - Math.round(b)) < .02 + t * .004 ? 45 : 0); } S.px.fill(c, q, q + 3); }
  const Z = new Float32Array(w * h).fill(1e9);
  for (const m of meshes) {
    const P = m.geometry.attributes.position, I = m.geometry.index, n = P.count, A = new Float32Array(n * 3); m.skeleton.update(); for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i); m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld).applyMatrix4(inv); A[i * 3] = v.x; A[i * 3 + 1] = v.y; A[i * 3 + 2] = -v.z; }
    const T = OLD ? I.count : m.geometry.userData.body ?? I.count;
    for (let t = 0; t < T; t += 3) {
      const id = [I.getX(t) * 3, I.getX(t + 1) * 3, I.getX(t + 2) * 3], z = id.map(i => A[i + 2]); if (Math.min(...z) < near) { if (Math.max(...z) > near) { const k = id.some(i => Math.abs(A[i] / Math.max(near, A[i + 2])) < 1.2 && Math.abs(A[i + 1] / Math.max(near, A[i + 2])) < .7); if (k) close = Math.min(close, near); } continue; }
      const X = id.map((i, k) => w / 2 + A[i] / z[k] * f), Y = id.map((i, k) => h / 2 - A[i + 1] / z[k] * f), ar = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]); if (ar >= 0) continue; // back faces are not drawn
      const e = V().set(A[id[1]] - A[id[0]], A[id[1] + 1] - A[id[0] + 1], A[id[1] + 2] - A[id[0] + 2]), q = V().set(A[id[2]] - A[id[0]], A[id[2] + 1] - A[id[0] + 1], A[id[2] + 2] - A[id[0] + 2]), nn = e.cross(q).normalize(), lit = .45 + .5 * Math.abs(nn.y * .7 + nn.x * .3 + nn.z * .5);
      for (let y = Math.max(0, Math.floor(Math.min(...Y))); y <= Math.min(h - 1, Math.ceil(Math.max(...Y))); y++) for (let x = Math.max(0, Math.floor(Math.min(...X))); x <= Math.min(w - 1, Math.ceil(Math.max(...X))); x++) {
        const u = ((x - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (y - Y[0])) / ar, s = ((X[1] - X[0]) * (y - Y[0]) - (x - X[0]) * (Y[1] - Y[0])) / ar; if (u < -.01 || s < -.01 || u + s > 1.01) continue; const d = z[0] + u * (z[1] - z[0]) + s * (z[2] - z[0]), k = y * w + x; if (d >= Z[k]) continue; if (Z[k] === 1e9) own++; Z[k] = d; close = Math.min(close, d);
        if (S) { const c = 200 * lit, q = ((y0 + y) * S.w + x0 + x) * 3; S.px[q] = c; S.px[q + 1] = c * .93; S.px[q + 2] = c * .85; }
      }
    }
  }
  return [own / w / h, close];
}
for (const [row, [name, x, y, sp, cp, ev]] of W.entries()) {
  const a = await person('m_dhruvil', { id: 'jigo', player: true, height: 1.78 }), C = new THREE.PerspectiveCamera(72, 16 / 9, .05, 100), P = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, fy: 0, warm: 100 }, G = { player: P, cam: C, cy: 0, cp, set: { bob: process.env.BOB }, me: { group: a.group, _avatar: a.av, get headY() { return a.av.headY; } }, time: 0 }, ck = { G, _on: true }, F = new FootCam(ck); let ph = 0;
  const l = Math.hypot(x, y), ex = [], ey = [], ez = [], rl = [], slide = [], was = []; let own = [], near = 9, T = ev === 'turn' ? 3 : 4, step = [], prev = null, jerk = 0, vel = null, hands = 0, n = 0; const meshes = a.av.lod0, spd = [];
  for (let t = 0, i = 0; t < T; t += DT, i++) {
    G.time = t; if (ev === 'turn') G.cy = Math.min(Math.PI, Math.max(0, t - .4) * 2.2); if (ev === 'jump' && Math.abs(t - 2) < DT / 2) jump(P, 1);
    if (ev === 'knock' && Math.abs(t - 1.5) < DT / 2) knock(P, 7, 1, { vx: 7, vz: 1 }); const rag = P.rag ? tumble(P, DT, null, 1) : null;
    if (P.rag); else OLD ? steer(P, DT, G.cy + Math.atan2(x, y), l, sp, false) : steerEyes(P, DT, G.cy, x, y, l, sp, false); if (!P.rag) { hop(P, DT, 1); P.x += P.vx * DT; P.z += P.vz * DT; } const v = Math.hypot(P.vx, P.vz), st = rag ? 'tumble' : P.y > .02 ? 'jump' : v > 3.4 ? 'run' : v > .25 ? 'walk' : 'idle'; G.anim = st;
    a.group.position.set(P.x, P.y, P.z); a.group.rotation.set(0, P.yaw, 0); a.group.updateMatrixWorld(true); a.av.update(DT, { speed: v, state: st, rag, motion: rag ? null : motion(P, false) }, a.group);
    if (OLD) { a.av.bones.get('Bip01_Head').scale.setScalar(.001); if (v < .4) { const dd = angd(P.yaw, G.cy); if (Math.abs(dd) > Math.PI / 3) P.yaw += dd * (1 - Math.exp(-DT * 5)); } ph += v * DT / (.72 + .53 * Math.min(1, Math.max(0, (v - 2.6) / 3.6))) * Math.PI * 2; const mv = Math.min(1, v / 3), hy = Math.min(1.78, Math.max(1.3, a.av.headY)), by = P.y + hy + (mv > .02 ? Math.sin(ph * 2) * (.012 + .014 * Math.min(1, Math.max(0, (v - 2) / 4))) : 0); C.position.set(P.x + Math.sin(G.cy) * .08, by, P.z + Math.cos(G.cy) * .08); C.lookAt(C.position.x + Math.sin(G.cy) * Math.cos(cp), by - Math.sin(cp), C.position.z + Math.cos(G.cy) * Math.cos(cp)); C.rotateZ(mv > .02 ? Math.sin(ph) * .012 * mv : 0); }
    else F.update(DT, P, C);
    C.updateMatrixWorld(true); a.group.updateMatrixWorld(true);
    const e = C.position, sn = Math.sin(P.yaw), cs = Math.cos(P.yaw), dx = e.x - P.x, dz = e.z - P.z; if (prev) { const nv = V().subVectors(e, prev).divideScalar(DT); if (vel && t > 1.6) jerk = Math.max(jerk, V().subVectors(nv, vel).length() / DT); vel = nv; } prev = e.clone();
    if (t > 1.5) { ex.push(dx * cs - dz * sn); ey.push(e.y - P.y); ez.push(dx * sn + dz * cs); rl.push(F.roll * 57.3); spd.push(v); }
    for (const [k, s] of ['L', 'R'].entries()) { const q = a.av.bones.get(`Bip01_${s}_Toe0`).getWorldPosition(V()), f = a.av.feet?.f[k], low = f && f.on && !f.step; if (low && was[k]) slide.push(Math.hypot(q.x - was[k].x, q.z - was[k].z)); was[k] = low ? q : null; }
    for (const s of ['L', 'R']) { const q = a.av.bones.get(`Bip01_${s}_Finger2`).getWorldPosition(V()).project(C); if (t > 1.5) { n++; if (Math.abs(q.x) < 1 && Math.abs(q.y) < 1.05 && q.z < 1) hands++; } }
    const pic = Math.floor((t - 1.5) / (ev === 'turn' ? .25 : .14)); if (ev === 'turn' ? t > .3 && step.length < N && t > .3 + step.length * .42 : ev === 'knock' ? t > 1.55 && step.length < N && t > 1.55 + step.length * .45 : ev === 'jump' ? t > 1.95 && step.length < N && t > 1.95 + step.length * .17 : t > 1.5 && step.length < N && pic >= step.length) { const m = shoot([step.length * CW, row * CH, CW - 2, CH - 2], C, meshes.filter(q => q.visible)); own.push(m[0]); near = Math.min(near, m[1]); step.push(t); }
  }
  const pp = L => (100 * (Math.max(...L) - Math.min(...L))).toFixed(1), sum = L => L.reduce((p, q) => p + q, 0);
  console.log(`${name.padEnd(17)} ${(sum(spd) / spd.length).toFixed(1)} m/s | view up-down ${pp(ey)} cm, left-right ${pp(ex)}, front-back ${pp(ez)}, roll ${(Math.max(...rl) - Math.min(...rl)).toFixed(1)} deg, jolt ${jerk.toFixed(0)} m/s2 | own body ${(100 * sum(own) / own.length).toFixed(0)} % of the picture, nearest ${near.toFixed(2)} m, hands seen ${(100 * hands / n).toFixed(0)} % | standing feet slide at most ${(100 * Math.max(0, ...slide)).toFixed(2)} cm a frame, ${(100 * sum(slide)).toFixed(1)} in all`);
}
// a fight seen through the player's eyes: guard, a jab, a cross and a kick against somebody who hits back
const { world } = await import('./fight-world.mjs');
for (const [r, k] of (OLD ? [] : ['jab', 'cross', 'kick']).entries()) {
  const w = await world(1.3), { G, p, a, b } = w, C = new THREE.PerspectiveCamera(72, 16 / 9, .05, 100); Object.assign(G, { cam: C, cp: .12, set: { bob: process.env.BOB }, anim: 'fight' }); G.me.group = a.group; const F = new FootCam({ G, _on: true }); let near = 9, face = 9, n = 0;
  const see = () => { w.step(); F.update(DT, G.player, C); C.updateMatrixWorld(true); a.group.updateMatrixWorld(true); face = Math.min(face, b.av.bones.get('Bip01_Head').getWorldPosition(V()).distanceTo(C.position)); };
  for (let i = 0; i < 80; i++) see(); const M = G.fight.me; M.over = 3; M.foe = G.fight.ped(p); M.start(k);
  for (let i = 0; i < 100; i++) { see(); if (i % 8 === 2 && n < N) { const m = shoot([n++ * CW, (W.length + r) * CH, CW - 2, CH - 2], C, [...a.av.lod0, ...b.av.lod0].filter(q => q.visible)); near = Math.min(near, m[1]); } }
  console.log(`fight, ${k}`.padEnd(17), `nearest thing in view ${near.toFixed(2)} m, their head never nearer than ${face.toFixed(2)} m`);
}
if (S) S.save(out);
