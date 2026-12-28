// How each person in the street carries themselves: which walk, how fast, what the arms are doing and how they hold
// their back and head. Decided from age and a seed, so the same person always moves the same way.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { applyCharEuler } from './avatars.js';
import { joint } from './joints.js';

const { min, max, abs, sin, exp, imul } = Math;
const hash = (n, k) => { let h = imul(n ^ 0x5bd1e995, 2654435761) ^ imul(k + 1, 1597334677); h = imul(h ^ (h >>> 15), 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };

// walk: the clip; sp: the speed it looks right at, metres a second; then posture (radians) and habits
const KINDS = {
  old: [
    { walk: 'slow', sp: .85, stoop: .1, chin: .04 }, { walk: 'amble', sp: .8, stoop: .16, chin: .06, arms: 'behind' },
    { walk: 'heavy', sp: .9, stoop: .2, chin: .1 }, { walk: 'stroll', sp: .8, stoop: .07, arms: 'behind', glance: 1 }, { walk: 'saunter', sp: .75, stoop: .06, glance: 1 },
  ],
  young: [
    { walk: 'quick', sp: 1.7, stoop: -.02, chin: -.04 }, { walk: 'proud', sp: 1.35, stoop: -.06, chin: -.07, wide: .09 },
    { walk: 'cool', sp: 1.1, wide: .05, glance: 1 }, { walk: 'easy', sp: 1.4 }, { walk: 'brisk', sp: 1.55, stoop: .03 }, { walk: 'easy', sp: 1.2, stoop: .09, chin: .14, arms: 'pockets' },
  ],
  mid: [
    { walk: 'straight', sp: 1.35 }, { walk: 'easy', sp: 1.3, stoop: .03 }, { walk: 'walk', sp: 1.3 }, { walk: 'brisk', sp: 1.5, stoop: .05, chin: .03 },
    { walk: 'saunter', sp: .95, glance: 1 }, { walk: 'heavy', sp: 1, stoop: .08, chin: .08 }, { walk: 'proud', sp: 1.25, stoop: -.04, chin: -.04 },
  ],
};
export function walkStyle(look, seed = 1, cold = 0) {
  const age = look.age ?? 32, list = KINDS[age >= 55 ? 'old' : age < 30 ? 'young' : 'mid'], n = (seed | 0) + age * 131;
  const k = { stoop: 0, chin: 0, wide: 0, glance: 0, arms: 'swing', ...list[hash(n, 1) * list.length | 0] };
  const r = hash(n, 2);
  if (k.arms === 'swing') k.arms = r < .13 ? 'phone' : r < .17 ? 'call' : r < .27 && age < 70 ? 'bag' : r < .27 + .14 + cold * .2 ? 'pockets' : r < .41 + cold * .34 ? 'hug' : 'swing';
  if (k.arms === 'phone') { k.chin = .2; k.sp *= .85; }
  return k;
}

const V = () => new THREE.Vector3(), O = V(), F = V(), R = V(), H = V(), T = V(), POLE = V(), UPV = V(), FWD = V(), q = new THREE.Quaternion();
// where the hands go, in the body's own frame: x to the left, y up, z forward, from the hips or from the chest
const POSE = {
  pockets: { L: [false, .165, -.035, .075, 1, -.2, -.9, .9], R: [false, -.165, -.035, .075, -1, -.2, -.9, .9] },
  behind: { L: [false, .035, .03, -.165, 1, -.1, -.5, .45], R: [false, -.035, .015, -.175, -1, -.1, -.5, .45] },
  hug: { L: [true, -.085, -.04, .2, 1, -.8, .1, .5], R: [true, .085, -.095, .18, -1, -.8, .1, .5] },
  phone: { R: [true, -.075, -.06, .27, -.8, -1, -.1, .8] },
  call: { R: [true, -.135, .24, .065, -1, -.7, .25, .65] },
  bag: { R: [false, -.3, -.02, .02, -.4, 0, -1, 1.1] },
};
let PHONE = null, BAG = null;
const mat = (color, roughness, extra) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
function phone() {
  if (!PHONE) {
    PHONE = new THREE.Group();
    const body = new THREE.Mesh(new RoundedBoxGeometry(.072, .148, .009, 3, .004), mat('#14161a', .35));
    const glass = new THREE.Mesh(new RoundedBoxGeometry(.064, .138, .002, 2, .001), mat('#0b0d12', .12, { emissive: '#9fc4ee', emissiveIntensity: .5 }));
    glass.position.z = -.0048; body.castShadow = true; PHONE.add(body, glass);
  }
  return PHONE.clone();
}
const BAGS = ['#6b4a2f', '#1f2a3a', '#7c2f2a', '#3c4a34', '#c8b48e', '#2b2b2e'];
function bag(n) {
  if (!BAG) {
    // a soft tote: pinched at the mouth, fuller at the bottom, never a box
    const body = new THREE.LatheGeometry([[0, -.3], [.11, -.297], [.135, -.25], [.125, -.16], [.1, -.085], [.096, -.075]].map(([x, y]) => new THREE.Vector2(x, y)), 18);
    body.scale(.52, 1, 1.15);
    const p = body.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), f = 1 + .06 * sin(a * 5 + y * 40); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); }
    body.computeVertexNormals();
    const loop = new THREE.TorusGeometry(.06, .007, 6, 18, Math.PI); loop.rotateY(Math.PI / 2); loop.translate(0, -.075, 0);
    BAG = [body, loop];
  }
  const g = new THREE.Group(), m = mat(BAGS[n % BAGS.length], .8);
  for (const geo of BAG) { const o = new THREE.Mesh(geo, m); o.castShadow = true; g.add(o); }
  return g;
}

// lays the posture and the arms over the walk; `on` eases them away when the person is busy with something else
export function carry(av, dt, k, group, on, speed) {
  const w = av.carryW = (av.carryW || 0) + ((on ? 1 : 0) - (av.carryW || 0)) * (1 - exp(-dt * 5));
  const prop = av.prop;
  if (prop) prop.visible = w > .6 && av.lodLevel < 2;
  if (w < .02) return;
  const B = av.bones, root = av.root, s = av.scale;
  const bend = k.stoop * w, chin = k.chin * w;
  if (bend) { applyCharEuler(B.get('Bip01_Spine1'), root, bend * .65, 0, 0); applyCharEuler(B.get('Bip01_Spine2'), root, bend * .45, 0, 0); }
  if (bend || chin) applyCharEuler(B.get('Bip01_Head'), root, chin - bend * .6, 0, 0);
  if (k.glance) { // a look into a window or across the road now and then
    const t = av.t * .21 + av.fidT0 % 7, g = sin(t) * sin(t * 2.3 + 1.7), yaw = max(0, abs(g) - .45) * (g < 0 ? -1.6 : 1.6) * w;
    if (yaw) { applyCharEuler(B.get('Bip01_Neck'), root, 0, yaw * .45, 0); applyCharEuler(B.get('Bip01_Head'), root, 0, yaw * .55, 0); }
  }
  if (k.wide) for (const [side, sg] of [['L', 1], ['R', -1]]) applyCharEuler(B.get(`Bip01_${side}_UpperArm`), root, 0, 0, sg * k.wide * w);
  const pose = POSE[k.arms]; if (!pose || av.lodLevel > 1) return;
  if (joint.old) root.updateWorldMatrix(true, true); group.getWorldQuaternion(q); F.set(0, 0, 1).applyQuaternion(q); R.set(1, 0, 0).applyQuaternion(q);
  const hips = B.get('Bip01'), chest = B.get('Bip01_Spine2');
  for (const side of ['R', 'L']) {
    const p = pose[side]; if (!p) continue;
    const [high, x, y, z, px, py, pz, close] = p, hand = B.get(`Bip01_${side}_Hand`);
    (high ? chest : hips).getWorldPosition(O); hand.getWorldPosition(H);
    T.copy(O).addScaledVector(R, x * s).addScaledVector(F, z * s); T.y += y * s;
    if (k.arms === 'bag') { // the bag arm hangs and only swings a little
      T.lerp(H, .25);
    }
    T.lerpVectors(H, T, w);
    POLE.set(0, py, 0).addScaledVector(R, px).addScaledVector(F, pz);
    av.ik(side, T, POLE);
    if (w > .5) {
      const b = av.fingers(side); for (const [bone, a] of b) av.curl(bone, a * close);
      if (k.arms === 'phone' || k.arms === 'call') { // wrist turned so the fingers wrap the phone
        hand.getWorldPosition(H);
        const sg = side === 'L' ? 1 : -1, call = k.arms === 'call';
        FWD.copy(F).multiplyScalar(call ? -.1 : .55).addScaledVector(R, -sg * (call ? .2 : .75)); FWD.y = call ? 1 : .35;
        UPV.copy(F).multiplyScalar(call ? .9 : -.2); UPV.y = call ? .1 : 1;
        av.aim(side, FWD.normalize(), UPV.normalize());
      }
    }
  }
  if ((k.arms === 'phone' || k.arms === 'call' || k.arms === 'bag') && !av.prop && av.lodLevel < 2) {
    const o = av.prop = k.arms === 'bag' ? bag(av.fidT0 * 7 | 0) : phone(); group.add(o);
  }
  const o = av.prop; if (!o || !o.visible) return;
  const hand = B.get('Bip01_R_Hand'), tip = B.get('Bip01_R_Finger2');
  if (joint.old) root.updateWorldMatrix(true, true); hand.getWorldPosition(H); if (tip) tip.getWorldPosition(T); else T.copy(H);
  if (k.arms === 'bag') { H.lerp(T, .7); group.worldToLocal(H); o.position.copy(H); o.rotation.set(sin(av.phase * 6.283) * .07 * min(1, speed), 0, 0); }
  else { // held in the palm, screen to the face
    H.lerp(T, .8); group.worldToLocal(H); o.position.copy(H); const call = k.arms === 'call';
    o.rotation.set(call ? 0 : .75, call ? -1.35 : 0, call ? .25 : 0, 'YXZ'); if (!call) o.position.y += .025; else o.position.x += .012;
  }
}
