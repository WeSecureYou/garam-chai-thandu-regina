// Extra walks for the people in the street: Microsoft Rocketbox motion capture (MIT), cleaned into public/people/walks.glb.
// Get the FBX files named in PICK from github.com/microsoft/Microsoft-Rocketbox, Assets/Animations/all_animations_max_motextr_xy
// (NAME.max.fbx, saved as NAME.fbx) into an empty folder, then: node studio/motion/people/clips.mjs <that folder>
// Each clip is made to walk on the spot, keeps its natural speed for stride matching, and records where in the cycle
// the left foot is furthest ahead, so any two walks can be stepped by one clock.
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

globalThis.window = globalThis.self = globalThis;
globalThis.document ||= { createElement: () => ({ getContext: () => null, style: {} }), createElementNS: () => ({ style: {}, setAttribute() {} }) };
globalThis.URL.createObjectURL = () => 'blob:mock'; globalThis.URL.revokeObjectURL = () => {};
THREE.TextureLoader.prototype.load = function (url) { const t = new THREE.Texture(); t.name = url; return t; };
const warn = console.warn; console.warn = () => {};

// name in the game -> source file (with its sex)
const PICK = {
  slow: 'walk_slow_01', amble: { m: 'walk_slow_02', f: 'walk_stroll_02' }, saunter: { m: 'walk_stroll_02', f: 'walk_cool_01' },
  quick: { m: 'walk_fast_01', f: 'walk_fast_02' }, heavy: 'walk_bruised', easy: 'walk_neutral_02',
  straight: { m: 'walk_neutral_03', f: 'walk_neutral_04' }, proud: { m: 'walk_cool_02', f: 'walk_self-assured' },
};
const FPS = 20, src = process.argv[2];
const skeleton = (() => { const b = fs.readFileSync('public/people/anims.glb'), n = b.readUInt32LE(12); return JSON.parse(b.subarray(20, 20 + n)).nodes.map(q => q.name); })();

const views = [], accessors = [], chunks = [], animations = [], meta = {}; let offset = 0;
const push = (arr, componentType, type, extra) => {
  const buf = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - offset % 4) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); offset += pad; }
  views.push({ buffer: 0, byteOffset: offset, byteLength: buf.length }); chunks.push(buf); offset += buf.length;
  accessors.push({ bufferView: views.length - 1, componentType, type, count: arr.length / { SCALAR: 1, VEC3: 3, VEC4: 4 }[type], ...extra }); return accessors.length - 1;
};
const times = new Map();
const timeAcc = (steps, dur) => { const k = steps + ':' + dur; if (!times.has(k)) { const t = new Float32Array(steps + 1); for (let i = 0; i <= steps; i++) t[i] = i / steps * dur; times.set(k, push(t, 5126, 'SCALAR', { min: [0], max: [t[steps]] })); } return times.get(k); };

for (const sex of ['m', 'f']) for (const [name, pick] of Object.entries(PICK)) {
  const file = path.join(src, `${sex}_${typeof pick === 'string' ? pick : pick[sex]}.fbx`); if (!fs.existsSync(file)) { warn('missing', file); continue; }
  const b = fs.readFileSync(file), g = new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), ''), clip = g.animations[0];
  const dur = clip.duration, steps = Math.round(dur * FPS), samplers = [], channels = []; let speed = 0, gap = 0;
  for (const tr of clip.tracks) {
    const [bone, prop] = tr.name.split('.'), node = skeleton.indexOf(bone); if (node < 0 || prop === 'scale' || prop === 'position' && bone !== 'Bip01') continue;
    const at = tr.createInterpolant(), rot = prop === 'quaternion', w = rot ? 4 : 3, vals = new Float32Array((steps + 1) * w);
    for (let i = 0; i <= steps; i++) vals.set(at.evaluate(i / steps * dur).slice(0, w), i * w);
    if (rot) {
      // keys on one side of the sphere, and the cycle closed: the last fifth leans into the first key
      const q = i => new THREE.Quaternion().fromArray(vals, i * 4).normalize(), first = q(0); let prev = null;
      gap = Math.max(gap, first.angleTo(q(steps)));
      const off = first.clone().multiply(q(steps).invert()), n = Math.round(steps / 5);
      for (let i = 0; i <= steps; i++) { const u = Math.max(0, (i - (steps - n)) / n), c = new THREE.Quaternion().slerp(off, u * u * (3 - 2 * u)).multiply(q(i)); if (prev && prev.dot(c) < 0) c.set(-c.x, -c.y, -c.z, -c.w); (prev ||= new THREE.Quaternion()).copy(c); c.toArray(vals, i * 4); }
    } else {
      const x0 = vals[0], z0 = vals[2], dx = vals[steps * 3] - x0, dz = vals[steps * 3 + 2] - z0; speed = Math.hypot(dx, dz) * .01 / dur;
      for (let i = 0; i <= steps; i++) { const u = i / steps; vals[i * 3] = (vals[i * 3] - x0 - dx * u) * .01; vals[i * 3 + 1] *= .01; vals[i * 3 + 2] = (vals[i * 3 + 2] - z0 - dz * u) * .01; }
      vals.copyWithin(steps * 3, 0, 3);
    }
    const out = rot ? push(Int16Array.from(vals, v => Math.round(v * 32767)), 5122, 'VEC4', { normalized: true }) : push(vals, 5126, 'VEC3');
    channels.push({ sampler: samplers.length, target: { node, path: rot ? 'rotation' : 'translation' } }); samplers.push({ input: timeAcc(steps, dur), interpolation: 'LINEAR', output: out });
  }
  const mx = new THREE.AnimationMixer(g), L = new THREE.Vector3(), R = new THREE.Vector3(); mx.clipAction(clip).play(); let best = -1e9, left = 0;
  for (let i = 0; i < 60; i++) { mx.setTime(i / 60 * dur * .9999); g.updateMatrixWorld(true); g.getObjectByName('Bip01_L_Foot').getWorldPosition(L); g.getObjectByName('Bip01_R_Foot').getWorldPosition(R); if (L.z - R.z > best) { best = L.z - R.z; left = i / 60; } }
  const key = `${sex}_${name}`; animations.push({ name: key, samplers, channels });
  meta[key] = { dur: +dur.toFixed(3), nativeSpeed: +speed.toFixed(3), keys: steps + 1, left: +left.toFixed(3) };
  console.log(key.padEnd(11), 'dur', dur.toFixed(2), 'speed', speed.toFixed(2), 'loop gap', (gap * 57.3).toFixed(0), 'deg');
}
const json = { asset: { version: '2.0', extras: { anims: meta, license: 'MIT (Microsoft Rocketbox)' } }, scene: 0, scenes: [{ nodes: skeleton.map((_, i) => i) }], nodes: skeleton.map(name => ({ name })), animations, bufferViews: views, accessors, buffers: [{ byteLength: 0 }] };
const bin = Buffer.concat([...chunks, Buffer.alloc((4 - offset % 4) % 4)]); json.buffers[0].byteLength = bin.length;
let text = Buffer.from(JSON.stringify(json)); text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 32)]);
const head = (a, b) => { const h = Buffer.alloc(8); h.writeUInt32LE(a, 0); h.writeUInt32LE(b, 4); return h; };
const glb = Buffer.concat([head(0x46546c67, 2), Buffer.from(new Uint32Array([28 + text.length + bin.length]).buffer), head(text.length, 0x4e4f534a), text, head(bin.length, 0x004e4942), bin]);
fs.writeFileSync('public/people/walks.glb', glb);
console.log('public/people/walks.glb', Math.round(glb.length / 1024), 'KB');
