// The swimming poses of src/swim.js on the player's own skeleton, as numbers for swim-strip.py. No browser, no GPU.
// usage: node studio/motion/swim-strip.mjs > strip.json && python3 studio/motion/swim-strip.py strip.json out.png
import fs from 'node:fs'; import * as THREE from 'three'; import { Swimmer } from '../../src/swim.js';
const b = fs.readFileSync(new URL('../../public/people/m_jigo.glb', import.meta.url)), j = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12)));
function person() {
  const bones = new Map(), mk = i => { const n = j.nodes[i], o = new THREE.Bone(); o.name = n.name; if (n.translation) o.position.fromArray(n.translation); if (n.rotation) o.quaternion.fromArray(n.rotation); bones.set(n.name, o); for (const c of n.children || []) o.add(mk(c)); return o; };
  const root = new THREE.Group(); for (const i of j.scenes[0].nodes) root.add(mk(i)); root.updateMatrixWorld(true);
  const restWorldQ = new Map([...bones].map(([k, o]) => [k, o.getWorldQuaternion(new THREE.Quaternion())])), group = new THREE.Group(); group.add(root);
  return { group, _avatar: { root, bones, restWorldQ, scale: 1 } };
}
const J = ['', 'Pelvis', 'Spine1', 'Neck', 'Head', 'L_UpperArm', 'L_Forearm', 'L_Hand', 'L_Finger2', 'R_UpperArm', 'R_Forearm', 'R_Hand', 'R_Finger2', 'L_Thigh', 'L_Calf', 'L_Foot', 'L_Toe0', 'R_Thigh', 'R_Calf', 'R_Foot', 'R_Toe0'], out = [];
const rows = [['crawl', 1.9, 1.5], ['breast', 1.05, 1.5], ['under', 1.1, 2.0], ['tread', 0, 1.5], ['gasp', 0, 1.5], ['weary', .7, 1.5]];
for (const [mode, v, pitch] of rows) {
  const c = person(), S = new Swimmer(); S.ph = 0; S.t = 0; for (let i = 0; i < 300; i++) S.step(1 / 60, mode, v, pitch); S.ph = 1; const fr = []; let last = null, jump = 0;
  for (let i = 0; i < 480; i++) {
    const p0 = S.ph; S.step(1 / 240, mode, v, pitch); S.pose(c, 0, -S.off, 0, 0, -1.3); c.group.updateMatrixWorld(true);
    const P = J.map(n => { const o = c._avatar.bones.get(n ? 'Bip01_' + n : 'Bip01'); return o ? o.getWorldPosition(new THREE.Vector3()).toArray().map(q => +q.toFixed(3)) : null; });
    const rot = [...c._avatar.bones.values()].filter(o => /Arm|Fore|Hand|Thigh|Calf|Foot|Spine|Neck|Head$/.test(o.name)).map(o => o.quaternion.clone()); if (last) rot.forEach((q, k) => { jump = Math.max(jump, q.angleTo(last[k]) * 240); }); last = rot;
    if (Math.floor(p0 * 8) !== Math.floor(S.ph * 8) && fr.length < 8) fr.push(P);
  }
  out.push({ mode, fr, fastest: +jump.toFixed(1) });
}
{ const c = person(), S = new Swimmer(), fr = []; for (let i = 0; i < 8; i++) { for (let k = 0; k < 20; k++) S.step(1 / 60, ''); if (i < 4) { for (let k = 0; k < 60; k++) S.stand(c, 1 / 60, .5 + i * .28, .8); } else S.shiver(c, 1); c.group.updateMatrixWorld(true); fr.push(J.map(n => c._avatar.bones.get(n ? 'Bip01_' + n : 'Bip01')?.getWorldPosition(new THREE.Vector3()).toArray() || null)); } out.push({ mode: 'wade / cold', fr, fastest: 0, land: 1 }); }
console.log(JSON.stringify(out));
