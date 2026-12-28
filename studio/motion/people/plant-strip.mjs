// The player walks, then stops, seen from a still camera at the side: a body every .3 s, and a red dot wherever the ball
// of a foot was while it was down. A planted foot is one dot; a sliding one is a smear. usage: node .../plant-strip.mjs <out.png>
import { THREE, person, Still } from './still.mjs';
const { steer, motion } = await import('../../../src/moves.js');
const W = 1500, H = 360, S = new Still(W, H * 2);
for (const [r, [sp, T, len]] of [[1.4, 3.2, 3.6], [2.6, 2.2, 5]].entries()) {
  const { av, group, scene } = await person('m_dhruvil', { id: 'jigo', player: true, height: 1.78 }), P = { x: 0, z: 0, yaw: 0, vx: 0, vz: 0, y: 0, fy: 0, landT: 0, jumpT: 0 }, cell = [0, r * H, W, H], view = { angle: 90, span: 2.05, at: [0, .9, len / 2 + .3] }; let next = 0, rest = 0; const dots = [];
  for (let t = -1.5; t < T; t += 1 / 60) {
    steer(P, 1 / 60, 0, t > 0 && t < T - 1.1 ? 1 : 0, sp, false); P.z += P.vz / 60; const v = Math.hypot(P.vx, P.vz); group.position.set(P.x, 0, P.z);
    av.update(1 / 60, { speed: v, state: v > .25 ? 'walk' : 'idle', motion: motion(P, false) }, group); scene.updateMatrixWorld(true);
    const F = ['L', 'R'].map(s => av.bones.get(`Bip01_${s}_Toe0`).getWorldPosition(new THREE.Vector3())); if (t < 0) { rest = Math.min(F[0].y, F[1].y); continue; }
    for (const f of F) if (f.y - rest < .02) dots.push(f);
    if (t >= next) { next += r ? .28 : .42; S.z.fill(-1e9); S.draw(av.root, cell, view); }
  }
  for (const f of dots) { f.y = -.03; S.dot(cell, view, f, [214, 40, 40], 2); }
}
S.save(process.argv[2]);
