// Fighting for the people in the street: motion capture from the Open Motion Project by ACCAD / The Ohio State University
// (CC BY 3.0, accad.osu.edu/research/motion-lab/mocap-system-and-data), put on our bodies as public/people/fight.glb.
// Unzip Male2_bvh.zip into an empty folder, then: node studio/motion/people/fight-clips.mjs <that folder>
// The fighter was recorded leading with the right; the clips are mirrored so that people lead with the left.
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { BVHLoader } from 'three/addons/loaders/BVHLoader.js';

const src = process.argv[2], V3 = THREE.Vector3, Qt = THREE.Quaternion, FPS = 30, V = () => new V3(), { max, min, hypot } = Math;
// game name: file, first and last frame, the limb that strikes (as recorded, before mirroring), what it aims at
const PICK = {
  guard: ['E8_Bounce', 'loop', 0, null], jab: ['E2_JabRight', 0, 0, 'RightHand', 'head'], cross: ['E3_CrossLeft', 0, 0, 'LeftHand', 'head'],
  hook: ['E6_HookRight', 0, 0, 'RightHand', 'head'], rear: ['E5_HookLeft', 0, 0, 'LeftHand', 'head'], upper: ['E7_UppercutLeft', 0, 0, 'LeftHand', 'head'],
  body: ['E9_BodyHookLeft', 0, 0, 'LeftHand', 'body'], kick: ['G14_RoundhouseBodyLeft', 0, 0, 'LeftFoot', 'body'], high: ['G8_RoundhouseLeft', 0, 0, 'LeftFoot', 'head'],
  push: ['G3_SidekickLeadingRight', 0, 0, 'RightFoot', 'body'],
  block: ['E11_BlockLeftHigh', 14, 46, null], block2: ['E17_BlockMiddleHigh', 6, 40, null], slip: ['E19_DodgeLeft', 20, 60, null],
};
const LIMB = { LeftArm: ['LeftArm', 'LeftForeArm', 'LeftHand'], RightArm: ['RightArm', 'RightForeArm', 'RightHand'], LeftLeg: ['LeftUpLeg', 'LeftLeg', 'LeftFoot'], RightLeg: ['RightUpLeg', 'RightLeg', 'RightFoot'] };
const TORSO = { Pelvis: 'Hips', Spine: 'ToSpine', Spine1: 'Spine', Spine2: 'Spine1', Neck: 'Neck', Head: 'Head', L_Clavicle: 'LeftShoulder', R_Clavicle: 'RightShoulder', L_Foot: 'LeftFoot', R_Foot: 'RightFoot', L_Toe0: 'LeftToeBase', R_Toe0: 'RightToeBase' };
const other = k => k.startsWith('Left') ? 'Right' + k.slice(4) : k.startsWith('Right') ? 'Left' + k.slice(5) : k;

function take(name) {
  const f = fs.readdirSync(src).find(f => f.includes('_' + name + '.bvh')), r = new BVHLoader().parse(fs.readFileSync(path.join(src, f), 'latin1')), root = r.skeleton.bones[0], mx = new THREE.AnimationMixer(root);
  mx.clipAction(r.clip).play(); const B = r.skeleton.bones.filter(b => b.name !== 'ENDSITE'), n = Math.round(r.clip.duration * FPS), rows = [];
  for (let i = 0; i <= n; i++) { mx.setTime(min(i / FPS, r.clip.duration - 1e-4)); root.updateMatrixWorld(true); const P = {}, Q = {}; for (const b of B) { P[b.name] = b.getWorldPosition(V()); Q[b.name] = b.getWorldQuaternion(new Qt()); } rows.push({ P, Q }); }
  return rows;
}
const T = Object.fromEntries(Object.entries(PICK).map(([k, p]) => [k, take(p[0])])), stand = take('A1_Stand')[50];

// the hinge of each elbow and knee, in the upper bone's own frame, averaged over every bent moment
const hinge = {};
for (const [k, [a, b, c]] of Object.entries(LIMB)) {
  const sum = V(); let w = 0;
  for (const rows of Object.values(T)) for (const r of rows) { const u = r.P[b].clone().sub(r.P[a]).normalize(), f = r.P[c].clone().sub(r.P[b]).normalize(), h = u.cross(f), s = h.length(); if (s < .4) continue; sum.add(h.applyQuaternion(r.Q[a].clone().invert())); w += s; }
  hinge[k] = sum.clone().normalize(); console.log('hinge', k, 'agreement', (sum.length() / w).toFixed(3));
}
// which way the thumb lies in the hand: forward, when the arms hang
const thumb = Object.fromEntries(['LeftHand', 'RightHand'].map(h => [h, new V3(0, 0, 1).applyQuaternion(stand.Q[h].clone().invert())]));
const legs = r => (r.P.LeftUpLeg.distanceTo(r.P.LeftLeg) + r.P.LeftLeg.distanceTo(r.P.LeftFoot) + r.P.RightUpLeg.distanceTo(r.P.RightLeg) + r.P.RightLeg.distanceTo(r.P.RightFoot)) / 2;

// one moment, free of the recorded skeleton: turns of the trunk since standing, and where each limb points
function moment(r) {
  const D = {}, L = {};
  for (const [k, s] of Object.entries(TORSO)) D[k] = r.Q[s].clone().multiply(stand.Q[s].clone().invert());
  for (const [k, [a, b, c]] of Object.entries(LIMB)) L[k] = { u: r.P[b].clone().sub(r.P[a]).normalize(), f: r.P[c].clone().sub(r.P[b]).normalize(), h: hinge[k].clone().applyQuaternion(r.Q[a]) };
  const H = Object.fromEntries(['LeftHand', 'RightHand'].map(h => [h, { x: new V3(1, 0, 0).applyQuaternion(r.Q[h]), t: thumb[h].clone().applyQuaternion(r.Q[h]) }]));
  return { D, L, H, hip: r.P.Hips.clone(), P: r.P };
}
const mv = v => v.set(-v.x, v.y, v.z), ma = v => v.set(v.x, -v.y, -v.z);
function mirror(m) {
  const swap = k => k.startsWith('L_') ? 'R_' + k.slice(2) : k.startsWith('R_') ? 'L_' + k.slice(2) : k, D = {}, L = {}, H = {}, P = {};
  for (const k in m.D) { const q = m.D[k]; D[swap(k)] = new Qt(q.x, -q.y, -q.z, q.w); }
  for (const k in m.L) L[other(k)] = { u: mv(m.L[k].u), f: mv(m.L[k].f), h: ma(m.L[k].h) };
  for (const k in m.H) H[other(k)] = { x: mv(m.H[k].x), t: mv(m.H[k].t) };
  for (const k in m.P) P[other(k)] = mv(m.P[k].clone());
  return { D, L, H, hip: mv(m.hip), P };
}

// our own skeleton
const glb = fs.readFileSync('public/people/m_dhruvil.glb'), J = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12))), N = J.nodes, par = {}; N.forEach((n, i) => (n.children || []).forEach(c => par[c] = i));
const id = Object.fromEntries(N.map((n, i) => [n.name, i])), rest = {}, pos = {};
const world = i => { if (rest[i]) return; const p = par[i]; if (p !== undefined) world(p); const q = new Qt(...(N[i].rotation || [0, 0, 0, 1])), t = new V3(...(N[i].translation || [0, 0, 0])); if (p === undefined) { rest[i] = q; pos[i] = t; } else { rest[i] = rest[p].clone().multiply(q); pos[i] = t.applyQuaternion(rest[p]).add(pos[p]); } };
N.forEach((_, i) => world(i));
const at = n => id['Bip01' + (n ? '_' + n : '')], basis = (x, h) => { const X = x.clone().normalize(), Y = h.clone().addScaledVector(X, -h.dot(X)).normalize(), Z = X.clone().cross(Y); return new Qt().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); };
const ours = {};
for (const [k, [a, b, c]] of Object.entries({ LeftArm: ['L_UpperArm', 'L_Forearm', 'L_Hand'], RightArm: ['R_UpperArm', 'R_Forearm', 'R_Hand'], LeftLeg: ['L_Thigh', 'L_Calf', 'L_Foot'], RightLeg: ['R_Thigh', 'R_Calf', 'R_Foot'] })) {
  const u = pos[at(b)].clone().sub(pos[at(a)]).normalize(), f = pos[at(c)].clone().sub(pos[at(b)]).normalize(), h = u.clone().cross(f).normalize();
  ours[k] = { a: at(a), b: at(b), c: at(c), A: basis(u, h).invert().multiply(rest[at(a)]), B: basis(f, h).invert().multiply(rest[at(b)]) };
}
const leg = pos[at('L_Thigh')].distanceTo(pos[at('L_Calf')]) + pos[at('L_Calf')].distanceTo(pos[at('L_Foot')]), K = leg / legs(stand), hipY = pos[at('')].y;
const order = ['', 'Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'L_Clavicle', 'L_UpperArm', 'L_Forearm', 'L_Hand', 'R_Clavicle', 'R_UpperArm', 'R_Forearm', 'R_Hand', 'L_Thigh', 'L_Calf', 'L_Foot', 'L_Toe0', 'R_Thigh', 'R_Calf', 'R_Foot', 'R_Toe0'].map(at);
function dress(m, ox, oz) {
  const W = {}; W[at('')] = m.D.Pelvis.clone().multiply(rest[at('')]);
  for (const k in TORSO) W[at(k)] = m.D[k].clone().multiply(rest[at(k)]);
  for (const k in ours) { const o = ours[k], l = m.L[k]; W[o.a] = basis(l.u, l.h).multiply(o.A); W[o.b] = basis(l.f, l.h).multiply(o.B); }
  for (const [s, h] of [['L', 'LeftHand'], ['R', 'RightHand']]) { // fingers along x, thumb along -z on the left hand and z on the right
    const x = m.H[h].x.clone().normalize(), z = m.H[h].t.clone().multiplyScalar(s === 'L' ? -1 : 1); z.addScaledVector(x, -z.dot(x)).normalize();
    // a fist follows its forearm: the wrist never folds more than a little
    const f = m.L[s === 'L' ? 'LeftArm' : 'RightArm'].f, x2 = x.lerp(f, .6).normalize(); z.addScaledVector(x2, -z.dot(x2)).normalize();
    W[at(s + '_Hand')] = new Qt().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x2, z.clone().cross(x2), z));
  }
  const local = {}, wp = {};
  for (const i of order) { const p = par[i], pw = W[p] || (p !== undefined ? (W[p] = W[par[p]] ? W[par[p]].clone().multiply(new Qt(...(N[p].rotation || [0, 0, 0, 1]))) : rest[p]) : new Qt()); local[i] = pw.clone().invert().multiply(W[i]).normalize(); }
  const hip = new V3((m.hip.x - ox) * K, hipY + (m.hip.y - stand.P.Hips.y) * K, (m.hip.z - oz) * K);
  wp[at('')] = hip.clone(); for (const i of order.slice(1)) wp[i] = new V3(...N[i].translation).applyQuaternion(W[par[i]]).add(wp[par[i]]);
  return { local, hip, wp };
}

const views = [], accessors = [], chunks = [], animations = [], meta = {}; let offset = 0;
const push = (arr, componentType, type, extra) => {
  const buf = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - offset % 4) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); offset += pad; }
  views.push({ buffer: 0, byteOffset: offset, byteLength: buf.length }); chunks.push(buf); offset += buf.length;
  accessors.push({ bufferView: views.length - 1, componentType, type, count: arr.length / { SCALAR: 1, VEC3: 3, VEC4: 4 }[type], ...extra }); return accessors.length - 1;
};
const names = order.map(i => N[i].name), floor = min(stand.P.LeftToeBase.y, stand.P.RightToeBase.y);
for (const [name, [file, , , limb, aim]] of Object.entries(PICK)) {
  let rows = T[name].map(r => mirror(moment(r)));
  // where in the recording it happens
  const strike = limb && other(limb), n = rows.length - 1, sp = i => i > 0 && strike ? rows[i].P[strike].distanceTo(rows[i - 1].P[strike]) * FPS / 100 : 0;
  let a = 0, b = n, hit = 0;
  if (strike) {
    const out = i => hypot(rows[i].P[strike].x - rows[i].hip.x, rows[i].P[strike].z - rows[i].hip.z); for (let i = 1; i <= n; i++) if (out(i) > out(hit)) hit = i;
    // hooks and round kicks land at their fastest, just before the furthest point
    if (/hook|rear|body|kick|high|upper/.test(name)) { let f = hit; for (let i = max(1, hit - 8); i <= min(n, hit + 4); i++) if (sp(i) > sp(f)) f = i; hit = f; }
    a = hit; while (a > 1 && !(sp(a) < .55 && sp(a - 1) < .7)) a--; a = max(0, a - 2);
    b = hit; const quiet = i => rows[i] && max(rows[i].P.LeftFoot.distanceTo(rows[max(0, i - 1)].P.LeftFoot), rows[i].P.RightFoot.distanceTo(rows[max(0, i - 1)].P.RightFoot)) * FPS / 100 < .35 && sp(i) < .8; while (b < n && !(b > hit + 9 && quiet(b) && quiet(b + 1))) b++; b = min(n, b + 3);
  }
  if (Array.isArray(PICK[name]) && PICK[name][2]) [a, b] = [PICK[name][1], PICK[name][2]];
  if (PICK[name][1] === 'loop') { // the second and a half that ends most like it began
    const parts = ['LeftHand', 'RightHand', 'LeftFoot', 'RightFoot', 'Head', 'Hips'], gap = (i, j) => parts.reduce((s, k) => s + rows[i].P[k].distanceTo(rows[j].P[k]) + 4 * rows[i].P[k].clone().sub(rows[max(0, i - 1)].P[k]).distanceTo(rows[j].P[k].clone().sub(rows[max(0, j - 1)].P[k])), 0); let best = 1e9;
    for (let i = 2; i < n - 36; i++) for (let j = i + 36; j <= min(n, i + 75); j++) { const g = gap(i, j); if (g < best) { best = g; a = i; b = j; } } console.log('guard loop', a, b, 'gap', (best / 6).toFixed(1), 'cm');
  }
  if (process.env.WIN && JSON.parse(process.env.WIN)[name]) [a, b] = JSON.parse(process.env.WIN)[name];
  const F0 = rows[a].P, ox = (F0.LeftFoot.x + F0.RightFoot.x) / 2, oz = (F0.LeftFoot.z + F0.RightFoot.z) / 2, frames = rows.slice(a, b + 1).map(m => dress(m, ox, oz));
  if (PICK[name][1] === 'loop') { const N = frames.length - 1, m = Math.round(N / 3); for (let k = 0; k <= m; k++) { const f = frames[N - m + k], u = k / m, w = u * u * (3 - 2 * u); const e = frames[0]; if (k === m) { f.hip.copy(e.hip); for (const i of order) f.local[i].copy(e.local[i]); } else { f.hip.lerp(e.hip, w); for (const i of order) f.local[i].slerp(e.local[i], w * w); } } }
  if (!strike) { const e = frames.at(-1).hip.clone().sub(frames[0].hip); frames.forEach((f, k) => { const u = k / (frames.length - 1); f.hip.x -= e.x * u; f.hip.z -= e.z * u; }); } // a guard that steps back stays on its spot: the body is moved by the game
  const c = strike && frames[hit - a].wp[at({ LeftHand: 'L_Hand', RightHand: 'R_Hand', LeftFoot: 'L_Foot', RightFoot: 'R_Foot' }[strike])], ft = q => `L ${(frames[q].wp[at('L_Foot')].z * 100).toFixed(0)} R ${(frames[q].wp[at('R_Foot')].z * 100).toFixed(0)}`;
  console.log(name.padEnd(7), `frames ${a}-${b} of ${n}`.padEnd(20), 'dur', ((b - a) / FPS).toFixed(2), strike ? `hits ${((hit - a) / FPS).toFixed(2)} s, ${strike} at x ${(c.x * 100).toFixed(0)} y ${(c.y * 100).toFixed(0)} z ${(c.z * 100).toFixed(0)} cm, ${sp(hit).toFixed(1)} m/s` : '', 'feet z', ft(0), '->', ft(frames.length - 1), 'hips end', (frames.at(-1).hip.z * 100).toFixed(0));
  if (process.env.TRACE === name) rows.forEach((r, i) => console.log(i, 'spd', sp(i).toFixed(1), 'feet', (r.P.LeftFoot.z - oz).toFixed(0), (r.P.LeftFoot.y - floor).toFixed(0), (r.P.RightFoot.z - oz).toFixed(0), (r.P.RightFoot.y - floor).toFixed(0), 'hip', (r.hip.z - oz).toFixed(0), (r.hip.y).toFixed(0)));
  const steps = frames.length - 1, t = new Float32Array(steps + 1); for (let i = 0; i <= steps; i++) t[i] = i / FPS;
  const time = push(t, 5126, 'SCALAR', { min: [0], max: [t[steps]] }), samplers = [], channels = [];
  order.forEach((i, bi) => {
    const v = new Int16Array(frames.length * 4); let prev = null; frames.forEach((f, k) => { const q = f.local[i]; if (prev && prev.dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w); prev = q; v.set([q.x, q.y, q.z, q.w].map(x => Math.round(x * 32767)), k * 4); });
    channels.push({ sampler: samplers.length, target: { node: bi, path: 'rotation' } }); samplers.push({ input: time, interpolation: 'LINEAR', output: push(v, 5122, 'VEC4', { normalized: true }) });
  });
  const p = new Float32Array(frames.length * 3); frames.forEach((f, k) => f.hip.toArray(p, k * 3)); channels.push({ sampler: samplers.length, target: { node: 0, path: 'translation' } }); samplers.push({ input: time, interpolation: 'LINEAR', output: push(p, 5126, 'VEC3') });
  animations.push({ name: 'm_fg_' + name, samplers, channels });
  meta['m_fg_' + name] = { dur: +t[steps].toFixed(3), keys: steps + 1, ...(strike ? { hit: +((hit - a) / FPS).toFixed(3), limb: (strike.startsWith('Left') ? 'L' : 'R') + (strike.endsWith('Hand') ? 'h' : 'f'), aim, at: [c.x, c.y, c.z].map(x => +x.toFixed(3)) } : {}) };
}
// what the game needs to know before the clips have arrived
fs.writeFileSync('src/fightdata.js', '// Written by studio/motion/people/fight-clips.mjs. Seconds and metres: when a blow lands, with which limb, how far out and how high.\nexport const BLOWS = {\n' + Object.entries(meta).map(([k, m]) => `  ${k.slice(5)}: { dur: ${m.dur}${m.limb ? `, hit: ${m.hit}, limb: '${m.limb}', aim: '${m.aim}', at: [${m.at.join(', ')}]` : ''} },`).join('\n') + '\n};\n');
const json = { asset: { version: '2.0', extras: { anims: meta, license: 'CC BY 3.0, Open Motion Project by ACCAD/The Ohio State University' } }, scene: 0, scenes: [{ nodes: names.map((_, i) => i) }], nodes: names.map(name => ({ name })), animations, bufferViews: views, accessors, buffers: [{ byteLength: 0 }] };
const bin = Buffer.concat([...chunks, Buffer.alloc((4 - offset % 4) % 4)]); json.buffers[0].byteLength = bin.length;
let text = Buffer.from(JSON.stringify(json)); text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 32)]);
const head = (a, b) => { const h = Buffer.alloc(8); h.writeUInt32LE(a, 0); h.writeUInt32LE(b, 4); return h; };
fs.writeFileSync('public/people/fight.glb', Buffer.concat([head(0x46546c67, 2), Buffer.from(new Uint32Array([28 + text.length + bin.length]).buffer), head(text.length, 0x4e4f534a), text, head(bin.length, 0x004e4942), bin]));
console.log('public/people/fight.glb', Math.round((28 + text.length + bin.length) / 1024), 'KB');
